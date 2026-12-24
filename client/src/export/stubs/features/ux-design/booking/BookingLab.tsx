import {
  ISSUES,
  LEVELS,
  type Level,
} from "@/features/ux-design/booking/issues";
import InteractiveNote from "../../../../InteractiveNote";

const levelLabel = (level: Level) =>
  LEVELS.find(({ value }) => value === level)?.label ?? level;

// 予約の画面は動かないので、画面にある問題と、作例の5人の記録・優先度・直し方を表で残す
export default function BookingLab() {
  return (
    <section>
      <InteractiveNote
        kind="操作できる見本"
        label="参加者になって予約し、つまずきを記録する"
      />
      <p>
        見本の画面には、使いにくい所が3つあります。5人の記録とチームの判断は作例です。
      </p>
      <table>
        <thead>
          <tr>
            <th>問題</th>
            <th>5人の記録</th>
            <th>影響</th>
            <th>頻度</th>
            <th>理由</th>
            <th>直し方</th>
          </tr>
        </thead>
        <tbody>
          {ISSUES.map(({ id, text, record, team, why, fix }) => (
            <tr key={id}>
              <td>{text}</td>
              <td>{record}</td>
              <td>{levelLabel(team.impact)}</td>
              <td>{levelLabel(team.frequency)}</td>
              <td>{why}</td>
              <td>{fix}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
