# SPDX-License-Identifier: GPL-3.0-or-later
"""書き出したGLBを読み直し、部品を動かして、SPEC.mdの条件に合うかを調べる。1つでも外れたら終了コード1。

  blender --background --python check.py -- crane.glb
  python check.py -- crane.glb          （PyPIのbpyを使うとき）

--jsonを付けると、結果をJSONで出す。
"""
import json
import struct
import sys
from collections import Counter
from itertools import combinations
from math import radians

import bpy  # bmeshより先に読む
import bmesh
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import intersect_line_line, intersect_ray_tri

PARENTS = {"Crane": None, "Base": "Crane", "Turntable": "Crane", "Cabin": "Turntable", "Counterweight": "Turntable",
           "Boom": "Turntable", "Tip": "Boom", "Rope": "Tip", "Hook": "Tip"}
EMPTIES = ("Crane", "Tip")
MESHES = [name for name in PARENTS if name not in EMPTIES]
ORIGINS = {"Crane": (0, 0, 0), "Base": (0, 0, 0), "Turntable": (0, 0, 6), "Boom": (0, -1.5, 8),
           "Tip": (0, -17.5, 8), "Rope": (0, -17.5, 8), "Hook": (0, -17.5, 4)}
ROPE = 4  # 書き出した時のロープの長さ
# 調べる姿勢: (腕の角度, ロープの長さ)と、旋回の角度
REACHES = [(0, 2), (0, 6), (15, 2), (30, 2), (30, 14), (45, 2), (60, 2), (60, 18)]
TURNS = range(0, 360, 45)
JOINTS = [("Base", "Turntable"), ("Turntable", "Boom"), ("Boom", "Rope"), ("Rope", "Hook")]
TOGETHER = ("Turntable", "Cabin", "Counterweight")  # 一緒に回るので、重なってよい
RAYS = [Vector(way).normalized() for way in ((0.36, 0.48, 0.8), (-0.71, 0.23, 0.31), (0.17, -0.83, 0.45))]
GAP = 0.02  # つながる部品のすき間の上限
MAX_TRIANGLES, MAX_MATERIALS, MAX_BYTES = 12000, 6, 1024 * 1024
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
    """部品の座標のまま、頂点と三角形を取り出し、形を調べる。"""
    mesh = bmesh.new()
    mesh.from_mesh(part.data)
    bmesh.ops.remove_doubles(mesh, verts=mesh.verts[:], dist=WELD)
    result = {
        "open": sum(not edge.is_manifold for edge in mesh.edges),
        "inward": sum(volume(shell) <= 0 for shell in shells(mesh)) if mesh.faces else 1,
        "uneven": sum(edge.is_manifold and not edge.is_contiguous for edge in mesh.edges),
    }
    bmesh.ops.triangulate(mesh, faces=mesh.faces[:])
    mesh.verts.index_update()
    result["points"] = [v.co.copy() for v in mesh.verts]
    result["faces"] = [[v.index for v in face.verts] for face in mesh.faces]
    result["pieces"] = [{"points": result["points"], "faces": [[v.index for v in face.verts] for face in shell]}
                        for shell in shells(mesh)]
    mesh.free()
    return result


