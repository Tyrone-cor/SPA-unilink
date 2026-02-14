import { AdminCard, ConfirmDialog } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminRole, AdminPermission } from '@/types/admin';
import { router, useForm } from '@inertiajs/react';
import {
    Check,
    Pencil,
    Plus,
    Shield,
    Trash2,
    Users,
    X,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';

interface RolesIndexProps {
    roles: AdminRole[];
    permissions: AdminPermission[];
}

export default function RolesIndex({ roles, permissions }: RolesIndexProps) {
    const [editing, setEditing] = useState<AdminRole | null>(null);
    const [creating, setCreating] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<AdminRole | null>(null);
    const [deleting, setDeleting] = useState(false);

    const groupedPermissions = permissions.reduce<
        Record<string, AdminPermission[]>
    >((acc, p) => {
        (acc[p.group] ??= []).push(p);
        return acc;
    }, {});

    const handleDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(`/admin/roles/${deleteTarget.id}`, {
            onFinish: () => {
                setDeleting(false);
                setDeleteTarget(null);
            },
        });
    };

    return (
        <AdminLayout title="Roles & Permissions">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-foreground">
                            Roles & Permissions
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Manage RBAC roles and their permission assignments.
                        </p>
                    </div>
                    <button
                        onClick={() => {
                            setCreating(true);
                            setEditing(null);
                        }}
                        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
                    >
                        <Plus className="h-4 w-4" />
                        New Role
                    </button>
                </div>

                {/* Roles list */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {roles.map((role) => (
                        <div
                            key={role.id}
                            className="rounded-xl border border-border bg-card p-5"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div
                                        className="h-4 w-4 rounded-full"
                                        style={{
                                            backgroundColor: role.color,
                                        }}
                                    />
                                    <div>
                                        <h3 className="text-sm font-semibold text-foreground">
                                            {role.name}
                                        </h3>
                                        {role.description && (
                                            <p className="text-xs text-muted-foreground">
                                                {role.description}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Users className="h-3.5 w-3.5" />
                                        {role.users_count ?? 0}
                                    </span>
                                    {!role.is_system && (
                                        <>
                                            <button
                                                onClick={() => {
                                                    setEditing(role);
                                                    setCreating(false);
                                                }}
                                                className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setDeleteTarget(role)
                                                }
                                                className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </>
                                    )}
                                    {role.is_system && (
                                        <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                            System
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Permissions */}
                            {role.permissions && role.permissions.length > 0 && (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {role.permissions.map((perm) => (
                                        <span
                                            key={perm.id}
                                            className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                                        >
                                            {perm.name}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Create/Edit Form */}
                {(creating || editing) && (
                    <RoleForm
                        role={editing}
                        groupedPermissions={groupedPermissions}
                        onClose={() => {
                            setCreating(false);
                            setEditing(null);
                        }}
                    />
                )}

                <ConfirmDialog
                    open={deleteTarget !== null}
                    onClose={() => setDeleteTarget(null)}
                    onConfirm={handleDelete}
                    processing={deleting}
                    title="Delete Role"
                    description={`Are you sure you want to delete the "${deleteTarget?.name}" role? Users with this role will lose associated permissions.`}
                    destructive
                />
            </div>
        </AdminLayout>
    );
}

// ---- Role Form ----
function RoleForm({
    role,
    groupedPermissions,
    onClose,
}: {
    role: AdminRole | null;
    groupedPermissions: Record<string, AdminPermission[]>;
    onClose: () => void;
}) {
    const isEditing = role !== null;

    const { data, setData, post, put, processing, errors } = useForm({
        name: role?.name ?? '',
        description: role?.description ?? '',
        color: role?.color ?? '#6366f1',
        permissions: role?.permissions?.map((p) => p.id) ?? ([] as number[]),
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (isEditing) {
            put(`/admin/roles/${role.id}`, { onSuccess: onClose });
        } else {
            post('/admin/roles', { onSuccess: onClose });
        }
    };

    const togglePermission = (id: number) => {
        setData(
            'permissions',
            data.permissions.includes(id)
                ? data.permissions.filter((p) => p !== id)
                : [...data.permissions, id],
        );
    };

    return (
        <AdminCard
            title={isEditing ? 'Edit Role' : 'Create Role'}
            headerActions={
                <button
                    onClick={onClose}
                    className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                    <X className="h-4 w-4" />
                </button>
            }
        >
            <form onSubmit={submit} className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                        <label className="block text-sm font-medium text-foreground">
                            Name
                        </label>
                        <input
                            type="text"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                        />
                        {errors.name && (
                            <p className="text-xs text-destructive">
                                {errors.name}
                            </p>
                        )}
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-sm font-medium text-foreground">
                            Description
                        </label>
                        <input
                            type="text"
                            value={data.description}
                            onChange={(e) =>
                                setData('description', e.target.value)
                            }
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-sm font-medium text-foreground">
                            Color
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="color"
                                value={data.color}
                                onChange={(e) =>
                                    setData('color', e.target.value)
                                }
                                className="h-9 w-9 cursor-pointer rounded-lg border border-border"
                            />
                            <input
                                type="text"
                                value={data.color}
                                onChange={(e) =>
                                    setData('color', e.target.value)
                                }
                                className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                            />
                        </div>
                    </div>
                </div>

                {/* Permission Matrix */}
                <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-foreground">
                        Permissions
                    </h4>
                    {Object.entries(groupedPermissions).map(
                        ([group, perms]) => (
                            <div key={group}>
                                <h5 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    {group}
                                </h5>
                                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                                    {perms.map((perm) => (
                                        <label
                                            key={perm.id}
                                            className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border px-3 py-2 transition-colors hover:bg-accent/50 has-[:checked]:border-primary/50 has-[:checked]:bg-primary/5"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={data.permissions.includes(
                                                    perm.id,
                                                )}
                                                onChange={() =>
                                                    togglePermission(perm.id)
                                                }
                                                className="sr-only"
                                            />
                                            <div
                                                className={`flex h-4 w-4 items-center justify-center rounded border ${
                                                    data.permissions.includes(
                                                        perm.id,
                                                    )
                                                        ? 'border-primary bg-primary'
                                                        : 'border-border'
                                                }`}
                                            >
                                                {data.permissions.includes(
                                                    perm.id,
                                                ) && (
                                                    <Check className="h-3 w-3 text-white" />
                                                )}
                                            </div>
                                            <div>
                                                <span className="text-sm font-medium text-foreground">
                                                    {perm.name}
                                                </span>
                                                {perm.description && (
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {perm.description}
                                                    </p>
                                                )}
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        ),
                    )}
                </div>

                <div className="flex justify-end gap-2 border-t border-border pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-border px-4 py-2 text-sm text-foreground hover:bg-accent"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={processing}
                        className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
                    >
                        <Shield className="h-4 w-4" />
                        {processing
                            ? 'Saving…'
                            : isEditing
                              ? 'Update Role'
                              : 'Create Role'}
                    </button>
                </div>
            </form>
        </AdminCard>
    );
}
