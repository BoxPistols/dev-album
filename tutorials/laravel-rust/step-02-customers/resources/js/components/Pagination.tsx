import { Link } from '@inertiajs/react';

import type { PaginatorLink } from '@/customers';

// サーバーが返すラベルは「&laquo; Previous」のような英語とHTMLの実体参照なので、日本語に置き換える...
function labelOf(link: PaginatorLink): string {
    if (link.label.includes('Previous')) return '前へ';
    if (link.label.includes('Next')) return '次へ';
    return link.label;
}

export default function Pagination({ links }: { links: PaginatorLink[] }) {
    if (links.length <= 3) return null;

    return (
        <nav className="mt-4 flex flex-wrap gap-1 text-sm" aria-label="ページ送り">
            {links.map((link, index) =>
                link.url ? (
                    <Link
                        key={index}
                        href={link.url}
                        preserveScroll
                        aria-current={link.active ? 'page' : undefined}
                        className={
                            link.active
                                ? 'rounded border border-zinc-900 bg-zinc-900 px-3 py-1 text-white'
                                : 'rounded border border-zinc-300 bg-white px-3 py-1 hover:bg-zinc-100'
                        }
                    >
                        {labelOf(link)}
                    </Link>
                ) : (
                    <span key={index} className="px-3 py-1 text-zinc-400">
                        {labelOf(link)}
                    </span>
                ),
            )}
        </nav>
    );
}
