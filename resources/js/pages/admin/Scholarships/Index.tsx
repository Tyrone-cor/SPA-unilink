import {
    DataTable,
    StatusBadge,
    useConfirmDelete,
    ConfirmDialog,
} from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type {
    AdminScholarship,
    AdminFilters,
    PaginatedData,
} from '@/types/admin';
import { Link } from '@inertiajs/react';
import { format, isPast, parseISO } from 'date-fns';
import { Award, Calendar, Eye, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface ScholarshipsIndexProps {
    scholarships: PaginatedData<AdminScholarship>;
    filters: AdminFilters;
}

export default function ScholarshipsIndex({
    scholarships,
    filters,
}: ScholarshipsIndexProps) {
    const { deleteId, isOpen, openDelete, closeDelete, processing, confirmDelete } =
        useConfirmDelete('/admin/scholarships');

    const [statusFilter, setStatusFilter] = useState(filters.status ?? '');

    const columns = [
        {
            key: 'title',
            label: 'Scholarship',
            sortable: true,
            render: (s: AdminScholarship) => (
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Award className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                            {s.title}
                        </p>
                        {s.provider && (
                            <p className="text-xs text-muted-foreground">
                                {s.provider}
                            </p>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: 'status',
            label: 'Status',
            sortable: true,
            render: (s: AdminScholarship) => <StatusBadge status={s.status} />,
        },
        {
            key: 'amount',
            label: 'Amount',
            render: (s: AdminScholarship) => (
                <span className="text-sm font-medium text-foreground">
                    {s.amount ?? '—'}
                </span>
            ),
        },
        {
            key: 'deadline',
            label: 'Deadline',
            sortable: true,
            render: (s: AdminScholarship) => {
                if (!s.deadline) {
                    return (
                        <span className="text-sm text-muted-foreground">—</span>
                    );
                }
                const past = isPast(parseISO(s.deadline));
                return (
                    <span
                        className={`flex items-center gap-1 text-sm ${
                            past ? 'text-destructive' : 'text-muted-foreground'
                        }`}
                    >
                        <Calendar className="h-3.5 w-3.5" />
                        {format(parseISO(s.deadline), 'MMM d, yyyy')}
                    </span>
                );
            },
        },
        {
            key: 'created_at',
            label: 'Created',
            sortable: true,
            render: (s: AdminScholarship) => (
                <span className="text-sm text-muted-foreground">
                    {format(new Date(s.created_at), 'MMM d, yyyy')}
                </span>
            ),
        },
    ];

    return (
        <AdminLayout title="Scholarships">
            <DataTable
                columns={columns}
                data={scholarships}
                filters={filters}
                baseUrl="/admin/scholarships"
                searchPlaceholder="Search scholarships…"
                emptyMessage="No scholarships found."
                filterSlot={
                    <select
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value);
                            const url = new URL(window.location.href);
                            if (e.target.value)
                                url.searchParams.set('status', e.target.value);
                            else url.searchParams.delete('status');
                            url.searchParams.set('page', '1');
                            window.location.href = url.toString();
                        }}
                        className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                    >
                        <option value="">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="closed">Closed</option>
                        <option value="expired">Expired</option>
                    </select>
                }
                actions={(s: AdminScholarship) => (
                    <div className="flex items-center gap-1">
                        <Link
                            href={`/admin/scholarships/${s.id}`}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="View"
                        >
                            <Eye className="h-4 w-4" />
                        </Link>
                        <button
                            onClick={() => openDelete(s.id)}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            title="Delete"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </div>
                )}
            />

            <ConfirmDialog
                open={isOpen}
                onClose={closeDelete}
                onConfirm={confirmDelete}
                processing={processing}
                title="Delete Scholarship"
                description="This scholarship listing will be permanently removed."
                destructive
            />
        </AdminLayout>
    );
}
