import { defineProperties } from "figma:shaders"

export default function Fill() {}

export function setup(device, frame) {
    frame.state.module = device.createShaderModule({ code: `
diagnostic(off,derivative_uniformity);
struct Wash {
    resolution: vec2f, seconds: f32, scale: f32,
    density: f32, speed: f32, mistSpeed: f32, sunX: f32,
    sunY: f32, boatX: f32, boatY: f32, padding: f32,
}
@group(0) @binding(0) var<uniform> scene: Wash;

@vertex fn vs_main(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
    let x = f32(i & 1u) * 4.0 - 1.0;
    let y = f32(i >> 1u) * 4.0 - 1.0;
    return vec4f(x,y,0.,1.);
}

fn hash(p: vec2f) -> f32 {
    var q = fract(p.xyx * vec3f(.1031,.1030,.0973));
    q += vec3f(dot(q,q.yzx + vec3f(33.33)));
    return fract((q.x+q.y)*q.z);
}
fn noise2(p: vec2f) -> f32 {
    let i = floor(p);
    let v = fract(p);
    let f = v*v*(vec2f(3.)-2.*v);
    return mix(mix(hash(i),hash(i+vec2f(1,0)),f.x),
               mix(hash(i+vec2f(0,1)),hash(i+vec2f(1)),f.x),f.y);
}
fn wash(point: vec2f) -> f32 {
    var p = point;
    var n = 0.;
    var w = .53;
    for(var i=0;i<5;i++){
        n += w*noise2(p);
        p = mat2x2f(1.67,1.21,-1.21,1.67)*p + vec2f(13.7);
        w *= .49;
    }
    return n;
}
fn peak(x:f32, center:f32, width:f32) -> f32 {
    let t = (x-center)/width;
    return 1./(1.+t*t);
}
fn ridge(under:f32, p:vec2f, top:f32, foot:f32, tone:f32, seed:f32, mist:f32, grain:f32) -> f32 {
    if(p.y>top+.13){return under;}
    let q=p+vec2f(seed);
    let relief=wash(q*vec2f(21,6))-.5;
    let d=top-p.y+.18*relief+.005*grain;
    if(d < -.025){return under;}
    let edge=smoothstep(-.006,.003,d);
    let fog=smoothstep(foot-.03,foot+.19,p.y+.13*mist);
    let brush=vec2f(q.x-.32*p.y+.073*relief,q.y);
    let rock=wash(brush*vec2f(58,12));
    let fibers=noise2(brush*vec2f(330,40));
    let dry=smoothstep(.32,.69,rock+.13*grain+.17*(fibers-.5));
    var ink=.27+.72*dry+.28*relief+.18*fibers;
    ink+=.31*exp(-abs(d)*94.)+.12*grain;
    return mix(under,tone*ink*(.055+.945*fog),edge)+.13*tone*exp(-abs(d)*100.);
}
fn stroke(p:vec2f,a:vec2f,b:vec2f,r:f32) -> f32 {
    let v=b-a;
    let t=clamp(dot(p-a,v)/dot(v,v),0.,1.);
    let aa=.7/scene.resolution.y;
    return 1.-smoothstep(r-aa,r+aa,length(p-a-v*t));
}
fn boat(p:vec2f) -> f32 {
    let hull=abs(p.y-.003-4.*p.x*p.x)+.09*abs(p.x);
    var ink=1.-smoothstep(.005,.0065,hull);
    let roof=length((p-vec2f(-.013,.008))*vec2f(.66,1));
    if(p.y>.007){ink=max(ink,.86*(1.-smoothstep(.014,.016,roof)));}
    ink=max(ink,stroke(p,vec2f(.024,.007),vec2f(.030,.031),.004));
    ink=max(ink,stroke(p,vec2f(.027,.024),vec2f(.041,.018),.0016));
    ink=max(ink,stroke(p,vec2f(.019,.032),vec2f(.040,.032),.0014));
    ink=max(ink,stroke(p,vec2f(.03,.032),vec2f(.03,.035),.0033));
    return max(ink,stroke(p,vec2f(.033,.028),vec2f(.061,-.006),.0008));
}
fn bird(point:vec2f,size:f32) -> f32 {
    let p=point/size;
    let x=abs(p.x);
    return (1.-smoothstep(.035,.14,abs(p.y-.23*p.x-x*(1.2-.91*x))))*(1.-smoothstep(.36,1.,x));
}
@fragment fn fs_main(@builtin(position) pos:vec4f) -> @location(0) vec4f {
    let pixel = vec2f(pos.x,scene.resolution.y-pos.y);
    let uv = pixel/scene.resolution;
    let grain = hash(floor(pixel/scene.scale)+.5*vec2f(1.))-.5;
    let paper = wash(uv*9.)-.5;
    let t = scene.seconds*scene.speed;
    let mist = wash(uv*vec2f(4,17)-vec2f(.045*t*scene.mistSpeed,0))-.5;
    let depth = max(0.,.303-uv.y);
    let ripple = noise2(uv*vec2f(23,360)+vec2f(0,.52*t))-.5;
    var p=uv+vec2f(.002,.0015)*grain;
    p.y+=2.*depth;
    p+=vec2f(.14,.037)*ripple*smoothstep(0.,.08,depth);
    let x=p.x;
    var h=.56+.19*(wash(vec2f(x*6.,3.))-.5);
    var ink=ridge(0.,p,h,.395,.23,1.,mist,grain);
    h=.36+.39*peak(x,.36,.095)+.22*peak(x,.51,.059)+.23*peak(x,.91,.13);
    ink=ridge(ink,p,h,.35,.39,4.,mist,grain);
    h=.28+.48*peak(x,.19,.115)+.23*peak(x,.08,.053)+.16*peak(x,.32,.045);
    ink=ridge(ink,p,h,.30,.70,7.,mist,grain);
    h=.22+.32*peak(x,.99,.21)+.10*peak(x,.79,.054);
    ink=ridge(ink,p,h,.264,.65,12.,mist,grain);
    h=.20+.33*peak(x,-.02,.23)+.091*peak(x,.21,.072);
    ink=ridge(ink,p,h,.21,.91,17.,mist,grain);
    if(depth>0.){
        ink*=(.45+.43*ripple)*exp(-depth*4.);
        ink+=.11*smoothstep(.25,.49,ripple);
    }
    let b=uv-vec2f(scene.boatX+.055*sin(.13*t),scene.boatY+.001*sin(1.8*t));
    if(abs(b.x)<.10 && abs(b.y)<.06){
        ink=max(ink,boat(b));
        if(b.y<0.){ink+=.38*boat(vec2f(b.x+.028*ripple,-b.y))*(.7+ripple);}
        ink+=.23*exp(-abs(b.y+.005)*450.-abs(b.x)*21.);
    }
    ink+=.89*bird(uv-vec2f(.543,.715),.019);
    ink+=.76*bird(uv-vec2f(.59,.696),.013);
    ink+=.62*bird(uv-vec2f(.617,.667),.010);
    var sheet=vec3f(.973,.948,.882)+vec3f(.068*paper+.052*grain);
    let sun=1.-smoothstep(.064,.067,length(uv-vec2f(scene.sunX,scene.sunY))+.002*grain);
    sheet=mix(sheet,vec3f(.81,.235,.135)+vec3f(.12*paper+.09*grain),sun*.94);
    let pigment=mix(vec3f(.15,.228,.238),vec3f(.028,.044,.047),smoothstep(.25,.95,ink));
    return vec4f(mix(sheet,pigment,clamp(ink*scene.density,0.,1.)),1.);
}
` })
    frame.state.uniforms = device.createBuffer({
        size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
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
        output.width,
        output.height,
        Number(frame.time) * 0.001,
        frame.renderScale,
        frame.params.density,
        frame.params.speed,
        frame.params.mistSpeed,
        frame.params.sunX,
        frame.params.sunY,
        frame.params.boatX,
        frame.params.boatY,
        0,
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
    density: { type: "number", control: "slider", min: 0.35, max: 1.6, step: 0.01, defaultValue: 1 },
    speed: { type: "number", control: "slider", min: 0, max: 4, step: 0.01, defaultValue: 1 },
    mistSpeed: { type: "number", control: "slider", min: 0, max: 4, step: 0.01, defaultValue: 1 },
    sunX: { type: "number", control: "slider", min: 0, max: 1, step: 0.001, defaultValue: 0.733 },
    sunY: { type: "number", control: "slider", min: 0, max: 1, step: 0.001, defaultValue: 0.755 },
    boatX: { type: "number", control: "slider", min: 0, max: 1, step: 0.001, defaultValue: 0.572 },
    boatY: { type: "number", control: "slider", min: 0.06, max: 0.26, step: 0.001, defaultValue: 0.183 },
})
