"""港のクレーンの模型を作り、同じフォルダにcrane.glbとして書き出す。寸法と条件はSPEC.mdを参照。

形はすべて世界の座標（メートル）で組み立て、最後に部品の原点の分だけずらす。
"""
import os
from math import cos, pi, radians, sin

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Vector
from mathutils.kdtree import KDTree

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "crane.glb")
PIVOT = Vector((0, -1.5, 8))  # 腕の根元の軸
TIP = Vector((0, -17.5, 8))
HOOK = Vector((0, -17.5, 4))

# 名前: (色（リニア）, 粗さ, 金属らしさ)
MATERIALS = {
    "Paint": ((0.80, 0.23, 0.025), 0.45, 0.0),
    "Frame": ((0.60, 0.62, 0.60), 0.55, 0.0),
    "Steel": ((0.42, 0.43, 0.45), 0.42, 0.9),
    "Dark": ((0.035, 0.04, 0.045), 0.65, 0.0),
    "Concrete": ((0.30, 0.29, 0.27), 0.92, 0.0),
    "Glass": ((0.03, 0.09, 0.12), 0.08, 0.0),
}


class Part:
    """閉じた形を集めて、1つのメッシュにする。"""

    def __init__(self, name, origin):
        self.name, self.origin = name, Vector(origin)
        self.verts, self.faces, self.slots, self.smooth, self.shell = [], [], [], [], []
        self.used, self.count = [], 0

    def add(self, mesh, material, smooth=False):
        """1つの閉じた形を足す。面の向きは、体積が正になるようにそろえる。"""
        bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces[:])
        if mesh.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(mesh, faces=mesh.faces[:])
        if material not in self.used:
            self.used.append(material)
        start = len(self.verts)
        mesh.verts.index_update()
        self.verts += [v.co.copy() for v in mesh.verts]
        self.shell += [self.count] * len(mesh.verts)
        for face in mesh.faces:
            self.faces.append([start + v.index for v in face.verts])
            self.slots.append(self.used.index(material))
            self.smooth.append(smooth)
        self.count += 1
        mesh.free()

    def box(self, low, high, material, bevel=0.03):
        """角を落とした箱。"""
        low, high = Vector(low), Vector(high)
        mesh = bmesh.new()
        bmesh.ops.create_cube(mesh, size=1)
        for v in mesh.verts:
            v.co = Vector((low[i] + (v.co[i] + 0.5) * (high[i] - low[i]) for i in range(3)))
        if bevel:
            bmesh.ops.bevel(mesh, geom=mesh.edges[:], offset=bevel, segments=1, affect="EDGES")
        self.add(mesh, material)

    def prism(self, outline, x0, x1, material, bevel=0.0):
        """YZ平面の輪郭を、X方向に押し出した板。"""
        mesh = bmesh.new()
        rings = [[mesh.verts.new((x, y, z)) for y, z in outline] for x in (x0, x1)]
        self.skin(mesh, rings)
        if bevel:
            bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces[:])
            bmesh.ops.bevel(mesh, geom=mesh.edges[:], offset=bevel, segments=1, affect="EDGES")
        self.add(mesh, material)

    @staticmethod
    def skin(mesh, rings):
        for a, b in zip(rings, rings[1:]):
            for i in range(len(a)):
                j = (i + 1) % len(a)
                mesh.faces.new((a[i], a[j], b[j], b[i]))
        mesh.faces.new(rings[0])
        mesh.faces.new(rings[-1][::-1])

    def tube(self, points, radius, material, sides=8, up=(0, 0, 1), square=None):
        """点の列に沿った管。squareに(幅, 高さ)を渡すと角材になる。"""
        points = [Vector(p) for p in points]
        radii = radius if isinstance(radius, (list, tuple)) else [radius] * len(points)
        mesh, rings = bmesh.new(), []
        for i, point in enumerate(points):
            way = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
            guide = Vector(up) if abs(way.dot(Vector(up))) < 0.95 else Vector((0, 1, 0))
            side = way.cross(guide).normalized()
            top = side.cross(way)
            if square:
                w, h = square[0] / 2, square[1] / 2
                around = [(w, h), (-w, h), (-w, -h), (w, -h)]
            else:
                around = [(radii[i] * cos(2 * pi * (k + 0.5) / sides), radii[i] * sin(2 * pi * (k + 0.5) / sides))
                          for k in range(sides)]
            rings.append([mesh.verts.new(point + side * a + top * b) for a, b in around])
        self.skin(mesh, rings)
        self.add(mesh, material, smooth=not square)

    def lathe(self, center, axis, profile, material, sides=32):
        """(軸に沿った位置, 半径)の列を、軸のまわりに回した形。"""
        axis = Vector(axis)
        side = axis.orthogonal().normalized()
        other = axis.cross(side)
        mesh = bmesh.new()
        rings = [[mesh.verts.new(Vector(center) + axis * t + (side * cos(2 * pi * k / sides) + other * sin(2 * pi * k / sides)) * r)
                  for k in range(sides)] for t, r in profile]
        self.skin(mesh, rings)
        self.add(mesh, material, smooth=True)

    def finish(self, materials):
        """違う形の頂点が重なっていないかを確かめて、メッシュにする。"""
        tree = KDTree(len(self.verts))
        for i, v in enumerate(self.verts):
            tree.insert(v, i)
        tree.balance()
        for i, v in enumerate(self.verts):
            for _, j, _ in tree.find_range(v, 5e-4):
                if j != i:
                    raise ValueError(f"{self.name}: 頂点が重なっている {tuple(v)}（形{self.shell[i]}と{self.shell[j]}）")
        data = bpy.data.meshes.new(self.name)
        data.from_pydata([v - self.origin for v in self.verts], [], self.faces)
        for name in self.used:
            data.materials.append(materials[name])
        data.polygons.foreach_set("material_index", self.slots)
        data.set_sharp_from_angle(angle=radians(50))  # すべての面を滑らかにするので、平らな面はこのあとで戻す
        data.polygons.foreach_set("use_smooth", self.smooth)
        data.update()
        return data


