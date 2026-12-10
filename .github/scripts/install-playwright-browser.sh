#!/usr/bin/env bash
# Playwrightのchromiumと、OSの依存パッケージを入れる。
# ランナーによっては、aptがUbuntuのパッケージ一覧を読めずに失敗することがある
# （fonts-unifontなどが「Unable to locate package」になる）。
# 少し待ってやり直し、それでも失敗したら、原因を追えるようにaptの取得元の設定を出して終わる。
set -u

MAX_ATTEMPTS=3
WAIT_SECONDS=20

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  if pnpm exec playwright install --with-deps chromium; then
    exit 0
  fi
  echo "::warning::ブラウザの準備に失敗しました（${attempt}回目）"
  echo "--- aptの取得元の設定 ---"
  ls -l /etc/apt/sources.list.d/ /etc/apt/apt-mirrors.txt 2>&1 || true
  cat /etc/apt/apt-mirrors.txt 2>&1 || true
  if [ "$attempt" -lt "$MAX_ATTEMPTS" ]; then
    sleep "$WAIT_SECONDS"
  fi
done

echo "::error::ブラウザの準備が${MAX_ATTEMPTS}回とも失敗しました"
exit 1
