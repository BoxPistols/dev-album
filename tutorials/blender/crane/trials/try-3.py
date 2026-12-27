"""港のクレーンの模型を作り、同じフォルダにcrane.glbとして書き出す。形はすべて世界の座標（メートル）で書く。"""
import os
from math import cos, pi, radians, sin

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "crane.glb")
SIDES = (-1, 1)
PIVOT = Vector((0, -1.5, 8))  # 腕の根元の軸
TIP = Vector((0, -17.5, 8))
HOOK = Vector((0, -17.5, 4))

bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, rough, metal):
    mat = bpy.data.materials.new(name)
    if mat.node_tree is None:
        mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Metallic"].default_value = metal
    mat.use_backface_culling = True  # GLBで片面表示になる
    return mat


MATERIALS = {
    "Paint": material("Paint", (0.80, 0.20, 0.03), 0.45, 0.0),
    "White": material("White", (0.75, 0.76, 0.74), 0.5, 0.0),
    "Steel": material("Steel", (0.10, 0.12, 0.14), 0.5, 0.6),
    "Metal": material("Metal", (0.50, 0.51, 0.53), 0.35, 1.0),
    "Concrete": material("Concrete", (0.36, 0.35, 0.33), 0.9, 0.0),
    "Glass": material("Glass", (0.02, 0.05, 0.07), 0.1, 0.0),
}


class Part:
    """1つの部品。閉じた形を足していき、最後にメッシュにする。"""

    def __init__(self, name, origin=(0, 0, 0)):
        self.name, self.origin = name, Vector(origin)
        self.mesh, self.mats = bmesh.new(), []

    def add(self, points, faces, mat, bevel=0.0):
        if mat not in self.mats:
            self.mats.append(mat)
        piece = bmesh.new()
        verts = [piece.verts.new(Vector(p) - self.origin) for p in points]
        for face in faces:
            piece.faces.new([verts[i] for i in face])
        bmesh.ops.recalc_face_normals(piece, faces=piece.faces[:])
        if bevel:
            bmesh.ops.bevel(piece, geom=piece.edges[:], offset=bevel, segments=1, affect="EDGES", profile=0.5)
        for face in piece.faces:
            face.material_index, face.smooth = self.mats.index(mat), True
        data = bpy.data.meshes.new("piece")
        piece.to_mesh(data)
        piece.free()
        self.mesh.from_mesh(data)
        bpy.data.meshes.remove(data)

    def loft(self, rings, mat, bevel=0.0):
        """同じ点数の輪を順につなぎ、両端をふさぐ。"""
        n = len(rings[0])
        faces = [[k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i]
                 for k in range(len(rings) - 1) for i in range(n)]
        faces += [list(range(n))[::-1], list(range((len(rings) - 1) * n, len(rings) * n))]
        self.add([p for ring in rings for p in ring], faces, mat, bevel)

    def box(self, x, y, z, mat, bevel=0.03):
        self.loft([[(x[0], y[0], h), (x[1], y[0], h), (x[1], y[1], h), (x[0], y[1], h)] for h in z], mat, bevel)

    def side(self, outline, x, mat, bevel=0.02):
        """横から見た形(y, z)を、X方向に厚みを付ける。"""
        self.loft([[(at, y, z) for y, z in outline] for at in x], mat, bevel)

    def tube(self, path, radii, mat, sides=8, spin=0.0):
        """点の列に沿う管。半径は点ごとに変えられる。"""
        path = [Vector(p) for p in path]
        radii = radii if isinstance(radii, (list, tuple)) else [radii] * len(path)
        rings, across = [], None
        for i, (p, r) in enumerate(zip(path, radii)):
            way = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            if across is None:
                across = Vector((1, 0, 0)) if abs(way.x) < 0.9 else Vector((0, 0, 1))
            across = (across - way * across.dot(way)).normalized()
            up = way.cross(across)
            rings.append([p + (across * cos(a) + up * sin(a)) * r
                          for a in (2 * pi * k / sides + spin for k in range(sides))])
        self.loft(rings, mat)

    def beam(self, p, q, size, mat, end=None):
        """角材。sizeは一辺の長さ。"""
        self.tube([p, q], [size / 2 ** 0.5, (end or size) / 2 ** 0.5], mat, 4, pi / 4)

    def disc(self, z, r, mat, sides=48):
        """縦の軸の円柱。zと同じ数だけrを並べると、段や斜面になる。"""
        self.loft([[(k * cos(a), k * sin(a), h) for a in (2 * pi * i / sides for i in range(sides))]
                   for h, k in zip(z, r)], mat)

    def rail(self, corners, height, mat, closed=True, step=1.0):
        """手すり。横棒2本と柱。"""
        corners = [Vector(c) for c in corners]
        ends = list(zip(corners, corners[1:] + corners[:1])) if closed else list(zip(corners, corners[1:]))
        for i, (a, b) in enumerate(ends):
            along = (b - a).normalized() * 0.02
            for level in (height, height * 0.55):
                lift = Vector((0, 0, level + 0.004 * (i % 2)))
                self.tube([a - along + lift, b + along + lift], 0.025, mat, 6)
            count = max(1, round((b - a).length / step))
            for k in range(count + (not closed and i == len(ends) - 1)):
                at = a.lerp(b, k / count)
                self.tube([at - Vector((0, 0, 0.05)), at + Vector((0, 0, height))], 0.022, mat, 6)

    def finish(self, parent):
        data = bpy.data.meshes.new(self.name)
        self.mesh.to_mesh(data)
        self.mesh.free()
        for mat in self.mats:
            data.materials.append(MATERIALS[mat])
        data.set_sharp_from_angle(angle=radians(35))
        return place(self.name, data, self.origin, parent)


