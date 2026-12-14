// Run from the repository root. Test actual generated modules with lightweight host adapters.
const { chromium } = require("playwright-core")
const { buildSync } = require("esbuild")
const fs = require("node:fs")
const assert = require("node:assert/strict")
const dir = "examples/ink-wash/"
const bundle = buildSync({
    stdin: { resolveDir: process.cwd(), contents: `
        import React from "react"
        import { createRoot } from "react-dom/client"
        import Shader from "./examples/ink-wash/framer/InkWash.tsx"
        import * as fill from "./examples/ink-wash/figma/main.ts"
        const root = createRoot(document.body.appendChild(document.createElement("div")))
        window.mount = props => root.render(React.createElement(Shader, props))
        window.fill = fill
    ` },
    external: ["framer", "figma:shaders"],
    nodePaths: require.resolve.paths("react"),
    banner: { js: `var require = id => ({
        useIsStaticRenderer: () => true, ControlType: {Number: "number"},
        addPropertyControls() {}, defineProperties(_, props) {
            window.defaults = Object.fromEntries(Object.entries(props).map(([k,v]) => [k,v.defaultValue]))
        }
    });` },
    bundle: true, write: false, platform: "browser", define: {"process.env.NODE_ENV": '"production"'}
}).outputFiles[0].text

async function run(browser) {
    const page = await browser.newPage()
    page.on("pageerror", e => console.error(e.message,e.stack))
    await page.route("http://localhost/**", route => route.fulfill({contentType:"text/html",body:"<body></body>"}))
    await page.goto("http://localhost/")
    await page.addScriptTag({ content: bundle })
    await page.exposeFunction("capture",async()=>"data:image/png;base64,"+(await page.locator("canvas").screenshot()).toString("base64"))
    const rows = await page.evaluate(async ([body, rive]) => {
        const device = await (await navigator.gpu.requestAdapter())?.requestDevice()
        if (!device) throw Error("WebGPU unavailable")
        device.pushErrorScope("validation")
        const state = {}
        window.fill.setup(device,{state})
        const module = device.createShaderModule({code:rive})
        await device.createRenderPipelineAsync({layout:"auto", vertex:{module,entryPoint:"vs"},
            fragment:{module,entryPoint:"fs",targets:[{format:"rgba8unorm"}]}})
        const ref = document.createElement("canvas")
        const gl = ref.getContext("webgl2")
        const program = gl.createProgram()
        for (const [type,src] of [[gl.VERTEX_SHADER, "void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}"],
            [gl.FRAGMENT_SHADER,"precision highp float; uniform vec2 uResolution; uniform float uTime,uControl; out vec4 outColor;\n"+body]]) {
            const shader = gl.createShader(type)
            gl.shaderSource(shader,"#version 300 es\n"+src)
            gl.compileShader(shader)
            gl.attachShader(program,shader)
        }
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
        gl.useProgram(program)
        const rows = []
        for (const [width,height] of [[256,256],[384,216]]) {
            ref.width = width
            ref.height = height
            const canvas = document.createElement("canvas")
            canvas.width=width
            canvas.height=height
            const ctx=canvas.getContext("2d")
            const output=device.createTexture({size:[width,height],format:"rgba8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
            for (const [time,amount] of [[0,1],[2,1],[2,.35]]) {
                window.mount({style:{width,height},time,amount})
                const tick = () => new Promise(resolve=>requestAnimationFrame(resolve))
                await tick()
                await tick()
                await tick()
                const screenshot = await window.capture()
                ctx.drawImage(await createImageBitmap(await (await fetch(screenshot)).blob()),0,0)
                const framer = ctx.getImageData(0,0,width,height).data
                gl.viewport(0,0,width,height)
                gl.uniform2f(gl.getUniformLocation(program,"uResolution"),width,height)
                gl.uniform1f(gl.getUniformLocation(program,"uTime"),time)
                gl.uniform1f(gl.getUniformLocation(program,"uControl"),amount)
                gl.drawArrays(gl.TRIANGLES,0,3)
                ctx.drawImage(ref,0,0)
                const original = ctx.getImageData(0,0,width,height).data
                window.fill.render(device,{output,state,params:{...window.defaults,density:amount},time:time*1000,renderScale:1})
                const buffer=device.createBuffer({size:original.length,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
                const encoder=device.createCommandEncoder()
                encoder.copyTextureToBuffer({texture:output},{buffer,bytesPerRow:width*4},[width,height])
                device.queue.submit([encoder.finish()])
                await buffer.mapAsync(GPUMapMode.READ)
                const mae = data => original.reduce((a,v,i)=>a+Math.abs(v-data[i]),0)/(width*height*3)
                rows.push({width,height,time,amount,framer:mae(framer),figma:mae(new Uint8Array(buffer.getMappedRange()))})
                buffer.destroy()
            }
            output.destroy()
        }
        const error = await device.popErrorScope()
        if(error) throw Error(error.message)
        return rows
    },["ink.glsl","rive/river.wgsl"].map(f=>fs.readFileSync(dir+f,"utf8")))
    console.table(rows)
    assert(rows.every(r=>r.framer<1 && r.figma<4),"Mean RGB error exceeds tolerance")
}
chromium.launch({executablePath: process.env.CHROMIUM, args:["--enable-unsafe-webgpu","--use-angle=swiftshader","--enable-unsafe-swiftshader"]})
    .then(async browser=>{try {await run(browser)} finally {await browser.close()}})
