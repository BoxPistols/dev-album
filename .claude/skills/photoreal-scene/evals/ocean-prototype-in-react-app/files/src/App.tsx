import { useState } from "react";

export function App() {
  const [shown, setShown] = useState(true);
  return (
    <main>
      <h1>海の試作</h1>
      <button type="button" onClick={() => setShown((value) => !value)}>
        {shown ? "3Dを外す" : "3Dを出す"}
      </button>
      {shown && <div className="stage">ここに3Dの海を置く</div>}
      <p>下に続く本文。3Dを置いても、このページは普通にスクロールできる。</p>
    </main>
  );
}
