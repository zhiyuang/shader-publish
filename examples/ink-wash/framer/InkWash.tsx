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
` + `// 烟江孤舟 · A river in mist
float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
             mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y);
}

float wash(vec2 p) {
  float n = 0., w = .53;
  for (int i=0; i<5; i++) {
    n += w * noise2(p);
    p = mat2(1.67,1.21,-1.21,1.67)*p + 13.7;
    w *= .49;
  }
  return n;
}

float peak(float x, float center, float width) {
  float t = (x-center)/width;
  return 1./(1.+t*t);
}

// Lay a diluted wash below each ridge. Pool pigment on the edge.
float ridge(float under, vec2 p, float top, float foot,
            float tone, float seed, float mist, float grain) {
  vec2 q = p + seed;
  float relief = wash(q*vec2(21,6))-.5;
  float d = top-p.y + .18*relief + .005*grain;
  if (d < -.025) return under;
  float edge = smoothstep(-.006,.003,d);
  float fog = smoothstep(foot-.03,foot+.19,p.y+.13*mist);
  vec2 brush = vec2(q.x-.32*p.y+.073*relief,q.y);
  float rock = wash(brush*vec2(58,12));
  float fibers = noise2(brush*vec2(330,40));
  float dry = smoothstep(.32,.69,rock+.13*grain+.17*(fibers-.5));
  float ink = .27+.72*dry+.28*relief+.18*fibers;
  ink += .31*exp(-abs(d)*94.) + .12*grain;
  return mix(under,tone*ink*(.055+.945*fog),edge)
       + .13*tone*exp(-abs(d)*100.);
}

float stroke(vec2 p, vec2 a, vec2 b, float r) {
  vec2 v = b-a;
  float t = clamp(dot(p-a,v)/dot(v,v),0.,1.);
  float aa = .7/uResolution.y;
  return 1.-smoothstep(r-aa,r+aa,length(p-a-v*t));
}

float boat(vec2 p) {
  float hull = abs(p.y-.003-4.*p.x*p.x) + .09*abs(p.x);
  float ink = 1.-smoothstep(.005,.0065,hull);
  float roof = length((p-vec2(-.013,.008))*vec2(.66,1));
  if (p.y>.007) ink = max(ink, .86*(1.-smoothstep(.014,.016,roof)));
  ink = max(ink,stroke(p,vec2(.024,.007),vec2(.030,.031),.004));
  ink = max(ink,stroke(p,vec2(.027,.024),vec2(.041,.018),.0016));
  ink = max(ink,stroke(p,vec2(.019,.032),vec2(.040,.032),.0014));
  ink = max(ink,stroke(p,vec2(.03,.032),vec2(.03,.035),.0033));
  return max(ink,stroke(p,vec2(.033,.028),vec2(.061,-.006),.0008));
}

float bird(vec2 p, float size) {
  p /= size;
  p.y -= .23*p.x;
  float x = abs(p.x);
  return (1.-smoothstep(.035,.14,abs(p.y-x*(1.2-.91*x))))
       * (1.-smoothstep(.36,1.,x));
}

void main() {
  vec2 uv = gl_FragCoord.xy/uResolution;
  float grain = hash(gl_FragCoord.xy)-.5;
  float paper = wash(uv*9.)-.5;
  float mist = wash(uv*vec2(4,17)-vec2(.045*uTime,0))-.5;
  float water = .303;
  float depth = max(0.,water-uv.y);
  float ripple = noise2(uv*vec2(23,360)+vec2(0,.52*uTime))-.5;
  vec2 p = uv + vec2(.002*grain,.0015*grain);
  p.y += 2.*depth;
  p += vec2(.14,.037)*ripple*smoothstep(0.,.08,depth);
  float x = p.x;
  float h = .56 + .19*(wash(vec2(x*6.,3.))-.5);
  float ink = ridge(0.,p,h,.395,.23,1.,mist,grain);
  h = .36+.39*peak(x,.36,.095)+.22*peak(x,.51,.059)+.23*peak(x,.91,.13);
  ink = ridge(ink,p,h,.35,.39,4.,mist,grain);
  h = .28+.48*peak(x,.19,.115)+.23*peak(x,.08,.053)+.16*peak(x,.32,.045);
  ink = ridge(ink,p,h,.30,.70,7.,mist,grain);
  h = .22+.32*peak(x,.99,.21)+.10*peak(x,.79,.054);
  ink = ridge(ink,p,h,.264,.65,12.,mist,grain);
  h = .20+.33*peak(x,-.02,.23)+.091*peak(x,.21,.072);
  ink = ridge(ink,p,h,.21,.91,17.,mist,grain);

  if (depth>0.) {
    ink *= (.45+.43*ripple)*exp(-depth*4.);
    ink += .11*smoothstep(.25,.49,ripple);
  }
  vec2 b = uv-vec2(.572+.055*sin(.13*uTime),.183+.001*sin(1.8*uTime));
  if (abs(b.x)<.10 && abs(b.y)<.06) {
    ink = max(ink,boat(b));
    if (b.y<0.) ink += .38*boat(vec2(b.x+.028*ripple,-b.y))*(.7+ripple);
    ink += .23*exp(-abs(b.y+.005)*450.-abs(b.x)*21.);
  }
  ink += .89*bird(uv-vec2(.543,.715),.019);
  ink += .76*bird(uv-vec2(.59,.696),.013);
  ink += .62*bird(uv-vec2(.617,.667),.010);

  vec3 sheet = vec3(.973,.948,.882) + .068*paper + .052*grain;
  float sun = 1.-smoothstep(.064,.067,length(uv-vec2(.733,.755))+.002*grain);
  sheet = mix(sheet,vec3(.81,.235,.135)+.12*paper+.09*grain,sun*.94);
  vec3 pigment = mix(vec3(.15,.228,.238),vec3(.028,.044,.047),smoothstep(.25,.95,ink));
  outColor = vec4(mix(sheet,pigment,clamp(ink*uControl,0.,1.)),1.);
}
`

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 480
 * @framerIntrinsicHeight 480
 */
export default function Shader({ style, amount = 1, speed = 1, time = 0 }: {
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
    amount: { type: ControlType.Number, title: "Ink density", min: 0.35, max: 1.6, step: 0.01, defaultValue: 1 },
    speed: { type: ControlType.Number, title: "Speed", min: 0, max: 4, step: 0.01, defaultValue: 1 },
    time: { type: ControlType.Number, title: "Offset (s)", min: 0, max: 120, step: 0.01, defaultValue: 0 },
})
