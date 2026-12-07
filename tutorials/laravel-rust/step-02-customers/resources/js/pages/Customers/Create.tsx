import { Form, Link } from '@inertiajs/react';

import CustomerFields from '@/components/CustomerFields';
import AppLayout from '@/layouts/AppLayout';

export default function Create() {
    return (
        <AppLayout title="顧客の登録">
            {/* ブラウザの入力チェックを止め、サーバー側の検証とエラー表示を確かめられるようにする... */}
            <Form
                action="/customers"
                method="post"
                noValidate
                className="max-w-xl rounded border border-zinc-200 bg-white p-6"
            >
                {({ errors, processing }) => (
                    <>
                        <CustomerFields errors={errors} />
                        <div className="mt-6 flex items-center gap-4">
                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50"
                            >
                                登録する
                            </button>
                            <Link href="/customers" className="text-sm text-zinc-600 underline">
                                一覧に戻る
                            </Link>
                        </div>
                    </>
                )}
            </Form>
        </AppLayout>
    );
}
