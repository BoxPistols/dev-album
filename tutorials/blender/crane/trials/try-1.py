"""港のクレーンの模型を作り、crane.glbに書き出す（Blender 5.3・画面なし）。

形はすべて世界の座標（メートル）で書き、最後に部品の原点を引く。
部品は、閉じた形をいくつも重ねて作る。角や辺がぴったり重ならないよう、寸法を少しずつずらす。
"""
import os
from math import cos, pi, radians, sin

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "crane.glb")
SHARP = radians(35)  # これより折れた辺は、角として見せる

# 名前: (色, 粗さ, 金属らしさ)
MATERIALS = {
    "Paint": ((0.80, 0.23, 0.03), 0.45, 0.0),
    "White": ((0.78, 0.78, 0.74), 0.5, 0.0),
    "Steel": ((0.09, 0.10, 0.12), 0.5, 0.6),
    "Concrete": ((0.36, 0.36, 0.34), 0.9, 0.0),
    "Glass": ((0.03, 0.09, 0.13), 0.08, 0.0),
    "Cable": ((0.30, 0.30, 0.31), 0.35, 0.9),
}
PIVOT = Vector((0, -1.5, 8))  # 腕の根元の軸
TIP = Vector((0, -17.5, 8))   # 腕の先
ORIGINS = {
    "Crane": (0, 0, 0), "Base": (0, 0, 0), "Turntable": (0, 0, 6), "Cabin": (2.05, -1.9, 6.6),
    "Counterweight": (0, 3.1, 6.4), "Boom": PIVOT, "Tip": TIP, "Rope": TIP, "Hook": (0, -17.5, 4),
}
PARENTS = {
    "Crane": None, "Base": "Crane", "Turntable": "Crane", "Cabin": "Turntable", "Counterweight": "Turntable",
    "Boom": "Turntable", "Tip": "Boom", "Rope": "Tip", "Hook": "Tip",
}


class Part:
    """閉じた形を集めて、1つのメッシュにする。"""

    def __init__(self):
        self.mesh = bmesh.new()

    def add(self, rings, material, bevel=0.0):
        """同じ数の点を持つ輪を順につなぎ、両端をふさいで、閉じた形を1つ足す。"""
        piece = bmesh.new()
        rows = [[piece.verts.new(p) for p in ring] for ring in rings]
        count = len(rows[0])
        for a, b in zip(rows, rows[1:]):
            for i in range(count):
                j = (i + 1) % count
                piece.faces.new((a[i], a[j], b[j], b[i]))
        piece.faces.new(rows[0][::-1])
        piece.faces.new(rows[-1])
        if bevel:
            bmesh.ops.bevel(piece, geom=piece.edges[:], offset=bevel, segments=1, affect="EDGES")
        bmesh.ops.recalc_face_normals(piece, faces=piece.faces[:])
        if piece.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(piece, faces=piece.faces[:])
        slot = list(MATERIALS).index(material)
        copies = {v: self.mesh.verts.new(v.co) for v in piece.verts}
        for face in piece.faces:
            copy = self.mesh.faces.new([copies[v] for v in face.verts])
            copy.material_index, copy.smooth = slot, True
        piece.free()

    def box(self, low, high, material, bevel=0.02):
        (x0, y0, z0), (x1, y1, z1) = low, high
        self.add([[(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)] for z in (z0, z1)], material, bevel)

    def plate(self, outline, x0, x1, material, bevel=0.015):
        """YZ平面の輪郭を、X方向に厚くする。"""
        self.add([[(x, y, z) for y, z in outline] for x in (x0, x1)], material, bevel)

    def tube(self, path, radius, material, sides=8, side=(1, 0, 0), spin=0.0):
        """道すじに沿った管。radiusは数か、点ごとのリスト。"""
        path = [Vector(p) for p in path]
        radii = radius if isinstance(radius, (list, tuple)) else [radius] * len(path)
        rings = []
        for i, (p, r) in enumerate(zip(path, radii)):
            way = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            u = Vector(side)
            if abs(u.dot(way)) > 0.95:
                u = Vector((0, 0, 1))
            u = (u - way * u.dot(way)).normalized()
            v = way.cross(u)
            angles = [2 * pi * k / sides + spin for k in range(sides)]
            rings.append([p + (u * cos(a) + v * sin(a)) * r for a in angles])
        self.add(rings, material)

    def beam(self, start, end, half, material, side=(1, 0, 0)):
        """四角い断面の棒。"""
        self.tube([start, end], half * 2 ** 0.5, material, 4, side, pi / 4)

    def finish(self, name):
        mesh = bpy.data.meshes.new(name)
        origin = Vector(ORIGINS[name])
        for v in self.mesh.verts:
            v.co -= origin
        self.mesh.normal_update()
        for edge in self.mesh.edges:
            edge.smooth = edge.calc_face_angle(0) < SHARP
        # 使う材質だけを割り当てる
        used = sorted({f.material_index for f in self.mesh.faces})
        for face in self.mesh.faces:
            face.material_index = used.index(face.material_index)
        self.mesh.to_mesh(mesh)
        self.mesh.free()
        for index in used:
            mesh.materials.append(bpy.data.materials[list(MATERIALS)[index]])
        return mesh


