"""灯台の模型を作り、同じフォルダのlighthouse.glbへ書き出す。単位はメートル、扉はマイナスYを向く。"""
import math
import os

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lighthouse.glb")
SEGMENTS = 48
TOWER_Z0, TOWER_Z1, TOWER_R0, TOWER_R1 = 0.45, 8.4, 2.4, 1.5

# 名前: (色, 粗さ, 金属らしさ)
MATERIALS = {
    "White": ((0.85, 0.83, 0.78), 0.7, 0.0),
    "Red": ((0.55, 0.04, 0.03), 0.55, 0.0),
    "Stone": ((0.32, 0.31, 0.29), 0.9, 0.0),
    "Iron": ((0.06, 0.07, 0.08), 0.45, 0.8),
    "Glass": ((0.95, 0.68, 0.22), 0.12, 0.0),
    "Wood": ((0.20, 0.09, 0.035), 0.75, 0.0),
}
INDEX = {name: i for i, name in enumerate(MATERIALS)}


def tower_radius(z):
    t = (z - TOWER_Z0) / (TOWER_Z1 - TOWER_Z0)
    return TOWER_R0 + (TOWER_R1 - TOWER_R0) * t


def face(bm, verts, material):
    bm.faces.new(verts).material_index = INDEX[material]


def lathe(bm, profile, material, closed=False, segments=SEGMENTS, center=(0, 0)):
    """(半径, 高さ)の並びをZ軸で回す。materialは名前か、段ごとの名前の並び。半径0は1点にまとめる。"""
    rows = []
    for r, z in profile:
        count = 1 if r == 0 else segments
        rows.append([bm.verts.new((center[0] + r * math.cos(2 * math.pi * i / segments),
                                   center[1] + r * math.sin(2 * math.pi * i / segments), z)) for i in range(count)])
    pairs = list(zip(rows, rows[1:] + rows[:1] if closed else rows[1:]))
    for k, (a, b) in enumerate(pairs):
        name = material if isinstance(material, str) else material[k]
        for i in range(segments):
            j = (i + 1) % segments
            quad = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            face(bm, list(dict.fromkeys(quad)), name)


def box(bm, low, high, material, turn=None):
    v = [bm.verts.new((x, y, z)) for z in (low[2], high[2]) for y in (low[1], high[1]) for x in (low[0], high[0])]
    for f in ((0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)):
        face(bm, [v[i] for i in f], material)
    if turn is not None:
        bmesh.ops.rotate(bm, verts=v, cent=(0, 0, 0), matrix=turn)


def arch(half, bottom, spring, steps=12):
    """下が四角で上が半円の輪郭。"""
    return [(-half, bottom), (half, bottom)] + [
        (half * math.cos(math.pi * i / steps), spring + half * math.sin(math.pi * i / steps)) for i in range(steps + 1)]


def on_wall(bm, outlines, front, back, material, turn):
    """輪郭を、塔の壁の傾きに沿わせて厚みを付ける。輪郭が2つなら、外と内のあいだの枠になる。"""
    loops = [[[bm.verts.new(turn @ Matrix.Translation((x, -(tower_radius(z) + d), z)).translation) for x, z in line]
              for d in (front, back)] for line in outlines]
    n = len(outlines[0])
    for f, b in loops:
        for i in range(n):
            j = (i + 1) % n
            face(bm, [f[i], f[j], b[j], b[i]], material)
    for side in (0, 1):
        if len(loops) == 1:
            face(bm, loops[0][side], material)
        else:
            outer, inner = loops[0][side], loops[1][side]
            for i in range(n):
                j = (i + 1) % n
                face(bm, [outer[i], outer[j], inner[j], inner[i]], material)


