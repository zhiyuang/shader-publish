import { readFileSync, mkdirSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"

const [input, schema, output] = process.argv.slice(2)
if (!output) throw Error("Usage: node figma.mjs module.wgsl sliders.json main.ts")
const source = readFileSync(input, "utf8")
if (!source.includes("fn vs_main") || !source.includes("fn fs_main") || /[\x60\\]|\$\{/.test(source))
    throw Error("Supply a complete vs_main/fs_main module without template literal escapes")
const sliders = JSON.parse(readFileSync(schema, "utf8"))
if (!Array.isArray(sliders) || new Set(sliders.map(s => s.name)).size !== sliders.length)
    throw Error("Expected an array of uniquely named sliders")
const fields = sliders.map(({name, min, max, step, defaultValue}) => {
    if (!/^[a-z][a-zA-Z0-9]*$/.test(name) || name in Object.prototype ||
        ![min,max,step,defaultValue].every(Number.isFinite) || !(step>0 && min<max && min<=defaultValue && defaultValue<=max))
        throw Error("Invalid slider: " + name)
    return '    ' + name + ': { type: "number", control: "slider", min: ' + min + ', max: ' + max + ', step: ' + step + ', defaultValue: ' + defaultValue + ' },'
})
const count = Math.ceil((4 + sliders.length)/4)*4
const values = ["output.width","output.height","Number(frame.time) * 0.001","frame.renderScale",...sliders.map(s=>"frame.params."+s.name)]
while (values.length < count) values.push("0")
const module = `import { defineProperties } from "figma:shaders"

export default function Fill() {}

export function setup(device, frame) {
    frame.state.module = device.createShaderModule({ code: \`
diagnostic(off,derivative_uniformity);
${source.trim()}
\` })
    frame.state.uniforms = device.createBuffer({
        size: ${count*4}, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    })
}

export function render(device, frame) {
    const { state, output } = frame
    if (state.format !== output.format) {
        state.pipeline = device.createRenderPipeline({
            layout: "auto",
            vertex: { module: state.module, entryPoint: "vs_main" },
            fragment: { module: state.module, entryPoint: "fs_main", targets: [{ format: output.format }] },
        })
        state.group = device.createBindGroup({
            layout: state.pipeline.getBindGroupLayout(0),
            entries: [{ binding: 0, resource: { buffer: state.uniforms } }],
        })
        state.format = output.format
    }
    device.queue.writeBuffer(state.uniforms, 0, new Float32Array([
        ${values.join(",\n        ")},
    ]))
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: output.createView(), loadOp: "clear", storeOp: "store", clearValue: [0,0,0,0] }],
    })
    pass.setPipeline(state.pipeline)
    pass.setBindGroup(0, state.group)
    pass.draw(3)
    pass.end()
    device.queue.submit([encoder.finish()])
}

defineProperties(Fill, {
${fields.join("\n")}
})
`
mkdirSync(dirname(output), {recursive:true})
writeFileSync(output, module, {flag:"wx"})
