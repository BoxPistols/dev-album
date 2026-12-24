/** ポートフォリオ①〜③で積み上げる、共通のファイル。少し書き換えただけで画面が変わるように、短くしてある */

export const CSS = `@import "tailwindcss";
`;

export const MAIN_WITH_CSS = `import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
`;

export const TYPES = `export type ProjectCategory = 'web' | 'mobile' | 'branding' | 'ui-ux';

export interface Project {
  id: string;
  title: string;
  description: string;
  category: ProjectCategory;
  tags: string[];
  year: number;
}
`;

export const PROFILE = `export const profile = {
  name: '山田 太郎',
  role: 'UIデザイナー',
  message: '使う人が迷わない画面をつくります。',
  color: '#4f46e5',
};
`;

export const PROJECTS = `import type { Project } from '../types';

export const projects: Project[] = [
  {
    id: 'recipe-app',
    title: 'レシピ検索アプリ',
    description: '食材や料理名からレシピを探せるWebアプリ。',
    category: 'web',
    tags: ['React', 'API'],
    year: 2025,
  },
  {
    id: 'design-system',
    title: 'デザインシステム',
    description: 'Figmaの部品を、Reactの部品として実装。',
    category: 'ui-ux',
    tags: ['React', 'Figma'],
    year: 2025,
  },
  {
    id: 'brand-identity',
    title: '喫茶店のロゴ',
    description: 'ロゴと配色、文字の組み方をデザイン。',
    category: 'branding',
    tags: ['Figma', 'Illustrator'],
    year: 2024,
  },
];
`;

export const HERO = `import { profile } from '../data/profile';

export default function Hero() {
  return (
    <section className="px-6 py-10 text-center" style={{ backgroundColor: profile.color + '14' }}>
      <div
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-2xl font-bold text-white"
        style={{ backgroundColor: profile.color }}
      >
        {profile.name[0]}
      </div>
      <h1 className="mt-4 text-2xl font-bold text-gray-900">{profile.name}</h1>
      <p className="mt-1 font-medium" style={{ color: profile.color }}>{profile.role}</p>
      <p className="mt-3 text-gray-700">{profile.message}</p>
    </section>
  );
}
`;

export const CARD = `import type { Project } from '../types';

export default function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-600">{project.year}年・{project.category}</p>
      <h3 className="mt-1 font-bold text-gray-900">{project.title}</h3>
      <p className="mt-1 text-sm text-gray-700">{project.description}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {project.tags.map((tag) => (
          <li key={tag} className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-800">{tag}</li>
        ))}
      </ul>
    </article>
  );
}
`;

export const LINKED_CARD = `import { Link } from 'react-router';
import type { Project } from '../types';

export default function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-600">{project.year}年・{project.category}</p>
      <h2 className="mt-1 font-bold">
        <Link to={\`/projects/\${project.id}\`} className="text-indigo-700 underline">{project.title}</Link>
      </h2>
      <p className="mt-1 text-sm text-gray-700">{project.description}</p>
    </article>
  );
}
`;
