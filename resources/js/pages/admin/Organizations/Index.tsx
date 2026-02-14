import {
    DataTable,
    StatusBadge,
    useConfirmDelete,
    ConfirmDialog,
} from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type {
    AdminOrganization,
    AdminFilters,
    PaginatedData,
} from '@/types/admin';
import { Link } from '@inertiajs/react';
import { format } from 'date-fns';
import { Building2, Eye, Trash2, Users } from 'lucide-react';
import { useState } from 'react';

interface OrganizationsIndexProps {
    organizations: PaginatedData<AdminOrganization>;
    filters: AdminFilters;
}

export default function OrganizationsIndex({
    organizations,
    filters,
}: OrganizationsIndexProps) {
    const { deleteId, isOpen, openDelete, closeDelete, processing, confirmDelete } =
        useConfirmDelete('/admin/organizations');

    const [statusFilter, setStatusFilter] = useState(filters.status ?? '');

    const columns = [
        {
            key: 'name',
            label: 'Organization',
            sortable: true,
            render: (org: AdminOrganization) => (
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
                        {org.logo ? (
                            <img
                                src={org.logo}
                                alt={org.name}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <Building2 className="h-4 w-4" />
                        )}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                            {org.name}
                        </p>
                        {org.creator && (
                            <p className="text-xs text-muted-foreground">
                                by {org.creator.name}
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
            render: (org: AdminOrganization) => (
                <StatusBadge status={org.status} />
            ),
        },
        {
            key: 'members_count',
            label: 'Members',
            sortable: true,
            render: (org: AdminOrganization) => (
                <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    {org.members_count}
                </span>
            ),
        },
        {
            key: 'is_page_mode',
            label: 'Mode',
            render: (org: AdminOrganization) => (
                <span className="text-sm text-foreground">
                    {org.is_page_mode ? 'Page' : 'Standard'}
                </span>
            ),
        },
        {
            key: 'created_at',
            label: 'Created',
            sortable: true,
            render: (org: AdminOrganization) => (
                <span className="text-sm text-muted-foreground">
                    {format(new Date(org.created_at), 'MMM d, yyyy')}
                </span>
            ),
        },
    ];

    return (
        <AdminLayout title="Organizations">
            <DataTable
                columns={columns}
                data={organizations}
                filters={filters}
                baseUrl="/admin/organizations"
                searchPlaceholder="Search organizations…"
                emptyMessage="No organizations found."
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
                        <option value="pending">Pending</option>
                        <option value="suspended">Suspended</option>
                    </select>
                }
                actions={(org: AdminOrganization) => (
                    <div className="flex items-center gap-1">
                        <Link
                            href={`/admin/organizations/${org.id}`}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="View"
                        >
                            <Eye className="h-4 w-4" />
                        </Link>
                        <button
                            onClick={() => openDelete(org.id)}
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
                title="Delete Organization"
                description="This organization and all its associated content will be permanently removed."
                destructive
            />
        </AdminLayout>
    );
}
