/** Macで、サインインしたときに動かす設定。youを自分のユーザー名に変える */
export const PLIST = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>local.koshin</string>
  <key>ProgramArguments</key>
  <array>
    <string>/Users/you/go/bin/koshin</string>
    <string>-quiet</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
</dict>
</plist>`;

export const PLIST_PATH = "~/Library/LaunchAgents/local.koshin.plist";
