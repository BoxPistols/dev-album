import InteractiveNote from "@/export/InteractiveNote";
import { STATE_MISSIONS, VIEW_CODE } from "@/features/api/states/fetchStates";

// 図は返事を届けて動かすものなので、書き出しでは、表示を決めるコードと、値の組を並べる
export default function FetchStates() {
  return (
    <>
      <InteractiveNote
        kind="操作できる図"
        label="返事を届ける順番と中身を、自分で決める"
      />
      <p>画面に何を出すかは、3つの値を上から順に見て決めます。</p>
      <pre data-lang="tsx">{VIEW_CODE}</pre>
      <ul>
        <li>待機中: loadingがtrueのあいだ</li>
        <li>失敗: loadingがfalseで、errorが入っている</li>
        <li>0件: 返事は届き、dataの長さが0</li>
        <li>成功: 返事が届き、dataに1件以上ある</li>
      </ul>
      <p>
        41番の人のリクエストを送ってすぐ42番に切り替え、返事が42番・41番の順に届くと、中断していなければ、42番の見出しの下に41番の人の注文が出ます。前のリクエストをAbortControllerで中断しておくと、41番の返事は使われません。
      </p>
      <p>やってみること:</p>
      <ul>
        {STATE_MISSIONS.map((mission) => (
          <li key={mission.id}>{mission.title}</li>
        ))}
      </ul>
    </>
  );
}
