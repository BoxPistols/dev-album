import { TARGETS, buildCommand } from "@/features/go/modules-tooling/build";

// 図は動かす先を選んで見るものなので、書き出しでは、動かす先ごとのコマンドを並べる
export default function BuildLab() {
  return (
    <>
      <p>MacとLinuxのターミナルで打つコマンドです。</p>
      <ul>
        {TARGETS.map((target) => (
          <li key={target.label}>
            {target.label}: <code>{buildCommand(target, "mac")}</code>
          </li>
        ))}
      </ul>
      <p>WindowsのPowerShellでは、次のように打ちます。</p>
      <pre data-lang="powershell">{buildCommand(TARGETS[0], "windows")}</pre>
    </>
  );
}
