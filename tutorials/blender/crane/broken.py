# SPDX-License-Identifier: GPL-3.0-or-later
"""検査に合格したクレーンを読み、1か所ずつ壊した模型を書き出す。どれも、動かすまで誤りだと分からない。
crossedだけは壊さず、正しい形を不合格にしないかを確かめるために作る。

  blender --background --python broken.py -- crane.glb 出力先のフォルダ
"""
import os
import sys

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Matrix, Vector


def part(name):
    return bpy.data.objects[name]


def move_origin(name, offset):
    """形と子の位置を変えずに、原点だけをずらす。"""
    offset = Vector(offset)
    part(name).data.transform(Matrix.Translation(-offset))
    part(name).location += offset
    for child in part(name).children:
        child.location -= offset


def pivot():
    """腕の原点を、根元でなく真ん中にする。"""
    move_origin("Boom", (0, -8, 0))


def adopt(name, parent):
    """世界の位置を変えずに、親だけを替える。"""
    child, place = part(name), part(name).matrix_world.copy()
    child.parent = part(parent)
    child.matrix_parent_inverse = Matrix.Identity(4)
    child.matrix_basis = part(parent).matrix_world.inverted() @ place


def orphan():
    """腕を、回る台の子でなく、いちばん上の子にする。"""
    adopt("Boom", "Crane")


def add_box(target, low, high):
    """世界の座標で決めた箱を、部品の形に足す。"""
    mesh = bmesh.new()
    mesh.from_mesh(target.data)
    inverse = target.matrix_world.inverted()
    for vert in bmesh.ops.create_cube(mesh, size=1)["verts"]:
        vert.co = inverse @ ((low + high) / 2 + Vector(a * b for a, b in zip(vert.co, high - low)))
    mesh.to_mesh(target.data)
    mesh.free()


def visor():
    """運転室の屋根に、腕の真上まで伸びるひさしを付ける。"""
    cabin = part("Cabin")
    points = [cabin.matrix_world @ v.co for v in cabin.data.vertices]
    # 屋根の高さ。屋根に載った小さな物を避けるため、広くて上を向いた面の中で探す
    top = max(face.center.z for face in cabin.data.polygons if face.normal.z > 0.9 and face.area > 0.5) + cabin.matrix_world.translation.z
    right, front = max(p.x for p in points), min(p.y for p in points)
    low, high = Vector((-0.9, front - 0.5, top - 0.03)), Vector((right - 0.1, front + 0.9, top + 0.07))
    add_box(cabin, low, high)


def rope():
    """ロープの原点を、上の端でなく真ん中にする。"""
    move_origin("Rope", (0, 0, -2))


def stretch():
    """フックを、ロープの子にする。ロープを伸ばすと、フックまで伸びる。"""
    adopt("Hook", "Rope")


def spin():
    """回る台に、アニメーションを付ける。"""
    table = part("Turntable")
    table.rotation_mode = "XYZ"
    for frame, angle in ((25, 1.0), (1, 0.0)):
        table.rotation_euler.z = angle
        table.keyframe_insert("rotation_euler", frame=frame)


def crossed():
    """釣り合いおもりの上に、2本の棒を1cm空けて十字に置く。すき間は0.02mまでなので、つながっている。"""
    weight = part("Counterweight")
    points = [weight.matrix_world @ v.co for v in weight.data.vertices]
    top = max(p.z for p in points)
    x, y = (sum(pick(p[i] for p in points) for pick in (min, max)) / 2 for i in range(2))
    for wide, deep, low, high in ((0.8, 0.05, top - 0.05, top + 0.1), (0.05, 0.5, top + 0.11, top + 0.2)):
        add_box(weight, Vector((x - wide, y - deep, low)), Vector((x + wide, y + deep, high)))


def main(path, out):
    os.makedirs(out, exist_ok=True)
    for change in (pivot, orphan, visor, rope, stretch, spin, crossed):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=path)
        bpy.context.view_layer.update()
        change()
        bpy.context.view_layer.update()
        bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(out), f"{change.__name__}.glb"))


if __name__ == "__main__":
    main(*sys.argv[sys.argv.index("--") + 1:][:2])
