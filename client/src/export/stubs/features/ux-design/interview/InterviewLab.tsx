import { QUESTIONS, STYLE_LABEL } from "@/features/ux-design/interview/script";
import InteractiveNote from "../../../../InteractiveNote";

// 会話は動かないので、質問ごとの返事と、分かった出来事を表で残す
export default function InterviewLab() {
  return (
    <section>
      <InteractiveNote
        kind="操作できる見本"
        label="質問を4つ選んで、話を聞く"
      />
      <p>宅配アプリを使う人への、質問と返事の作例:</p>
      <table>
        <thead>
          <tr>
            <th>質問</th>
            <th>聞き方</th>
            <th>返事</th>
            <th>分かった出来事</th>
          </tr>
        </thead>
        <tbody>
          {QUESTIONS.map(({ id, text, style, reply, event }) => (
            <tr key={id}>
              <td>{text}</td>
              <td>{STYLE_LABEL[style]}</td>
              <td>{reply}</td>
              <td>{event ?? "無し"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