class Solid:
    """ある姿勢での、1つの部品の形。"""

    def __init__(self, size, matrix):
        used = sorted({i for face in size["faces"] for i in face})
        at = {old: new for new, old in enumerate(used)}
        self.points = [matrix @ size["points"][i] for i in used]
        self.faces = [[at[i] for i in face] for face in size["faces"]]
        self.tree = BVHTree.FromPolygons(self.points, self.faces, all_triangles=True)
        self.low, self.high = ([pick(p[i] for p in self.points) for i in range(3)] for pick in (min, max))

    def bulk(self):
        """体積。どのまとまりが本体かを決めるのに使う。"""
        return abs(sum(a.dot(b.cross(c)) for a, b, c in (self.triangle(i) for i in range(len(self.faces))))) / 6

    def near(self, other, gap=0.0):
        """外側の箱どうしが、gapより近いか。"""
        return all(self.low[i] <= other.high[i] + gap and other.low[i] <= self.high[i] + gap for i in range(3))

    def has(self, point):
        """点が中にあるか。線が面の境目に当たると数え違えるので、3つの向きの多数決で決める。"""
        if any(not self.low[i] < point[i] < self.high[i] for i in range(3)):
            return False
        return sum(self.depth(point, ray) > 0 for ray in RAYS) >= 2

    def depth(self, point, ray):
        """点から線を伸ばし、面から出る回数と、面へ入る回数の差を数える。"""
        start, count = point.copy(), 0
        for _ in range(200):
            hit, normal, _, _ = self.tree.ray_cast(start, ray)
            if hit is None:
                break
            count += 1 if normal.dot(ray) > 0 else -1
            start = hit + ray * 1e-5
        return count

    def triangle(self, index):
        return [self.points[i] for i in self.faces[index]]

    def edges_near(self, other):
        """相手を囲む箱の近くを通る辺。"""
        pairs = {tuple(sorted((face[i], face[i - 1]))) for face in self.faces for i in range(3)}
        ends = [(self.points[i], self.points[j]) for i, j in pairs]
        return [(p, q) for p, q in ends
                if all(min(p[i], q[i]) <= other.high[i] + GAP and max(p[i], q[i]) >= other.low[i] - GAP for i in range(3))]


def crossings(a, b):
    """2つの三角形が交わる線の、両端の点。"""
    for one, two in ((a, b), (b, a)):
        for i in range(3):
            start, way = one[i], one[(i + 1) % 3] - one[i]
            hit = intersect_ray_tri(*two, way, start, True) if way.length > 0 else None
            if hit is not None and (hit - start).length <= way.length and (hit - start).dot(way) >= 0:
                yield hit


def shared(a, b):
    """2つの部品が重なっている所の点。"""
    if not a.near(b):
        return []
    found = [p for i, j in a.tree.overlap(b.tree) for p in crossings(a.triangle(i), b.triangle(j))]
    return found + [p for p in a.points if b.has(p)] + [p for p in b.points if a.has(p)]


def edges_close(a, b):
    """辺どうしが、途中の点でGAPより近いか。端の点が近いときは、頂点と面の距離で見つかる。"""
    others = b.edges_near(a)
    for p, q in a.edges_near(b):
        for r, s in others:
            found = intersect_line_line(p, q, r, s)  # 平行ならNone。そのときも、端の点が近い
            if found and (found[0] - found[1]).length <= GAP \
                    and (found[0] - p).dot(found[0] - q) <= 0 and (found[1] - r).dot(found[1] - s) <= 0:
                return True
    return False


def touching(a, b):
    """接しているか、重なっているか。"""
    if not a.near(b, GAP):
        return False
    if a.tree.overlap(b.tree):
        return True
    if any(one.tree.find_nearest(p, GAP)[0] is not None for one, two in ((a, b), (b, a)) for p in two.points):
        return True
    return any(b.has(p) for p in a.points) or any(a.has(p) for p in b.points) or edges_close(a, b)


def floating(names, sizes, matrices):
    """一緒に動く部品の中で、いちばん大きなまとまりから離れている形を、部品ごとに数える。"""
    pieces = [(name, Solid(piece, matrices[name])) for name in names for piece in sizes[name]["pieces"]]
    left, groups = set(range(len(pieces))), []
    while left:
        stack, group = [left.pop()], []
        while stack:
            at = stack.pop()
            group.append(at)
            near = [other for other in left if touching(pieces[at][1], pieces[other][1])]
            left.difference_update(near)
            stack.extend(near)
        groups.append(group)
    groups.sort(key=lambda group: sum(pieces[at][1].bulk() for at in group), reverse=True)
    count = Counter(pieces[at][0] for group in groups[1:] for at in group)
    return {name: count[name] for name in names if count[name]}


def allowed(pair, point, joints):
    """SPEC.mdの「重なってよい所」か。境目の誤差として1mmだけ広く取る。"""
    if pair == {"Base", "Turntable"}:
        return 5.699 <= point.z <= 6.301
    if pair == {"Turntable", "Boom"}:
        local = joints["Boom"].inverted() @ point
        return (local.y ** 2 + local.z ** 2) ** 0.5 <= 0.801
    if pair == {"Boom", "Rope"}:
        return (point - joints["Tip"].translation).length <= 0.801
    if pair == {"Rope", "Hook"}:
        return (point - joints["Hook"].translation).length <= 0.501
    return False


