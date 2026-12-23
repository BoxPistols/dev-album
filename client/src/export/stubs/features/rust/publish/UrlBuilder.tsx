import type { ComponentProps } from "react";
import { siteOf } from "@/features/rust/publish/site";
import type Original from "@/features/rust/publish/UrlBuilder";

// 名前を入れる部品なので、書き出しでは、置き換えるところを文で残す
export default function UrlBuilder({ names }: ComponentProps<typeof Original>) {
  const { owner, repo, url } = siteOf(names);
  return (
    <section>
      <p>
        公開されるURLは<code>{url}</code>の形です。<code>{owner}</code>
        をGitHubのユーザー名に、<code>{repo}</code>
        をリポジトリ名に置き換えます。下のコマンドも同じです。
      </p>
      <p>
        下のコマンドは、SSHの鍵をGitHubに登録してある場合のものです。HTTPSでつなぐときは、送り先を
        <code>{`https://github.com/${owner}/${repo}.git`}</code>にします。
      </p>
    </section>
  );
}
