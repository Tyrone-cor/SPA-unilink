import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';

interface PostSummary {
    id: number;
    title: string;
    content: string;
    type: string;
    visibility: string;
    status: string;
    is_pinned: boolean;
    published_at?: string | null;
    user?: {
        id: number;
        name: string;
    };
    organization?: {
        id: number;
        name: string;
        slug: string;
    } | null;
    group?: {
        id: number;
        name: string;
        slug: string;
    } | null;
    counts: {
        comments: number;
        reactions: number;
        shares: number;
    };
}

interface ShareSummary {
    id: number;
    message?: string;
    share_type: string;
    privacy_scope: string;
    created_at?: string;
    user?: {
        id: number;
        name: string;
    };
    post?: PostSummary;
    counts: {
        comments: number;
        reactions: number;
    };
}

type FeedItem =
    | { type: 'post'; created_at?: string; post: PostSummary }
    | { type: 'share'; created_at?: string; share: ShareSummary };

interface PostsIndexProps {
    feed: FeedItem[];
    meta: {
        current_page: number;
        last_page: number;
        total: number;
        per_page: number;
    };
}

export default function PostsIndex({ feed, meta }: PostsIndexProps) {
    return (
        <AppLayout breadcrumbs={[{ title: 'Posts', href: '#' }]}>
            <Head title="Posts" />
            <section className="space-y-6 p-4">
                <header className="space-y-1">
                    <p className="text-xs tracking-wide text-muted-foreground uppercase">
                        Community
                    </p>
                    <h1 className="text-2xl font-semibold text-foreground">
                        Latest posts & shares
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Showing {feed.length} of {meta.total} items
                    </p>
                </header>

                <div className="space-y-4">
                    {feed.map((item) => (
                        <article
                            key={
                                (item.type === 'post'
                                    ? item.post.id
                                    : item.share.id) + String(item.created_at)
                            }
                            className="rounded-xl border border-sidebar-border/70 bg-card p-4 shadow-sm dark:border-sidebar-border"
                        >
                            <div className="flex items-center justify-between text-xs tracking-wide text-muted-foreground uppercase">
                                <span>
                                    {item.type === 'post' ? 'Post' : 'Share'}
                                </span>
                                <span>
                                    {item.created_at
                                        ? new Date(
                                              item.created_at,
                                          ).toLocaleString()
                                        : '—'}
                                </span>
                            </div>
                            <div className="mt-3 space-y-2 text-sm text-foreground">
                                <pre className="overflow-x-auto rounded-lg bg-muted/30 p-3 text-xs text-muted-foreground">
                                    {JSON.stringify(
                                        item.type === 'post'
                                            ? item.post
                                            : item.share,
                                        null,
                                        2,
                                    )}
                                </pre>
                            </div>
                        </article>
                    ))}
                </div>
            </section>
        </AppLayout>
    );
}
