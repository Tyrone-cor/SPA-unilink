import { DataTable, StatusBadge } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type {
    AuditLogEntry,
    AdminFilters,
    PaginatedData,
} from '@/types/admin';
import { Link } from '@inertiajs/react';
import { format } from 'date-fns';
import { Eye, FileSearch } from 'lucide-react';
import { useState } from 'react';

interface AuditLogsIndexProps {
    logs: PaginatedData<AuditLogEntry>;
    filters: AdminFilters;
}

const ACTION_COLORS: Record<string, string> = {
    created: 'text-emerald-600 bg-emerald-500/10',
    updated: 'text-blue-600 bg-blue-500/10',
    deleted: 'text-destructive bg-destructive/10',
    suspended: 'text-amber-600 bg-amber-500/10',
    restored: 'text-emerald-600 bg-emerald-500/10',
    approved: 'text-emerald-600 bg-emerald-500/10',
    rejected: 'text-destructive bg-destructive/10',
    dismissed: 'text-muted-foreground bg-accent',
    login: 'text-blue-600 bg-blue-500/10',
};

export default function AuditLogsIndex({
    logs,
    filters,
}: AuditLogsIndexProps) {
    const [actionFilter, setActionFilter] = useState(filters.action ?? '');

    const columns = [
        {
            key: 'action',
            label: 'Action',
            sortable: true,
            render: (log: AuditLogEntry) => {
                const colorClass =
                    ACTION_COLORS[log.action] ??
                    'text-foreground bg-accent';
                return (
                    <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium capitalize ${colorClass}`}
                    >
                        {log.action}
                    </span>
                );
            },
        },
        {
            key: 'description',
            label: 'Description',
            render: (log: AuditLogEntry) => (
                <p className="max-w-xs truncate text-sm text-foreground">
                    {log.description}
                </p>
            ),
        },
        {
            key: 'user',
            label: 'User',
            render: (log: AuditLogEntry) => (
                <span className="text-sm text-foreground">
                    {log.user?.name ?? 'System'}
                </span>
            ),
        },
        {
            key: 'model_type',
            label: 'Model',
            render: (log: AuditLogEntry) => (
                <span className="text-sm text-muted-foreground">
                    {log.model_type
                        ? log.model_type.split('\\').pop()
                        : '—'}
                    {log.model_id ? ` #${log.model_id}` : ''}
                </span>
            ),
        },
        {
            key: 'ip_address',
            label: 'IP',
            render: (log: AuditLogEntry) => (
                <span className="text-sm text-muted-foreground font-mono">
                    {log.ip_address ?? '—'}
                </span>
            ),
        },
        {
            key: 'created_at',
            label: 'When',
            sortable: true,
            render: (log: AuditLogEntry) => (
                <span className="text-sm text-muted-foreground">
                    {format(
                        new Date(log.created_at),
                        'MMM d, yyyy h:mm a',
                    )}
                </span>
            ),
        },
    ];

    return (
        <AdminLayout title="Audit Logs">
            <DataTable
                columns={columns}
                data={logs}
                filters={filters}
                baseUrl="/admin/audit-logs"
                searchPlaceholder="Search logs…"
                emptyMessage="No audit logs found."
                filterSlot={
                    <select
                        value={actionFilter}
                        onChange={(e) => {
                            setActionFilter(e.target.value);
                            const url = new URL(window.location.href);
                            if (e.target.value)
                                url.searchParams.set('action', e.target.value);
                            else url.searchParams.delete('action');
                            url.searchParams.set('page', '1');
                            window.location.href = url.toString();
                        }}
                        className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                    >
                        <option value="">All Actions</option>
                        <option value="created">Created</option>
                        <option value="updated">Updated</option>
                        <option value="deleted">Deleted</option>
                        <option value="suspended">Suspended</option>
                        <option value="restored">Restored</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                    </select>
                }
                actions={(log: AuditLogEntry) => (
                    <Link
                        href={`/admin/audit-logs/${log.id}`}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                        title="View details"
                    >
                        <Eye className="h-4 w-4" />
                    </Link>
                )}
            />
        </AdminLayout>
    );
}
