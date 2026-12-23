import { useState } from "react";

const COLORS = [
  { name: "生成り", value: "#e8e0d2" },
  { name: "深緑", value: "#2f4a3e" },
  { name: "赤茶", value: "#8c3f2b" },
];

export function App() {
  const [color, setColor] = useState(COLORS[0]);
  const [lit, setLit] = useState(true);
  return (
    <main>
      <h1>卓上ランプ</h1>
      <div className="stage">ここに3Dの卓上ランプを置く</div>
      <fieldset>
        <legend>かさの色</legend>
        {COLORS.map((item) => (
          <label key={item.value}>
            <input type="radio" name="color" checked={item === color} onChange={() => setColor(item)} /> {item.name}
          </label>
        ))}
      </fieldset>
      <label>
        <input type="checkbox" checked={lit} onChange={(event) => setLit(event.target.checked)} /> 明かりをつける
      </label>
      <p>下に続く商品の説明。3Dを置いても、このページは普通にスクロールできる。</p>
    </main>
  );
}
