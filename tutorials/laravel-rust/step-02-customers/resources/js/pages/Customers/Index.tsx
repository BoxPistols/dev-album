import { Form, Link } from '@inertiajs/react';

import Pagination from '@/components/Pagination';
import { type Customer, type CustomerFilters, type Paginator, STATUS_LABELS, STATUS_OPTIONS } from '@/customers';
import AppLayout from '@/layouts/AppLayout';

interface Props {
    customers: Paginator<Customer>;
    filters: CustomerFilters;
}

export default function Index({ customers, filters }: Props) {
    return (
        <AppLayout title="顧客一覧">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                <Form action="/customers" method="get" className="flex flex-wrap items-end gap-3" role="search">
                    <div className="grid gap-1">
                        <label htmlFor="q" className="text-sm font-medium">
                            キーワード
                        </label>
                        <input
                            id="q"
                            name="q"
                            type="search"
                            defaultValue={filters.q ?? ''}
                            placeholder="会社名・担当者名・メール"
                            className="w-64 rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
                        />
                    </div>
                    <div className="grid gap-1">
                        <label htmlFor="status" className="text-sm font-medium">
                            状態
                        </label>
                        <select
                            id="status"
                            name="status"
                            defaultValue={filters.status ?? ''}
                            className="rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
                        >
                            <option value="">すべて</option>
                            {STATUS_OPTIONS.map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <button
                        type="submit"
                        className="rounded border border-zinc-300 bg-white px-4 py-2 text-sm hover:bg-zinc-100"
                    >
                        絞り込む
                    </button>
                </Form>
                <Link href="/customers/create" className="rounded bg-zinc-900 px-4 py-2 text-sm text-white">
                    顧客を登録する
                </Link>
            </div>

            <p className="mb-2 text-sm text-zinc-600">
                {customers.total === 0
                    ? '該当する顧客はいません。'
                    : `${customers.total}件中 ${customers.from}〜${customers.to}件目`}
            </p>

            {customers.total > 0 && (
                <div className="overflow-x-auto rounded border border-zinc-200 bg-white">
                    <table className="w-full text-left text-sm">
                        <caption className="sr-only">顧客の一覧</caption>
                        <thead className="border-b border-zinc-200 bg-zinc-100 text-zinc-700">
                            <tr>
                                <th scope="col" className="px-4 py-2 font-medium">
                                    会社名
                                </th>
                                <th scope="col" className="px-4 py-2 font-medium">
                                    担当者名
                                </th>
                                <th scope="col" className="px-4 py-2 font-medium">
                                    メールアドレス
                                </th>
                                <th scope="col" className="px-4 py-2 font-medium">
                                    状態
                                </th>
                                <th scope="col" className="px-4 py-2 font-medium">
                                    <span className="sr-only">操作</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.data.map((customer) => (
                                <tr key={customer.id} className="border-b border-zinc-100 last:border-0">
                                    <td className="px-4 py-2">{customer.company_name}</td>
                                    <td className="px-4 py-2">{customer.contact_name}</td>
                                    <td className="px-4 py-2">{customer.email}</td>
                                    <td className="px-4 py-2">{STATUS_LABELS[customer.status]}</td>
                                    <td className="px-4 py-2 text-right">
                                        <Link
                                            href={`/customers/${customer.id}/edit`}
                                            className="text-zinc-700 underline"
                                        >
                                            編集
                                            <span className="sr-only">（{customer.company_name}）</span>
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Pagination links={customers.links} />
        </AppLayout>
    );
}
