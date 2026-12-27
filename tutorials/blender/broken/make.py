# SPDX-License-Identifier: GPL-3.0-or-later
"""検査に合格した灯台を読み、1か所ずつ壊した模型を5つ書き出す。

  blender --background --python make.py -- lighthouse.glb 出力先のフォルダ
"""
import os
import sys

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Matrix

ROOT = "Lighthouse"


def edit(part, change):
    mesh = bmesh.new()
    mesh.from_mesh(part.data)
    change(mesh)
    mesh.to_mesh(part.data)
    mesh.free()


def flipped():
    """塔の面を、すべて裏返す。"""
    edit(bpy.data.objects["Tower"], lambda m: bmesh.ops.reverse_faces(m, faces=m.faces[:]))


def hole():
    """塔の、斜め手前の面を1枚抜く。"""
    def change(mesh):
        mesh.faces.ensure_lookup_table()
        side = [f for f in mesh.faces if abs(f.normal.z) < 0.5]
        face = max(side, key=lambda f: (f.normal.x - f.normal.y) * f.calc_area())
        bmesh.ops.delete(mesh, geom=[face], context="FACES_ONLY")
    edit(bpy.data.objects["Tower"], change)


def scale():
    """見た目を変えずに、塔の拡大率だけを2にする。"""
    tower = bpy.data.objects["Tower"]
    tower.data.transform(Matrix.Scale(0.5, 4))
    tower.scale = (2, 2, 2)


def origin():
    """原点を、塔の中ほどにする。"""
    for part in bpy.data.objects[ROOT].children:
        part.location.z -= 6


def heavy():
    """塔の面を、三角形の上限を超えるまで分ける。"""
    def change(mesh):
        while sum(len(f.verts) - 2 for f in mesh.faces) <= 9000:
            bmesh.ops.triangulate(mesh, faces=mesh.faces[:])
            bmesh.ops.subdivide_edges(mesh, edges=mesh.edges[:], cuts=1, use_grid_fill=True)
    edit(bpy.data.objects["Tower"], change)


def main(path, out):
    os.makedirs(out, exist_ok=True)
    for change in (flipped, hole, scale, origin, heavy):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=path)
        for part in bpy.data.objects:
            if part.type == "MESH":  # 書き出しで分かれた頂点を戻す
                edit(part, lambda m: bmesh.ops.remove_doubles(m, verts=m.verts[:], dist=1e-4))
        change()
        bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(out), f"{change.__name__}.glb"))


if __name__ == "__main__":
    main(*sys.argv[sys.argv.index("--") + 1:][:2])
