export type CustomerStatus = 'prospect' | 'active' | 'inactive';

export interface Customer {
    id: number;
    company_name: string;
    contact_name: string;
    email: string;
    phone: string | null;
    status: CustomerStatus;
    note: string | null;
    created_at: string;
    updated_at: string;
}

export interface PaginatorLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginator<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginatorLink[];
}

export interface CustomerFilters {
    q?: string | null;
    status?: CustomerStatus | null;
}

// 画面に出す名前はサーバーと同じ値を持つ。並び順は選択肢の並び順になる...
export const STATUS_LABELS: Record<CustomerStatus, string> = {
    prospect: '見込み',
    active: '取引中',
    inactive: '休止',
};

export const STATUS_OPTIONS = Object.entries(STATUS_LABELS) as [CustomerStatus, string][];
