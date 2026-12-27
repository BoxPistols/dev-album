"""港のクレーンの模型を作り、同じフォルダのcrane.glbへ書き出す。形は世界の座標で書き、最後に各部品の原点を引く。"""
import os
from math import cos, pi, radians, sin

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "crane.glb")
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
SHARP = radians(35)

# 名前: (色（リニア）, 粗さ, 金属らしさ)
MATERIALS = {
    "Paint": ((0.80, 0.17, 0.025), 0.45, 0.0),
    "White": ((0.75, 0.76, 0.74), 0.5, 0.0),
    "Steel": ((0.09, 0.10, 0.115), 0.45, 0.7),
    "Concrete": ((0.30, 0.30, 0.29), 0.9, 0.0),
    "Glass": ((0.02, 0.055, 0.08), 0.08, 0.0),
    "Yellow": ((0.85, 0.52, 0.02), 0.5, 0.0),
}


class Part:
    """閉じた形を足していく、1つの部品。"""

    def __init__(self, name, parent, origin):
        self.name, self.parent, self.origin = name, parent, Vector(origin)
        self.verts, self.faces, self.mats, self.slots = [], [], [], []

    def add(self, points, faces, mat, bevel=0.0):
        shape = bmesh.new()
        verts = [shape.verts.new(p) for p in points]
        for face in faces:
            shape.faces.new([verts[i] for i in face])
        if bevel:
            bmesh.ops.bevel(shape, geom=shape.edges[:], offset=bevel, segments=1, affect="EDGES", clamp_overlap=True)
        bmesh.ops.recalc_face_normals(shape, faces=shape.faces[:])
        if shape.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(shape, faces=shape.faces[:])
        shape.verts.index_update()
        if mat not in self.slots:
            self.slots.append(mat)
        start = len(self.verts)
        self.verts += [v.co - self.origin for v in shape.verts]
        for face in shape.faces:
            self.faces.append([start + v.index for v in face.verts])
            self.mats.append(self.slots.index(mat))
        shape.free()

    def loft(self, rings, mat, bevel=0.0):
        """同じ数の点を持つ輪をつなぎ、両端をふさぐ。"""
        n = len(rings[0])
        faces = [list(range(n)), [n * (len(rings) - 1) + i for i in range(n)]]
        for r in range(len(rings) - 1):
            faces += [[r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i] for i in range(n)]
        self.add([p for ring in rings for p in ring], faces, mat, bevel)

    def box(self, low, high, mat, bevel=0.0):
        (a, b, c), (d, e, f) = low, high
        self.loft([[(a, b, z), (d, b, z), (d, e, z), (a, e, z)] for z in (c, f)], mat, bevel)

    def prism(self, outline, x0, x1, mat, bevel=0.0):
        """YZ平面の輪郭を、X方向に押し出す。"""
        self.loft([[(x, y, z) for y, z in outline] for x in (x0, x1)], mat, bevel)

    def tube(self, path, radii, mat, sides=8, up=X):
        """線に沿った筒。輪の向きは、upを基準に決める。"""
        path = [Vector(p) for p in path]
        rings = []
        for i, p in enumerate(path):
            way = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            side = way.cross(up).normalized()
            top = side.cross(way)
            turn = [2 * pi * k / sides for k in range(sides)]
            rings.append([p + (side * cos(t) + top * sin(t)) * radii[i] for t in turn])
        self.loft(rings, mat)

    def rod(self, a, b, r, mat, sides=8, r2=None):
        way = Vector(b) - Vector(a)
        self.tube([a, b], [r, r2 or r], mat, sides, Z if abs(way.normalized().x) > 0.9 else X)

    def beam(self, a, b, w, h, mat, w2=None, h2=None, bevel=0.0):
        """四角い断面の柱や梁。wは横（X寄り）、hはそれと直角。"""
        a, b = Vector(a), Vector(b)
        way = (b - a).normalized()
        side = (Y if abs(way.x) > 0.9 else X)
        side = (side - way * side.dot(way)).normalized()
        top = way.cross(side)
        self.loft([[p + side * i * u / 2 + top * j * v / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                   for p, u, v in ((a, w, h), (b, w2 or w, h2 or h))], mat, bevel)

    def finish(self, materials, objects):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        for name in self.slots:
            mesh.materials.append(materials[name])
        shape = bmesh.new()
        shape.from_mesh(mesh)
        shape.faces.ensure_lookup_table()
        for face, mat in zip(shape.faces, self.mats):
            face.material_index, face.smooth = mat, True
        for edge in shape.edges:
            edge.smooth = edge.calc_face_angle(pi) < SHARP
        count = len(shape.verts)
        bmesh.ops.remove_doubles(shape, verts=shape.verts[:], dist=2e-4)
        assert len(shape.verts) == count, f"{self.name}: 別の形と頂点が重なっている"
        shape.to_mesh(mesh)
        shape.free()
        return place(self.name, mesh, self.parent, self.origin, objects)


def place(name, data, parent, origin, objects):
    part = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(part)
    up = objects.get(parent)
    part.parent = up[0] if up else None
    part.location = Vector(origin) - (up[1] if up else Vector())
    objects[name] = (part, Vector(origin))
    return part


def base():
    p = Part("Base", "Crane", (0, 0, 0))
    for sx in (-1, 1):
        for sy in (-1, 1):  # 車輪つきの足と、内へ傾いた脚
            cx, cy = sx * 2.5, sy * 2.2
            for dy in (-0.42, 0.42):
                p.rod((cx - 0.13, cy + dy, 0.24), (cx + 0.13, cy + dy, 0.24), 0.24, "Steel", 24)
                p.rod((cx - 0.27, cy + dy, 0.24), (cx + 0.27, cy + dy, 0.24), 0.07, "Steel", 10)
            for dx in (-0.2, 0.2):
                p.box((cx + dx - 0.04, cy - 0.7, 0.14), (cx + dx + 0.04, cy + 0.7, 0.46), "Yellow", 0.015)
            p.box((cx - 0.3, cy - 0.55, 0.42), (cx + 0.3, cy + 0.55, 0.82), "Paint", 0.04)
            p.beam((cx, cy, 0.7), (sx * 1.5, sy * 1.5, 4.25), 0.46, 0.46, "Paint", 0.56, 0.56, 0.03)
    for s in (-1, 1):
        p.box((s * 2.3 - 0.16, -2.0, 1.0), (s * 2.3 + 0.16, 2.0, 1.36), "Paint", 0.03)   # 足もとの梁
        p.box((s * 1.5 - 0.31, -1.95, 3.9), (s * 1.5 + 0.31, 1.95, 4.42), "Paint", 0.04)
        p.box((-1.93, s * 1.5 - 0.29, 3.93), (1.93, s * 1.5 + 0.29, 4.4), "Paint", 0.04)
        p.rod((s * 2.29, -1.7, 1.25), (s * 1.62, -0.1, 3.98), 0.08, "Paint", 10)        # 筋かい
        p.rod((s * 2.29, 1.7, 1.25), (s * 1.62, 0.1, 3.98), 0.08, "Paint", 10)
    p.box((-2.15, -2.15, 4.38), (2.15, 2.15, 4.5), "Steel", 0.02)                        # 点検の床
    p.rod((0, 0, 4.05), (0, 0, 5.72), 1.28, "White", 40, 1.12)                           # 回転を支える柱
    p.rod((0, 0, 5.62), (0, 0, 6.0), 1.36, "Steel", 40)
    for k in range(12):
        t = 2 * pi * (k + 0.5) / 12
        way = Vector((cos(t), sin(t), 0))
        side = Z.cross(way) * 0.03
        p.loft([[way * r + side * i + Z * z for r, i in ((1.0, -1), (out, -1), (out, 1), (1.0, 1))]
                for z, out in ((4.46, 1.46), (5.66, 1.25))], "White")
    for s in (-1, 1):                                                                   # 手すり
        for k in range(5):
            v = -2.07 + k * 1.035
            p.rod((s * 2.07, v, 4.47), (s * 2.07, v, 5.46), 0.026, "Yellow", 6)
            if 0 < k < 4:
                p.rod((v, s * 2.07, 4.47), (v, s * 2.07, 5.46), 0.026, "Yellow", 6)
        for z in (4.95, 5.44):
            p.rod((s * 2.07, -2.09, z), (s * 2.07, 2.09, z), 0.024, "Yellow", 6)
            p.rod((-2.085, s * 2.07, z + 0.004), (2.085, s * 2.07, z + 0.004), 0.022, "Yellow", 6)
    for s in (-1, 1):                                                                   # はしご
        p.rod((s * 0.22, -2.3, 1.02), (s * 0.22, -2.3, 5.42), 0.028, "Yellow", 6)
        p.rod((s * 0.22, -2.31, 4.44), (s * 0.22, -2.1, 4.44), 0.022, "Yellow", 6)
    for k in range(13):
        p.rod((-0.23, -2.3, 1.2 + k * 0.27), (0.23, -2.3, 1.2 + k * 0.27), 0.016, "Yellow", 6)
    p.box((-2.2, -2.09, 1.03), (2.2, -1.85, 1.3), "Paint", 0.03)
    p.box((-2.2, 1.85, 1.03), (2.2, 2.09, 1.3), "Paint", 0.03)
    for s in (-1, 1):
        p.rod((s * 0.22, -2.31, 1.15), (s * 0.22, -2.0, 1.15), 0.022, "Yellow", 6)
    return p


def turntable():
    p = Part("Turntable", "Crane", (0, 0, 6))
    p.rod((0, 0, 5.96), (0, 0, 6.3), 1.5, "Steel", 40)
    p.box((-1.55, -2.1, 6.26), (1.55, 3.55, 6.56), "Paint", 0.03)
    p.box((1.3, -3.0, 6.31), (2.75, -0.55, 6.53), "Paint", 0.03)                         # 運転室を載せる床
    # 機械室
    p.box((-1.28, -0.4, 6.5), (1.28, 2.5, 8.45), "White", 0.04)
    p.box((-1.36, -0.48, 8.42), (1.36, 2.56, 8.55), "Steel", 0.03)
    p.box((-1.31, 1.5, 6.62), (-1.2, 2.2, 8.2), "Paint", 0.015)                          # 扉
    p.box((-1.35, 1.58, 7.35), (-1.3, 1.63, 7.55), "Steel")
    for s in (-1, 1):
        for k in range(6):                                                             # 換気口
            z = 7.35 + k * 0.13
            p.box((min(s * 1.2, s * 1.32), 0.1, z), (max(s * 1.2, s * 1.32), 1.15, z + 0.06), "Steel")
        # 腕の根元を挟む板
        arc = [(-1.5 + 0.46 * cos(radians(a)), 8 + 0.46 * sin(radians(a))) for a in range(-10, 191, 20)]
        p.prism([(-2.05, 6.5), (-0.5, 6.5)] + arc, min(s * 0.74, s * 0.94), max(s * 0.74, s * 0.94), "Paint", 0.02)
        p.rod((s * 0.90, -1.5, 8), (s * 1.0, -1.5, 8), 0.3, "Steel", 24)
    p.box((-0.8, -1.95, 6.5), (0.8, -1.75, 6.95), "Paint", 0.02)
    p.rod((-0.7, 0.35, 8.5), (-0.7, 0.35, 9.15), 0.09, "Steel", 14)                      # 排気の筒
    p.rod((-0.7, 0.35, 9.12), (-0.7, 0.35, 9.2), 0.13, "Steel", 14)
    p.box((0.1, 0.7, 8.5), (0.95, 1.9, 8.82), "White", 0.04)
    p.rod((0.52, 1.3, 8.8), (0.52, 1.3, 8.87), 0.34, "Steel", 24)
    for s in (-1, 1):                                                                  # 床の手すり（左側）
        p.rod((-1.47, 1.0 + s * 1.35, 6.5), (-1.47, 1.0 + s * 1.35, 7.52), 0.026, "Yellow", 6)
        p.rod((-1.47, 1.0 + s * 0.45, 6.5), (-1.47, 1.0 + s * 0.45, 7.52), 0.026, "Yellow", 6)
    for z in (7.02, 7.5):
        p.rod((-1.47, -0.38, z), (-1.47, 2.38, z), 0.024, "Yellow", 6)
    return p


def cabin():
    p = Part("Cabin", "Turntable", (2.05, -1.8, 6.5))
    x0, x1 = 1.4, 2.68
    front = lambda z: -2.55 - (z - 6.5) * 0.18 if z > 7.0 else -2.64                     # 前の窓は上ほど前へ出る
    p.prism([(-0.7, 6.5), (-0.7, 8.4), (front(8.4), 8.4), (front(7.001), 7.0), (-2.5, 6.5)], x0, x1, "White", 0.035)
    p.prism([(-0.6, 8.37), (-0.6, 8.5), (-3.05, 8.5), (-3.05, 8.37)], x0 - 0.08, x1 + 0.08, "Paint", 0.03)
    g = lambda z, d: (front(z) - d, z)
    for a, b in ((x0 + 0.09, (x0 + x1) / 2 - 0.03), ((x0 + x1) / 2 + 0.03, x1 - 0.09)):  # 前の窓
        p.prism([g(7.12, 0.018), g(8.28, 0.018), g(8.28, -0.06), g(7.12, -0.06)], a, b, "Glass")
    for a, b in ((x1 - 0.05, x1 + 0.018), (x0 - 0.018, x0 + 0.05)):                      # 横の窓
        p.prism([(-1.78, 7.2), (-1.78, 8.24), (front(8.24) + 0.12, 8.24), (front(7.2) + 0.12, 7.2)], a, b, "Glass")
        p.prism([(-0.88, 7.45), (-0.88, 8.24), (-1.62, 8.24), (-1.62, 7.45)], a, b, "Glass")
    p.box((x0 + 0.2, -0.75, 7.45), (x1 - 0.2, -0.682, 8.22), "Glass")
    p.box((x1 - 0.02, -1.5, 7.28), (x1 + 0.05, -1.28, 7.32), "Steel")                    # 扉の取っ手
    for s in (0.25, 1.03):                                                              # 前を照らす灯り
        p.rod((x0 + s, -2.98, 8.54), (x0 + s, -2.8, 8.6), 0.085, "Steel", 14)
        p.rod((x0 + s, -3.0, 8.533), (x0 + s, -2.96, 8.547), 0.07, "Yellow", 14)
    return p


def counterweight():
    p = Part("Counterweight", "Turntable", (0, 3.1, 6.5))
    for k in range(4):
        z = 6.53 + k * 0.42
        p.box((-1.5, 2.66, z), (1.5, 3.62, z + 0.4), "Concrete", 0.045)
    p.box((-1.4, 2.76, 6.6), (1.4, 3.52, 8.1), "Steel")                                 # すき間の奥
    for s in (-1, 1):
        p.box((s * 1.0 - 0.09, 2.6, 6.5), (s * 1.0 + 0.09, 3.68, 8.28), "Yellow", 0.02)  # 押さえの帯
        p.tube([(s * 0.45, 3.14 + 0.13 * cos(a), 8.17 + 0.17 * sin(a)) for a in [pi * i / 8 for i in range(9)]],
               [0.03] * 9, "Steel", 8)
    return p


def boom():
    p = Part("Boom", "Turntable", (0, -1.5, 8))

    def mix(d, table):
        for (a, u), (b, v) in zip(table, table[1:]):
            if d <= b:
                return u + (v - u) * (d - a) / (b - a)
        return table[-1][1]

    half = lambda d: mix(d, [(0, 0.26), (3, 0.55), (10.5, 0.5), (16, 0.2)])              # 高さの半分
    wide = lambda d: mix(d, [(0, 0.5), (3, 0.55), (10.5, 0.5), (16, 0.21)])              # 幅の半分
    at = lambda d, i, j: Vector((i * wide(d), -1.5 - d, 8 + j * half(d)))

    p.rod((-0.66, -1.5, 8), (0.66, -1.5, 8), 0.4, "Paint", 28)                           # 根元の軸
    p.rod((-1.06, -1.5, 8), (1.06, -1.5, 8), 0.17, "Steel", 20)
    for s in (-1, 1):
        a, b = sorted((s * 0.44, s * 0.57))
        p.prism([(-1.5, 7.66), (-1.5, 8.34), (-2.9, 8.42), (-2.9, 7.58)], a, b, "Paint", 0.015)
        for j in (-1, 1):                                                              # 4本の主な管
            stops = [0.1, 3, 10.5, 15.95]
            p.tube([at(d, s, j) for d in stops], [0.075, 0.075, 0.07, 0.055], "Paint", 10)
    nodes = [1.3 + 13.9 * k / 13 for k in range(14)]

    def lace(a, b, r):  # 端を少しずつ縮め、となりの管と頂点を重ねない
        way = (b - a).normalized()
        p.rod(a + way * 0.012, b - way * 0.017, r, "Paint", 6)

    for k, d in enumerate(nodes):
        for s in (-1, 1):
            lace(at(d, -1, s), at(d, 1, s), 0.034)
            lace(at(d, s, -1), at(d, s, 1), 0.033)
        if k + 1 < len(nodes):
            e, flip = nodes[k + 1], 1 if k % 2 else -1
            for s in (-1, 1):
                lace(at(d, s, -flip), at(e, s, flip), 0.031)
                lace(at(d, -flip, s), at(e, flip, s), 0.03)
    for s in (-1, 1):                                                                  # 先の滑車と、挟む板
        a, b = sorted((s * 0.13, s * 0.25))
        p.prism([(-16.6, 7.74), (-16.6, 8.26), (-17.5, 8.42), (-17.85, 8.3), (-17.98, 8.0), (-17.85, 7.7), (-17.5, 7.6)],
                a, b, "Yellow", 0.015)
        a, b = sorted((s * 0.055, s * 0.1))
        p.rod((a, -17.5, 8), (b, -17.5, 8), 0.36, "Steel", 28)
    p.rod((-0.07, -17.5, 8), (0.07, -17.5, 8), 0.3, "Steel", 28)
    p.rod((-0.31, -17.5, 8), (0.31, -17.5, 8), 0.085, "Steel", 14)
    p.rod((0.19, -17.3, 8.3), (0.19, -17.3, 8.5), 0.025, "Steel", 8)                     # 先の目印の灯り
    p.rod((0.19, -17.3, 8.48), (0.19, -17.3, 8.6), 0.055, "Paint", 12)
    return p


def rope():
    p = Part("Rope", "Tip", (0, -17.5, 8))
    p.rod((0, -17.5, 4), (0, -17.5, 8), 0.045, "Steel", 12)
    return p


def hook():
    p = Part("Hook", "Tip", (0, -17.5, 4))
    y = -17.5
    for s in (-1, 1):
        a, b = sorted((s * 0.09, s * 0.17))
        p.rod((a, y, 3.95), (b, y, 3.95), 0.3, "Yellow", 24)
    p.rod((-0.12, y, 3.95), (0.12, y, 3.95), 0.25, "Steel", 24)
    p.rod((-0.21, y, 3.95), (0.21, y, 3.95), 0.075, "Steel", 14)
    p.rod((0, y, 3.7), (0, y, 3.54), 0.13, "Steel", 16)
    turns = [radians(90 - 290 * k / 22) for k in range(23)]                             # かぎ
    path = [(0, y, 3.62), (0, y, 3.5)] + [(0, y + 0.23 * cos(t), 3.2 + 0.23 * sin(t)) for t in turns[2:]]
    radii = [0.06, 0.06] + [0.06 + 0.03 * sin(pi * min(k / 17, 1)) - 0.035 * max(0, (k - 15) / 7) for k in range(2, 23)]
    p.tube(path, radii, "Steel", 12)
    return p


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials = {}
    for name, (color, rough, metal) in MATERIALS.items():
        mat = bpy.data.materials.new(name)
        if not mat.node_tree:
            mat.use_nodes = True
        shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        shader.inputs["Base Color"].default_value = (*color, 1)
        shader.inputs["Roughness"].default_value = rough
        shader.inputs["Metallic"].default_value = metal
        mat.use_backface_culling = True
        materials[name] = mat
    objects = {}
    place("Crane", None, None, (0, 0, 0), objects)
    for make in (base, turntable, cabin, counterweight, boom):
        make().finish(materials, objects)
    place("Tip", None, "Boom", (0, -17.5, 8), objects)
    for make in (rope, hook):
        make().finish(materials, objects)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True, export_animations=False,
                              export_texcoords=False, export_cameras=False, export_lights=False)


if __name__ == "__main__":
    main()