def place(name, data, origin, parent):
    thing = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(thing)
    if parent:
        thing.parent = parent
        origin = Vector(origin) - WORLD[parent.name]
    WORLD[name] = Vector(origin) + (WORLD[parent.name] if parent else Vector())
    thing.location = origin
    return thing


WORLD = {}


def base():
    part = Part("Base")
    for x in SIDES:
        for y in SIDES:
            # 走行の車輪と台車、脚
            part.box(sorted((x * 2.12, x * 2.88)), sorted((y * 1.35, y * 2.95)), (0.38, 0.95), "Steel", 0.05)
            for at in (1.75, 2.55):
                part.tube([(x * 2.3, y * at, 0.3), (x * 2.7, y * at, 0.3)], 0.3, "Metal", 20)
                for face in (2.06, 2.80):
                    part.box(sorted((x * face, x * (face + 0.14))), (y * at - 0.16, y * at + 0.16), (0.16, 0.6), "Steel", 0.02)
            part.beam((x * 2.5, y * 2.15, 0.85), (x * 1.45, y * 1.45, 4.5), 0.55, "Paint", 0.7)
        part.beam((x * 2.35, -2.05, 1.35), (x * 2.35, 2.05, 1.35), 0.3, "Paint")
        # 脚の間の筋かい
        part.tube([(x * 2.33, -1.95, 1.45), (x * 1.55, 0.03, 4.4)], 0.09, "Paint", 8)
        part.tube([(x * 2.33, 1.95, 1.45), (x * 1.55, -0.03, 4.4)], 0.09, "Paint", 8)
        # 緩衝器
        for y in SIDES:
            part.tube([(x * 2.5, y * 2.9, 0.68), (x * 2.5, y * 2.99, 0.68)], 0.12, "Glass", 12)
    part.box((-1.9, 1.9), (-1.9, 1.9), (4.25, 4.72), "Paint", 0.06)
    part.box((-2.35, 2.35), (-2.35, 2.35), (4.68, 4.78), "Steel", 0.02)
    part.rail([(-2.28, -2.28, 4.76), (2.28, -2.28, 4.76), (2.28, 2.28, 4.76), (-2.28, 2.28, 4.76)], 0.85, "White", step=1.15)
    part.disc((4.7, 5.0, 5.08, 5.72, 5.8, 6.0), (1.75, 1.75, 1.45, 1.45, 1.62, 1.62), "White")
    for k in range(12):  # 旋回の台座の補強
        a = 2 * pi * (k + 0.5) / 12
        out, wide = Vector((cos(a), sin(a), 0)), Vector((-sin(a), cos(a), 0)) * 0.03
        part.loft([[out * r + wide * s + Vector((0, 0, z)) for r, z in ((1.4, 5.02), (1.7, 4.98), (1.5, 5.6), (1.4, 5.6))]
                   for s in SIDES], "White")
    # はしご（プラスX側の脚の間から、床まで）
    for y in SIDES:
        part.tube([(2.46, y * 0.24, 0.6), (2.46, y * 0.24, 5.55)], 0.03, "White", 6)
        part.beam((2.2, y * 0.24, 4.73), (2.47, y * 0.24, 4.73), 0.05, "White")
        part.beam((2.3, y * 0.24, 1.35), (2.47, y * 0.24, 1.35), 0.05, "White")
    for k in range(16):
        part.tube([(2.46, -0.25, 0.75 + k * 0.29), (2.46, 0.25, 0.75 + k * 0.29)], 0.018, "White", 6)
    return part


