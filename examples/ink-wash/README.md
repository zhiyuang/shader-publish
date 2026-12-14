# Ink Wash · A River in Mist

The reference is an opaque, single-pass landscape. The original ink.glsl expects a WebGL 2 wrapper supplying uResolution in pixels, uTime in seconds, uControl for density and outColor for RGBA. The lower-left corner is (0,0). Start with a square canvas. The original maps UV independently on each axis, so the sun becomes elliptical on wide frames.

| Host | Open or import | Editing |
| --- | --- | --- |
| Figma | Use figma/main.ts as the source of an animated shader fill with isAnimated true and usesMouse false. Check the current Figma scaffold when importing. | Seven sliders. Edit figma/ink.wgsl and sliders.json together and regenerate for source changes. |
| Framer | Paste framer/InkWash.tsx into a new Code Component and insert it on the canvas. Requires WebGL 2. | Ink density, Speed and Offset (s). Static canvas uses the offset. Preview for playback. |
| Rive | In rive/ run `rive .` with GPU Canvas support. | Edit settings at the top of main.luau. The 1080 square scene uses a 24-second loop with circular mist and ripple paths and adjusted boat timing. Mist controls travel distance. |
| Blender | Open blender/InkWash.blend from the built package. Use Cycles CPU with OSL and render through the camera. | Select Ink Wash and change Script inputs in the Shader Editor. The embedded OSL is editable. Frames 1–300 at 30 fps. |
| After Effects | Open ae/InkWash.aep from the built package with DynamicFx installed. To recreate it in a JavaScript-expression project use File → Scripts → Run Script File and choose ae/Test-InkWash.jsx beside the text file. | Edit DynamicFx controls. The comp runs 10 seconds at 30 fps. Wide output preserves circular proportions and extends the scene horizontally. |

All controls are numeric. Density defaults to 1 (0.35–1.6), speed and mist speed to 1 (0–4). Sun X/Y default to 0.733/0.755 and boat X/Y to 0.572/0.183. Positions use 0–1 except boat Y (0.06–0.26). Framer offset defaults to 0 (0–120 seconds). These are suggested ranges where the host allows unrestricted entry.
