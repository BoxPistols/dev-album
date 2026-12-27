# SPDX-License-Identifier: GPL-3.0-or-later
"""GLBを読み、3つの姿勢と運転室の近くを撮る。大きさの目安に、身長1.7mの人形を置く。

  blender --background --python shoot.py -- crane.glb 出力先のフォルダ
"""
import os
import sys
from math import radians

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check import PARENTS, pose  # noqa: E402

VIEWS = {  # 名前: (旋回, 腕の角度, ロープの長さ, カメラの位置, 見る点, 焦点距離)
    "level": (0, 0, 6, (34, -22, 9), (0, -7, 5.5), 45),
    "raised": (0, 60, 18, (38, -26, 12), (0, -4, 10.5), 42),
    "turned": (135, 30, 8, (30, -34, 14), (4, 3, 8), 42),
    "cabin": (0, 0, 4, (10, -9, 9), (0.8, -0.5, 7.4), 50),
}


def paint(name, color):
    material = bpy.data.materials.new(name)
    if not material.node_tree:
        material.use_nodes = True
    material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*color, 1)
    return material


def main(path, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    scene = bpy.context.scene
    parts = {name: bpy.data.objects[name] for name in PARENTS}
    rest = {name: part.matrix_basis.decompose() for name, part in parts.items()}

    bpy.ops.mesh.primitive_plane_add(size=300)
    bpy.context.object.data.materials.append(paint("Ground", (0.2, 0.2, 0.19)))
    person = paint("Person", (0.9, 0.35, 0.05))
    # 1人は地面に、もう1人は運転室の横（高さ6.5m）に立たせる
    for x, y, z in ((4.2, -3, 0), (3.2, -2.6, 6.5)):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.2, depth=1.45, location=(x, y, z + 0.725))
        bpy.context.object.data.materials.append(person)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.13, location=(x, y, z + 1.57))
        bpy.context.object.data.materials.append(person)

    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    sun.data.energy, sun.data.angle = 3.5, 0.01
    sun.rotation_euler = (radians(48), 0, radians(65))
    scene.collection.objects.link(sun)
    scene.world = bpy.data.worlds.new("Sky")
    if not scene.world.node_tree:
        scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.45, 0.55, 0.7, 1)

    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.device, scene.cycles.samples, scene.cycles.seed = "CPU", 24, 1
    scene.render.resolution_x, scene.render.resolution_y = 720, 600
    for name, (turn, lift, length, place, target, lens) in VIEWS.items():
        pose(parts, rest, turn, lift, length)
        camera.location = place
        camera.rotation_euler = (Vector(target) - Vector(place)).to_track_quat("-Z", "Y").to_euler()
        camera.data.lens = lens
        scene.render.filepath = os.path.join(os.path.abspath(out), f"{name}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main(*sys.argv[sys.argv.index("--") + 1:][:2])