def rail(part, points, z, height, material="White"):
    """手すり。角ごとに柱を立て、横棒を2本通す。"""
    for n, (a, b) in enumerate(zip(points, points[1:])):
        for k, level in enumerate((0.55, 1.0)):
            lift = z + height * level + 0.004 * (n % 2)
            part.tube([(*a, lift), (*b, lift)], 0.022 + 0.002 * k, material, 6)
        steps = max(1, round((Vector(b) - Vector(a)).length / 1.0))
        for i in range(steps):
            x, y = Vector(a).lerp(Vector(b), i / steps)
            part.tube([(x, y, z - 0.03), (x, y, z + height + 0.01)], 0.026, material, 6)
    x, y = points[-1]
    if points[-1] != points[0]:
        part.tube([(x, y, z - 0.03), (x, y, z + height + 0.01)], 0.026, material, 6)


def ladder(part, x, y, low, high):
    for s in (-1, 1):
        part.tube([(x + s * 0.23, y, low), (x + s * 0.23, y, high)], 0.028, "White", 6)
    steps = int((high - low) / 0.3)
    for i in range(1, steps):
        part.tube([(x - 0.24, y, low + i * 0.3), (x + 0.24, y, low + i * 0.3)], 0.017, "White", 6)


def build_base():
    part = Part()
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * 2.45, sy * 2.4
            for dy in (-0.28, 0.28):  # 走行用の車輪
                part.tube([(x - 0.11, y + dy, 0.24), (x + 0.11, y + dy, 0.24)], 0.24, "Steel", 16, (0, 0, 1))
                part.tube([(x - 0.27, y + dy, 0.24), (x + 0.27, y + dy, 0.24)], 0.07, "Cable", 8, (0, 0, 1))
            for dx in (-0.2, 0.2):
                part.box((x + dx - 0.045, y - 0.56, 0.12), (x + dx + 0.045, y + 0.56, 0.52), "Steel")
            part.box((x - 0.29, y - 0.45, 0.47), (x + 0.29, y + 0.45, 0.78), "Paint", 0.03)
            part.beam((x, y, 0.7), (sx * 1.35, sy * 1.35, 4.5), 0.2, "Paint")
        # 足もとの桁と、横の筋かい
        part.box((sx * 2.36 - 0.16, -2.3, 0.86), (sx * 2.36 + 0.16, 2.3, 1.2), "Paint", 0.03)
        for sy in (-1, 1):
            part.tube([(sx * 2.33, 0.12 * sy, 1.1), (sx * 1.6, sy * 1.6, 3.55)], 0.085, "Paint", 8)
    for sy in (-1, 1):
        part.box((-1.75, sy * 1.68 - 0.12, 3.2), (1.75, sy * 1.68 + 0.12, 3.5), "Paint", 0.03)
    for sx in (-1, 1):
        part.box((sx * 1.69 - 0.11, -1.7, 3.23), (sx * 1.69 + 0.11, 1.7, 3.47), "Paint", 0.03)
    # 作業床・柱・旋回の輪
    part.box((-1.62, -1.62, 4.3), (1.62, 1.62, 4.62), "Paint", 0.03)
    part.box((-2.0, -2.0, 4.6), (2.0, 2.0, 4.7), "Steel", 0.015)
    rail(part, [(0.35, -1.94), (1.94, -1.94), (1.94, 1.94), (-1.94, 1.94), (-1.94, -1.94), (-0.35, -1.94)], 4.7, 0.95)
    part.tube([(0, 0, 4.65), (0, 0, 5.1), (0, 0, 5.88)], [1.25, 1.08, 1.08], "Paint", 32)
    part.tube([(0, 0, 5.72), (0, 0, 6.0)], 1.34, "Steel", 40)
    for i in range(12):  # 輪を支える三角のリブ
        a = 2 * pi * (i + 0.5) / 12
        out, wide = Vector((cos(a), sin(a), 0)), Vector((-sin(a), cos(a), 0)) * 0.03
        outline = [(1.0, 5.2), (1.09, 5.2), (1.29, 5.74), (1.0, 5.74)]
        part.add([[out * r + wide * s + Vector((0, 0, z)) for r, z in outline] for s in (-1, 1)], "Paint")
    ladder(part, 0, -2.06, 0.35, 5.6)
    for z in (3.35, 4.65):
        for s in (-1, 1):
            part.box((s * 0.23 - 0.02, -2.07, z - 0.03), (s * 0.23 + 0.02, -1.75, z + 0.03), "White", 0)
    # 電気の箱
    part.box((1.2, 1.25, 4.68), (1.8, 1.72, 5.5), "White")
    return part.finish("Base")


