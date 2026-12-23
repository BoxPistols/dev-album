import { CircleCheck, Download, PackageOpen, Puzzle } from "lucide-react";
import OsSteps, { type OsStep } from "@/features/course/ui/OsSteps";
import { Code, NewTabLink } from "@/features/course/ui/parts";
import { RUNS } from "./data";

const DOWNLOAD_PAGE = (
  <NewTabLink href="https://go.dev/dl/">go.dev/dl を開く</NewTabLink>
);

const CHECK: OsStep = {
  icon: CircleCheck,
  title: "入ったことを確かめる",
  text: (
    <p>
      ターミナルを開き直してから打ちます。番号と、最後のOSの名前は、PCによって違います。番号が1.26以上なら、この講座のコードが動きます。
    </p>
  ),
  run: RUNS.version,
};

const EDITOR: OsStep = {
  icon: Puzzle,
  title: "エディタの準備をする",
  text: (
    <p>
      VS Codeの拡張機能の画面で<Code>Go</Code>
      を検索し、発行元が「Go Team at
      Google」のものを入れます。Goのファイルを開いたとき、
      <Code>gopls</Code>
      などの道具を入れるかと聞かれたら、入れます。補完とエラーの表示が使え、保存するたびにコードが整います。
    </p>
  ),
};

/** Goを入れる手順 */
export default function InstallSteps() {
  return (
    <OsSteps
      guides={{
        mac: {
          label: "Macの手順",
          steps: [
            {
              icon: Download,
              title: "インストーラーをダウンロードする",
              text: (
                <>
                  <p>
                    <Code>.pkg</Code>
                    を選びます。Appleシリコン（M1など）のMacは
                    <Code>darwin-arm64</Code>、IntelのMacは
                    <Code>darwin-amd64</Code>です。
                  </p>
                  {DOWNLOAD_PAGE}
                </>
              ),
            },
            {
              icon: PackageOpen,
              title: "インストーラーを動かす",
              text: (
                <p>
                  ダウンロードしたファイルを開き、案内に従って進めます。LinuxとWSLでは、同じページの
                  <Code>linux</Code>
                  の圧縮ファイルを使います。入れ方は、ダウンロードのページの「installation
                  instructions」にあります。
                </p>
              ),
            },
            CHECK,
            EDITOR,
          ],
        },
        windows: {
          label: "Windowsの手順",
          steps: [
            {
              icon: Download,
              title: "インストーラーをダウンロードする",
              text: (
                <>
                  <p>
                    <Code>.msi</Code>を選びます。IntelとAMDのPCは
                    <Code>windows-amd64</Code>、ARMのPCは
                    <Code>windows-arm64</Code>
                    です。「設定」の「バージョン情報」で、PCの種類を確かめられます。
                  </p>
                  {DOWNLOAD_PAGE}
                </>
              ),
            },
            {
              icon: PackageOpen,
              title: "インストーラーを動かす",
              text: (
                <p>ダウンロードしたファイルを開き、案内に従って進めます。</p>
              ),
            },
            CHECK,
            EDITOR,
          ],
        },
      }}
    />
  );
}
