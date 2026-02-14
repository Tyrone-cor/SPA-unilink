import { AdminCard, StatusBadge } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminPost } from '@/types/admin';
import { Link, router } from '@inertiajs/react';
import { format } from 'date-fns';
import {
    ArrowLeft,
    Calendar,
    Eye,
    Heart,
    MessageSquare,
    Share2,
    Trash2,
    User,
} from 'lucide-react';
import { useState } from 'react';

interface PostShowProps {
    post: AdminPost;
}

export default function PostShow({ post }: PostShowProps) {
    const [deleting, setDeleting] = useState(false);

    const handleDelete = () => {
        if (!confirm('Are you sure you want to delete this post?')) return;
        setDeleting(true);
        router.delete(`/admin/posts/${post.uuid}`, {
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AdminLayout title="Post Details">
            <div className="space-y-6">
                {/* Top bar */}
                <div className="flex items-center justify-between">
                    <Link
                        href="/admin/posts"
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Posts
                    </Link>
                    <button
                        onClick={handleDelete}
                        disabled={deleting}
                        className="flex items-center gap-2 rounded-lg border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
                    >
                        <Trash2 className="h-4 w-4" />
                        {deleting ? 'Deleting…' : 'Delete Post'}
                    </button>
                </div>

                {/* Post Header */}
                <div className="rounded-xl border border-border bg-card p-6">
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                        <StatusBadge status={post.status} />
                        <StatusBadge status={post.visibility} />
                        {post.is_pinned && <StatusBadge status="pinned" />}
                        {post.approval_status && (
                            <StatusBadge status={post.approval_status} />
                        )}
                    </div>

                    {post.title && (
                        <h2 className="text-lg font-bold text-foreground mb-2">
                            {post.title}
                        </h2>
                    )}

                    <div className="prose prose-sm max-w-none text-foreground/80 dark:prose-invert">
                        <p className="whitespace-pre-wrap">{post.content}</p>
                    </div>

                    {/* Tags */}
                    {post.tags && post.tags.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {post.tags.map((tag) => (
                                <span
                                    key={tag.id}
                                    className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                                    style={{
                                        backgroundColor: tag.color
                                            ? `${tag.color}20`
                                            : undefined,
                                        color: tag.color ?? undefined,
                                    }}
                                >
                                    #{tag.name}
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Meta row */}
                    <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
                        {post.user && (
                            <span className="flex items-center gap-1">
                                <User className="h-3.5 w-3.5" />
                                {post.user.name}
                            </span>
                        )}
                        {post.organization && (
                            <span className="flex items-center gap-1">
                                in {post.organization.name}
                            </span>
                        )}
                        <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {format(
                                new Date(post.created_at),
                                'MMM d, yyyy h:mm a',
                            )}
                        </span>
                    </div>
                </div>

                {/* Engagement Stats */}
                <div className="grid grid-cols-3 gap-4">
                    <EngStat
                        icon={MessageSquare}
                        label="Comments"
                        value={post.comments_count}
                    />
                    <EngStat
                        icon={Heart}
                        label="Reactions"
                        value={post.reactions_count}
                    />
                    <EngStat
                        icon={Share2}
                        label="Shares"
                        value={post.shares_count ?? 0}
                    />
                </div>

                <AdminCard title="Details">
                    <div className="space-y-3">
                        <Row label="UUID" value={post.uuid} />
                        <Row label="ID" value={String(post.id)} />
                        <Row label="Type" value={post.type ?? 'post'} />
                        <Row label="Visibility" value={post.visibility} />
                        <Row
                            label="Pinned"
                            value={post.is_pinned ? 'Yes' : 'No'}
                        />
                        <Row
                            label="Updated"
                            value={format(
                                new Date(post.updated_at),
                                'MMM d, yyyy h:mm a',
                            )}
                        />
                    </div>
                </AdminCard>
            </div>
        </AdminLayout>
    );
}

function EngStat({
    icon: Icon,
    label,
    value,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: number;
}) {
    return (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
            <Icon className="h-5 w-5 text-muted-foreground" />
            <div>
                <p className="text-lg font-bold text-foreground">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
            </div>
        </div>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium text-foreground">{value}</span>
        </div>
    );
}
