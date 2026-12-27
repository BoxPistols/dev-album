"""灯台の模型を作り、同じフォルダのlighthouse.glbに書き出す。単位はメートル、扉は-Y向き。"""
import math
import os

import bpy  # bmeshより先に読む
import bmesh

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lighthouse.glb")
SEGMENTS = 48  # 4の倍数にすると、X・Y方向の差し渡しが直径と一致する
TOWER_Z = (0.48, 8.5)  # 下端は土台、上端は回廊の中に少し埋める
TOWER_R = (2.4, 1.5)
FRONT = math.radians(-90)

# 名前: (色, 粗さ, 金属らしさ)
MATERIALS = {
    "White": ((0.85, 0.83, 0.78), 0.7, 0.0),
    "Red": ((0.55, 0.04, 0.03), 0.55, 0.0),
    "Stone": ((0.32, 0.31, 0.29), 0.9, 0.0),
    "Metal": ((0.06, 0.07, 0.08), 0.4, 0.8),
    "Glass": ((0.95, 0.68, 0.25), 0.1, 0.0),
    "Wood": ((0.20, 0.09, 0.04), 0.75, 0.0),
}
SLOT = {name: i for i, name in enumerate(MATERIALS)}


def tower_radius(z):
    t = (z - TOWER_Z[0]) / (TOWER_Z[1] - TOWER_Z[0])
    return TOWER_R[0] + (TOWER_R[1] - TOWER_R[0]) * t


def lathe(bm, profile, material, segments=SEGMENTS, center=(0, 0)):
    """(半径, 高さ)の並びをZ軸で回す。両端は軸上の点か、円のふたで閉じる。materialは段ごとの並びでもよい。"""
    rings = []
    for r, z in profile:
        count = segments if r > 0 else 1
        rings.append([bm.verts.new((center[0] + r * math.cos(math.tau * i / segments),
                                    center[1] + r * math.sin(math.tau * i / segments), z)) for i in range(count)])
    names = [material] * (len(rings) - 1) if isinstance(material, str) else material
    for a, b, name in zip(rings, rings[1:], names):
        for i in range(segments):
            j = (i + 1) % segments
            corners = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            bm.faces.new(list(dict.fromkeys(corners))).material_index = SLOT[name]
    for ring, name in ((rings[0], names[0]), (rings[-1], names[-1])):
        if len(ring) > 1:
            bm.faces.new(ring).material_index = SLOT[name]


def torus(bm, radius, z, thick, material, sides=8):
    rings = []
    for i in range(SEGMENTS):
        a = math.tau * i / SEGMENTS
        ring = []
        for k in range(sides):
            b = math.tau * k / sides
            r = radius + thick * math.cos(b)
            ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z + thick * math.sin(b))))
        rings.append(ring)
    for i in range(SEGMENTS):
        a, b = rings[i], rings[(i + 1) % SEGMENTS]
        for k in range(sides):
            m = (k + 1) % sides
            bm.faces.new((a[k], b[k], b[m], a[m])).material_index = SLOT[material]


def placed(angle, u, d, z):
    """塔の軸から外向きにd、横にu、高さzの点。"""
    c, s = math.cos(angle), math.sin(angle)
    return (d * c - u * s, d * s + u * c, z)


def prism(bm, outline, angle, back, front, material):
    """(横, 高さ)の輪郭を、塔の外向きに押し出す。"""
    a = [bm.verts.new(placed(angle, u, back, z)) for u, z in outline]
    b = [bm.verts.new(placed(angle, u, front, z)) for u, z in outline]
    faces = [bm.faces.new(a), bm.faces.new(b)]
    for i in range(len(a)):
        j = (i + 1) % len(a)
        faces.append(bm.faces.new((a[i], a[j], b[j], b[i])))
    for face in faces:
        face.material_index = SLOT[material]


def box(bm, u0, u1, z0, z1, angle, back, front, material):
    prism(bm, [(u0, z0), (u1, z0), (u1, z1), (u0, z1)], angle, back, front, material)


def arch(half, bottom, spring, steps=12):
    """上が半円の輪郭。右下から左下へ。"""
    curve = [(half * math.cos(math.pi * i / steps), spring + half * math.sin(math.pi * i / steps)) for i in range(steps + 1)]
    return [(half, bottom)] + curve + [(-half, bottom)]


def arch_frame(bm, inner, outer, bottom, spring, angle, back, front, material):
    """下の開いたアーチ形の枠。"""
    rings = []
    for (iu, iz), (ou, oz) in zip(arch(inner, bottom, spring), arch(outer, bottom, spring)):
        rings.append([bm.verts.new(placed(angle, u, d, z)) for u, d, z in
                      ((iu, back, iz), (ou, back, oz), (ou, front, oz), (iu, front, iz))])
    faces = [bm.faces.new(rings[0]), bm.faces.new(rings[-1])]
    for a, b in zip(rings, rings[1:]):
        faces += [bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k])) for k in range(4)]
    for face in faces:
        face.material_index = SLOT[material]


def base(bm):
    lathe(bm, [(3.5, 0), (3.5, 0.2), (3.45, 0.25), (3.1, 0.25), (3.1, 0.45), (3.05, 0.5)], "Stone")