def pose(parts, rest, turn, lift, length):
    """SPEC.mdの「動かし方」のとおりに動かす。腕はマイナスYを向くので、上げるのはX軸のマイナス回り。"""
    for name, axis, angle in (("Turntable", (0, 0, 1), turn), ("Boom", (1, 0, 0), -lift), ("Tip", (1, 0, 0), lift)):
        place, rotation, scale = rest[name]
        parts[name].matrix_basis = Matrix.LocRotScale(place, rotation @ Quaternion(axis, radians(angle)), scale)
    place, rotation, scale = rest["Rope"]
    parts["Rope"].matrix_basis = Matrix.LocRotScale(place, rotation, Vector((scale.x, scale.y, scale.z * length / ROPE)))
    place, rotation, scale = rest["Hook"]
    parts["Hook"].matrix_basis = Matrix.LocRotScale(Vector((place.x, place.y, place.z + ROPE - length)), rotation, scale)
    bpy.context.view_layer.update()


def move(parts, sizes):
    """いろいろな姿勢にして、離れた組と、めり込んだ組を集める。"""
    rest = {name: part.matrix_basis.decompose() for name, part in parts.items()}
    apart, stuck = {}, {}
    for turn in TURNS:
        for lift, length in REACHES:
            pose(parts, rest, turn, lift, length)
            joints = {name: part.matrix_world.copy() for name, part in parts.items()}
            solids = {name: Solid(sizes[name], joints[name]) for name in MESHES}
            label = f"旋回{turn}度・腕{lift}度・ロープ{length}m"
            for a, b in JOINTS:
                if not touching(solids[a], solids[b]):
                    apart.setdefault(f"{a}と{b}", label)
            for a, b in combinations(MESHES, 2):
                if a in TOGETHER and b in TOGETHER or f"{a}と{b}" in stuck:
                    continue
                if any(not allowed({a, b}, p, joints) for p in shared(solids[a], solids[b])):
                    stuck[f"{a}と{b}"] = label
    pose(parts, rest, 0, 0, ROPE)
    return apart, stuck


def listed(found):
    return "、".join(f"{name}（{value}）" for name, value in found.items()) or "なし"