def railing(part, posts, base, height, material, close=False):
    """手すり。postsは支柱の(x, y)の列。"""
    for x, y in posts:
        part.tube([(x, y, base - 0.03), (x, y, base + height - 0.01)], 0.025, material, 6)
    ends = posts + posts[:1] if close else posts
    for a, b in zip(ends, ends[1:]):
        # 端を少し伸ばし、隣の横棒と頂点が重ならないようにする
        way = (Vector(b) - Vector(a)).normalized() * 0.012
        a, b = Vector(a) - way, Vector(b) + way
        for level in (0.5, 1.0):
            z = base + height * level
            part.tube([(*a, z), (*b, z)], 0.028 if level == 1 else 0.02, material, 6)


def build_base():
    part = Part("Base", (0, 0, 0))
    leg = {}
    for sx in (-1, 1):
        # レールの上を走る台車と、それをつなぐ梁
        part.box((sx * 2.5 - 0.24, -2.75, 0.72), (sx * 2.5 + 0.24, 2.75, 1.2), "Frame", 0.04)
        for sy in (-1, 1):
            part.box((sx * 2.5 - 0.2, sy * 2.1 - 0.78, 0.36), (sx * 2.5 + 0.2, sy * 2.1 + 0.78, 0.8), "Dark", 0.05)
            for dy in (-0.42, 0.42):
                part.lathe((sx * 2.5, sy * 2.1 + dy, 0.32), (1, 0, 0),
                           [(-0.27, 0.12), (-0.25, 0.32), (0.25, 0.32), (0.27, 0.12)], "Steel", 20)
            foot, head = Vector((sx * 2.48, sy * 2.2, 1.0)), Vector((sx * 1.65, sy * 1.65, 4.6))
            leg[sx, sy] = (foot, head)
            part.tube([foot, head], 0, "Frame", up=(0, 1, 0), square=(0.44, 0.44))

    def on(key, t):
        return leg[key][0].lerp(leg[key][1], t)

    for s in (-1, 1):
        # 脚どうしをつなぐ横の梁と、筋かい。通り道になる側（Y側）には筋かいを付けない
        part.tube([on((-1, s), 0.62), on((1, s), 0.62)], 0, "Frame", square=(0.26, 0.3))
        part.tube([on((s, -1), 0.5), on((s, 1), 0.5)], 0, "Frame", square=(0.22, 0.26))
        for a, b in ((-1, 1), (1, -1)):
            part.tube([on((s, a), 0.07) + Vector((a * 0.03, 0, 0)), on((s, b), 0.47) + Vector((a * 0.03, 0, 0))], 0.06, "Steel", 8)
    # 上の床と手すり
    part.box((-2.3, -2.3, 4.5), (2.3, 2.3, 4.78), "Frame", 0.04)
    rim = 2.2
    posts = [(0.4, rim), (1.3, rim), (rim, rim), (rim, 0.75), (rim, -0.75), (rim, -rim), (0.75, -rim), (-0.75, -rim),
             (-rim, -rim), (-rim, -0.75), (-rim, 0.75), (-rim, rim), (-1.3, rim), (-0.4, rim)]
    railing(part, posts, 4.78, 0.88, "Steel")
    # 旋回する部分を受ける柱
    part.lathe((0, 0, 0), (0, 0, 1), [(4.7, 1.75), (4.95, 1.75), (5.2, 1.5), (5.72, 1.5), (5.74, 1.68), (5.97, 1.68), (6.0, 1.65)], "Frame", 40)
    for k in range(12):
        a = 2 * pi * (k + 0.5) / 12
        way = Vector((cos(a), sin(a), 0))
        part.tube([way * 1.4 + Vector((0, 0, 5.46)), way * 1.62 + Vector((0, 0, 5.46))], 0, "Frame", square=(0.06, 0.6))
    # はしご
    for x in (-0.25, 0.25):
        part.tube([(x, 2.42, 0.35), (x, 2.42, 5.6)], 0.03, "Steel", 6)
        for z in (3.23, 4.64):
            part.tube([(x, 2.42, z), (x, 1.9, z)], 0.022, "Steel", 6)
    for k in range(17):
        part.tube([(-0.25, 2.42, 0.55 + k * 0.29), (0.25, 2.42, 0.55 + k * 0.29)], 0.016, "Steel", 5)
    return part