def turntable():
    part = Part("Turntable", (0, 0, 6))
    part.disc((5.97, 6.2, 6.26, 6.5), (1.5, 1.5, 1.7, 1.7), "Metal")
    part.box((-1.5, 1.5), (-2.3, 3.0), (6.42, 6.72), "Paint", 0.04)
    for x in SIDES:  # 腕の根元を挟む板。間は腕より広い
        round_top = [(PIVOT.y + 0.36 * cos(a), PIVOT.z + 0.36 * sin(a)) for a in (pi * k / 8 for k in range(9))]
        part.side([(-2.15, 6.6), (-0.1, 6.6), (-0.1, 6.9), *round_top, (-2.15, 6.9)], sorted((x * 0.66, x * 0.86)), "Paint", 0.015)
        part.tube([(x * 0.6, *PIVOT.yz), (x * 0.98, *PIVOT.yz)], 0.24, "Steel", 20)
        part.beam((x * 0.76, -1.2, 7.55), (x * 0.76, 0.2, 7.55), 0.17, "Paint")
    part.tube([(-1.02, *PIVOT.yz), (1.02, *PIVOT.yz)], 0.14, "Metal", 20)
    # 機械室
    part.box((-1.25, 1.25), (0.0, 2.45), (6.65, 8.5), "White", 0.05)
    part.box((-1.33, 1.33), (-0.08, 2.53), (8.46, 8.58), "Steel", 0.02)
    part.rail([(-1.25, 0.0, 8.56), (1.25, 0.0, 8.56), (1.25, 2.45, 8.56), (-1.25, 2.45, 8.56)], 0.75, "White", step=1.2)
    for x in SIDES:  # 通気口
        for k in range(6):
            part.box(sorted((x * 1.22, x * 1.29)), (1.1, 2.1), (7.3 + k * 0.14, 7.38 + k * 0.14), "Steel", 0.01)
    part.box((-1.28, -1.2), (0.2, 0.85), (6.75, 8.1), "Paint", 0.01)
    part.box((-0.35, 0.35), (1.3, 2.0), (8.5, 8.85), "Metal", 0.04)
    part.tube([(-0.85, 1.9, 8.5), (-0.85, 1.9, 9.15), (-0.85, 2.0, 9.28)], 0.09, "Steel", 12)
    # 運転室の側の足場
    part.box((1.4, 2.62), (-0.75, 0.6), (6.5, 6.6), "Steel", 0.015)
    part.rail([(1.55, 0.54, 6.58), (2.56, 0.54, 6.58), (2.56, -0.5, 6.58)], 0.95, "White", closed=False, step=0.9)
    return part


