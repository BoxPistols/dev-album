# SPDX-License-Identifier: GPL-3.0-or-later
"""書き出したGLBを読み直し、SPEC.mdの条件に合うかを調べる。1つでも外れたら終了コード1。

  blender --background --python check.py -- lighthouse.glb
  python check.py -- lighthouse.glb          （PyPIのbpyを使うとき）

--jsonを付けると、結果をJSONで出す。
"""
import json
import struct
import sys

import bpy  # bmeshより先に読む
import bmesh

ROOT = "Lighthouse"
PARTS = ["Base", "Tower", "Gallery", "Railing", "Lantern", "Roof", "Door", "Window_01", "Window_02", "Window_03"]
HEIGHT, BOTTOM, TOP, SIZE_GAP = 12.0, 4.8, 3.0, 0.05
MAX_TRIANGLES, MAX_MATERIALS, MAX_BYTES = 8000, 6, 1024 * 1024
WELD = 1e-4  # 角で分かれた頂点を、1つに戻す距離
TURN = 1e-3  # 回転（四元数のx・y・z）の誤差。角度にすると約0.1度


def read_gltf(path):
    with open(path, "rb") as file:
        data = file.read()
    if data[:4] != b"glTF":
        raise ValueError("GLBではない")
    length = struct.unpack("<I", data[12:16])[0]
    return json.loads(data[20:20 + length]), len(data)


def shells(mesh):
    """つながった面ごとに分ける。"""
    left = set(mesh.faces)
    while left:
        stack, shell = [left.pop()], []
        while stack:
            face = stack.pop()
            shell.append(face)
            for edge in face.edges:
                for other in edge.link_faces:
                    if other in left:
                        left.remove(other)
                        stack.append(other)
        yield shell


def volume(faces):
    """符号つきの体積。面が内を向いていると負になる。"""
    total = 0.0
    for face in faces:
        a, *rest = [v.co for v in face.verts]
        total += sum(a.dot(b.cross(c)) for b, c in zip(rest, rest[1:])) / 6
    return total


def measure(part):
    """世界の座標で、形の値を測る。"""
    mesh = bmesh.new()
    mesh.from_mesh(part.data)
    mesh.transform(part.matrix_world)
    triangles = sum(len(face.verts) - 2 for face in mesh.faces)
    bmesh.ops.remove_doubles(mesh, verts=mesh.verts[:], dist=WELD)
    points = [v.co.copy() for v in mesh.verts]
    result = {
        "triangles": triangles,
        "points": points,
        "open": sum(not edge.is_manifold for edge in mesh.edges),
        "inward": sum(volume(shell) <= 0 for shell in shells(mesh)) if mesh.faces else 1,
        # 向きのそろった2枚の面は、間の辺を互いに逆向きにたどる。一部だけの裏返りは、体積では分からない
        "uneven": sum(edge.is_manifold and not edge.is_contiguous for edge in mesh.edges),
    }
    mesh.free()
    return result


