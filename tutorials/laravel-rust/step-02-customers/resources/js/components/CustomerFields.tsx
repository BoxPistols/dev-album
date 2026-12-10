import type { ReactNode } from 'react';

import { type Customer, STATUS_OPTIONS } from '@/customers';

interface Props {
    customer?: Customer;
    errors: Partial<Record<string, string>>;
}

export default function CustomerFields({ customer, errors }: Props) {
    return (
        <div className="grid gap-5">
            <Field name="company_name" label="会社名" required error={errors.company_name}>
                {(attrs) => (
                    <input {...attrs} type="text" defaultValue={customer?.company_name} autoComplete="organization" />
                )}
            </Field>
            <Field name="contact_name" label="担当者名" required error={errors.contact_name}>
                {(attrs) => <input {...attrs} type="text" defaultValue={customer?.contact_name} autoComplete="name" />}
            </Field>
            <Field name="email" label="メールアドレス" required error={errors.email}>
                {(attrs) => <input {...attrs} type="email" defaultValue={customer?.email} autoComplete="email" />}
            </Field>
            <Field name="phone" label="電話番号" error={errors.phone}>
                {(attrs) => <input {...attrs} type="tel" defaultValue={customer?.phone ?? ''} autoComplete="tel" />}
            </Field>
            <Field name="status" label="状態" required error={errors.status}>
                {(attrs) => (
                    <select {...attrs} defaultValue={customer?.status ?? 'prospect'}>
                        {STATUS_OPTIONS.map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                )}
            </Field>
            <Field name="note" label="メモ" error={errors.note}>
                {(attrs) => <textarea {...attrs} rows={4} defaultValue={customer?.note ?? ''} />}
            </Field>
        </div>
    );
}

interface FieldAttrs {
    id: string;
    name: string;
    required?: boolean;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
    className: string;
}

interface FieldProps {
    name: string;
    label: string;
    required?: boolean;
    error?: string;
    children: (attrs: FieldAttrs) => ReactNode;
}

// ラベル・必須の表示・エラーとの関連付けを1か所にまとめ、入力欄ごとに書き漏れが出ないようにする...
function Field({ name, label, required, error, children }: FieldProps) {
    const errorId = `${name}-error`;

    return (
        <div className="grid gap-1">
            <label htmlFor={name} className="text-sm font-medium">
                {label}
                {required && <span className="ml-2 text-xs font-normal text-zinc-500">必須</span>}
            </label>
            {children({
                id: name,
                name,
                required,
                'aria-invalid': error ? true : undefined,
                'aria-describedby': error ? errorId : undefined,
                className: `rounded border bg-white px-3 py-2 text-sm ${error ? 'border-red-600' : 'border-zinc-300'}`,
            })}
            {error && (
                <p id={errorId} className="text-sm text-red-700">
                    {error}
                </p>
            )}
        </div>
    );
}