def cabin():
    part = Part("Cabin", (2.0, -1.6, 6.5))
    x = (1.38, 2.62)
    part.box((1.3, 2.7), (-2.62, -0.62), (6.44, 6.62), "Steel", 0.02)
    shape = [(-2.5, 6.58), (-0.7, 6.58), (-0.7, 8.55), (-2.4, 8.55), (-2.85, 7.5)]
    part.side(shape, x, "Paint", 0.04)
    part.side([(-2.62, 8.51), (-0.62, 8.51), (-0.62, 8.62), (-2.62, 8.66)], (1.31, 2.69), "White", 0.015)

    def pane(a, b, wide):  # 前の窓。斜めの面に沿わせる
        a, b = Vector((0, *a)), Vector((0, *b))
        way = (b - a).normalized()
        out = Vector((0, way.z, -way.y)) * (-1 if way.z > 0 else 1)
        a, b = a + way * 0.12, b - way * 0.12
        ring = [a - out * 0.05, a + out * 0.02, b + out * 0.02, b - out * 0.05]
        part.loft([[p + Vector((at, 0, 0)) for p in ring] for at in wide], "Glass")

    for wide in ((1.48, 1.96), (2.04, 2.52)):
        pane((-2.85, 7.5), (-2.4, 8.55), wide)
        pane((-2.5, 6.58), (-2.85, 7.5), wide)
    for at in ((2.57, 2.64), (1.36, 1.43)):  # 横の窓
        part.side([(-2.62, 7.55), (-1.75, 7.55), (-1.75, 8.4), (-2.3, 8.4)], at, "Glass", 0)
        part.side([(-1.62, 7.55), (-0.85, 7.55), (-0.85, 8.4), (-1.62, 8.4)], at, "Glass", 0)
    part.box((1.6, 2.4), (-0.75, -0.68), (7.6, 8.4), "Glass", 0)
    part.tube([(2.655, -1.55, 7.2), (2.655, -1.3, 7.2)], 0.02, "Metal", 6)
    for at in (1.65, 2.35):  # 作業灯
        part.tube([(at, -2.5, 8.72), (at, -2.68, 8.69)], [0.07, 0.11], "Metal", 12)
        part.beam((at, -2.52, 8.58), (at, -2.52, 8.72), 0.05, "Steel")
    return part


def counterweight():
    part = Part("Counterweight", (0, 3.2, 6.6))
    part.box((-1.42, 1.42), (2.6, 3.85), (6.34, 6.52), "Steel", 0.03)
    for k in range(3):
        part.box((-1.36, 1.36), (2.62, 3.8), (6.49 + k * 0.5, 6.97 + k * 0.5), "Concrete", 0.05)
    part.box((-1.3, 1.3), (2.7, 3.7), (6.6, 7.9), "Concrete", 0)
    for x in SIDES:
        part.box((x * 0.9 - 0.08, x * 0.9 + 0.08), (2.58, 3.86), (6.4, 8.03), "Steel", 0.02)
        part.tube([(x * 0.4, 3.2 + 0.14 * cos(a), 7.88 + 0.2 * sin(a)) for a in (pi * k / 8 for k in range(9))], 0.03, "Metal", 8)
    return part