def check(path):
    gltf, size = read_gltf(path)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    bpy.context.view_layer.update()
    results = []

    def add(name, ok, found):
        results.append({"name": name, "ok": bool(ok), "found": found})

    nodes = {node.get("name"): node for node in gltf.get("nodes", [])}
    parts = {name: bpy.data.objects.get(name) for name in PARENTS}
    missing = [name for name, part in parts.items()
               if part is None or (part.type != "EMPTY" if name in EMPTIES else part.type != "MESH" or not part.data.polygons)]
    # 同じ名前が2つあると辞書では1つに見えるので、GLBに入っている数のまま引く
    extra = sorted((Counter(node.get("name") for node in gltf.get("nodes", [])) - Counter(list(PARENTS))).elements(), key=str)
    extra += ["アニメーション"] * bool(gltf.get("animations"))
    add("部品の名前", not missing and not extra, f"足りない: {'、'.join(missing) or 'なし'}、余分: {'、'.join(map(str, extra)) or 'なし'}")
    if missing:
        return results

    wrong = {name: f"親は{parts[name].parent.name if parts[name].parent else 'なし'}" for name, parent in PARENTS.items()
             if (parts[name].parent.name if parts[name].parent else None) != parent}
    add("親子", not wrong, f"違う部品: {listed(wrong)}")
    moved = {name: "{:.2f}, {:.2f}, {:.2f}".format(*parts[name].matrix_world.translation) for name, place in ORIGINS.items()
             if (parts[name].matrix_world.translation - Vector(place)).length > 0.01}
    add("原点", not moved, f"違う部品: {listed(moved)}")
    turned = [name for name, node in nodes.items()
              if any(abs(v - 1) > 1e-4 for v in node.get("scale", [1, 1, 1])) or any(abs(v) > TURN for v in node.get("rotation", [0, 0, 0, 1])[:3]) or "matrix" in node]
    add("回転と拡大率", not turned, f"適用していない: {'、'.join(turned) or 'なし'}")

    sizes = {name: measure(parts[name]) for name in MESHES}
    still = {name: Solid(sizes[name], parts[name].matrix_world) for name in MESHES}
    base, boom, rope, hook = (still[name] for name in ("Base", "Boom", "Rope", "Hook"))
    wide = [base.high[i] - base.low[i] for i in range(2)]
    add("台の寸法", abs(base.low[2]) <= 0.05 and abs(base.high[2] - 6) <= 0.05 and max(wide) <= 6.001,
        f"高さ {base.low[2]:.2f}〜{base.high[2]:.2f}m、幅 {wide[0]:.2f}×{wide[1]:.2f}m")
    add("腕の寸法", -18.301 <= boom.low[1] <= -17.45 and -1.55 <= boom.high[1] <= -0.699,
        f"Y {boom.low[1]:.2f}〜{boom.high[1]:.2f}m")
    thick = [rope.high[i] - rope.low[i] for i in range(2)]
    middle = [(rope.high[i] + rope.low[i]) / 2 for i in range(2)]
    add("ロープの寸法", abs(rope.high[2] - 8) <= 0.02 and abs(rope.low[2] - 4) <= 0.02 and max(thick) <= 0.151
        and abs(middle[0]) <= 0.01 and abs(middle[1] + 17.5) <= 0.01, f"高さ {rope.low[2]:.2f}〜{rope.high[2]:.2f}m、太さ {max(thick):.2f}m")
    grip = [hook.high[i] - hook.low[i] for i in range(2)]
    add("フックの寸法", max(grip) <= 0.801 and 4 - hook.low[2] <= 1.201, f"幅 {grip[0]:.2f}×{grip[1]:.2f}m、原点から下へ {4 - hook.low[2]:.2f}m")
    cabin = (still["Cabin"].low[0] + still["Cabin"].high[0]) / 2
    weight = (still["Counterweight"].low[1] + still["Counterweight"].high[1]) / 2
    add("運転室とおもりの場所", cabin > 0 and weight > 0, f"運転室の中心 X {cabin:.2f}m、おもりの中心 Y {weight:.2f}m")

    matrices = {name: part.matrix_world.copy() for name, part in parts.items()}
    loose = {name: f"{count}つ" for names in (("Base",), TOGETHER, ("Boom",), ("Rope",), ("Hook",))
             for name, count in floating(names, sizes, matrices).items()}
    add("浮いた形", not loose, f"本体から離れた形: {listed(loose)}")
    apart, stuck = move(parts, sizes)
    add("つながり", not apart, f"離れた組: {listed(apart)}")
    add("めり込み", not stuck, f"重なった組: {listed(stuck)}")

    triangles = sum(len(value["faces"]) for value in sizes.values())
    add("三角形の数", triangles <= MAX_TRIANGLES, f"{triangles:,}")
    materials = gltf.get("materials", [])
    bare = [m.get("name") for m in gltf.get("meshes", []) if any("material" not in p for p in m["primitives"])]
    add("材質", 1 <= len(materials) <= MAX_MATERIALS and not gltf.get("images") and not bare,
        f"{len(materials)}個、画像 {len(gltf.get('images', []))}枚、材質の無い形: {'、'.join(map(str, bare)) or 'なし'}")
    double = [m.get("name") for m in materials if m.get("doubleSided")]
    add("片面表示", not double, f"両面表示の材質: {'、'.join(map(str, double)) or 'なし'}")
    opened = {name: value["open"] for name, value in sizes.items() if value["open"]}
    add("閉じた形", not opened, f"面が2枚でない辺: {listed(opened)}")
    inward = {name: value["inward"] for name, value in sizes.items() if value["inward"]}
    uneven = {name: value["uneven"] for name, value in sizes.items() if value["uneven"]}
    add("面の向き", not inward and not uneven, f"内を向いた形: {listed(inward)}、向きのそろわない辺: {listed(uneven)}")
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
