# SPDX-License-Identifier: GPL-3.0-or-later
"""GLBを読み、正面・横・斜め上・見上げの4枚を撮る。大きさの目安に、身長1.7mの人形を横に置く。

  blender --background --python shoot.py -- lighthouse.glb 出力先のフォルダ
"""
import math
import os
import sys

import bpy
from mathutils import Vector

VIEWS = {  # 名前: (カメラの位置, 見る点, 焦点距離)
    "front": ((0, -30, 6), (0, 0, 6), 70),
    "side": ((30, 0, 6), (0, 0, 6), 70),
    "above": ((14, -17, 19), (0, 0, 6), 55),
    "below": ((4.5, -9, 1.6), (0, 0, 6.5), 24),
}


def paint(name, color, rough=0.9):
    material = bpy.data.materials.new(name)
    if not material.node_tree:
        material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = rough
    return material


def main(path, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    scene = bpy.context.scene

    bpy.ops.mesh.primitive_plane_add(size=300)
    bpy.context.object.data.materials.append(paint("Ground", (0.16, 0.2, 0.12)))
    person = paint("Person", (0.9, 0.35, 0.05))
    bpy.ops.mesh.primitive_cylinder_add(radius=0.2, depth=1.45, location=(2.7, -3.6, 0.725))
    bpy.context.object.data.materials.append(person)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.13, location=(2.7, -3.6, 1.57))
    bpy.context.object.data.materials.append(person)

    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy, sun.data.angle = 3.5, 0.01
    sun.rotation_euler = (math.radians(52), 0, math.radians(38))
    scene.collection.objects.link(sun)
    scene.world = bpy.data.worlds.new("Sky")
    if not scene.world.node_tree:
        scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.45, 0.55, 0.7, 1)

    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.device, scene.cycles.samples, scene.cycles.seed = "CPU", 32, 1
    scene.render.resolution_x, scene.render.resolution_y = 600, 800
    for name, (place, target, lens) in VIEWS.items():
        camera.location = place
        camera.rotation_euler = (Vector(target) - Vector(place)).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = os.path.join(os.path.abspath(out), f"{name}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main(*sys.argv[sys.argv.index("--") + 1:][:2])
