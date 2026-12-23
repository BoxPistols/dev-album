#!/usr/bin/env bash
# Playwrightのchromiumと、OSの依存パッケージを入れる。
# ランナーによっては、aptがUbuntuのパッケージ一覧を読めずに失敗することがある
# （fonts-unifontなどが「Unable to locate package」になる）。
# 少し待ってやり直し、それでも失敗したら、原因を追えるようにaptの取得元の設定を出して終わる。
set -u

MAX_ATTEMPTS=3
WAIT_SECONDS=20

# 取得した.debの置き場。.github/actions/playwright-browserが、実行をまたいで残す
DEB_CACHE_DIR="$HOME/.cache/playwright-apt"
APT_ARCHIVES_DIR=/var/cache/apt/archives

mkdir -p "$DEB_CACHE_DIR"
if compgen -G "$DEB_CACHE_DIR/*.deb" > /dev/null; then
  sudo cp "$DEB_CACHE_DIR"/*.deb "$APT_ARCHIVES_DIR/"
fi
# 入れたあとも.debを消さない設定にする
echo 'APT::Keep-Downloaded-Packages "true";' | sudo tee /etc/apt/apt.conf.d/99keep-debs > /dev/null

save_debs() {
  if compgen -G "$APT_ARCHIVES_DIR/*.deb" > /dev/null; then
    cp "$APT_ARCHIVES_DIR"/*.deb "$DEB_CACHE_DIR/"
  fi
}

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  if pnpm exec playwright install --with-deps chromium; then
    save_debs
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
