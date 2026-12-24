import type { ComponentProps, ComponentType } from 'react';
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type CodingChallenge from '@/components/CodingChallenge';
import { fuzzyCheck } from '@/lib/challenge-check';
import { buildPreviewHtml } from '@/lib/preview';
import * as stages from './reactStages';

type ChallengeProps = ComponentProps<typeof CodingChallenge>;

const found: ChallengeProps[] = [];
vi.mock('@/components/CodingChallenge', () => ({
  default: (props: ChallengeProps) => {
    found.push(props);
    return null;
  },
}));

// コードの色付けは時間がかかり、ここでは見ない
vi.mock('@/components/CodePreview', () => ({ default: () => null }));
vi.mock('@/components/CodeBlock', () => ({ default: () => null }));
vi.mock('@/contexts/ThemeContext', async (original) => ({
  ...(await original<typeof import('@/contexts/ThemeContext')>()),
  useTheme: () => ({ theme: 'light' }),
}));

const sources = import.meta.glob<string>('../pages/react/**/*.tsx', { query: '?raw', import: 'default', eager: true });
const pages = import.meta.glob<{ default: ComponentType }>('../pages/react/**/*.tsx');
const paths = Object.keys(sources).filter((path) => sources[path].includes('stage={'));

/** 組み立てに失敗すると、preview.tsはエラー文だけの<pre>を返す */
const failsToBuild = (html: string) => !html.includes('id="root"');

describe('結果の画面を足した問題', () => {
  beforeEach(() => {
    found.length = 0;
  });

  it('用意した画面は、すべてどこかの問題で使われている', () => {
    const used = Object.values(sources).join('\n');
    for (const name of Object.keys(stages)) expect(used, name).toContain(`stage={${name}}`);
  });

  it.each(paths)('%s: 空欄のままでも、模範解答でも組み立てられ、書き方が少し違っても正解になる', async (path) => {
    const Page = (await pages[path]()).default;
    render(<Page />);
    const targets = found.filter((props) => props.stage);
    expect(targets.length).toBeGreaterThan(0);
    for (const { title, stage, initialCode, answer, keywords } of targets) {
      for (const code of [initialCode, answer]) {
        const built = stage!.build(code);
        expect(failsToBuild(buildPreviewHtml(built.code, built.css, false, stage!.libs)), title).toBe(false);
      }
      expect(initialCode, title).toMatch(/\b___\b/);
      // 一字一句同じでなくても正解になること。埋めなくてよい所の語を条件に入れると、ここで落ちる
      expect(fuzzyCheck(`${answer}\n// 書き足し`, answer, keywords, initialCode), title).toBe(true);
    }
  });
});
