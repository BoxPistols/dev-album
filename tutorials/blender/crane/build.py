"""SPEC.mdの港のクレーンを作り、同じフォルダのcrane.glbに書き出す。形はすべて世界の座標で書き、最後に原点の分だけずらす。"""
import os
from math import cos, pi, sin

import bpy
import bmesh
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "crane.glb")
# 名前: (色, 粗さ, 金属らしさ)
MATERIALS = {
    "Paint": ((0.72, 0.10, 0.03), 0.45, 0.0),
    "White": ((0.75, 0.76, 0.74), 0.5, 0.0),
    "Steel": ((0.09, 0.10, 0.11), 0.45, 0.8),
    "Glass": ((0.03, 0.09, 0.13), 0.08, 0.0),
    "Concrete": ((0.36, 0.35, 0.33), 0.9, 0.0),
    "Yellow": ((0.85, 0.50, 0.02), 0.45, 0.0),
}
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


class Part:
    """閉じた形を集めて、1つのメッシュにする。"""

    def __init__(self):
        self.verts, self.faces, self.mats, self.smooth = [], [], [], []

    def add(self, points, faces, mat, smooth=(), bevel=0.0):
        """1つの閉じた形を足す。smoothは、なめらかに見せる面の番号。"""
        mesh = bmesh.new()
        verts = [mesh.verts.new(p) for p in points]
        for i, face in enumerate(faces):
            mesh.faces.new([verts[j] for j in face]).smooth = i in smooth
        if bevel:
            bmesh.ops.bevel(mesh, geom=mesh.edges[:], offset=bevel, segments=1, affect="EDGES")
        bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces[:])
        if mesh.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(mesh, faces=mesh.faces[:])
        mesh.verts.index_update()
        start = len(self.verts)
        self.verts += [v.co.copy() for v in mesh.verts]
        for face in mesh.faces:
            self.faces.append([start + v.index for v in face.verts])
            self.mats.append(mat)
            self.smooth.append(face.smooth)
        mesh.free()

    def loft(self, rings, mat, smooth=False, bevel=0.0):
        """同じ数の点を持つ輪を順につなぎ、両端をふさぐ。"""
        n = len(rings[0])
        faces = [[k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i]
                 for k in range(len(rings) - 1) for i in range(n)]
        sides = range(len(faces)) if smooth else ()
        faces += [list(range(n))[::-1], [(len(rings) - 1) * n + i for i in range(n)]]
        self.add([p for ring in rings for p in ring], faces, mat, sides, bevel)

    def box(self, x, y, z, mat, bevel=0.03):
        self.loft([[Vector((a, b, c)) for a, b in ((x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1]))] for c in z],
                  mat, bevel=bevel)

    def side(self, profile, x, mat, bevel=0.0):
        """横から見た形(Y, Z)を、X方向に伸ばす。"""
        self.loft([[Vector((a, y, z)) for y, z in profile] for a in x], mat, bevel=bevel)

    def rod(self, start, end, radius, mat, count=16, end_radius=None):
        """丸い棒。"""
        start, end = Vector(start), Vector(end)
        way = (end - start).normalized()
        u = (Y if abs(way.x) > 0.9 else X).cross(way).normalized()
        v = way.cross(u)
        self.loft([[p + (u * cos(2 * pi * i / count) + v * sin(2 * pi * i / count)) * r for i in range(count)]
                   for p, r in ((start, radius), (end, end_radius or radius))], mat, smooth=True)

    def bar(self, start, end, size, mat, over=0.0):
        """四角い棒。overは両端を伸ばす長さ。"""
        start, end = Vector(start), Vector(end)
        way = (end - start).normalized()
        u = (Y if abs(way.x) > 0.9 else X).cross(way).normalized() * size / 2
        v = way.cross(u)
        self.loft([[p + u + v, p - u + v, p - u - v, p + u - v] for p in (start - way * over, end + way * over)], mat)

    def object(self, name, origin, parent, materials):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([v - Vector(origin) for v in self.verts], [], self.faces)
        used = [m for m in MATERIALS if m in self.mats]
        for mat in used:
            mesh.materials.append(materials[mat])
        mesh.polygons.foreach_set("material_index", [used.index(m) for m in self.mats])
        mesh.polygons.foreach_set("use_smooth", self.smooth)
        mesh.validate()
        return place(name, mesh, origin, parent)