def build_turntable():
    part = Part()
    part.tube([(0, 0, 5.95), (0, 0, 6.42)], 1.22, "Steel", 40)
    part.box((-1.3, -2.25, 6.36), (1.3, 3.0, 6.7), "Paint", 0.04)
    part.box((-1.42, -2.32, 6.66), (1.42, 2.15, 6.74), "Steel", 0.012)
    # 腕の根元をはさむ板と、軸
    y, z = PIVOT.y, PIVOT.z
    arc = [(y + 0.42 * cos(radians(a)), z + 0.42 * sin(radians(a))) for a in range(-10, 191, 20)]
    for s in (-1, 1):
        part.plate([(y - 0.72, 6.7), (y + 1.35, 6.7)] + arc, s * 0.68 - 0.07, s * 0.68 + 0.07, "Paint")
        part.box((s * 0.86 - 0.14, y - 0.05, 6.71), (s * 0.86 + 0.14, y + 0.05, 7.5), "Paint", 0.015)
        part.tube([(s * 0.6, y, z), (s * 0.82, y, z)], 0.27, "Steel", 20, (0, 0, 1))
    part.tube([(-0.9, y, z), (0.9, y, z)], 0.15, "Cable", 16, (0, 0, 1))
    # 機械室
    part.box((-1.12, 0.25, 6.72), (1.12, 2.25, 8.3), "White", 0.04)
    part.box((-1.2, 0.17, 8.27), (1.2, 2.2, 8.4), "Paint", 0.03)
    for s in (-1, 1):
        for i in range(6):  # 換気の羽根
            part.box((s * 1.13 - 0.03, 0.55, 7.2 + i * 0.13), (s * 1.13 + 0.03, 1.35, 7.27 + i * 0.13), "Steel", 0)
        part.box((s * 1.12 - 0.025, 1.52, 6.85), (s * 1.12 + 0.025, 2.08, 8.05), "Paint", 0.01)
    part.tube([(-0.7, 1.75, 8.35), (-0.7, 1.75, 8.95)], 0.09, "Steel", 12)
    part.tube([(-0.7, 1.75, 8.9), (-0.7, 1.75, 9.02)], 0.14, "Steel", 12)
    part.box((0.1, 0.8, 8.38), (0.85, 1.6, 8.62), "Steel")
    # 運転室を載せる腕木と、反対側の通路
    for y0 in (-2.2, -1.3):
        part.box((1.1, y0, 6.42), (2.68, y0 + 0.16, 6.63), "Paint")
    part.box((-2.1, -2.2, 6.6), (-1.25, 2.1, 6.69), "Steel", 0.012)
    for y0 in (-1.9, 0.0, 1.8):
        part.box((-2.0, y0, 6.45), (-1.2, y0 + 0.12, 6.62), "Paint")
    rail(part, [(-1.38, -2.14), (-2.04, -2.14), (-2.04, 2.04), (-1.38, 2.04)], 6.69, 1.0)
    return part.finish("Turntable")


