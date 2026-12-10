import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

interface Props {
    title: string;
    children: ReactNode;
}

export default function AppLayout({ title, children }: Props) {
    const { toast } = usePage().flash;

    return (
        <>
            <Head title={title} />
            <div className="min-h-screen bg-zinc-50 text-zinc-900">
                <header className="border-b border-zinc-200 bg-white">
                    <nav className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-3 text-sm" aria-label="メイン">
                        <Link href="/customers" className="font-semibold">
                            顧客管理
                        </Link>
                        <Link href="/customers" className="text-zinc-600 hover:text-zinc-900">
                            顧客一覧
                        </Link>
                    </nav>
                </header>
                <main className="mx-auto max-w-5xl px-6 py-8">
                    {typeof toast === 'string' && (
                        <p
                            role="status"
                            className="mb-6 rounded border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-900"
                        >
                            {toast}
                        </p>
                    )}
                    <h1 className="mb-6 text-xl font-semibold">{title}</h1>
                    {children}
                </main>
            </div>
        </>
    );
}