def rect(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def make_base(bm):
    lathe(bm, [(0, 0), (3.3, 0), (3.3, 0.18), (3.2, 0.24), (3.05, 0.24), (3.05, 0.44), (2.99, 0.5), (0, 0.5)], "Stone")
    box(bm, (-0.95, -3.95, 0), (0.95, -2.5, 0.16), "Stone")
    box(bm, (-0.8, -3.6, 0.02), (0.8, -2.55, 0.33), "Stone")


def make_tower(bm):
    cuts = [TOWER_Z0, 3.0, 4.8, 6.6, TOWER_Z1]
    lathe(bm, [(0, TOWER_Z0)] + [(tower_radius(z), z) for z in cuts] + [(0, TOWER_Z1)],
          ["White", "White", "Red", "White", "Red", "Red"])


def make_gallery(bm):
    lathe(bm, [(0, 8.1), (1.5, 8.1), (1.62, 8.16), (1.72, 8.32), (2.1, 8.4), (2.15, 8.44), (2.15, 8.56), (2.1, 8.6), (0, 8.6)], "Stone")


def make_railing(bm):
    radius = 1.98
    for z, r in ((8.9, 0.022), (9.2, 0.022), (9.55, 0.042)):
        lathe(bm, [(radius + r * math.cos(math.pi * (2 * i + 1) / 6), z + r * math.sin(math.pi * (2 * i + 1) / 6)) for i in range(6)], "Iron", closed=True)
    for i in range(16):
        a = 2 * math.pi * (i + 0.5) / 16
        lathe(bm, [(0, 8.57), (0.032, 8.57), (0.032, 9.56), (0, 9.56)], "Iron", segments=8,
              center=(radius * math.cos(a), radius * math.sin(a)))


def make_lantern(bm):
    lathe(bm, [(0, 8.57), (1.15, 8.57), (1.15, 9.05), (1.2, 9.08), (1.2, 9.15), (0, 9.15)], "White")
    lathe(bm, [(0, 9.12), (1.05, 9.12), (1.05, 10.48), (0, 10.48)], "Glass")
    lathe(bm, [(0, 10.38), (1.14, 10.38), (1.14, 10.52), (0, 10.52)], "Iron")
    lathe(bm, [(1.0, 9.74), (1.085, 9.74), (1.085, 9.8), (1.0, 9.8)], "Iron", closed=True)
    for i in range(8):
        box(bm, (-0.035, -1.11, 9.1), (0.035, -0.98, 10.42), "Iron", Matrix.Rotation(2 * math.pi * (i + 0.5) / 8, 3, "Z"))


def make_roof(bm):
    lathe(bm, [(0, 10.47), (1.38, 10.47), (1.42, 10.5), (1.42, 10.56), (0.95, 10.92), (0.5, 11.22), (0.16, 11.42), (0, 11.42)], "Red")
    ball = [(0.15 * math.sin(math.pi * i / 8), 11.5 - 0.15 * math.cos(math.pi * i / 8)) for i in range(1, 8)]
    lathe(bm, [(0, 11.35)] + ball + [(0, 11.65)], "Iron", segments=16)
    lathe(bm, [(0, 11.55), (0.035, 11.55), (0.03, 11.8), (0, 12.0)], "Iron", segments=8)


def make_door(bm):
    turn = Matrix.Identity(3)
    on_wall(bm, [arch(0.68, 0.47, 1.85), arch(0.52, 0.47, 1.85)], 0.12, -0.3, "Stone", turn)
    on_wall(bm, [arch(0.6, 0.48, 1.85)], 0.03, -0.27, "Wood", turn)
    for z in (0.85, 1.75):
        on_wall(bm, [rect(-0.5, 0.5, z, z + 0.09)], 0.055, -0.1, "Iron", turn)
    y, z = -(tower_radius(1.32) + 0.075), 1.32
    ball = [(0.05 * math.sin(math.pi * i / 6), z - 0.05 * math.cos(math.pi * i / 6)) for i in range(1, 6)]
    for x in (-0.12, 0.12):  # 両開きの扉の取っ手
        lathe(bm, [(0, z - 0.05)] + ball + [(0, z + 0.05)], "Iron", segments=12, center=(x, y))
    on_wall(bm, [rect(-0.018, 0.018, 0.49, 2.36)], 0.045, -0.12, "Iron", turn)


def make_window(bm, z, angle):
    turn = Matrix.Rotation(math.radians(angle), 3, "Z")
    on_wall(bm, [arch(0.36, z - 0.5, z + 0.2), arch(0.26, z - 0.4, z + 0.2)], 0.09, -0.25, "Stone", turn)
    on_wall(bm, [arch(0.31, z - 0.45, z + 0.2)], 0.02, -0.22, "Glass", turn)
    on_wall(bm, [rect(-0.022, 0.022, z - 0.43, z + 0.49)], 0.05, -0.1, "Iron", turn)
    on_wall(bm, [rect(-0.29, 0.29, z + 0.03, z + 0.07)], 0.045, -0.12, "Iron", turn)
    on_wall(bm, [rect(-0.44, 0.44, z - 0.58, z - 0.47)], 0.15, -0.28, "Stone", turn)


def add_part(name, make, root, materials):
    bm = bmesh.new()
    make(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    used = sorted({f.material_index for f in bm.faces})
    for f in bm.faces:
        f.material_index = used.index(f.material_index)
        f.smooth = True
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for i in used:
        mesh.materials.append(materials[i])
    mesh.set_sharp_from_angle(angle=math.radians(35))
    part = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(part)
    part.parent = root


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials = []
    for name, (color, roughness, metallic) in MATERIALS.items():
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        material.use_backface_culling = True
        shader = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        shader.inputs["Base Color"].default_value = (*color, 1)
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = metallic
        materials.append(material)
    root = bpy.data.objects.new("Lighthouse", None)
    bpy.context.scene.collection.objects.link(root)
    parts = {
        "Base": make_base, "Tower": make_tower, "Gallery": make_gallery, "Railing": make_railing,
        "Lantern": make_lantern, "Roof": make_roof, "Door": make_door,
        "Window_01": lambda bm: make_window(bm, 3.9, 0),
        "Window_02": lambda bm: make_window(bm, 5.7, 120),
        "Window_03": lambda bm: make_window(bm, 7.3, 240),
    }
    for name, make in parts.items():
        add_part(name, make, root, materials)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True, export_animations=False)


main()