def build_turntable():
    part = Part("Turntable", (0, 0, 6))
    part.lathe((0, 0, 0), (0, 0, 1), [(5.86, 1.45), (6.04, 1.45), (6.05, 1.6), (6.27, 1.6), (6.3, 1.56)], "Steel", 40)
    part.box((-1.6, -2.7, 6.24), (1.6, 2.4, 6.6), "Paint", 0.04)
    part.box((1.4, -2.95, 6.36), (2.62, 0.95, 6.56), "Paint", 0.03)  # 運転室の床
    # 腕の根元を両側から支える板と、軸
    outline = [(-2.55, 6.5), (-0.45, 6.5), (-1.08, 8.22), (-1.28, 8.42), (-1.72, 8.42), (-1.92, 8.22)]
    for s in (-1, 1):
        part.prism(outline, s * 0.6, s * 0.76, "Paint", 0.015)
        part.prism([(-1.56, 6.55), (-1.44, 6.55), (-1.44, 7.7), (-1.56, 7.7)], s * 0.74, s * 0.95, "Paint")
        part.lathe((s * 0.7, PIVOT.y, PIVOT.z), (s, 0, 0), [(-0.12, 0.3), (0.1, 0.3), (0.13, 0.26)], "Steel", 24)
    part.lathe(PIVOT, (1, 0, 0), [(-0.9, 0.12), (-0.88, 0.15), (0.88, 0.15), (0.9, 0.12)], "Steel", 20)
    # 機械室
    part.box((-1.42, -0.2, 6.5), (0.95, 2.05, 8.1), "Frame", 0.05)
    part.box((-1.5, -0.28, 8.06), (1.03, 2.13, 8.2), "Paint", 0.03)
    for k in range(7):
        z = 6.95 + k * 0.13
        part.box((-1.47, 0.95, z), (-1.38, 1.8, z + 0.07), "Dark", 0.0)
    part.box((-1.45, 0.05, 6.68), (-1.39, 0.7, 7.9), "Paint", 0.01)
    part.tube([(-1.5, 0.6, 7.2), (-1.5, 0.6, 7.4)], 0.02, "Steel", 6)
    part.box((0.9, 0.95, 6.95), (1.0, 1.8, 7.8), "Dark", 0.02)
    part.tube([(-0.9, 1.5, 8.1), (-0.9, 1.5, 8.62), (-0.9, 1.56, 8.74), (-0.9, 1.72, 8.8)], 0.07, "Dark", 10)
    railing(part, [(-1.53, -0.35), (-1.53, -1.45), (-1.53, -2.62), (-0.85, -2.62)], 6.6, 0.95, "Steel")
    railing(part, [(1.15, 0.87), (2.54, 0.87), (2.54, -0.55)], 6.56, 0.95, "Steel")
    return part


