import InteractiveNote from "@/export/InteractiveNote";
import {
  CACHE_MISSIONS,
  POLICIES,
  openPage,
  startBrowser,
} from "@/features/api/cache/browserCache";

// 図は値を選んでページを開くものなので、書き出しでは、2回続けて開いたときの動きを並べる
export default function BrowserCacheLab() {
  return (
    <>
      <InteractiveNote
        kind="操作できる図"
        label="ブラウザが控えを使う場面を見る"
      />
      <p>同じページを2回続けて開くと、次のように動きます。</p>
      <ul>
        {POLICIES.map((policy) => {
          const { views } = openPage(openPage(startBrowser(policy)));
          return (
            <li key={policy}>
              <code>{policy}</code>: 1回目は{views[0].note}。2回目は
              {views[1].note}
            </li>
          );
        })}
      </ul>
      <p>やってみること:</p>
      <ul>
        {CACHE_MISSIONS.map((mission) => (
          <li key={mission.id}>{mission.title}</li>
        ))}
      </ul>
    </>
  );
}