def ring(points, z):
    """高さzにある点の、X方向とY方向の差し渡しと、中心。"""
    level = [p for p in points if abs(p.z - z) < 0.01]
    xs, ys = [p.x for p in level], [p.y for p in level]
    return max(xs) - min(xs), max(ys) - min(ys), (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2


def check(path):
    gltf, size = read_gltf(path)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    results = []

    def add(name, ok, found):
        results.append({"name": name, "ok": bool(ok), "found": found})

    nodes = {node.get("name"): node for node in gltf.get("nodes", [])}
    root = bpy.data.objects.get(ROOT)
    parts = {name: bpy.data.objects.get(name) for name in PARTS}
    missing = [name for name, part in parts.items() if part is None or part.type != "MESH" or not part.data.polygons]
    extra = sorted(set(nodes) - set(PARTS) - {ROOT}, key=str)
    add("部品の名前", not missing and not extra, f"足りない: {missing or 'なし'}、余分: {extra or 'なし'}")
    loose = [name for name, part in parts.items() if part and part.parent is not root]
    add("親子", root and root.type == "EMPTY" and not root.parent and not loose, f"{ROOT}の子でない: {loose or 'なし'}" if root else f"{ROOT}が無い")

    sizes = {name: measure(parts[name]) for name in PARTS if name not in missing}
    points = [p for value in sizes.values() for p in value["points"]]
    if not points:
        return results
    low, high = min(p.z for p in points), max(p.z for p in points)
    add("高さ", abs(high - low - HEIGHT) <= SIZE_GAP, f"{high - low:.3f}m")

    at_zero = root and root.matrix_world.translation.length < 0.001
    if "Tower" in sizes:
        tower = sizes["Tower"]["points"]
        lower, upper = ring(tower, min(p.z for p in tower)), ring(tower, max(p.z for p in tower))
        good = all(abs(d - BOTTOM) <= SIZE_GAP for d in lower[:2]) and all(abs(d - TOP) <= SIZE_GAP for d in upper[:2])
        add("塔の直径", good, f"下 {lower[0]:.3f}×{lower[1]:.3f}m、上 {upper[0]:.3f}×{upper[1]:.3f}m")
        centered = max(abs(v) for v in lower[2:] + upper[2:]) < 0.01
        add("原点", at_zero and centered and abs(low) < 0.01, f"いちばん下の高さ {low:.3f}m、塔の中心 ({lower[2]:.3f}, {lower[3]:.3f})")
    else:
        add("塔の直径", False, "Towerが無い")
        add("原点", False, "Towerが無い")

    if "Door" in sizes:
        door = sizes["Door"]["points"]
        # 頂点の平均でなく、外側の寸法の真ん中を使う（平均だと、取っ手のように頂点の多い側へずれる）
        x, y = ((min(p[i] for p in door) + max(p[i] for p in door)) / 2 for i in (0, 1))
        add("扉の向き", y < -1 and abs(x) < 0.1, f"扉の中心 X {x:.2f}m、Y {y:.2f}m")
    else:
        add("扉の向き", False, "Doorが無い")

    triangles = sum(value["triangles"] for value in sizes.values())
    add("三角形の数", triangles <= MAX_TRIANGLES, f"{triangles:,}")
    materials = gltf.get("materials", [])
    bare = [m.get("name") for m in gltf.get("meshes", []) if any("material" not in p for p in m["primitives"])]
    add("材質", 1 <= len(materials) <= MAX_MATERIALS and not gltf.get("images") and not bare, f"{len(materials)}個、画像 {len(gltf.get('images', []))}枚、材質の無い形: {bare or 'なし'}")
    double = [m.get("name") for m in materials if m.get("doubleSided")]
    add("片面表示", not double, f"両面表示の材質: {double or 'なし'}")
    opened = {name: value["open"] for name, value in sizes.items() if value["open"]}
    add("閉じた形", not opened, f"面が2枚でない辺: {opened or 'なし'}")
    inward = {name: value["inward"] for name, value in sizes.items() if value["inward"]}
    uneven = {name: value["uneven"] for name, value in sizes.items() if value["uneven"]}
    add("面の向き", not inward and not uneven, f"内を向いた形: {inward or 'なし'}、向きのそろわない辺: {uneven or 'なし'}")
    turned = [name for name, node in nodes.items()
              if any(abs(v - 1) > 1e-4 for v in node.get("scale", [1, 1, 1])) or any(abs(v) > TURN for v in node.get("rotation", [0, 0, 0, 1])[:3]) or "matrix" in node]
    add("回転と拡大率", not turned, f"適用していない: {turned or 'なし'}")
    add("ファイルの大きさ", size <= MAX_BYTES, f"{size / 1024:.0f}KB")
    return results


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    results = check(next(a for a in args if not a.startswith("--")))
    if "--json" in args:
        print("CHECK " + json.dumps(results, ensure_ascii=False))
    else:
        for item in results:
            print(f"{'合格' if item['ok'] else '不合格'}  {item['name']}: {item['found']}")
    passed = sum(item["ok"] for item in results)
    print(f"{len(results)}項目のうち{passed}項目に合格")
    sys.exit(0 if passed == len(results) else 1)