def build_cabin():
    part = Part()
    x0, x1, y0, y1 = 1.4, 2.7, -3.0, -0.8
    part.box((x0, y0, 6.61), (x1, y1, 7.25), "White", 0.05)
    part.box((x0 + 0.06, y0 + 0.06, 7.15), (x1 - 0.06, y1 - 0.06, 8.55), "Glass", 0.03)
    part.box((x0 - 0.06, y0 - 0.16, 8.45), (x1 + 0.06, y1 + 0.05, 8.62), "Paint", 0.04)
    for x in (x0 + 0.06, x1 - 0.06):  # 窓の柱
        for y in (y0 + 0.06, y0 + 0.95, y1 - 0.07):
            part.box((x - 0.05, y - 0.05, 7.1), (x + 0.05, y + 0.05, 8.5), "White", 0.012)
    part.box((x0 + 0.02, y1 - 0.5, 7.12), (x1 - 0.02, y1 - 0.015, 8.49), "White", 0.02)
    part.box((x0 + 0.03, y0 + 0.02, 7.78), (x1 - 0.03, y0 + 0.1, 7.84), "White", 0.008)
    part.box((x1 - 0.03, y1 - 1.1, 7.0), (x1 + 0.05, y1 - 0.95, 7.05), "Steel", 0.01)  # 取っ手
    for x in (x0 + 0.25, x1 - 0.25):  # 前を照らす灯り
        part.box((x - 0.12, y0 - 0.27, 8.5), (x + 0.12, y0 - 0.1, 8.68), "Steel")
        part.box((x - 0.09, y0 - 0.285, 8.525), (x + 0.09, y0 - 0.2, 8.655), "White", 0.01)
    return part.finish("Cabin")


def build_counterweight():
    part = Part()
    part.box((-1.5, 2.42, 6.4), (1.5, 3.95, 6.62), "Steel", 0.03)
    for i in range(4):  # 積み重ねたおもり
        z = 6.6 + i * 0.42
        part.box((-1.44, 2.48, z), (1.44, 3.88 - 0.004 * i, z + 0.4), "Concrete", 0.045)
    part.box((-1.3, 2.6, 6.55), (1.3, 3.75, 8.2), "Steel", 0)
    for s in (-1, 1):  # おもりを締める帯と、つり金具
        part.box((s * 0.85 - 0.09, 2.44, 6.5), (s * 0.85 + 0.09, 3.93, 8.33), "Paint", 0.02)
        arch = [(s * 0.85, 3.18 + 0.16 * cos(radians(a)), 8.31 + 0.2 * sin(radians(a))) for a in range(0, 181, 20)]
        part.tube(arch, 0.035, "Steel", 8)
    return part.finish("Counterweight")


def build_boom():
    part = Part()

    def at(d, x, z):
        """根元の軸から先へd、横へx、上へzの点。"""
        return Vector((x, PIVOT.y - d, PIVOT.z + z))

    knots = [(1.3, 0.40, 0.36), (4.2, 0.50, 0.58), (15.25, 0.21, 0.20)]  # (先への距離, 幅の半分, 高さの半分)

    def section(d):
        for (d0, w0, h0), (d1, w1, h1) in zip(knots, knots[1:]):
            if d <= d1:
                t = (d - d0) / (d1 - d0)
                return w0 + (w1 - w0) * t, h0 + (h1 - h0) * t
        return knots[-1][1:]

    # 根元の筒と、箱形の部分
    part.tube([at(0, -0.54, 0), at(0, 0.54, 0)], 0.36, "Paint", 24, (0, 0, 1))
    part.tube([at(0, -0.57, 0), at(0, 0.57, 0)], 0.24, "Steel", 20, (0, 0, 1))
    part.add([[at(d, -w, -h), at(d, w, -h), at(d, w, h), at(d, -w, h)] for d, w, h in
              ((-0.42, 0.40, 0.22), (0.3, 0.46, 0.33), (1.55, 0.47, 0.435))], "Paint", 0.02)
    # 4本の主材
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for sx, sz in corners:
        part.tube([at(d, sx * w, sz * h) for d, w, h in knots], [0.07, 0.07, 0.05], "Paint", 8)
    # 斜めの材と、節の枠
    nodes = [1.75]
    while nodes[-1] < 14.9:
        nodes.append(nodes[-1] + max(0.72, section(nodes[-1])[1] * 2.05))
    nodes = [1.75 + (n - 1.75) * (15.0 - 1.75) / (nodes[-1] - 1.75) for n in nodes]
    for i, d in enumerate(nodes):
        w, h = section(d)
        for k in range(4):
            (ax, az), (bx, bz) = corners[k], corners[(k + 1) % 4]
            part.tube([at(d, ax * w, az * h), at(d, bx * w, bz * h)], 0.026, "Paint", 6, (0, 1, 0))
            if i + 1 < len(nodes):
                if (i + k) % 2:
                    (ax, az), (bx, bz) = (bx, bz), (ax, az)
                e = nodes[i + 1] - 0.07
                (w0, h0), (w1, h1) = section(d + 0.07), section(e)
                part.tube([at(d + 0.07, ax * w0, az * h0), at(e, bx * w1, bz * h1)], 0.03, "Paint", 6, (0, 1, 0.3))
    # 先の板と滑車。ロープは滑車から下りる
    head = [(15.0, -0.27), (15.0, 0.27), (15.9, 0.27), (16.3, 0.14), (16.34, -0.1), (16.1, -0.26)]
    for s in (-1, 1):
        part.plate([(PIVOT.y - d, PIVOT.z + z) for d, z in head], s * 0.2 - 0.035, s * 0.2 + 0.035, "Paint", 0.01)
    part.box(at(15.32, -0.19, -0.2), at(14.98, 0.19, 0.2), "Paint", 0.02)
    part.tube([at(16, -0.28, 0), at(16, 0.28, 0)], 0.07, "Cable", 12, (0, 0, 1))
    groove = [(-0.09, 0.31), (-0.055, 0.31), (-0.02, 0.24), (0.02, 0.24), (0.055, 0.31), (0.09, 0.31)]
    part.tube([at(16, x, 0) for x, _ in groove], [r for _, r in groove], "Steel", 24, (0, 0, 1))
    # 先の目印の灯り
    part.tube([at(15.6, 0.2, 0.24), at(15.6, 0.2, 0.45)], 0.022, "Steel", 8)
    part.tube([at(15.6, 0.2, 0.43), at(15.6, 0.2, 0.5), at(15.6, 0.2, 0.55)], [0.055, 0.055, 0.025], "White", 12)
    return part.finish("Boom")


