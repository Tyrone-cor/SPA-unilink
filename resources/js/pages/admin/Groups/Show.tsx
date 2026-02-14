import { AdminCard, StatusBadge } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminGroup } from '@/types/admin';
import { Link, router } from '@inertiajs/react';
import { format } from 'date-fns';
import {
    ArrowLeft,
    Calendar,
    Layers,
    Trash2,
    User,
    Users,
} from 'lucide-react';
import { useState } from 'react';

interface GroupShowProps {
    group: AdminGroup;
}

export default function GroupShow({ group }: GroupShowProps) {
    const [deleting, setDeleting] = useState(false);

    const handleDelete = () => {
        if (!confirm('Are you sure? This will permanently delete this group.'))
            return;
        setDeleting(true);
        router.delete(`/admin/groups/${group.id}`, {
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AdminLayout title="Group Details">
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <Link
                        href="/admin/groups"
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Groups
                    </Link>
                    <button
                        onClick={handleDelete}
                        disabled={deleting}
                        className="flex items-center gap-2 rounded-lg border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
                    >
                        <Trash2 className="h-4 w-4" />
                        {deleting ? 'Deleting…' : 'Delete'}
                    </button>
                </div>

                {/* Header */}
                <div className="rounded-xl border border-border bg-card p-6">
                    <div className="flex items-start gap-5">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-primary">
                            {group.logo ? (
                                <img
                                    src={group.logo}
                                    alt={group.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <Layers className="h-7 w-7" />
                            )}
                        </div>
                        <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                                <h2 className="text-xl font-bold text-foreground">
                                    {group.name}
                                </h2>
                                <StatusBadge status={group.status} />
                            </div>
                            <p className="text-sm text-muted-foreground">
                                /{group.slug}
                            </p>
                            {group.description && (
                                <p className="text-sm text-foreground/80">
                                    {group.description}
                                </p>
                            )}
                            <div className="flex flex-wrap gap-4 pt-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5" />
                                    Created{' '}
                                    {format(
                                        new Date(group.created_at),
                                        'MMM d, yyyy',
                                    )}
                                </span>
                                {group.creator && (
                                    <span className="flex items-center gap-1">
                                        <User className="h-3.5 w-3.5" />
                                        {group.creator.name}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <MiniStat label="Members" value={group.members_count} />
                    <MiniStat label="Posts" value={group.posts_count ?? 0} />
                    <MiniStat label="Visibility" value={group.visibility} text />
                </div>

                <AdminCard title="Details">
                    <div className="space-y-3">
                        <Row label="ID" value={String(group.id)} />
                        <Row label="Slug" value={group.slug} />
                        <Row label="Status" value={group.status} />
                        <Row label="Visibility" value={group.visibility} />
                        {group.organization && (
                            <Row
                                label="Organization"
                                value={group.organization.name}
                            />
                        )}
                    </div>
                </AdminCard>
            </div>
        </AdminLayout>
    );
}

function MiniStat({
    label,
    value,
    text,
}: {
    label: string;
    value: number | string;
    text?: boolean;
}) {
    return (
        <div className="rounded-xl border border-border bg-card px-4 py-3 text-center">
            <p className="text-xl font-bold capitalize text-foreground">
                {text ? value : Number(value).toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">{label}</p>
        </div>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium capitalize text-foreground">
                {value}
            </span>
        </div>
    );
}
