#!/usr/bin/env bash
# 定期検査の結果を 1 つの issue にまとめる。
#
# 環境変数で受け取る（ワークフローの式を run に直接埋め込まない）:
#   RESULTS      "name=status/attempts" を空白区切りで並べたもの
#   RUN_URL      この実行のページ
#   ISSUE_TITLE  探す / 作る issue の題名（固定）
#   ISSUE_LABEL  探す / 作る issue のラベル
#   GH_TOKEN     gh が使うトークン
#
# 同じ題名の open な issue があればコメントを追記し、無ければ新規に作る。
# 週ごとに issue を増やすと対応中のものと混ざるので、1 本に集約する。
set -euo pipefail

: "${RESULTS:?}" "${RUN_URL:?}" "${ISSUE_TITLE:?}" "${ISSUE_LABEL:?}"

# issueのコメントの上限（65536文字）に余裕を持たせた、ログに使える合計。失敗した検査の数で割って使う
LOG_TOTAL_CHARS=54000

# 失敗した箇所だけを取り出す。先頭から切り取ると合格の行で埋まり、何が落ちたのか読めない。
# 字下げの無い行から次の字下げの無い行までを1つのまとまりとし、✗を含むものだけを残す
extract_failures() {
  awk '
    function flush() { if (failed) printf "%s", block; block = ""; failed = 0 }
    /^[^[:space:]]/ { flush() }
    /✓/ && !/✗/ { if ($0 ~ /^[^[:space:]]/) block = ""; next }
    /^[[:space:]]*! リダイレクト先/ { next }
    /^[[:space:]]*$/ { next }
    { block = block $0 "\n"; if (/✗/) failed = 1 }
    END { flush() }
  ' "$1"
}

failed=()
summary=""
for entry in $RESULTS; do
  name="${entry%%=*}"
  rest="${entry#*=}"
  status="${rest%%/*}"
  attempts="${rest#*/}"
  # status が空なのは検査スクリプトに辿り着く前に落ちた場合。これも失敗として扱う
  case "$status" in
    ok) mark="OK" ;;
    *) mark="失敗"; failed+=("$name") ;;
  esac
  summary+="| \`${name}\` | ${mark} | ${attempts:-?} 回目 |"$'\n'
done

if [ "${#failed[@]}" -eq 0 ]; then
  echo "すべての検査が通った。issue は作らない"
  exit 0
fi

LOG_CHARS=$((LOG_TOTAL_CHARS / ${#failed[@]}))

body_file="$(mktemp)"
{
  echo "定期検査の実行: ${RUN_URL}"
  echo
  echo "| 検査 | 結果 | 採用した試行 |"
  echo "|---|---|---|"
  printf '%s' "$summary"
  echo
  echo "失敗した検査は 60 秒おいて再実行し、2 回目の結果を載せている。2 回続けて落ちたものだけがここに出る。"
  echo "全文のログと reports/ の成果物は上の実行ページから取れる。"
  echo
  for name in "${failed[@]}"; do
    log="reports/${name}.log"
    excerpt="$(mktemp)"
    label="失敗した箇所"
    if [ -f "$log" ]; then
      extract_failures "$log" >"$excerpt"
      if [ -s "$excerpt" ]; then
        # 件数のまとめは末尾に出る
        { echo; echo "--- 出力の末尾 ---"; tail -n 5 "$log"; } >>"$excerpt"
      else
        # ✗の付かない失敗（途中で落ちたときなど）は、原因が末尾に出る
        label="出力の末尾"
        tail -n 60 "$log" >"$excerpt"
      fi
    else
      echo "（ログが無い）" >"$excerpt"
    fi
    echo "<details><summary>${name}の${label}</summary>"
    echo
    echo '```'
    # バイト数で切ると日本語の途中で切れるので、壊れた文字はiconvで落とす
    head -c "$LOG_CHARS" "$excerpt" | iconv -c -f UTF-8 -t UTF-8
    if [ "$(wc -c <"$excerpt")" -gt "$LOG_CHARS" ]; then
      echo
      echo "…（以下省略。全文は実行ページのログを見る）"
    fi
    echo '```'
    echo
    echo "</details>"
    echo
  done
} > "$body_file"

# 追記 / 新規作成は link-maintenance.sh と共通の実装を使う
bash "$(dirname "$0")/append-or-create-issue.sh" --body-file "$body_file"
