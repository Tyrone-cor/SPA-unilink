import {
    DataTable,
    StatusBadge,
    useConfirmDelete,
    ConfirmDialog,
} from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type {
    AdminPost,
    AdminFilters,
    PaginatedData,
} from '@/types/admin';
import { Link } from '@inertiajs/react';
import { format } from 'date-fns';
import { Eye, FileText, MessageSquare, Heart, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface PostsIndexProps {
    posts: PaginatedData<AdminPost>;
    filters: AdminFilters;
}

export default function PostsIndex({ posts, filters }: PostsIndexProps) {
    const { deleteId, isOpen, openDelete, closeDelete, processing, confirmDelete } =
        useConfirmDelete('/admin/posts');

    const [statusFilter, setStatusFilter] = useState(filters.status ?? '');
    const [typeFilter, setTypeFilter] = useState(filters.type ?? '');

    const columns = [
        {
            key: 'content',
            label: 'Post',
            render: (post: AdminPost) => (
                <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                            {post.title || post.content.slice(0, 60) + (post.content.length > 60 ? '…' : '')}
                        </p>
                        {post.user && (
                            <p className="text-xs text-muted-foreground">
                                by {post.user.name}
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
            render: (post: AdminPost) => <StatusBadge status={post.status} />,
        },
        {
            key: 'type',
            label: 'Type',
            render: (post: AdminPost) => (
                <span className="text-sm capitalize text-foreground">
                    {post.type ?? 'post'}
                </span>
            ),
        },
        {
            key: 'visibility',
            label: 'Visibility',
            render: (post: AdminPost) => (
                <span className="text-sm capitalize text-foreground">
                    {post.visibility}
                </span>
            ),
        },
        {
            key: 'engagement',
            label: 'Engagement',
            render: (post: AdminPost) => (
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1" title="Comments">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {post.comments_count}
                    </span>
                    <span className="flex items-center gap-1" title="Reactions">
                        <Heart className="h-3.5 w-3.5" />
                        {post.reactions_count}
                    </span>
                </div>
            ),
        },
        {
            key: 'created_at',
            label: 'Created',
            sortable: true,
            render: (post: AdminPost) => (
                <span className="text-sm text-muted-foreground">
                    {format(new Date(post.created_at), 'MMM d, yyyy')}
                </span>
            ),
        },
    ];

    return (
        <AdminLayout title="Posts">
            <DataTable
                columns={columns}
                data={posts}
                filters={filters}
                baseUrl="/admin/posts"
                searchPlaceholder="Search posts…"
                emptyMessage="No posts found."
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
                            <option value="published">Published</option>
                            <option value="draft">Draft</option>
                            <option value="archived">Archived</option>
                        </select>
                        <select
                            value={typeFilter}
                            onChange={(e) => {
                                setTypeFilter(e.target.value);
                                const url = new URL(window.location.href);
                                if (e.target.value)
                                    url.searchParams.set('type', e.target.value);
                                else url.searchParams.delete('type');
                                url.searchParams.set('page', '1');
                                window.location.href = url.toString();
                            }}
                            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                        >
                            <option value="">All Types</option>
                            <option value="post">Post</option>
                            <option value="bulletin">Bulletin</option>
                            <option value="announcement">Announcement</option>
                        </select>
                    </div>
                }
                actions={(post: AdminPost) => (
                    <div className="flex items-center gap-1">
                        <Link
                            href={`/admin/posts/${post.uuid}`}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="View"
                        >
                            <Eye className="h-4 w-4" />
                        </Link>
                        <button
                            onClick={() => openDelete(post.uuid)}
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
                title="Delete Post"
                description="This post and all its comments and reactions will be permanently removed."
                destructive
            />
        </AdminLayout>
    );
}
