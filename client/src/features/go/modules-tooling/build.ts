export interface Target {
  label: string;
  os: "darwin" | "windows" | "linux";
  arch: "arm64" | "amd64";
}

/** 配る先のPC */
export const TARGETS: readonly Target[] = [
  { label: "Mac（Appleシリコン）", os: "darwin", arch: "arm64" },
  { label: "Mac（Intel）", os: "darwin", arch: "amd64" },
  { label: "Windows", os: "windows", arch: "amd64" },
  { label: "Windows（ARM）", os: "windows", arch: "arm64" },
  { label: "Linux", os: "linux", arch: "amd64" },
];

/** できあがるファイルの名前 */
export const fileOf = ({ os }: Target) =>
  os === "windows" ? "koshin.exe" : "koshin";

/** 使っているOSのターミナルで打つコマンド */
export function buildCommand(target: Target, from: "mac" | "windows"): string {
  const build = `go build -o ${fileOf(target)}`;
  return from === "mac"
    ? `GOOS=${target.os} GOARCH=${target.arch} ${build}`
    : `$env:GOOS="${target.os}"; $env:GOARCH="${target.arch}"\n${build}\nRemove-Item Env:GOOS, Env:GOARCH`;
}
