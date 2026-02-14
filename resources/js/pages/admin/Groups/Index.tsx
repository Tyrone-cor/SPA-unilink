import {
    DataTable,
    StatusBadge,
    useConfirmDelete,
    ConfirmDialog,
} from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type {
    AdminGroup,
    AdminFilters,
    PaginatedData,
} from '@/types/admin';
import { Link } from '@inertiajs/react';
import { format } from 'date-fns';
import { Eye, Layers, Trash2, Users } from 'lucide-react';
import { useState } from 'react';

interface GroupsIndexProps {
    groups: PaginatedData<AdminGroup>;
    filters: AdminFilters;
}

export default function GroupsIndex({ groups, filters }: GroupsIndexProps) {
    const { deleteId, isOpen, openDelete, closeDelete, processing, confirmDelete } =
        useConfirmDelete('/admin/groups');

    const [statusFilter, setStatusFilter] = useState(filters.status ?? '');
    const [visibilityFilter, setVisibilityFilter] = useState(
        filters.visibility ?? '',
    );

    const columns = [
        {
            key: 'name',
            label: 'Group',
            sortable: true,
            render: (group: AdminGroup) => (
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
                        {group.logo ? (
                            <img
                                src={group.logo}
                                alt={group.name}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <Layers className="h-4 w-4" />
                        )}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                            {group.name}
                        </p>
                        {group.organization && (
                            <p className="text-xs text-muted-foreground">
                                {group.organization.name}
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
            render: (group: AdminGroup) => (
                <StatusBadge status={group.status} />
            ),
        },
        {
            key: 'visibility',
            label: 'Visibility',
            render: (group: AdminGroup) => (
                <span className="text-sm capitalize text-foreground">
                    {group.visibility}
                </span>
            ),
        },
        {
            key: 'members_count',
            label: 'Members',
            sortable: true,
            render: (group: AdminGroup) => (
                <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    {group.members_count}
                </span>
            ),
        },
        {
            key: 'created_at',
            label: 'Created',
            sortable: true,
            render: (group: AdminGroup) => (
                <span className="text-sm text-muted-foreground">
                    {format(new Date(group.created_at), 'MMM d, yyyy')}
                </span>
            ),
        },
    ];

    return (
        <AdminLayout title="Groups">
            <DataTable
                columns={columns}
                data={groups}
                filters={filters}
                baseUrl="/admin/groups"
                searchPlaceholder="Search groups…"
                emptyMessage="No groups found."
                filterSlot={
                    <div className="flex gap-2">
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
                            <option value="archived">Archived</option>
                        </select>
                        <select
                            value={visibilityFilter}
                            onChange={(e) => {
                                setVisibilityFilter(e.target.value);
                                const url = new URL(window.location.href);
                                if (e.target.value)
                                    url.searchParams.set('visibility', e.target.value);
                                else url.searchParams.delete('visibility');
                                url.searchParams.set('page', '1');
                                window.location.href = url.toString();
                            }}
                            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                        >
                            <option value="">All Visibility</option>
                            <option value="public">Public</option>
                            <option value="private">Private</option>
                        </select>
                    </div>
                }
                actions={(group: AdminGroup) => (
                    <div className="flex items-center gap-1">
                        <Link
                            href={`/admin/groups/${group.id}`}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="View"
                        >
                            <Eye className="h-4 w-4" />
                        </Link>
                        <button
                            onClick={() => openDelete(group.id)}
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
                title="Delete Group"
                description="This group and all its members and posts will be permanently removed."
                destructive
            />
        </AdminLayout>
    );
}
