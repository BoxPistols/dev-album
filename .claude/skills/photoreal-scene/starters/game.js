// ---- すでに自分のループと操作を持つゲームやアプリへ、描く所だけを組み込む。sea/stage.jsとsea/tools.jsの後につなぐ ----
// sea/stage.jsは、眺める場面のために、自分のループと視点の操作を持っている。ここで両方を切る。
// pausedは、ページの止めるボタンや、つないだ物のpause()で変わる。trueの間は、ゲームの計算を進めない
// 残るのは、scene・camera・renderer・canvas・LIGHTと、明るさの処理（にじみ・露出・画面の色への変換）
renderer.setAnimationLoop(null);
view.locked = true;
canvas.setAttribute('aria-label', 'ゲームの画面');   // 遊び方の分かる説明に書き換える

/** 動きと視点を決めた後に、ゲームのループから1回呼ぶ。dtは前の1枚からの秒数。映り込みがあれば、その前にmirror.update()を呼ぶ */
function drawFrame(dt) {
  if (!visible) return;                                // 画面の外にある間は描かない（計算を止めるかは、ゲームが決める）
  if (stale) { stale = false; resize(); }              // 描く画素の数を変える印が付いていたら、描く直前に変える
  camera.updateMatrixWorld();
  drawToScreen(Math.min(dt, 0.1));
  keepSmooth(dt);
}

/**
 * 動かない小物を、材質ごとに1つの形へまとめる。物の数だけあった描画の命令が、材質の数まで減る。
 * 同じ形をたくさん置くときは、これではなくTHREE.InstancedMeshを使う（形のデータも1つで済む）
 *   const props = makeBatch(); props.add(形, 材質, x, y, z, 向き); … props.build(親);
 */
function makeBatch() {
  const groups = new Map(), at = new THREE.Matrix4();
  return {
    add(geometry, material, x = 0, y = 0, z = 0, turnY = 0) {
      const g = geometry.clone().applyMatrix4(at.makeRotationY(turnY).setPosition(x, y, z));
      if (!groups.has(material)) groups.set(material, []);
      groups.get(material).push(g);
    },
    build(parent) {
      const made = [...groups].map(([material, list]) => {
        const data = { position: [3, []], normal: [3, []], uv: [2, []] }, index = [];
        let from = 0;
        for (const g of list) {
          const { count } = g.attributes.position;
          for (const [key, [, out]] of Object.entries(data)) for (const n of g.attributes[key].array) out.push(n);
          for (let i = 0; i < (g.index ? g.index.count : count); i++) index.push(from + (g.index ? g.index.getX(i) : i));
          from += count;
          g.dispose();
        }
        const all = new THREE.BufferGeometry();
        for (const [key, [size, out]] of Object.entries(data)) all.setAttribute(key, new THREE.Float32BufferAttribute(out, size));
        all.setIndex(index);
        return addTo(parent, all, material);
      });
      groups.clear();
      return made;
    },
  };
}
