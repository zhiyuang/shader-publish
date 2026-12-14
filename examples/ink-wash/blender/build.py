"""blender -b --factory-startup --python-exit-code 1 --python build.py -- InkWash.blend"""
from pathlib import Path
import sys

import bpy



def drive(owner, prop, expression, index=-1, **paths):
    driver = owner.driver_add(prop, index).driver
    for name, path in paths.items():
        variable = driver.variables.new()
        variable.name = name
        target = variable.targets[0]
        target.id_type = "SCENE"
        target.id = bpy.context.scene
        target.data_path = path
    driver.expression = expression


def build(output):
    if output.exists() or output.suffix != ".blend":
        raise ValueError("Pass a new .blend path after --")
    if not bpy.app.background or not bpy.app.build_options.cycles_osl:
        raise RuntimeError("Run in background with a Cycles OSL build")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.shading_system = True
    scene.cycles.samples = 1
    scene.cycles.use_denoising = False
    scene.cycles.pixel_filter_type = "BOX"
    scene.view_settings.view_transform = "Standard"
    scene.render.dither_intensity = 0
    scene.render.resolution_x = scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.fps = 30
    scene.frame_end = 300

    bpy.ops.object.camera_add(location=(0, 0, 3))
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.sensor_fit = "HORIZONTAL"
    camera.data.ortho_scale = 2
    bpy.ops.mesh.primitive_plane_add(size=2)
    plane = bpy.context.object
    plane.name = "Ink Wash"
    drive(plane, "scale", "h / w", 1, h="render.resolution_y", w="render.resolution_x")

    material = bpy.data.materials.new("Ink Wash")
    plane.data.materials.append(material)
    if bpy.app.version < (5, 0, 0):
        material.use_nodes = True
    tree = material.node_tree
    tree.nodes.clear()

    def create(kind, x):
        node = tree.nodes.new("ShaderNode" + kind)
        node.location = (x, 180)
        return node

    uv = create("TexCoord", -600)
    script = create("Script", -360)
    script.width = 270
    script.mode = "INTERNAL"
    source = Path(__file__).with_name("InkWash.osl")
    text = bpy.data.texts.new(source.name)
    text.write(source.read_text(encoding="utf-8"))
    script.script = text
    emission = create("Emission", 0)
    surface = create("OutputMaterial", 250)
    tree.links.new(uv.outputs["UV"], script.inputs["UV"])
    tree.links.new(script.outputs["Result"], emission.inputs["Color"])
    tree.links.new(emission.outputs[0], surface.inputs["Surface"])
    drive(script.inputs["Seconds"], "default_value", "(frame - start) * base / fps",
          start="frame_start", base="render.fps_base", fps="render.fps")
    for name, axis in (("Width", "x"), ("Height", "y")):
        drive(script.inputs[name], "default_value", "floor(size * pct / 100)",
              size="render.resolution_" + axis, pct="render.resolution_percentage")
    tree.nodes.active = script
    scene.frame_set(scene.frame_start)
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(output))


build(Path(sys.argv[sys.argv.index("--") + 1]).resolve())
