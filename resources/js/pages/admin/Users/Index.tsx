import {
    ConfirmDialog,
    DataTable,
    StatusBadge,
    useConfirmDelete,
    type Column,
} from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminUser, AdminFilters, PaginatedData } from '@/types/admin';
import { Link, router } from '@inertiajs/react';
import { Eye, MoreHorizontal, Pencil, Trash2, UserX, UserCheck } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface UsersIndexProps {
    users: PaginatedData<AdminUser>;
    filters: AdminFilters;
}

export default function UsersIndex({ users, filters }: UsersIndexProps) {
    const { isOpen, processing, openDelete, closeDelete, confirmDelete } =
        useConfirmDelete('/admin/users');

    const columns: Column<AdminUser>[] = [
        {
            key: 'name',
            label: 'User',
            sortable: true,
            render: (user) => (
                <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {user.avatar ? (
                            <img
                                src={user.avatar}
                                alt={user.name}
                                className="h-full w-full rounded-full object-cover"
                            />
                        ) : (
                            user.name.charAt(0).toUpperCase()
                        )}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                            {user.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                            {user.email}
                        </p>
                    </div>
                </div>
            ),
        },
        {
            key: 'username',
            label: 'Username',
            render: (user) => (
                <span className="text-sm text-muted-foreground">
                    {user.username ? `@${user.username}` : '—'}
                </span>
            ),
        },
        {
            key: 'role',
            label: 'Role',
            sortable: true,
            render: (user) => <StatusBadge status={user.role} />,
        },
        {
            key: 'email_verified_at',
            label: 'Verified',
            render: (user) => (
                <StatusBadge
                    status={user.email_verified_at ? 'verified' : 'pending'}
                />
            ),
        },
        {
            key: 'two_factor_confirmed_at',
            label: '2FA',
            render: (user) => (
                <span
                    className={`text-xs font-medium ${user.two_factor_confirmed_at ? 'text-emerald-500' : 'text-muted-foreground'}`}
                >
                    {user.two_factor_confirmed_at ? 'Enabled' : 'Disabled'}
                </span>
            ),
        },
        {
            key: 'created_at',
            label: 'Joined',
            sortable: true,
            render: (user) => (
                <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(user.created_at), {
                        addSuffix: true,
                    })}
                </span>
            ),
        },
    ];

    const filterSlot = (
        <select
            value={filters.role ?? ''}
            onChange={(e) =>
                router.get(
                    '/admin/users',
                    { ...filters, role: e.target.value || undefined, page: undefined },
                    { preserveState: true },
                )
            }
            className="h-9 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-primary"
        >
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
            <option value="moderator">Moderator</option>
            <option value="suspended">Suspended</option>
        </select>
    );

    return (
        <AdminLayout
            title="Users"
            description={`${users.total} total users`}
        >
            <DataTable
                columns={columns}
                data={users}
                filters={filters}
                searchPlaceholder="Search users by name, email, or username..."
                baseUrl="/admin/users"
                filterSlot={filterSlot}
                actions={(user) => (
                    <div className="flex items-center justify-end gap-1">
                        <Link
                            href={`/admin/users/${user.id}`}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="View"
                        >
                            <Eye className="h-4 w-4" />
                        </Link>
                        <Link
                            href={`/admin/users/${user.id}/edit`}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="Edit"
                        >
                            <Pencil className="h-4 w-4" />
                        </Link>
                        {user.role !== 'suspended' ? (
                            <button
                                onClick={() =>
                                    router.post(`/admin/users/${user.id}/suspend`)
                                }
                                className="rounded-md p-1.5 text-muted-foreground hover:bg-amber-500/10 hover:text-amber-500"
                                title="Suspend"
                            >
                                <UserX className="h-4 w-4" />
                            </button>
                        ) : (
                            <button
                                onClick={() =>
                                    router.post(`/admin/users/${user.id}/restore`)
                                }
                                className="rounded-md p-1.5 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-500"
                                title="Restore"
                            >
                                <UserCheck className="h-4 w-4" />
                            </button>
                        )}
                        <button
                            onClick={() => openDelete(user.id)}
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
                title="Delete User"
                description="Are you sure you want to delete this user? This action cannot be undone and will remove all associated data."
                confirmLabel="Delete User"
                destructive
                processing={processing}
            />
        </AdminLayout>
    );
}