def build_cabin():
    part = Part("Cabin", (1.75, -1.85, 6.56))
    x0, x1, y0, y1 = 1.08, 2.46, -2.85, -0.85
    part.box((x0, y0, 6.52), (x1, y1, 7.32), "Paint", 0.05)
    part.box((x0 + 0.06, y0 + 0.06, 7.2), (x1 - 0.06, y1 - 0.06, 8.6), "Glass", 0.03)
    for x in (x0 + 0.07, x1 - 0.07):
        for y in (y0 + 0.07, -1.75, y1 - 0.07):
            part.box((x - 0.06, y - 0.055, 7.25), (x + 0.06, y + 0.055, 8.62), "Paint", 0.012)
    part.box((x0 + 0.02, y1 - 0.12, 7.22), (x1 - 0.02, y1 - 0.01, 8.58), "Paint", 0.012)  # 後ろの壁
    part.box((x0 - 0.05, y0 - 0.2, 8.56), (x1 + 0.05, y1 + 0.05, 8.72), "Frame", 0.04)
    part.tube([(x1 + 0.05, -1.6, 7.15), (x1 + 0.05, -1.3, 7.15)], 0.022, "Steel", 6)
    part.box((1.5, -1.9, 8.68), (2.05, -1.3, 8.9), "Frame", 0.04)  # 空調
    for x in (1.35, 2.2):
        part.box((x - 0.12, y0 - 0.18, 8.7), (x + 0.12, y0 - 0.02, 8.88), "Dark", 0.02)
    return part


def build_counterweight():
    part = Part("Counterweight", (0, 2.8, 6.6))
    for s in (-1, 1):
        part.box((s * 0.9 - 0.14, 1.9, 6.3), (s * 0.9 + 0.14, 3.3, 6.54), "Paint", 0.03)
    for k in range(3):
        z = 6.52 + k * 0.52
        part.box((-1.55, 2.25, z), (1.55, 3.4, z + 0.5), "Concrete", 0.06)
    part.box((-1.4, 2.35, 6.6), (1.4, 3.3, 8.0), "Dark", 0.0)
    for s in (-1, 1):
        part.box((s * 0.95 - 0.09, 2.21, 6.48), (s * 0.95 + 0.09, 3.44, 8.12), "Paint", 0.02)
        part.tube([(s * 0.95, 2.6, 8.08), (s * 0.95, 2.6, 8.26), (s * 0.95, 2.7, 8.32), (s * 0.95, 2.95, 8.32),
                   (s * 0.95, 3.05, 8.26), (s * 0.95, 3.05, 8.08)], 0.035, "Steel", 6, up=(1, 0, 0))
    return part


