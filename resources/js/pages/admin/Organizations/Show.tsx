import { AdminCard, StatusBadge } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminOrganization } from '@/types/admin';
import { Link, router } from '@inertiajs/react';
import { format } from 'date-fns';
import {
    ArrowLeft,
    Building2,
    Calendar,
    Globe,
    Trash2,
    User,
    Users,
} from 'lucide-react';
import { useState } from 'react';

interface OrgShowProps {
    organization: AdminOrganization;
}

export default function OrganizationShow({ organization: org }: OrgShowProps) {
    const [deleting, setDeleting] = useState(false);

    const handleDelete = () => {
        if (!confirm('Are you sure? This will permanently delete this organization.')) return;
        setDeleting(true);
        router.delete(`/admin/organizations/${org.id}`, {
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AdminLayout title="Organization Details">
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <Link
                        href="/admin/organizations"
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Organizations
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
                            {org.logo ? (
                                <img src={org.logo} alt={org.name} className="h-full w-full object-cover" />
                            ) : (
                                <Building2 className="h-7 w-7" />
                            )}
                        </div>
                        <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                                <h2 className="text-xl font-bold text-foreground">{org.name}</h2>
                                <StatusBadge status={org.status} />
                            </div>
                            <p className="text-sm text-muted-foreground">/{org.slug}</p>
                            {org.description && (
                                <p className="text-sm text-foreground/80">{org.description}</p>
                            )}
                            <div className="flex flex-wrap gap-4 pt-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5" />
                                    Created {format(new Date(org.created_at), 'MMM d, yyyy')}
                                </span>
                                {org.creator && (
                                    <span className="flex items-center gap-1">
                                        <User className="h-3.5 w-3.5" />
                                        {org.creator.name}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <MiniStat label="Members" value={org.members_count} />
                    <MiniStat label="Posts" value={org.posts_count ?? 0} />
                    <MiniStat label="Followers" value={org.followers_count ?? 0} />
                    <MiniStat label="Mode" value={org.is_page_mode ? 'Page' : 'Standard'} text />
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <AdminCard title="Details">
                        <div className="space-y-3">
                            <Row label="ID" value={String(org.id)} />
                            <Row label="Slug" value={org.slug} />
                            <Row label="Status" value={org.status} />
                            <Row label="Page Mode" value={org.is_page_mode ? 'Yes' : 'No'} />
                            <Row label="School" value={org.school?.name ?? '—'} />
                        </div>
                    </AdminCard>

                    <AdminCard title="Cover Image">
                        {org.cover_image ? (
                            <div className="overflow-hidden rounded-lg">
                                <img
                                    src={org.cover_image}
                                    alt="Cover"
                                    className="w-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
                                No cover image
                            </div>
                        )}
                    </AdminCard>
                </div>
            </div>
        </AdminLayout>
    );
}

function MiniStat({ label, value, text }: { label: string; value: number | string; text?: boolean }) {
    return (
        <div className="rounded-xl border border-border bg-card px-4 py-3 text-center">
            <p className="text-xl font-bold text-foreground">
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
            <span className="font-medium capitalize text-foreground">{value}</span>
        </div>
    );
}
