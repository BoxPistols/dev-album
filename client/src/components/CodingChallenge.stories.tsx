import type { Meta, StoryObj } from "@storybook/react-vite";
import CodingChallenge from "./CodingChallenge";

const meta: Meta<typeof CodingChallenge> = {
  title: "Components/CodingChallenge",
  component: CodingChallenge,
};
export default meta;
type Story = StoryObj<typeof CodingChallenge>;

export const WithPreview: Story = {
  name: "穴埋め + プレビュー",
  args: {
    title: "Flexbox 中央寄せ",
    description: "display と alignItems の値を埋めてください。",
    preview: true,
    initialCode: `function App() {\n  return (\n    <div style={{\n      display: '___',\n      alignItems: '___',\n      justifyContent: 'center',\n      minHeight: 120,\n      background: 'var(--bg-accent)',\n      borderRadius: 8,\n    }}>\n      <span style={{ color: 'var(--text)', fontWeight: 600 }}>Center</span>\n    </div>\n  );\n}`,
    answer: `function App() {\n  return (\n    <div style={{\n      display: 'flex',\n      alignItems: 'center',\n      justifyContent: 'center',\n      minHeight: 120,\n      background: 'var(--bg-accent)',\n      borderRadius: 8,\n    }}>\n      <span style={{ color: 'var(--text)', fontWeight: 600 }}>Center</span>\n    </div>\n  );\n}`,
    hints: ["display: flex", "alignItems: center"],
    keywords: ["flex", "center"],
  },
};

export const EditLines: Story = {
  name: "空欄を置けない問題（書き換える行を示す）",
  args: {
    title: "箱を波に浮かべる",
    description: "箱の高さを、左右の高さの平均に合わせてください。",
    initialCode: `const left = height(-1), right = height(1);\nbox.position.y = 0;                     // 左右の平均にする\nbox.rotation.z = Math.atan2(0, 2);      // 左右の差から傾きを求める（2は左右の間隔）\nrenderer.render(scene, camera);`,
    answer: `box.position.y = (left + right) / 2;\nbox.rotation.z = Math.atan2(right - left, 2);`,
    edits: ["box.position.y = 0;", "box.rotation.z = Math.atan2(0, 2);"],
    keywords: ["(left + right) / 2", "Math.atan2(right - left, 2)"],
    hints: ["平均は、2つを足して2で割ります", "atan2の1つ目に高さの差、2つ目に間隔を渡します"],
  },
};

/** 1行目だけが合っているときの、行ごとの結果 */
export const PartlyCorrect: Story = {
  name: "1行だけ合っている",
  args: EditLines.args,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^2行目へ移動/ }));
    await userEvent.keyboard("(left + right) / 2");
    await userEvent.click(canvas.getByRole("button", { name: /^3行目へ移動/ }));
    await userEvent.keyboard("left");
    await userEvent.click(canvas.getByRole("button", { name: "チェックする" }));
    await canvas.findByText(/2行のうち1行が合っています/);
  },
};

export const CodeOnly: Story = {
  name: "コードのみ（プレビューなし）",
  args: {
    title: "Git コマンド",
    description: "ブランチを作成するコマンドを埋めてください。",
    preview: false,
    initialCode: `git ___ -b feature/login`,
    answer: `git checkout -b feature/login`,
    hints: ["checkout コマンドを使います"],
    keywords: ["checkout"],
  },
};

export const ConfigPreview: Story = {
  name: "JSON 設定",
  args: {
    title: "package.json",
    description: "name フィールドを埋めてください。",
    preview: true,
    previewType: "config" as const,
    initialCode: `{\n  "name": "___",\n  "version": "1.0.0"\n}`,
    answer: `{\n  "name": "my-app",\n  "version": "1.0.0"\n}`,
    hints: ["プロジェクト名を入力"],
    keywords: ["my-app"],
  },
};