def place(name, data, origin, parent):
    thing = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(thing)
    if parent:
        thing.parent = parent[0]
        thing.location = Vector(origin) - Vector(parent[1])
    return thing, origin


def base():
    """レールの上に立つ門の形の台。"""
    p = Part()
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = 2.55 * sx, 2.1 * sy
            p.box((x - 0.27, x + 0.27), (y - 0.8, y + 0.8), (0.38, 0.78), "Steel")
            for dy in (-0.42, 0.42):
                p.rod((x - 0.34, y + dy, 0.32), (x + 0.34, y + dy, 0.32), 0.32, "Steel", 24)
                p.rod((x - 0.38, y + dy, 0.32), (x + 0.38, y + dy, 0.32), 0.12, "Yellow", 12)
            # 上へ向かって内側へ寄る脚
            rings = [[Vector((cx + a * r, cy + b * r, z)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                     for cx, cy, z, r in ((x, y, 1.0, 0.27), (1.6 * sx, 1.6 * sy, 5.1, 0.33))]
            p.loft(rings, "White", bevel=0.04)
        p.box((2.55 * sx - 0.3, 2.55 * sx + 0.3), (-2.75, 2.75), (0.72, 1.2), "White", 0.04)
        # 横から見た筋交い
        p.bar((2.17 * sx, -1.85, 2.85), (2.17 * sx, 1.85, 2.85), 0.24, "White")
        p.bar((2.13 * sx, 0, 2.9), (1.72 * sx, -1.55, 4.85), 0.17, "White")
        p.bar((2.13 * sx, 0.05, 2.9), (1.72 * sx, 1.6, 4.85), 0.17, "White")
    for sy in (-1, 1):
        p.bar((-1.85, 1.79 * sy, 3.55), (1.85, 1.79 * sy, 3.55), 0.26, "White")
    p.box((-2.1, 2.1), (-2.1, 2.1), (4.9, 5.4), "White", 0.05)
    p.box((-2.3, 2.3), (-2.3, 2.3), (5.33, 5.47), "Steel", 0.02)
    p.rod((0, 0, 5.4), (0, 0, 5.8), 1.85, "White", 48, 1.7)
    p.rod((0, 0, 5.75), (0, 0, 6.0), 1.78, "Steel", 48)
    # 後ろ側のはしご
    low, high = Vector((0, 2.75, 0.45)), Vector((0, 2.25, 5.4))
    for x in (-0.25, 0.25):
        p.bar(low + X * x, high + X * x, 0.07, "Yellow")
    for i in range(1, 16):
        q = low.lerp(high, i / 16)
        p.rod(q - X * 0.26, q + X * 0.26, 0.022, "Yellow", 6)
    p.bar((-0.4, 1.79, 3.62), (-0.23, 2.43, 3.62), 0.06, "Yellow")
    p.bar((0.4, 1.79, 3.62), (0.23, 2.43, 3.62), 0.06, "Yellow")
    return p


def turntable():
    p = Part()
    p.rod((0, 0, 5.88), (0, 0, 6.5), 1.55, "Steel", 48)
    p.box((-1.6, 1.6), (-2.75, 2.75), (6.42, 6.76), "Paint", 0.04)
    p.box((1.3, 2.7), (-2.6, -1.0), (6.48, 6.83), "Paint", 0.04)  # 運転室を載せる張り出し
    # 腕の根元を挟む2枚の板
    top = [(-1.5 + 0.45 * cos(pi * i / 12), 8 + 0.45 * sin(pi * i / 12)) for i in range(13)]
    for sx in (-1, 1):
        p.side([*top, (-2.6, 6.7), (0.1, 6.7)], (0.64 * sx, 0.82 * sx), "Paint")
        p.rod((0.78 * sx, -1.5, 8), (0.92 * sx, -1.5, 8), 0.3, "Steel", 24)
    p.rod((-0.98, -1.5, 8), (0.98, -1.5, 8), 0.15, "Steel", 20)
    # 機械室
    p.box((-1.25, 1.25), (0.25, 2.45), (6.7, 8.45), "White", 0.05)
    p.box((-1.35, 1.35), (0.15, 2.5), (8.4, 8.55), "Steel", 0.03)
    for sx in (-1, 1):
        for i in range(6):
            z = 7.3 + i * 0.13
            p.box((1.2 * sx, 1.29 * sx), (0.6, 1.5), (z, z + 0.07), "Steel", 0.0)
    p.rod((-0.7, 1.9, 8.5), (-0.7, 1.9, 9.0), 0.1, "Steel", 12)
    # 運転室と反対側の通路の手すり
    posts = [(-1.52, y) for y in (-2.65, -1.75, -0.85, 0.05)]
    for x, y in posts:
        p.rod((x, y, 6.7), (x, y, 7.75), 0.03, "Yellow", 8)
    for z in (7.25, 7.72):
        p.rod((-1.52, -2.7, z), (-1.52, 0.1, z), 0.026, "Yellow", 8)
    return p


def cabin():
    """前の窓が、下へ向かって引っこむ運転室。"""
    p = Part()
    x = (1.2, 2.8)
    p.side([(-2.65, 6.8), (-0.95, 6.8), (-0.95, 7.6), (-2.92, 7.6)], x, "White", 0.03)
    p.side([(-2.86, 7.5), (-1.02, 7.5), (-1.02, 8.75), (-3.2, 8.75)], (1.26, 2.74), "Glass")
    p.side([(-3.36, 8.68), (-0.88, 8.68), (-0.88, 8.88), (-3.3, 8.88)], (1.12, 2.88), "White", 0.03)
    p.box((1.22, 2.78), (-1.5, -0.97), (7.52, 8.74), "White", 0.02)
    for a in (1.27, 2.73):
        p.bar((a, -2.9, 7.55), (a, -3.2, 8.72), 0.1, "Steel")
        p.bar((a, -2.2, 7.55), (a, -2.2, 8.72), 0.08, "Steel")
    p.bar((2.0, -2.885, 7.55), (2.0, -3.185, 8.72), 0.06, "Steel")
    p.rod((2.45, -1.4, 8.85), (2.45, -1.4, 9.05), 0.09, "Yellow", 12)
    return p


def counterweight():
    p = Part()
    p.box((-1.5, 1.5), (2.6, 3.0), (6.5, 7.0), "Steel", 0.03)
    for i in range(3):
        a = -1.65 + i * 1.12
        p.box((a, a + 1.06), (2.72, 3.75), (6.4, 8.1), "Concrete", 0.06)
    for z in (6.75, 7.65):
        p.box((-1.71, 1.71), (2.66, 3.8), (z, z + 0.13), "Yellow", 0.02)
    return p


def boom():
    """4本の柱を斜めの棒でつないだ腕。sは根元の軸からの距離。"""
    p = Part()
    shape = [(0.75, 0.42, 0.24), (3.5, 0.48, 0.58), (10.5, 0.42, 0.5), (15.45, 0.24, 0.2)]  # s, 幅の半分, 高さの半分

    def at(s, sx, sz):
        for (s0, w0, h0), (s1, w1, h1) in zip(shape, shape[1:]):
            if s <= s1:
                t = (s - s0) / (s1 - s0)
                return Vector((sx * (w0 + (w1 - w0) * t), -1.5 - s, 8 + sz * (h0 + (h1 - h0) * t)))

    for sx in (-1, 1):
        for sz in (-1, 1):
            for (a, *_), (b, *_) in zip(shape, shape[1:]):
                p.bar(at(a, sx, sz), at(b, sx, sz), 0.13, "Paint", 0.035)
    stops = [0.95 + i * (15.2 - 0.95) / 16 for i in range(17)]
    for i, (a, b) in enumerate(zip(stops, stops[1:])):
        up = 1 if i % 2 else -1
        for s in (-1, 1):
            p.bar(at(a, s, -up), at(b, s, up), 0.07, "Paint")             # 左右の面
            p.bar(at(a + 0.05, -up, s), at(b + 0.05, up, s), 0.06, "Paint")  # 上下の面
        if i:
            for s in (-1, 1):
                p.bar(at(a - 0.06, -1, s), at(a - 0.06, 1, s), 0.055, "Paint")
    # 根元: 軸を通す筒と、柱へつなぐ2枚の板
    p.rod((-0.6, -1.5, 8), (0.6, -1.5, 8), 0.3, "Steel", 24)
    back = [(-1.5 + 0.42 * cos(t), 8 + 0.42 * sin(t)) for t in (-pi / 2 + pi * i / 12 for i in range(13))]
    for sx in (-1, 1):
        p.side([*back, (-2.75, 8.4), (-2.75, 7.6)], (0.33 * sx, 0.53 * sx), "Paint")
    # 先: 滑車と、それを挟む板
    tip = -17.5
    for sx in (-1, 1):
        nose = [(tip - 0.3 * cos(t), 8 + 0.3 * sin(t)) for t in (-pi / 2 + pi * i / 10 for i in range(11))]
        p.side([*nose, (-16.75, 8.29), (-16.75, 7.71)], (0.15 * sx, 0.29 * sx), "Paint")
    p.rod((-0.36, tip, 8), (0.36, tip, 8), 0.1, "Steel", 16)
    wheel = [(-0.11, 0.42), (-0.08, 0.42), (-0.03, 0.35), (0.03, 0.35), (0.08, 0.42), (0.11, 0.42)]
    p.loft([[Vector((x, tip + r * cos(2 * pi * i / 32), 8 + r * sin(2 * pi * i / 32))) for i in range(32)]
            for x, r in wheel], "Steel")
    return p


def rope():
    p = Part()
    p.rod((0, -17.5, 4), (0, -17.5, 8), 0.05, "Steel", 12)
    return p


def hook():
    p = Part()
    c = Vector((0, -17.5, 4))
    p.box((-0.2, 0.2), (c.y - 0.28, c.y + 0.28), (3.72, 4.3), "Yellow", 0.06)
    p.rod(c + Z * 0.25, c + Z * 0.4, 0.13, "Steel", 16, 0.09)
    p.rod(c - X * 0.25, c + X * 0.25, 0.11, "Steel", 16)
    p.rod(c - Z * 0.24, c - Z * 0.42, 0.1, "Steel", 16)
    # 軸から始まり、下を回って先が細くなる鉤
    path = [(Vector((0, 0, -0.36)), 0.06), (Vector((0, 0.02, -0.46)), 0.065)]
    for i in range(15):
        t = pi * (0.42 - 1.4 * i / 14)
        path.append((Vector((0, 0.235 * cos(t), -0.79 + 0.235 * sin(t))), 0.07 + 0.02 * sin(pi * i / 14) - 0.045 * (i / 14) ** 3))
    rings = []
    for i, (q, r) in enumerate(path):
        way = (path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0]).normalized()
        side = X.cross(way)
        rings.append([c + q + (X * cos(2 * pi * k / 12) + side * sin(2 * pi * k / 12)) * r for k in range(12)])
    p.loft(rings, "Steel", smooth=True)
    return p


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials = {}
    for name, (color, rough, metal) in MATERIALS.items():
        mat = materials[name] = bpy.data.materials.new(name)
        if not mat.node_tree:
            mat.use_nodes = True
        node = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        node.inputs["Base Color"].default_value = (*color, 1)
        node.inputs["Roughness"].default_value = rough
        node.inputs["Metallic"].default_value = metal
        mat.use_backface_culling = True
    crane = place("Crane", None, (0, 0, 0), None)
    base().object("Base", (0, 0, 0), crane, materials)
    table = turntable().object("Turntable", (0, 0, 6), crane, materials)
    cabin().object("Cabin", (2, -2, 6.8), table, materials)
    counterweight().object("Counterweight", (0, 3.2, 6.4), table, materials)
    arm = boom().object("Boom", (0, -1.5, 8), table, materials)
    tip = place("Tip", None, (0, -17.5, 8), arm)
    rope().object("Rope", (0, -17.5, 8), tip, materials)
    hook().object("Hook", (0, -17.5, 4), tip, materials)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_animations=False, export_yup=True)


main()