def build_boom():
    part = Part("Boom", PIVOT)

    def at(u, x, h):
        """根元の軸からの距離u、横x、高さhの点。"""
        return Vector((x, PIVOT.y - u, PIVOT.z + h))

    # (距離, 幅の半分, 高さの半分)。先と根元を細くする
    shape = [(0.35, 0.44, 0.2), (4.0, 0.5, 0.58), (9.0, 0.5, 0.58), (15.2, 0.2, 0.2)]

    def size(u):
        for (a, w0, h0), (b, w1, h1) in zip(shape, shape[1:]):
            if u <= b:
                t = (u - a) / (b - a)
                return w0 + (w1 - w0) * t, h0 + (h1 - h0) * t
        return shape[-1][1:]

    corners = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
    for sx, sz in corners:
        part.tube([at(u, sx * w, sz * h) for u, w, h in shape], [0.075, 0.08, 0.075, 0.055], "Paint", 8)
    count = 15
    stations = [1.0 + (14.9 - 1.0) * k / count for k in range(count + 1)]

    def node(k, corner):
        w, h = size(stations[k])
        return at(stations[k], corner[0] * w, corner[1] * h)

    for k in range(count + 1):
        for i in range(4):
            a, b = node(k, corners[i]), node(k, corners[(i + 1) % 4])
            # 縦と横の材で端の長さを変え、頂点が重ならないようにする
            trim = (b - a).normalized() * (0.015 if i % 2 else 0)
            part.tube([a + trim, b - trim], 0.032, "Paint", 6, up=(0, 1, 0))
            if k < count:  # 斜めの材は、1こまごとに向きを変える
                c, d = node(k + 1, corners[i]), node(k + 1, corners[(i + 1) % 4])
                ends = (a, d) if k % 2 else (b, c)
                way = (ends[1] - ends[0]).normalized() * (0.02 + 0.007 * i + 0.003 * (k % 2))
                part.tube([ends[0] + way, ends[1] - way], 0.028, "Paint", 6)
    # 根元の板と軸受け
    foot = [(0.38, 0), (0.28, 0.27), (0, 0.38), (-0.9, 0.36), (-1.35, 0.4), (-1.35, -0.4), (-0.9, -0.36), (0, -0.38), (0.28, -0.27)]
    for s in (-1, 1):
        part.prism([(PIVOT.y + y, PIVOT.z + z) for y, z in foot], s * 0.38, s * 0.5, "Paint", 0.012)
    part.lathe(PIVOT, (1, 0, 0), [(-0.56, 0.27), (0.56, 0.27)], "Steel", 24)
    # 先の板と滑車。ロープは滑車の軸から真下へ下がる
    head = [(1.3, 0.24), (0.1, 0.3), (-0.22, 0.24), (-0.36, 0), (-0.22, -0.24), (0.1, -0.3), (1.3, -0.24)]
    for s in (-1, 1):
        part.prism([(TIP.y + y, TIP.z + z) for y, z in head], s * 0.15, s * 0.21, "Paint", 0.01)
    part.lathe(TIP, (1, 0, 0), [(-0.1, 0.36), (-0.07, 0.38), (-0.03, 0.31), (0.03, 0.31), (0.07, 0.38), (0.1, 0.36)], "Steel", 28)
    part.lathe(TIP, (1, 0, 0), [(-0.27, 0.08), (0.27, 0.08)], "Dark", 14)
    part.tube([TIP + Vector((0, 0.05, 0.3)), TIP + Vector((0, 0.05, 0.5))], 0.03, "Steel", 6)
    part.lathe(TIP + Vector((0, 0.05, 0.48)), (0, 0, 1), [(0, 0.06), (0.1, 0.06), (0.14, 0.03)], "Dark", 10)  # 標識灯
    part.box(TIP + Vector((-0.2, 0.0, 0.24)), TIP + Vector((0.2, 0.1, 0.31)) + Vector((0, 0, 0.09)), "Paint", 0.01)
    return part


