"""SPEC.mdの灯台を作り、同じフォルダのlighthouse.glbへ書き出す。"""
import os
from math import cos, pi, radians, sin

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Matrix, Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lighthouse.glb")
SEGMENTS = 48
TOWER_Z, TOWER_R = (0.58, 8.5), (2.4, 1.5)

bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color, roughness, metallic=0.0):
    mat = bpy.data.materials.new(name)
    if mat.node_tree is None:
        mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    mat.use_backface_culling = True
    return mat


WHITE = material("White", (0.85, 0.83, 0.78), 0.7)
RED = material("Red", (0.55, 0.04, 0.03), 0.55)
STONE = material("Stone", (0.32, 0.31, 0.29), 0.9)
METAL = material("Metal", (0.06, 0.07, 0.08), 0.4, 0.8)
GLASS = material("Glass", (0.95, 0.72, 0.28), 0.1)
WOOD = material("Wood", (0.2, 0.09, 0.035), 0.75)

root = bpy.data.objects.new("Lighthouse", None)
bpy.context.scene.collection.objects.link(root)


class Part:
    """1つの部品。閉じた形を足していき、最後にオブジェクトにする。"""

    def __init__(self, name, *mats):
        self.name, self.mats, self.bm = name, mats, bmesh.new()

    def face(self, verts, mat):
        self.bm.faces.new(verts).material_index = self.mats.index(mat)

    def lathe(self, profile, mats, segments=SEGMENTS, center=(0, 0)):
        """(半径, 高さ)の列をZ軸で回す。matsは1つか、区間ごとの列。両端はふさぐ。"""
        if not isinstance(mats, (list, tuple)):
            mats = [mats] * (len(profile) - 1)
        rings = []
        for r, z in profile:
            count = segments if r else 1
            rings.append([self.bm.verts.new((center[0] + r * cos(2 * pi * i / count), center[1] + r * sin(2 * pi * i / count), z)) for i in range(count)])
        for a, b, mat in zip(rings, rings[1:], mats):
            for i in range(segments):
                j = (i + 1) % segments
                corners = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
                self.face(list(dict.fromkeys(corners)), mat)
        for end, mat in ((rings[0], mats[0]), (rings[-1], mats[-1])):
            if len(end) > 1:
                self.face(end, mat)

    def torus(self, radius, tube, z, mat, sides=8):
        rings = []
        for i in range(SEGMENTS):
            a = 2 * pi * i / SEGMENTS
            rings.append([self.bm.verts.new(((radius + tube * cos(t)) * cos(a), (radius + tube * cos(t)) * sin(a), z + tube * sin(t)))
                          for t in (2 * pi * k / sides for k in range(sides))])
        for a, b in zip(rings, rings[1:] + rings[:1]):
            for k in range(sides):
                self.face([a[k], b[k], b[(k + 1) % sides], a[(k + 1) % sides]], mat)

    def prism(self, outline, back, front, frame, mat, hole=None):
        """(横, 縦)の輪郭を、手前から奥まで伸ばす。holeがあれば、輪にする。"""
        def loop(points, depth):
            return [self.bm.verts.new(frame @ Vector((x, -depth, z))) for x, z in points]

        n = len(outline)
        f, b = loop(outline, front), loop(outline, back)
        if hole:
            hf, hb = loop(hole, front), loop(hole, back)
        else:
            self.face(f, mat)
            self.face(b, mat)
        for i in range(n):
            j = (i + 1) % n
            self.face([f[i], f[j], b[j], b[i]], mat)
            if hole:
                self.face([hf[i], hf[j], hb[j], hb[i]], mat)
                self.face([f[i], f[j], hf[j], hf[i]], mat)
                self.face([b[i], b[j], hb[j], hb[i]], mat)

    def finish(self, origin=(0, 0, 0)):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        self.bm.transform(Matrix.Translation(-Vector(origin)))
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for mat in self.mats:
            mesh.materials.append(mat)
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=radians(35))
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.parent = root
        obj.location = origin


def arch(width, bottom, spring, steps=10):
    """下が四角く、上が半円の輪郭。springは半円の始まる高さ。"""
    r = width / 2
    return [(-r, bottom), (r, bottom)] + [(r * cos(pi * i / steps), spring + r * sin(pi * i / steps)) for i in range(steps + 1)]


