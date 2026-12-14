import * as React from "react"
import { addPropertyControls, ControlType, useIsStaticRenderer } from "framer"

const vertex = `#version 300 es
void main() {
    gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
}`
const fragment = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime, uControl;
out vec4 outColor;
` + __body__

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 480
 * @framerIntrinsicHeight 480
 */
export default function Shader({ style, amount = __initial__, speed = 1, time = 0 }: {
    style?: React.CSSProperties, amount?: number, speed?: number, time?: number
}) {
    const canvas = React.useRef<HTMLCanvasElement>(null)
    const still = useIsStaticRenderer()
    const props = React.useRef({ amount, speed, time, still })
    const refresh = React.useRef(() => {})
    React.useEffect(() => {
        props.current = { amount, speed, time, still }
        refresh.current()
    }, [amount, speed, time, still])
    React.useEffect(() => {
        const el = canvas.current!
        const gl = el.getContext("webgl2", { alpha: false, antialias: false })
        if (!gl) throw Error("WebGL 2 required")
        const program = gl.createProgram()!
        try {
            for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
                const shader = gl.createShader(kind)!
                gl.shaderSource(shader, source)
                gl.compileShader(shader)
                gl.attachShader(program, shader)
                gl.deleteShader(shader)
                if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
                    throw Error(gl.getShaderInfoLog(shader) || "Shader compilation failed")
            }
            gl.linkProgram(program)
            if (!gl.getProgramParameter(program, gl.LINK_STATUS))
                throw Error(gl.getProgramInfoLog(program) || "Shader linking failed")
        } catch (e) {
            gl.deleteProgram(program)
            throw e
        }
        gl.useProgram(program)
        const location = (name: string) => gl.getUniformLocation(program, name)
        const size = location("uResolution"), clock = location("uTime"), control = location("uControl")
        let id = 0, elapsed = 0, last = performance.now(), rate = 0
        function draw() {
            cancelAnimationFrame(id)
            const now = performance.now()
            const p = props.current
            elapsed += (now - last) * rate / 1000
            rate = p.still ? 0 : p.speed
            last = now
            const ratio = Math.min(window.devicePixelRatio || 1, 2)
            const w = Math.max(1, Math.round(el.clientWidth * ratio))
            const h = Math.max(1, Math.round(el.clientHeight * ratio))
            if (el.width !== w) el.width = w
            if (el.height !== h) el.height = h
            gl!.viewport(0, 0, w, h)
            gl!.uniform2f(size, w, h)
            gl!.uniform1f(clock, p.time + (p.still ? 0 : elapsed))
            gl!.uniform1f(control, p.amount)
            gl!.drawArrays(gl!.TRIANGLES, 0, 3)
            if (!p.still && p.speed) id = requestAnimationFrame(draw)
        }
        refresh.current = draw
        const observer = new ResizeObserver(draw)
        observer.observe(el)
        draw()
        return () => {
            observer.disconnect()
            cancelAnimationFrame(id)
            refresh.current = () => {}
            gl.useProgram(null)
            gl.deleteProgram(program)
        }
    }, [])
    return <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block", ...style }} />
}

addPropertyControls(Shader, {
    amount: { type: ControlType.Number, title: __title__, min: __min__, max: __max__, step: 0.01, defaultValue: __initial__ },
    speed: { type: ControlType.Number, title: "Speed", min: 0, max: 4, step: 0.01, defaultValue: 1 },
    time: { type: ControlType.Number, title: "Offset (s)", min: 0, max: 120, step: 0.01, defaultValue: 0 },
})