def build_rope():
    part = Part("Rope", TIP)
    part.lathe(TIP, (0, 0, 1), [(-4, 0.05), (0, 0.05)], "Steel", 12)
    return part


def build_hook():
    part = Part("Hook", HOOK)

    def at(x, y, z):
        return HOOK + Vector((x, y, z))

    # ロープを受ける金具と、左右のおもり
    part.lathe(HOOK, (0, 0, 1), [(-0.1, 0.1), (0.2, 0.1), (0.3, 0.075)], "Steel", 14)
    outline = [(-0.17, 0.12), (0.17, 0.12), (0.24, 0.02), (0.24, -0.28), (0.14, -0.42), (-0.14, -0.42), (-0.24, -0.28), (-0.24, 0.02)]
    for s in (-1, 1):
        part.prism([(HOOK.y + y, HOOK.z + z) for y, z in outline], s * 0.09, s * 0.2, "Paint", 0.02)
    part.box(at(-0.1, -0.13, -0.36), at(0.1, 0.13, 0.06), "Dark", 0.02)
    part.lathe(at(0, 0, -0.12), (1, 0, 0), [(-0.24, 0.07), (0.24, 0.07)], "Steel", 14)
    part.lathe(HOOK, (0, 0, 1), [(-0.5, 0.085), (-0.47, 0.11), (-0.34, 0.11)], "Steel", 14)
    # かぎ。先へ向かって細くする
    points, radii = [at(0, 0, -0.44), at(0, 0, -0.56)], [0.05, 0.05]
    steps = 14
    for k in range(steps + 1):
        a = radians(62 - 262 * k / steps)
        points.append(at(0.2 * cos(a), 0, -0.85 + 0.2 * sin(a)))
        t = k / steps
        radii.append(0.052 + 0.026 * sin(pi * min(t * 1.15, 1)) - 0.03 * max(0, t - 0.6) / 0.4)
    part.tube(points, radii, "Steel", 10, up=(0, 1, 0))
    part.tube([at(0.0, 0, -0.57), at(-0.17, 0, -0.79)], 0.016, "Dark", 6, up=(0, 1, 0))  # 外れ止め
    return part


def make_materials():
    made = {}
    for name, (color, rough, metal) in MATERIALS.items():
        material = bpy.data.materials.new(name)
        if material.node_tree is None:
            material.use_nodes = True
        shader = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        shader.inputs["Base Color"].default_value = (*color, 1)
        shader.inputs["Roughness"].default_value = rough
        shader.inputs["Metallic"].default_value = metal
        material.diffuse_color = (*color, 1)
        material.use_backface_culling = True
        made[name] = material
    return made


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials = make_materials()
    objects, places = {}, {}

    def place(name, data, origin, parent):
        item = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(item)
        item.location = Vector(origin) - (places[parent] if parent else Vector())
        item.parent = objects[parent] if parent else None
        objects[name], places[name] = item, Vector(origin)

    place("Crane", None, (0, 0, 0), None)
    for make, parent in ((build_base, "Crane"), (build_turntable, "Crane"), (build_cabin, "Turntable"),
                         (build_counterweight, "Turntable"), (build_boom, "Turntable")):
        part = make()
        place(part.name, part.finish(materials), part.origin, parent)
    place("Tip", None, TIP, "Boom")
    for make in (build_rope, build_hook):
        part = make()
        place(part.name, part.finish(materials), part.origin, "Tip")
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_animations=False, export_yup=True)


if __name__ == "__main__":
    main()
