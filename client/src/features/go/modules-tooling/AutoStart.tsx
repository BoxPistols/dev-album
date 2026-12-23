import {
  AppWindow,
  FileCog,
  FolderOpen,
  LogIn,
  PackageCheck,
  Settings2,
} from "lucide-react";
import OsSteps, { type OsStep } from "@/features/course/ui/OsSteps";
import { Code, WriteCode } from "@/features/course/ui/parts";
import { PLIST, PLIST_PATH } from "./autostart";

const OPEN: OsStep = {
  icon: LogIn,
  title: "サインインし直して、画面を開く",
  text: (
    <p>
      ブラウザで<Code>http://localhost:8321</Code>
      を開きます。タブを固定しておくと、ブラウザを開くたびに画面が出ます。
    </p>
  ),
};

/** PCにサインインしたときに、自動で動かす手順 */
export default function AutoStart() {
  return (
    <OsSteps
      guides={{
        mac: {
          label: "Macの手順",
          steps: [
            {
              icon: PackageCheck,
              title: "いつもの場所へ入れる",
              text: (
                <p>
                  <Code>~/go/bin/koshin</Code>ができます。
                </p>
              ),
              run: { cmd: "go install" },
            },
            {
              icon: FileCog,
              title: "設定ファイルを作る",
              text: (
                <>
                  <p>
                    <Code>you</Code>を、自分のユーザー名に変えます。
                    <Code>~</Code>とは書けません。
                  </p>
                  <WriteCode
                    file={PLIST_PATH}
                    action="新しいファイル"
                    code={PLIST}
                  />
                </>
              ),
            },
            {
              icon: Settings2,
              title: "設定を読み込む",
              text: (
                <p>
                  やめるときは、<Code>bootstrap</Code>を<Code>bootout</Code>
                  に変えて打ち、ファイルを消します。
                </p>
              ),
              run: {
                cmd: `launchctl bootstrap gui/$(id -u) ${PLIST_PATH}`,
              },
            },
            OPEN,
          ],
        },
        windows: {
          label: "Windowsの手順",
          steps: [
            {
              icon: PackageCheck,
              title: "いつもの場所へ入れる",
              text: (
                <p>
                  ユーザーのフォルダの<Code>go\bin\koshin.exe</Code>
                  ができます。
                </p>
              ),
              run: { cmd: "go install" },
            },
            {
              icon: FolderOpen,
              title: "スタートアップのフォルダを開く",
              text: (
                <p>
                  <Code>Windows</Code>キーと<Code>R</Code>を押し、
                  <Code>shell:startup</Code>
                  と打ちます。このフォルダに置いたものは、サインインしたときに動きます。
                </p>
              ),
            },
            {
              icon: AppWindow,
              title: "ショートカットを置く",
              text: (
                <p>
                  <Code>koshin.exe</Code>
                  のショートカットを作って、このフォルダに置きます。プロパティの「リンク先」の最後に、空白と
                  <Code>-quiet</Code>
                  を足し、「実行時の大きさ」を「最小化」にします。やめるときは、ショートカットを消します。
                </p>
              ),
            },
            OPEN,
          ],
        },
      }}
    />
  );
}
