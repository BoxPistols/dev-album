import { Form, Link, router } from '@inertiajs/react';

import CustomerFields from '@/components/CustomerFields';
import type { Customer } from '@/customers';
import AppLayout from '@/layouts/AppLayout';

export default function Edit({ customer }: { customer: Customer }) {
    function destroy() {
        if (!window.confirm(`${customer.company_name}を削除します。元に戻せません。よろしいですか？`)) return;

        router.delete(`/customers/${customer.id}`);
    }

    return (
        <AppLayout title={`${customer.company_name}の編集`}>
            <Form
                action={`/customers/${customer.id}`}
                method="put"
                noValidate
                className="max-w-xl rounded border border-zinc-200 bg-white p-6"
            >
                {({ errors, processing }) => (
                    <>
                        <CustomerFields customer={customer} errors={errors} />
                        <div className="mt-6 flex items-center gap-4">
                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50"
                            >
                                更新する
                            </button>
                            <Link href="/customers" className="text-sm text-zinc-600 underline">
                                一覧に戻る
                            </Link>
                            <button type="button" onClick={destroy} className="ml-auto text-sm text-red-700 underline">
                                削除する
                            </button>
                        </div>
                    </>
                )}
            </Form>
        </AppLayout>
    );
}