def tower(bm):
    # 赤と白の帯。5段に分ける
    low, high = TOWER_Z
    levels = [low + (high - low) * i / 5 for i in range(6)]
    lathe(bm, [(tower_radius(z), z) for z in levels], ["White", "Red", "White", "Red", "White"])


def gallery(bm):
    lathe(bm, [(1.6, 8.15), (1.66, 8.3), (1.85, 8.45), (2.2, 8.55), (2.25, 8.6), (2.25, 8.72), (2.2, 8.77)], "Stone")


def railing(bm):
    for z, thick in ((9.05, 0.02), (9.38, 0.02), (9.72, 0.035)):
        torus(bm, 2.08, z, thick, "Metal")
    for i in range(16):
        a = math.tau * (i + 0.5) / 16
        lathe(bm, [(0.028, 8.7), (0.028, 9.715)], "Metal", 8, (2.08 * math.cos(a), 2.08 * math.sin(a)))


def lantern(bm):
    lathe(bm, [(1.2, 8.7), (1.2, 9.18), (1.26, 9.2), (1.26, 9.27), (1.2, 9.29)], "White")
    lathe(bm, [(1.08, 9.1), (1.08, 10.5)], "Glass")
    lathe(bm, [(1.18, 10.35), (1.18, 10.58)], "Metal")
    for i in range(8):
        box(bm, -0.035, 0.035, 9.22, 10.42, math.tau * (i + 0.5) / 8, 0.95, 1.14, "Metal")
    torus(bm, 1.09, 9.82, 0.025, "Metal", 6)


def roof(bm):
    lathe(bm, [(1.5, 10.5), (1.55, 10.53), (1.55, 10.6), (1.35, 10.8), (1.05, 11.02), (0.68, 11.22), (0.3, 11.36), (0.12, 11.41)], "Red")
    ball = [(0.16 * math.sin(math.pi * i / 8), 11.52 - 0.16 * math.cos(math.pi * i / 8)) for i in range(1, 8)]
    lathe(bm, [(0, 11.36)] + ball + [(0, 11.68)], "Metal", 16)
    lathe(bm, [(0.03, 11.6), (0.022, 11.96), (0, 12.0)], "Metal", 8)


def door(bm):
    prism(bm, arch(0.58, 0.47, 1.95), FRONT, 1.9, 2.46, "Wood")
    arch_frame(bm, 0.52, 0.72, 0.46, 1.95, FRONT, 1.85, 2.56, "Stone")
    for z in (0.95, 1.8):
        box(bm, -0.54, 0.54, z, z + 0.08, FRONT, 2.4, 2.485, "Metal")
    box(bm, 0.34, 0.4, 1.3, 1.5, FRONT, 2.41, 2.53, "Metal")


def window(bm, angle, bottom):
    spring, wall, deep = bottom + 0.6, tower_radius(bottom), tower_radius(bottom + 1) - 0.2
    prism(bm, arch(0.26, bottom, spring), angle, deep, wall + 0.02, "Glass")
    arch_frame(bm, 0.22, 0.33, bottom - 0.01, spring, angle, deep - 0.02, wall + 0.08, "Stone")
    box(bm, -0.4, 0.4, bottom - 0.08, bottom + 0.03, angle, deep - 0.04, wall + 0.14, "Stone")
    box(bm, -0.02, 0.02, bottom + 0.01, spring + 0.24, angle, deep + 0.02, wall + 0.05, "Metal")
    box(bm, -0.24, 0.24, spring - 0.02, spring + 0.02, angle, deep + 0.03, wall + 0.045, "Metal")


def make_materials():
    made = []
    for name, (color, roughness, metallic) in MATERIALS.items():
        material = bpy.data.materials.new(name)
        if not material.node_tree:
            material.use_nodes = True
        shader = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        shader.inputs["Base Color"].default_value = (*color, 1)
        shader.inputs["Roughness"].default_value = roughness
        shader.inputs["Metallic"].default_value = metallic
        material.use_backface_culling = True
        made.append(material)
    return made


def add_part(name, build, root, materials):
    bm = bmesh.new()
    build(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    used = sorted({face.material_index for face in bm.faces})
    for face in bm.faces:
        face.material_index = used.index(face.material_index)
        face.smooth = True
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for index in used:
        mesh.materials.append(materials[index])
    mesh.set_sharp_from_angle(angle=math.radians(30))
    part = bpy.data.objects.new(name, mesh)
    part.parent = root
    bpy.context.scene.collection.objects.link(part)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = bpy.data.objects.new("Lighthouse", None)
    bpy.context.scene.collection.objects.link(root)
    materials = make_materials()
    # 窓は、中のらせん階段に沿うように向きと高さをずらす
    parts = {
        "Base": base, "Tower": tower, "Gallery": gallery, "Railing": railing,
        "Lantern": lantern, "Roof": roof, "Door": door,
        "Window_01": lambda bm: window(bm, FRONT, 3.7),
        "Window_02": lambda bm: window(bm, FRONT + math.tau / 3, 5.0),
        "Window_03": lambda bm: window(bm, FRONT + math.tau * 2 / 3, 6.3),
    }
    for name, build in parts.items():
        add_part(name, build, root, materials)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True, export_animations=False)


main()
