# Host recipes

Both generators use Node 18+ and create a new output file. Choose a fresh path for revisions and compare before replacing any local edits.

## Framer

For opaque procedural fragments run the following from the skill directory with absolute input and output paths.

    node scripts/framer.mjs input.glsl Output.tsx "Ink density" 0.35 1.6 1

Supply a GLSL ES 3 body with void main(), writing outColor. The wrapper declares uResolution (vec2 pixels), uTime (float seconds) and uControl (float). Strip duplicate declarations and version lines. For Shadertoy map iResolution.xy and iTime, and call mainImage(outColor, gl_FragCoord.xy) in main. Add explicit texture loading and sampler bindings for image effects or extend props and uniforms for more controls. Paste the TSX into a new Framer code file. Test canvas resize, static preview and playback.

## Figma

A procedural generator is a fill. For a single full-screen triangle with no textures run

    node scripts/figma.mjs input.wgsl sliders.json main.ts

Supply a complete WGSL module with vs_main using vertex_index and fs_main returning straight RGBA at location 0. The wrapper prepends the derivative diagnostic. Use group 0 binding 0 with the following packed layout. Width and height are pixels. Flip the fragment Y once for lower-left coordinates. Divide pixel coordinates by scale for point-sized textures.

    struct Params {
        resolution: vec2f, seconds: f32, scale: f32,
        density: f32, pad0: f32, pad1: f32, pad2: f32,
    }
    @group(0) @binding(0) var<uniform> params: Params;

Pass one JSON array of numeric controls in the exact order of the scalar fields after scale. Exclude padding. The wrapper rounds buffer size up to 16 bytes and zero-fills trailing slots. Example for the struct above

    [{"name":"density","min":0.35,"max":1.6,"step":0.01,"defaultValue":1}]

The wrapper reads frame.time in milliseconds and provides seconds. For an authorized Figma upload use the Figma shader workflow, reconcile main.ts with the current fill scaffold, set isAnimated true and usesMouse false, and validate the preview. For a static fill remove the clock read and set isAnimated false. For layer sampling author an effect using the host scaffold, bind frame.input each render and preserve premultiplied alpha. Report local WebGPU tests separately from Figma builds.

## Rive

Create rive.yaml, scene.rml, main.luau and a named WGSL module. Match context:shader to the module stem, artboard size to GPUCanvas, and buffer.writef32 offsets to the WGSL uniform layout. Advance seconds in advance and update the buffer before draw. Use view model bindings for designer controls where available. Distinguish Luau settings from UI controls. Run rive . --verify inside the project. Check GPU Canvas playback separately. Omit remote project IDs.

## Blender

Generate a bpy setup script with a UV plane, orthographic camera and an emission material. Use editable node groups when practical or Cycles CPU with an embedded OSL Script node. Feed time via (frame - start) * fps_base / fps. Check scene view transform against reference colors. Run Blender in background with factory startup and --python-exit-code 1 before --python. Save to a fresh .blend path and render a test frame. Document backend limitations.

## After Effects

For DynamicFX, author a GLSL 450 pass with parameter annotations matching the uniform block and wrap the graph as a JavaScript template literal expression. Escape backticks and interpolation. Include a JSX loader that checks the plugin and expression engine before creating a comp in an undo group. Assign the expression to Source (use expression) and check expressionError. Run via File > Scripts > Run Script File. Check a rendered frame for GPU errors and save a separate AEP only if AE is available.
