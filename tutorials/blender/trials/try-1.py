"""SPEC.mdの灯台を作り、同じフォルダにlighthouse.glbとして書き出す。単位はメートル。"""
import math
import os

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Matrix, Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lighthouse.glb")
SEGMENTS = 48  # 4の倍数にすると、X・Y方向の差し渡しが直径と一致する

BASE_TOP = 0.6
TOWER_LOW, TOWER_HIGH = 0.55, 8.6  # 上下の端は、土台と回廊の床に少し埋める
TOWER_R0, TOWER_R1 = 2.4, 1.5
DECK = 8.75
ROOF_TIP = 12.0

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


WHITE = material("White", (0.85, 0.84, 0.80), 0.7)
RED = material("Red", (0.55, 0.04, 0.03), 0.55)
STONE = material("Stone", (0.30, 0.29, 0.27), 0.9)
METAL = material("Metal", (0.06, 0.07, 0.08), 0.4, 0.8)
GLASS = material("Glass", (0.95, 0.72, 0.28), 0.12)
WOOD = material("Wood", (0.20, 0.09, 0.035), 0.75)

root = bpy.data.objects.new("Lighthouse", None)
bpy.context.scene.collection.objects.link(root)


class Part:
    """複数の閉じた形を集めて、1つのメッシュにする。頂点は世界の座標で置く。"""

    def __init__(self, name):
        self.name, self.bm, self.mats = name, bmesh.new(), []

    def face(self, verts, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        self.bm.faces.new(verts).material_index = self.mats.index(mat)

    def lathe(self, profile, mats, segments=SEGMENTS, center=(0, 0)):
        """(半径, 高さ)の並びをZ軸で回す。両端は、半径0なら1点、それ以外はふたで閉じる。"""
        rings = []
        for r, z in profile:
            count = 1 if r == 0 else segments
            angles = [math.tau * i / segments for i in range(count)]
            rings.append([self.bm.verts.new((center[0] + r * math.cos(a), center[1] + r * math.sin(a), z)) for a in angles])
        if not isinstance(mats, list):
            mats = [mats] * (len(profile) - 1)
        for low, high, mat in zip(rings, rings[1:], mats):
            for i in range(segments):
                j = (i + 1) % segments
                corners = [low[i % len(low)], low[j % len(low)], high[j % len(high)], high[i % len(high)]]
                self.face(list(dict.fromkeys(corners)), mat)
        for ring, mat in ((rings[0], mats[0]), (rings[-1], mats[-1])):
            if len(ring) > 1:
                self.face(ring, mat)

    def torus(self, radius, z, tube, mat, sides=8):
        rings = []
        for i in range(SEGMENTS):
            a = math.tau * i / SEGMENTS
            ring = []
            for k in range(sides):
                b = math.tau * k / sides
                r = radius + tube * math.cos(b)
                ring.append(self.bm.verts.new((r * math.cos(a), r * math.sin(a), z + tube * math.sin(b))))
            rings.append(ring)
        for i in range(SEGMENTS):
            a, b = rings[i], rings[(i + 1) % SEGMENTS]
            for k in range(sides):
                m = (k + 1) % sides
                self.face([a[k], b[k], b[m], a[m]], mat)

    def box(self, low, high, mat, angle=0.0):
        turn = Matrix.Rotation(angle, 3, "Z")
        v = [self.bm.verts.new(turn @ Vector((x, y, z)))
             for z in (low[2], high[2]) for x, y in ((low[0], low[1]), (high[0], low[1]), (high[0], high[1]), (low[0], high[1]))]
        for ids in ((0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self.face([v[i] for i in ids], mat)

    def arch(self, half, low, spring, out, mat, angle, border=0.0):
        """塔の壁の傾きに沿う、上が半円の板。borderを渡すと、その幅の枠にする。"""
        turn = Matrix.Rotation(angle, 3, "Z")

        def loop(inset, offset):
            w = half - inset
            shape = [(-w, low + inset), (w, low + inset)]
            shape += [(w * math.cos(math.pi * i / 12), spring + w * math.sin(math.pi * i / 12)) for i in range(13)]
            return [self.bm.verts.new(turn @ Vector((x, -tower_radius(z) - offset, z))) for x, z in shape]

        def bridge(a, b):
            for i in range(len(a)):
                j = (i + 1) % len(a)
                self.face([a[i], a[j], b[j], b[i]], mat)

        front, back = loop(0, out), loop(0, -0.25)
        bridge(front, back)
        if border:
            hole_front, hole_back = loop(border, out), loop(border, -0.25)
            bridge(hole_front, hole_back)
            bridge(front, hole_front)
            bridge(back, hole_back)
        else:
            self.face(front, mat)
            self.face(back, mat)

    def finish(self):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        for face in self.bm.faces:
            face.smooth = True
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for mat in self.mats:
            mesh.materials.append(mat)
        mesh.set_sharp_from_angle(angle=math.radians(30))
        obj = bpy.data.objects.new(self.name, mesh)
        obj.parent = root
        bpy.context.scene.collection.objects.link(obj)


def tower_radius(z):
    return TOWER_R0 + (TOWER_R1 - TOWER_R0) * (z - TOWER_LOW) / (TOWER_HIGH - TOWER_LOW)


base = Part("Base")
base.lathe([(3.2, 0), (3.2, 0.5), (3.1, BASE_TOP)], STONE)
base.box((-0.9, -3.55, 0), (0.9, -2.8, 0.4), STONE)  # 扉へ上がる段
base.box((-1.1, -3.9, 0), (1.1, -2.7, 0.2), STONE)
base.finish()

tower = Part("Tower")
levels = [TOWER_LOW, 3.2, 4.9, 6.6, TOWER_HIGH]
tower.lathe([(tower_radius(z), z) for z in levels], [WHITE, RED, WHITE, RED])
tower.finish()

gallery = Part("Gallery")
gallery.lathe([(1.4, 8.15), (1.62, 8.2), (1.7, 8.35), (2.05, 8.5), (2.15, 8.5), (2.15, DECK)], STONE)
gallery.finish()

railing = Part("Railing")
for height, tube in ((9.75, 0.04), (9.42, 0.022), (9.09, 0.022)):
    railing.torus(2.0, height, tube, METAL)
for i in range(16):
    a = math.tau * (i + 0.5) / 16
    railing.lathe([(0.028, DECK - 0.05), (0.028, 9.74)], METAL, 8, (2.0 * math.cos(a), 2.0 * math.sin(a)))
railing.finish()

lantern = Part("Lantern")
lantern.lathe([(1.15, DECK - 0.05), (1.15, 9.25), (1.0, 9.3), (1.0, 10.5), (1.12, 10.55), (1.12, 10.75)],
              [WHITE, WHITE, GLASS, METAL, METAL])
for i in range(8):
    lantern.box((0.95, -0.035, 9.2), (1.06, 0.035, 10.6), METAL, math.tau * (i + 0.5) / 8)
lantern.torus(1.02, 9.9, 0.03, METAL, 6)
lantern.finish()

roof = Part("Roof")
roof.lathe([(1.4, 10.65), (1.4, 10.75), (1.0, 11.08), (0.55, 11.35), (0.12, 11.5)], RED)
ball = [(0.15 * math.sin(math.pi * k / 8), 11.6 - 0.15 * math.cos(math.pi * k / 8)) for k in range(1, 8)]
roof.lathe([(0, 11.45), *ball, (0, 11.75)], METAL, 16)
roof.lathe([(0.03, 11.7), (0.025, 11.85), (0, ROOF_TIP)], METAL, 8)
roof.finish()

door = Part("Door")
door.arch(0.65, BASE_TOP - 0.03, 2.0, 0.14, STONE, 0, border=0.13)
door.arch(0.58, BASE_TOP - 0.01, 2.0, 0.05, WOOD, 0)
door.box((0.30, -2.42, 1.45), (0.36, -2.25, 1.65), METAL)
door.finish()

for i, (degrees, z) in enumerate(((0, 4.0), (50, 5.65), (-50, 7.3)), 1):
    window = Part(f"Window_{i:02d}")
    angle = math.radians(degrees)
    window.arch(0.36, z - 0.5, z + 0.15, 0.10, STONE, angle, border=0.09)
    window.arch(0.31, z - 0.45, z + 0.15, 0.03, GLASS, angle)
    window.finish()

bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True, export_animations=False)