def build_rope():
    part = Part()
    part.tube([TIP, TIP - Vector((0, 0, 4))], 0.045, "Cable", 10)
    return part.finish("Rope")


def build_hook():
    part = Part()
    o = Vector(ORIGINS["Hook"])

    def at(x, y, z):
        return o + Vector((x, y, z))

    part.tube([at(0, 0, 0.2), at(0, 0, 0.02)], [0.07, 0.11], "Steel", 12)  # ロープの留め具
    outline = [(-0.13, 0.08), (0.13, 0.08), (0.25, -0.06), (0.25, -0.3), (0.13, -0.42), (-0.13, -0.42), (-0.25, -0.3), (-0.25, -0.06)]
    part.plate([(o.y + y, o.z + z) for y, z in outline], -0.14, 0.14, "Paint", 0.02)
    for s in (-1, 1):
        part.plate([(o.y + y * 0.72, o.z - 0.17 + (z + 0.17) * 0.72) for y, z in outline], s * 0.155 - 0.03, s * 0.155 + 0.03, "Steel", 0.01)
    part.tube([at(-0.23, 0, -0.17), at(0.23, 0, -0.17)], 0.06, "Cable", 12, (0, 0, 1))
    part.tube([at(0, 0, -0.38), at(0, 0, -0.49)], 0.1, "Steel", 16)
    # つりかぎ。上から後ろへ回り、前で口を開ける
    path = [at(0, 0, -0.45), at(0, 0, -0.54)]
    radii = [0.055, 0.055]
    for a in range(105, 376, 18):
        t = (a - 105) / 270
        path.append(at(0, 0.23 * cos(radians(a)), -0.84 + 0.23 * sin(radians(a))))
        radii.append(0.055 + 0.025 * sin(pi * min(1, t * 1.15)) - 0.02 * t)
    path.append(at(0, 0.27, -0.71))
    radii.append(0.018)
    part.tube(path, radii, "Steel", 10)
    return part.finish("Hook")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, (color, rough, metal) in MATERIALS.items():
        material = bpy.data.materials.new(name)
        if material.node_tree is None:
            material.use_nodes = True
        shader = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        shader.inputs["Base Color"].default_value = (*color, 1)
        shader.inputs["Roughness"].default_value = rough
        shader.inputs["Metallic"].default_value = metal
        material.use_backface_culling = True  # GLBで片面表示になる

    meshes = {"Base": build_base(), "Turntable": build_turntable(), "Cabin": build_cabin(),
              "Counterweight": build_counterweight(), "Boom": build_boom(), "Rope": build_rope(), "Hook": build_hook()}
    objects = {}
    for name, parent in PARENTS.items():  # 親が先に並んでいる
        item = objects[name] = bpy.data.objects.new(name, meshes.get(name))
        bpy.context.scene.collection.objects.link(item)
        item.location = Vector(ORIGINS[name]) - Vector(ORIGINS[parent] if parent else (0, 0, 0))
        item.parent = objects.get(parent)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_animations=False, export_yup=True)


if __name__ == "__main__":
    main()
