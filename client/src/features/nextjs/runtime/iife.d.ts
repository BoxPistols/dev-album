/** ファイルを1つのスクリプトにまとめ、文字列で受け取る（vite-inline-script-plugin.ts） */
declare module "*?iife" {
  const code: string;
  export default code;
}
