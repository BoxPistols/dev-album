import { CLAIMS, KIND_LABEL, MEMOS } from "@/features/ux-design/notes/memos";
import InteractiveNote from "../../../../InteractiveNote";

// 分ける操作は動かないので、メモと答え、解釈の支えになる事実を文章で残す
export default function NotesLab() {
  return (
    <section>
      <InteractiveNote
        kind="操作できる見本"
        label="観察メモを、事実と解釈に分ける"
      />
      <p>予約アプリを使う人を見ながら書いたメモの作例と、その分け方:</p>
      <ul>
        {MEMOS.map(({ id, text, kind, why }) => (
          <li key={id}>
            {text}（{KIND_LABEL[kind]}）: {why}
          </li>
        ))}
      </ul>
      <p>解釈を、事実で支える例:</p>
      <ul>
        {CLAIMS.map(({ id, text, basis, other, ask }) => (
          <li key={id}>
            解釈「{text}」の支えになる事実は、
            {MEMOS.filter((memo) => basis.includes(memo.id))
              .map((memo) => memo.text)
              .join("／")}
            。別の解釈は「{other}」。確かめる質問は{ask}
          </li>
        ))}
      </ul>
    </section>
  );
}
