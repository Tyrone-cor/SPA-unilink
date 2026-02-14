import { AdminCard, StatusBadge } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminScholarship } from '@/types/admin';
import { Link, router } from '@inertiajs/react';
import { format, isPast, parseISO } from 'date-fns';
import {
    ArrowLeft,
    Award,
    Calendar,
    DollarSign,
    Heart,
    MessageSquare,
    Trash2,
    User,
} from 'lucide-react';
import { useState } from 'react';

interface ScholarshipShowProps {
    scholarship: AdminScholarship;
}

export default function ScholarshipShow({ scholarship: s }: ScholarshipShowProps) {
    const [deleting, setDeleting] = useState(false);

    const handleDelete = () => {
        if (!confirm('Are you sure? This scholarship will be permanently deleted.'))
            return;
        setDeleting(true);
        router.delete(`/admin/scholarships/${s.id}`, {
            onFinish: () => setDeleting(false),
        });
    };

    const deadlinePast = s.deadline ? isPast(parseISO(s.deadline)) : false;

    return (
        <AdminLayout title="Scholarship Details">
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <Link
                        href="/admin/scholarships"
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Scholarships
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
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <Award className="h-7 w-7" />
                        </div>
                        <div className="flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-3">
                                <h2 className="text-xl font-bold text-foreground">
                                    {s.title}
                                </h2>
                                <StatusBadge status={s.status} />
                            </div>
                            {s.provider && (
                                <p className="text-sm text-muted-foreground">
                                    Provided by {s.provider}
                                </p>
                            )}
                            {s.description && (
                                <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                                    {s.description}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Key Info */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <InfoStat
                        icon={DollarSign}
                        label="Amount"
                        value={s.amount ?? '—'}
                    />
                    <InfoStat
                        icon={Calendar}
                        label="Deadline"
                        value={
                            s.deadline
                                ? format(parseISO(s.deadline), 'MMM d, yyyy')
                                : '—'
                        }
                        warning={deadlinePast}
                    />
                    <InfoStat
                        icon={MessageSquare}
                        label="Comments"
                        value={String(s.comments_count ?? 0)}
                    />
                    <InfoStat
                        icon={Heart}
                        label="Reactions"
                        value={String(s.reactions_count ?? 0)}
                    />
                </div>

                <AdminCard title="Details">
                    <div className="space-y-3">
                        <Row label="ID" value={String(s.id)} />
                        <Row label="Slug" value={s.slug} />
                        <Row label="Status" value={s.status} />
                        <Row label="Visibility" value={s.visibility} />
                        {s.creator && (
                            <Row label="Created By" value={s.creator.name} />
                        )}
                        <Row
                            label="Created"
                            value={format(
                                new Date(s.created_at),
                                'MMM d, yyyy h:mm a',
                            )}
                        />
                    </div>
                </AdminCard>
            </div>
        </AdminLayout>
    );
}

function InfoStat({
    icon: Icon,
    label,
    value,
    warning,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
    warning?: boolean;
}) {
    return (
        <div className="rounded-xl border border-border bg-card px-4 py-3">
            <div className="flex items-center gap-2 text-muted-foreground">
                <Icon className="h-4 w-4" />
                <span className="text-xs">{label}</span>
            </div>
            <p
                className={`mt-1 text-lg font-bold ${
                    warning ? 'text-destructive' : 'text-foreground'
                }`}
            >
                {value}
            </p>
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
