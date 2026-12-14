-- 烟江孤舟 · A River in Mist
-- Positions are normalized from the lower-left corner, as in the AE shader.
local settings = {
    duration = 24, speed = 1, ink = 1, mist = 1,
    sunX = 0.733, sunY = 0.755, boatX = 0.572, boatY = 0.183,
}
type River = {
    elapsed: number, staging: buffer,
    canvas: GPUCanvas?, pipeline: GPUPipeline?,
    uniforms: GPUBuffer?, group: GPUBindGroup?,
}

local function init(self: River, context: Context): boolean
    local shader = context:shader("river")
    assert(shader)
    local canvas = context:gpuCanvas({width = 1080, height = 1080})
    local pipeline = GPUPipeline.new({
        vertex = {module = shader, entryPoint = "vs"},
        fragment = {module = shader, entryPoint = "fs"},
        vertexLayout = {}, colorTargets = {{format = canvas.format}},
        cullMode = "none",
    })
    local bytes = self.staging
    buffer.writef32(bytes, 4, settings.ink)
    buffer.writef32(bytes, 8, settings.mist)
    buffer.writef32(bytes, 12, 1080)
    buffer.writef32(bytes, 16, settings.sunX)
    buffer.writef32(bytes, 20, settings.sunY)
    buffer.writef32(bytes, 24, settings.boatX)
    buffer.writef32(bytes, 28, settings.boatY)
    local uniforms = GPUBuffer.new({size = 32, usage = 'uniform', data = bytes})
    self.group = GPUBindGroup.new({
        layout = pipeline:getBindGroupLayout(0),
        ubos = {{slot = 0, buffer = uniforms}},
    })
    self.canvas, self.pipeline, self.uniforms = canvas, pipeline, uniforms
    return true
end

local function advance(self: River, seconds: number): boolean
    self.elapsed = (self.elapsed + seconds * settings.speed) % settings.duration
    return true
end

local function draw(self: River, renderer: Renderer)
    local canvas, pipeline, uniforms, group = self.canvas, self.pipeline, self.uniforms, self.group
    if not canvas or not pipeline or not uniforms or not group then return end
    buffer.writef32(self.staging, 0, self.elapsed * 2 * math.pi / settings.duration)
    uniforms:write(self.staging)
    local pass = canvas:beginRenderPass({
        color = {{loadOp = 'clear', storeOp = 'store', clearColor = {0.973, 0.948, 0.882, 1}}},
    })
    pass:setPipeline(pipeline)
    pass:setBindGroup(0, group)
    pass:draw(3)
    pass:finish()
    renderer:drawImage(canvas.image, ImageSampler('clamp', 'clamp', 'bilinear'), 'srcOver', 1)
end

return function(): Layout<River>
    return {
        elapsed = 0, staging = buffer.create(32),
        canvas = nil, pipeline = nil, uniforms = nil, group = nil,
        init = init, advance = advance, draw = draw,
    }
end