def box(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


# 土台
base = Part("Base", STONE)
base.lathe([(3.3, 0), (3.3, 0.27), (3.24, 0.33), (2.95, 0.33), (2.95, 0.55), (2.9, 0.6)], STONE)
base.finish()

# 塔（赤と白の帯）
tower = Part("Tower", WHITE, RED)
bands = 5
tower.lathe([(TOWER_R[0] + (TOWER_R[1] - TOWER_R[0]) * i / bands, TOWER_Z[0] + (TOWER_Z[1] - TOWER_Z[0]) * i / bands) for i in range(bands + 1)],
            [WHITE if i % 2 == 0 else RED for i in range(bands)])
tower.finish()

# 回廊の床（下は塔から張り出す受け）
gallery = Part("Gallery", STONE)
gallery.lathe([(1.45, 8.05), (1.62, 8.05), (1.72, 8.2), (2.1, 8.45), (2.2, 8.48), (2.2, 8.66), (2.16, 8.7)], STONE)
gallery.finish()

# 手すり
railing = Part("Railing", METAL)
for i in range(16):
    a = 2 * pi * (i + 0.5) / 16
    railing.lathe([(0.032, 8.67), (0.032, 9.66)], METAL, 8, (2.05 * cos(a), 2.05 * sin(a)))
for z, tube in ((8.98, 0.02), (9.31, 0.02), (9.65, 0.042)):
    railing.torus(2.05, tube, z, METAL)
railing.finish()

# 灯室（腰壁・光るガラス・上の輪と、縦の桟）
lantern = Part("Lantern", WHITE, METAL, GLASS)
lantern.lathe([(1.2, 8.67), (1.2, 9.15), (1.26, 9.17), (1.26, 9.25), (1.1, 9.25), (1.1, 10.4), (1.22, 10.4), (1.22, 10.56)],
              [WHITE, METAL, METAL, METAL, GLASS, METAL, METAL])
for i in range(8):
    a = 2 * pi * (i + 0.5) / 8
    lantern.lathe([(0.045, 9.22), (0.045, 10.43)], METAL, 8, (1.11 * cos(a), 1.11 * sin(a)))
lantern.torus(1.11, 0.03, 9.83, METAL)
lantern.finish()

# 屋根（円すい・玉・避雷針）。先が12.0m
roof = Part("Roof", RED, METAL)
roof.lathe([(1.15, 10.52), (1.45, 10.5), (1.45, 10.58), (1.0, 10.92), (0.5, 11.22), (0.12, 11.4), (0.12, 11.46)], RED)
roof.lathe([(0, 11.4)] + [(0.15 * sin(pi * i / 8), 11.55 - 0.15 * cos(pi * i / 8)) for i in range(1, 8)] + [(0, 11.7)], METAL, 16)
roof.lathe([(0.03, 11.62), (0.022, 11.85), (0, 12.0)], METAL, 8)
roof.finish()

# 扉（マイナスY向き）
door = Part("Door", WOOD, STONE, METAL)
here = Matrix.Identity(4)
door.prism(arch(1.4, 0.56, 1.85), 1.9, 2.58, here, STONE, arch(1.06, 0.54, 1.85))
door.prism(arch(1.1, 0.57, 1.85), 1.95, 2.46, here, WOOD)
for z in (1.0, 1.75):
    door.prism(box(-0.5, 0.5, z, z + 0.08), 2.4, 2.485, here, METAL)
door.prism(box(0.33, 0.39, 1.3, 1.48), 2.42, 2.53, here, METAL)
door.finish((0, -2.4, 0.6))

# 窓（塔の壁の傾きに合わせ、らせん状に並べる）
slope = (TOWER_R[0] - TOWER_R[1]) / (TOWER_Z[1] - TOWER_Z[0])
for name, z, turn in (("Window_01", 3.2, 55), ("Window_02", 4.7, 0), ("Window_03", 6.3, -55)):
    a = radians(turn)
    r = TOWER_R[0] - slope * (z - TOWER_Z[0])
    spot = Vector((r * sin(a), -r * cos(a), z))
    out = Vector((sin(a), -cos(a), slope)).normalized()
    side = Vector((cos(a), sin(a), 0))
    frame = Matrix((side, -out, side.cross(-out))).transposed().to_4x4()
    frame.translation = spot
    window = Part(name, STONE, GLASS, METAL)
    window.prism(arch(0.72, -0.5, 0.2), -0.2, 0.09, frame, STONE, arch(0.5, -0.4, 0.2))
    window.prism(arch(0.54, -0.42, 0.2), -0.18, 0.02, frame, GLASS)
    window.prism(box(-0.02, 0.02, -0.43, 0.47), -0.1, 0.05, frame, METAL)
    window.prism(box(-0.27, 0.27, 0.0, 0.04), -0.11, 0.042, frame, METAL)
    window.prism(box(-0.44, 0.44, -0.58, -0.48), -0.21, 0.15, frame, STONE)
    window.finish(spot)

bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_apply=True, export_yup=True,
                          export_animations=False, export_cameras=False, export_lights=False)
