import { cn } from '@/lib/utils';
import type { PaginatedData } from '@/types/admin';
import { Link, router } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    Search,
    X,
} from 'lucide-react';
import {
    type ChangeEvent,
    type ReactNode,
    useCallback,
    useState,
} from 'react';

// ---- Column Definition ----
export interface Column<T> {
    key: string;
    label: string;
    sortable?: boolean;
    className?: string;
    render?: (item: T) => ReactNode;
}

// ---- DataTable Props ----
interface DataTableProps<T> {
    columns: Column<T>[];
    data: PaginatedData<T>;
    filters?: Record<string, string | undefined>;
    searchPlaceholder?: string;
    onSearch?: (value: string) => void;
    baseUrl: string;
    actions?: (item: T) => ReactNode;
    emptyMessage?: string;
    filterSlot?: ReactNode;
}

export function DataTable<T extends { id: number | string }>({
    columns,
    data,
    filters = {},
    searchPlaceholder = 'Search...',
    baseUrl,
    actions,
    emptyMessage = 'No records found.',
    filterSlot,
}: DataTableProps<T>) {
    const [searchValue, setSearchValue] = useState(filters.search ?? '');
    const currentSort = filters.sort;
    const currentDirection = filters.direction ?? 'desc';

    const handleSearch = useCallback(
        (e: ChangeEvent<HTMLInputElement>) => {
            const value = e.target.value;
            setSearchValue(value);

            // Debounced search
            const timeout = setTimeout(() => {
                router.get(
                    baseUrl,
                    { ...filters, search: value || undefined, page: undefined },
                    { preserveState: true, preserveScroll: true },
                );
            }, 300);

            return () => clearTimeout(timeout);
        },
        [baseUrl, filters],
    );

    const clearSearch = useCallback(() => {
        setSearchValue('');
        router.get(
            baseUrl,
            { ...filters, search: undefined, page: undefined },
            { preserveState: true, preserveScroll: true },
        );
    }, [baseUrl, filters]);

    const handleSort = useCallback(
        (columnKey: string) => {
            const newDirection =
                currentSort === columnKey && currentDirection === 'asc'
                    ? 'desc'
                    : 'asc';
            router.get(
                baseUrl,
                {
                    ...filters,
                    sort: columnKey,
                    direction: newDirection,
                    page: undefined,
                },
                { preserveState: true, preserveScroll: true },
            );
        },
        [baseUrl, filters, currentSort, currentDirection],
    );

    return (
        <div className="space-y-4">
            {/* Search & Filters Bar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative max-w-sm flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="text"
                        value={searchValue}
                        onChange={handleSearch}
                        placeholder={searchPlaceholder}
                        className="h-9 w-full rounded-lg border border-border bg-card pl-9 pr-8 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary/30"
                    />
                    {searchValue && (
                        <button
                            onClick={clearSearch}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
                {filterSlot && (
                    <div className="flex items-center gap-2">{filterSlot}</div>
                )}
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border border-border">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-border bg-accent/30">
                                {columns.map((col) => (
                                    <th
                                        key={col.key}
                                        className={cn(
                                            'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground',
                                            col.sortable &&
                                                'cursor-pointer select-none hover:text-foreground',
                                            col.className,
                                        )}
                                        onClick={
                                            col.sortable
                                                ? () => handleSort(col.key)
                                                : undefined
                                        }
                                    >
                                        <span className="flex items-center gap-1">
                                            {col.label}
                                            {col.sortable && (
                                                <SortIcon
                                                    active={
                                                        currentSort === col.key
                                                    }
                                                    direction={
                                                        currentSort === col.key
                                                            ? currentDirection
                                                            : undefined
                                                    }
                                                />
                                            )}
                                        </span>
                                    </th>
                                ))}
                                {actions && (
                                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Actions
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {data.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={
                                            columns.length + (actions ? 1 : 0)
                                        }
                                        className="px-4 py-12 text-center text-muted-foreground"
                                    >
                                        {emptyMessage}
                                    </td>
                                </tr>
                            ) : (
                                data.data.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="transition-colors hover:bg-accent/20"
                                    >
                                        {columns.map((col) => (
                                            <td
                                                key={`${item.id}-${col.key}`}
                                                className={cn(
                                                    'px-4 py-3 text-foreground',
                                                    col.className,
                                                )}
                                            >
                                                {col.render
                                                    ? col.render(item)
                                                    : String(
                                                          (
                                                              item as Record<
                                                                  string,
                                                                  unknown
                                                              >
                                                          )[col.key] ?? '',
                                                      )}
                                            </td>
                                        ))}
                                        {actions && (
                                            <td className="px-4 py-3 text-right">
                                                {actions(item)}
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination */}
            {data.last_page > 1 && (
                <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                        Showing {data.from ?? 0} to {data.to ?? 0} of{' '}
                        {data.total} results
                    </p>
                    <div className="flex items-center gap-1">
                        {data.links.map((link, idx) => {
                            if (idx === 0) {
                                return (
                                    <PaginationButton
                                        key="prev"
                                        url={link.url}
                                        disabled={!link.url}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </PaginationButton>
                                );
                            }
                            if (idx === data.links.length - 1) {
                                return (
                                    <PaginationButton
                                        key="next"
                                        url={link.url}
                                        disabled={!link.url}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </PaginationButton>
                                );
                            }
                            return (
                                <PaginationButton
                                    key={link.label}
                                    url={link.url}
                                    active={link.active}
                                    disabled={!link.url}
                                >
                                    <span
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                </PaginationButton>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

// ---- Sub Components ----

function SortIcon({
    active,
    direction,
}: {
    active: boolean;
    direction?: string;
}) {
    if (!active) return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    if (direction === 'asc') return <ArrowUp className="h-3 w-3" />;
    return <ArrowDown className="h-3 w-3" />;
}

function PaginationButton({
    url,
    active,
    disabled,
    children,
}: {
    url: string | null;
    active?: boolean;
    disabled?: boolean;
    children: ReactNode;
}) {
    if (disabled || !url) {
        return (
            <span
                className={cn(
                    'flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs',
                    active
                        ? 'bg-primary text-white'
                        : 'text-muted-foreground opacity-50',
                )}
            >
                {children}
            </span>
        );
    }

    return (
        <Link
            href={url}
            preserveState
            preserveScroll
            className={cn(
                'flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs transition-colors',
                active
                    ? 'bg-primary text-white'
                    : 'text-foreground hover:bg-accent',
            )}
        >
            {children}
        </Link>
    );
}