def boom():
    part = Part("Boom", PIVOT)

    def at(s, x=0.0, z=0.0):  # sは軸から先への距離
        return PIVOT + Vector((x, -s, z))

    start, stop, panels = 1.0, 15.0, 14

    def corner(s, x, z):
        t = (s - start) / (stop - start)
        return at(s, x * (0.42 + (0.22 - 0.42) * t), z * (0.44 + (0.20 - 0.44) * t))

    # 根元
    part.side([(PIVOT.y - s, PIVOT.z + z) for s, z in
               ((-0.5, -0.25), (-0.5, 0.25), (-0.3, 0.36), (1.15, 0.5), (1.15, -0.5), (-0.3, -0.36))], (-0.48, 0.48), "Paint", 0.03)
    part.tube([at(0, -0.57), at(0, 0.57)], 0.32, "Steel", 24)
    # 骨組み
    for x in SIDES:
        for z in SIDES:
            part.beam(corner(start, x, z), corner(stop, x, z), 0.12, "Paint", 0.09)
    for k in range(panels):
        a, b = (start + (stop - start) * (k + d) / panels for d in (0.03, 0.97))
        flip = 1 if k % 2 else -1
        for s in SIDES:
            part.tube([corner(a, s, flip), corner(b, s, -flip)], 0.032, "Paint", 6)
            part.tube([corner(a + 0.02, flip * s, s), corner(b - 0.02, -flip * s, s)], 0.028, "Paint", 6)
        if k:
            m = start + (stop - start) * k / panels
            for s in SIDES:
                part.tube([corner(m, s, -1), corner(m, s, 1)], 0.03, "Paint", 6)
                part.tube([corner(m, -1, s), corner(m, 1, s)], 0.026, "Paint", 6)
    # 先。2枚の板の間に、ロープの滑車
    part.box((-0.27, 0.27), (at(15.1).y, at(14.85).y), (7.75, 8.25), "Steel", 0.02)
    for x in SIDES:
        nose = [(TIP.y - 0.3 * sin(a), TIP.z + 0.3 * cos(a)) for a in (pi * k / 8 for k in range(9))]
        part.side([(at(14.95).y, 8.23), *nose, (at(14.95).y, 7.77)], sorted((x * 0.13, x * 0.2)), "Paint", 0.01)
    rim = [(-0.09, 0.42), (-0.05, 0.42), (-0.03, 0.35), (0.03, 0.35), (0.05, 0.42), (0.09, 0.42)]
    part.loft([[TIP + Vector((x, r * cos(a), r * sin(a))) for a in (2 * pi * i / 32 for i in range(32))] for x, r in rim], "Metal")
    part.tube([TIP - Vector((0.27, 0, 0)), TIP + Vector((0.27, 0, 0))], 0.08, "Steel", 16)
    return part


def rope():
    part = Part("Rope", TIP)
    part.tube([TIP, HOOK], 0.05, "Steel", 12)
    return part


def hook():
    part = Part("Hook", HOOK)

    def at(x, y, z):
        return HOOK + Vector((x, y, z))

    # ロープの留め金と、おもりを兼ねた塊
    part.tube([at(0, 0, 0.32), at(0, 0, 0.1)], [0.09, 0.15], "Metal", 16)
    outline = [(-0.2, 0.16), (0.2, 0.16), (0.33, 0.02), (0.33, -0.22), (0.18, -0.42), (-0.18, -0.42), (-0.33, -0.22), (-0.33, 0.02)]
    part.side([(HOOK.y + y, HOOK.z + z) for y, z in outline], (-0.17, 0.17), "Paint", 0.03)
    for x in SIDES:
        part.tube([at(x * 0.15, 0, -0.1), at(x * 0.21, 0, -0.1)], 0.16, "Steel", 20)
    part.tube([at(0, 0, -0.38), at(0, 0, -0.52)], 0.11, "Steel", 16)
    # 鉤。上から下りて、下を回り、先が上を向く
    bend = [(0.21 * sin(a), -0.85 + 0.21 * cos(a)) for a in (radians(d) for d in range(25, 286, 20))]
    path = [(0, -0.45), (0, -0.56), *bend]
    thick = [0.06, 0.06] + [0.06 + 0.03 * sin(pi * min(1, k / (len(bend) - 1) * 1.05)) for k in range(len(bend))]
    thick[-1] = 0.025
    part.tube([at(0, y, z) for y, z in path], thick, "Metal", 12)
    return part


crane = place("Crane", None, (0, 0, 0), None)
base().finish(crane)
table = turntable().finish(crane)
cabin().finish(table)
counterweight().finish(table)
arm = boom().finish(table)
tip = place("Tip", None, TIP, arm)
rope().finish(tip)
hook().finish(tip)

bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_animations=False, export_yup=True)
