"""灯台の模型を作り、このファイルと同じフォルダにlighthouse.glbとして書き出す。単位はメートル。"""
import os
from math import cos, pi, radians, sin

import bpy  # bmeshより先に読む
import bmesh

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lighthouse.glb")
SIDES = 48
TOWER_LOW, TOWER_HIGH = 0.6, 9.0
RADIUS_LOW, RADIUS_HIGH = 2.4, 1.5

# 名前: (色, 粗さ, 金属らしさ)
MATERIALS = {
    "White": ((0.85, 0.83, 0.78), 0.7, 0.0),
    "Red": ((0.55, 0.045, 0.035), 0.55, 0.0),
    "Stone": ((0.30, 0.29, 0.27), 0.9, 0.0),
    "Iron": ((0.05, 0.06, 0.07), 0.4, 0.8),
    "Glass": ((0.95, 0.68, 0.25), 0.12, 0.0),
    "Wood": ((0.20, 0.09, 0.035), 0.75, 0.0),
}


def tower_radius(z):
    t = (z - TOWER_LOW) / (TOWER_HIGH - TOWER_LOW)
    return RADIUS_LOW + (RADIUS_HIGH - RADIUS_LOW) * t


class Part:
    """閉じた形をいくつか集めて、1つのメッシュにする。"""

    def __init__(self, name):
        self.name, self.verts, self.faces, self.slots = name, [], [], []
        self.materials = []

    def add(self, verts, faces, material):
        """materialは材質の名前か、面ごとの名前の列。"""
        start = len(self.verts)
        names = [material] * len(faces) if isinstance(material, str) else material
        self.verts += verts
        self.faces += [[start + i for i in face] for face in faces]
        for name in names:
            if name not in self.materials:
                self.materials.append(name)
            self.slots.append(self.materials.index(name))

    def lathe(self, profile, material, sides=SIDES):
        """(半径, 高さ)の列をZ軸のまわりに回す。両端は半径0で閉じる。materialは段ごとの列でもよい。"""
        verts, rings, faces, names = [], [], [], []
        for r, z in profile:
            count = sides if r else 1
            rings.append([len(verts) + i for i in range(count)])
            verts += [(r * sin(2 * pi * i / sides), -r * cos(2 * pi * i / sides), z) for i in range(count)]
        for step, (a, b) in enumerate(zip(rings, rings[1:])):
            for i in range(sides):
                j = (i + 1) % sides
                if len(a) == 1:
                    faces.append([a[0], b[j], b[i]])
                elif len(b) == 1:
                    faces.append([a[i], a[j], b[0]])
                else:
                    faces.append([a[i], a[j], b[j], b[i]])
                names.append(material if isinstance(material, str) else material[step])
        self.add(verts, faces, names)

    def torus(self, radius, thick, z, material, sides=8):
        verts = []
        for i in range(SIDES):
            a = 2 * pi * i / SIDES
            for k in range(sides):
                b = 2 * pi * k / sides
                r = radius + thick * cos(b)
                verts.append((r * sin(a), -r * cos(a), z + thick * sin(b)))
        faces = [[i * sides + k, (i + 1) % SIDES * sides + k,
                  (i + 1) % SIDES * sides + (k + 1) % sides, i * sides + (k + 1) % sides]
                 for i in range(SIDES) for k in range(sides)]
        self.add(verts, faces, material)

    def prism(self, front, back, material, faces=None):
        """同じ数の点を持つ表と裏をつなぐ。facesを渡すと、ふたをその面に分ける。"""
        n = len(front)
        caps = faces or [list(range(n))]
        sides = [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
        self.add(front + back, caps + [[n + i for i in reversed(cap)] for cap in caps] + sides, material)

    def box(self, x, y, z, material, angle=0.0):
        """x・y・zはそれぞれ(小, 大)。angleだけZ軸のまわりに回した位置に置く。"""
        corner = [(x[0], y[0]), (x[1], y[0]), (x[1], y[1]), (x[0], y[1])]
        self.prism([(*turn(px, py, angle), z[0]) for px, py in corner],
                   [(*turn(px, py, angle), z[1]) for px, py in corner], material)

    def build(self, root, materials):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        for name in self.materials:
            mesh.materials.append(materials[name])
        mesh.polygons.foreach_set("material_index", self.slots)
        work = bmesh.new()
        work.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(work, faces=work.faces[:])
        for face in work.faces:
            face.smooth = True
        work.to_mesh(mesh)
        work.free()
        mesh.set_sharp_from_angle(angle=radians(32))
        mesh.update()
        item = bpy.data.objects.new(self.name, mesh)
        item.parent = root
        bpy.context.collection.objects.link(item)


def turn(x, y, angle):
    return x * cos(angle) - y * sin(angle), x * sin(angle) + y * cos(angle)


def arch(half, low, spring, steps=12):
    """下が平らで上が半円の輪郭。右下から反時計回りに左下まで。"""
    curve = [(half * cos(pi * i / steps), spring + half * sin(pi * i / steps)) for i in range(steps + 1)]
    return [(half, low), *curve, (-half, low)]


def on_wall(points, offset, angle):
    """(横, 高さ)の点を、塔の壁の傾きに沿わせ、offsetだけ外へ出す。angle 0がマイナスY。"""
    return [(*turn(x, -(tower_radius(z) + offset), angle), z) for x, z in points]


def opening(part, half, low, spring, border, fill, angle=0.0):
    """アーチ形の枠と、その内側の板。"""
    outer, inner = arch(half + border, low, spring), arch(half, low, spring)
    n = len(outer)
    outline = outer + inner[::-1]
    caps = [[i, i + 1, 2 * n - 2 - i, 2 * n - 1 - i] for i in range(n - 1)]
    part.prism(on_wall(outline, 0.12, angle), on_wall(outline, -0.35, angle), "Stone", caps)
    # 板は枠の中へ少し差し込み、辺が重ならないようにする
    panel = arch(half + border * 0.4, low + 0.013, spring)
    part.prism(on_wall(panel, 0.04, angle), on_wall(panel, -0.3, angle), fill)


def bar(part, x, z, offset, material, angle=0.0):
    """壁に沿った角材。"""
    points = [(x[0], z[0]), (x[1], z[0]), (x[1], z[1]), (x[0], z[1])]
    part.prism(on_wall(points, offset[0], angle), on_wall(points, offset[1], angle), material)


def make_parts():
    base = Part("Base")
    base.lathe([(0, 0), (3.0, 0), (3.0, 0.5), (2.9, 0.6), (0, 0.6)], "Stone")
    base.box((-0.95, 0.95), (-3.32, -2.5), (0, 0.4), "Stone")
    base.box((-1.15, 1.15), (-3.65, -2.4), (0, 0.2), "Stone")

    tower = Part("Tower")
    bands = ["White", "Red", "White", "Red", "White"]
    levels = [TOWER_LOW + (TOWER_HIGH - TOWER_LOW) * i / len(bands) for i in range(len(bands) + 1)]
    tower.lathe([(0, TOWER_LOW), *((tower_radius(z), z) for z in levels), (0, TOWER_HIGH)],
                ["White", *bands, "White"])

    gallery = Part("Gallery")
    gallery.lathe([(0, 8.55), (1.4, 8.55), (1.62, 8.72), (1.95, 8.98), (2.1, 9.0), (2.1, 9.18), (2.06, 9.22), (0, 9.22)],
                  "Stone")

    railing = Part("Railing")
    for z, thick in ((9.6, 0.025), (9.93, 0.025), (10.26, 0.04)):
        railing.torus(1.95, thick, z, "Iron")
    for i in range(16):
        railing.box((-0.028, 0.028), (-1.978, -1.922), (9.15, 10.27), "Iron", 2 * pi * (i + 0.5) / 16)

    lantern = Part("Lantern")
    lantern.lathe([(0, 9.15), (1.12, 9.15), (1.12, 9.62), (1.06, 9.68), (0, 9.68)], "White")
    lantern.lathe([(0, 9.6), (0.95, 9.6), (0.95, 10.88), (0, 10.88)], "Glass")
    lantern.torus(0.95, 0.03, 10.24, "Iron")
    for i in range(8):
        lantern.box((-0.035, 0.035), (-1.0, -0.9), (9.63, 10.87), "Iron", 2 * pi * (i + 0.5) / 8)

    roof = Part("Roof")
    ball = [(0.14 * sin(a), 11.64 - 0.14 * cos(a)) for a in (radians(d) for d in range(30, 166, 27))]
    roof.lathe([(0, 10.8), (1.28, 10.8), (1.32, 10.84), (1.32, 10.9), (0.95, 11.12), (0.5, 11.36), (0.1, 11.5),
                *ball, (0.03, 11.8), (0, 12.0)], "Red")

    door = Part("Door")
    opening(door, 0.5, 0.58, 1.95, 0.14, "Wood")
    for x in (-0.25, 0.0, 0.25):  # 板の継ぎ目を押さえる細い桟
        bar(door, (x - 0.015, x + 0.015), (0.62, 2.1), (0.055, -0.1), "Wood")
    for z in (0.95, 1.8):
        bar(door, (-0.46, 0.46), (z, z + 0.09), (0.07, -0.12), "Iron")
    bar(door, (0.33, 0.39), (1.3, 1.48), (0.11, -0.05), "Iron")

    parts = [base, tower, gallery, railing, lantern, roof, door]
    for i, (z, degrees) in enumerate(((3.9, 0), (5.45, 50), (7.0, 0)), 1):
        window, angle = Part(f"Window_{i:02}"), radians(degrees)
        opening(window, 0.25, z, z + 0.6, 0.09, "Glass", angle)
        bar(window, (-0.42, 0.42), (z - 0.1, z + 0.02), (0.18, -0.32), "Stone", angle)
        bar(window, (-0.02, 0.02), (z - 0.03, z + 0.87), (0.075, -0.2), "Iron", angle)
        bar(window, (-0.27, 0.27), (z + 0.42, z + 0.46), (0.07, -0.22), "Iron", angle)
        parts.append(window)
    return parts


def make_material(name, color, roughness, metallic):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.use_backface_culling = True
    shader = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return material


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials = {name: make_material(name, *values) for name, values in MATERIALS.items()}
    root = bpy.data.objects.new("Lighthouse", None)
    bpy.context.collection.objects.link(root)
    for part in make_parts():
        part.build(root, materials)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True)


if __name__ == "__main__":
    main()
