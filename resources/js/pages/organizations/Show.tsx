import { toggle as toggleReaction } from '@/actions/App/Http/Controllers/ReactionController';
import { CommentModal } from '@/components/feed/comment-modal';
import { EditPostModal } from '@/components/feed/edit-post-modal';
import { ReactionType } from '@/components/feed/reactions';
import { ShareModal } from '@/components/feed/share-modal';
import {
    FeedItem,
    NormalizedFeedItem,
    PaginatedFeed,
    PostResponsePayload,
} from '@/components/feed/types';
import { PostCard } from '@/components/feed/unilink-feed';
import {
    MemberList,
    OrganizationPostModal,
    OrgHeader,
} from '@/components/organizations';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { UserAvatar } from '@/components/ui/user-avatar';
import AppLayout from '@/layouts/app-layout';
import { getFetchHeaders } from '@/lib/utils';
import { SharedData } from '@/types';
import {
    Organization,
    OrganizationMember,
    OrganizationMembership,
} from '@/types/organization';
import { Head, InfiniteScroll, usePage } from '@inertiajs/react';
import { Building2, Loader2, PenSquare } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

interface OrganizationPostComposerOptions {
    organization_id: number;
    organization_name: string;
    default_visibility: string;
    visibility_options: Array<{
        value: string;
        label: string;
        description: string;
    }>;
    tags: Array<{ id: number; name: string; slug: string; color: string }>;
    limits: {
        images: number;
        attachments: number;
    };
}

interface OrganizationShowProps {
    organization: Organization & {
        activeMembers?: OrganizationMember[];
    };
    userMembership: OrganizationMembership | null;
    feed: PaginatedFeed;
    canPost: boolean;
    postComposer: OrganizationPostComposerOptions | null;
    canManage: boolean;
    canManageOfficers: boolean;
}

// Visibility metadata
const VISIBILITY_META: Record<string, { label: string; tone: string }> = {
    public: {
        label: 'Public',
        tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-200',
    },
    connections_only: {
        label: 'Connections',
        tone: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-200',
    },
    same_school_only: {
        label: 'Same school',
        tone: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-200',
    },
    same_campus_only: {
        label: 'Same campus',
        tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-200',
    },
    organization_only: {
        label: 'Organization',
        tone: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-200',
    },
    group_members_only: {
        label: 'Group members',
        tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-200',
    },
    officers_only: {
        label: 'Officers',
        tone: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-200',
    },
    private: { label: 'Private', tone: 'bg-card text-second-darkest' },
};

export default function OrganizationShow({
    organization,
    userMembership,
    feed: initialFeed,
    canPost,
    postComposer,
    canManage,
    canManageOfficers,
}: OrganizationShowProps) {
    const {
        props: { auth },
    } = usePage<SharedData>();
    const members = organization.activeMembers || [];
    const officers = members.filter((m) => m.role && m.role !== 'member');
    const regularMembers = members.filter(
        (m) => !m.role || m.role === 'member',
    );

    const [feedItems, setFeedItems] = useState<FeedItem[]>(initialFeed.data);
    const [postModalOpen, setPostModalOpen] = useState(false);
    const [commentModalOpen, setCommentModalOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState<NormalizedFeedItem | null>(
        null,
    );
    const [editPost, setEditPost] = useState<NormalizedFeedItem | null>(null);
    const [sharePost, setSharePost] = useState<NormalizedFeedItem | null>(null);
    const [shareModalOpen, setShareModalOpen] = useState(false);

    useEffect(() => {
        setFeedItems(initialFeed.data);
    }, [initialFeed.data]);

    // Normalize feed items
    const normalized = useMemo(
        () => feedItems.map((item: FeedItem) => normalizeFeedItem(item)),
        [feedItems],
    );

    // Handle new post created
    const handlePostCreated = useCallback(
        (payload: PostResponsePayload) => {
            const currentUserId = auth.user.id;
            const feedItem = transformPostPayloadToFeedItem(
                payload,
                currentUserId,
                organization,
            );
            setFeedItems((prev) => [feedItem, ...prev]);
            setPostModalOpen(false);
        },
        [auth.user.id, organization],
    );

    // Handle reaction
    const handleReaction = useCallback(
        async (postId: string, type: ReactionType, kind: 'post' | 'share') => {
            // Optimistic update
            setFeedItems((prev) => {
                return prev.map((item: FeedItem) => {
                    const itemId = String(item.id ?? item.data?.id);
                    if (itemId !== postId) {
                        return item;
                    }

                    const data = { ...item.data };
                    const currentReaction =
                        data.current_user_reaction as ReactionType | null;
                    const counts = {
                        ...((data.reaction_counts as Record<
                            ReactionType,
                            number
                        >) ?? {}),
                    };
                    let totalReactions = Number(data.reactions_count ?? 0);

                    if (currentReaction === type) {
                        data.current_user_reaction = null;
                        counts[type] = Math.max(0, (counts[type] ?? 0) - 1);
                        totalReactions = Math.max(0, totalReactions - 1);
                    } else {
                        if (currentReaction) {
                            counts[currentReaction] = Math.max(
                                0,
                                (counts[currentReaction] ?? 0) - 1,
                            );
                        } else {
                            totalReactions++;
                        }
                        data.current_user_reaction = type;
                        counts[type] = (counts[type] ?? 0) + 1;
                    }

                    data.reaction_counts = counts;
                    data.reactions_count = totalReactions;

                    return { ...item, data };
                });
            });

            try {
                const url = toggleReaction.url();
                const response = await fetch(url, {
                    method: 'POST',
                    headers: getFetchHeaders(),
                    credentials: 'include',
                    body: JSON.stringify({
                        reactable_id: postId,
                        reactable_type: kind === 'share' ? 'share' : 'post',
                        type,
                    }),
                });

                if (!response.ok) {
                    throw new Error('Failed to toggle reaction');
                }

                const result = await response.json();

                setFeedItems((prev) => {
                    return prev.map((item: FeedItem) => {
                        const itemId = String(item.id ?? item.data?.id);
                        if (itemId !== postId) {
                            return item;
                        }

                        const data = { ...item.data };
                        data.reaction_counts = result.counts;
                        data.current_user_reaction = result.current_reaction;
                        data.reactions_count = Object.values(
                            result.counts as Record<string, number>,
                        ).reduce((a, b) => a + b, 0);

                        return { ...item, data };
                    });
                });
            } catch (error) {
                console.error('Reaction error:', error);
            }
        },
        [],
    );

    const handleDeletePost = useCallback(async (post: NormalizedFeedItem) => {
        const numericId = post.id.replace(/^(post|share)_/, '');
        const csrfToken = document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content');

        if (
            !csrfToken ||
            !window.confirm('Delete this post? This cannot be undone.')
        ) {
            return;
        }

        setFeedItems((prev) =>
            prev.filter((item: FeedItem) => {
                const itemId = String(
                    item.id ?? (item.data as Record<string, unknown>)?.id,
                );
                return itemId !== String(numericId);
            }),
        );

        try {
            // Posts use UUID-based routes, so use the UUID if available, fallback to numeric ID
            const postIdentifier = post.uuid ?? numericId;
            const response = await fetch(`/posts/${postIdentifier}`, {
                method: 'DELETE',
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken,
                },
                credentials: 'include',
            });

            if (!response.ok) {
                throw new Error('Failed to delete post');
            }
        } catch (error) {
            console.error('[Post Delete] Error:', error);
        }
    }, []);

    const handleToggleSavePost = useCallback(
        async (post: NormalizedFeedItem) => {
            const numericId = post.id.replace(/^(post|share|scholarship)_/, '');
            const csrfToken = document
                .querySelector('meta[name="csrf-token"]')
                ?.getAttribute('content');

            if (!csrfToken) return;

            try {
                let endpoint: string;
                if (post.kind === 'scholarship') {
                    // Scholarships use slug-based save routes
                    if (post.scholarship?.slug) {
                        endpoint = `/scholarships/${post.scholarship.slug}/save`;
                    } else {
                        console.error('[Post Save] Missing scholarship slug for saving', post);
                        throw new Error('Cannot save scholarship: missing slug');
                    }
                } else if (post.kind === 'share') {
                    // Shares use UUID-based routes, fallback to numeric ID
                    const shareIdentifier = post.uuid ?? numericId;
                    endpoint = `/shares/${shareIdentifier}/save`;
                } else {
                    // Posts use UUID-based routes, fallback to numeric ID
                    const postIdentifier = post.uuid ?? numericId;
                    endpoint = `/posts/${postIdentifier}/save`;
                }

                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': csrfToken,
                    },
                    credentials: 'same-origin',
                });

                if (!response.ok) throw new Error('Failed to toggle save');

                const data = (await response.json()) as { saved?: boolean };
                const saved = Boolean(data.saved);

                setFeedItems((prev) =>
                    prev.map((item: FeedItem) => {
                        const itemId = String(
                            item.id ??
                                (item.data as Record<string, unknown>)?.id,
                        );
                        if (itemId !== String(numericId)) return item;
                        return {
                            ...item,
                            data: { ...item.data, is_saved: saved },
                        };
                    }),
                );
            } catch (error) {
                console.error('[Post Save] Error:', error);
            }
        },
        [],
    );

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Organizations', href: '/organizations' },
                {
                    title: organization.name,
                    href: `/organizations/${organization.slug}`,
                },
            ]}
        >
            <Head title={organization.name} />

            <div className="space-y-3 sm:space-y-6 sm:p-4 !px-0 sm:p-6">
                {/* Header */}
                <OrgHeader
                    organization={organization}
                    userMembership={userMembership}
                    canManage={canManage}
                />

                {/* Main Content */}
                <div className="grid grid-cols-1 gap-3 sm:gap-6 lg:grid-cols-3">
                    {/* Left Column - Posts */}
                    <div className="sm:space-y-1 lg:col-span-2">
                        {/* Post Composer */}
                        {canPost && postComposer && (
                            <Card className="overflow-hidden !rounded-none sm:!rounded-xl !py-4">
                                <CardContent className="flex items-center gap-4">
                                    <UserAvatar
                                        avatar={auth.user.avatar}
                                        name={auth.user.name}
                                        size="lg"
                                    />

                                    {/* Make the large space between avatar and the small action button act as the Create Post button */}
                                    <button
                                        type="button"
                                        onClick={() => setPostModalOpen(true)}
                                        className="flex flex-1 cursor-pointer truncate items-center gap-3 rounded-full bg-secondary px-4 py-2 text-sm font-medium text-third-darkest transition hover:bg-secondary-hover"
                                    >
                                        <PenSquare className="h-4 w-4 text-primary" />
                                        <span className="truncate text-left">
                                            Share an update with{' '}
                                            {organization.name}...
                                        </span>
                                    </button>

                                    {/* Keep a compact Create Post action on the right (optional small button) */}
                                    <div className="hidden items-center sm:flex">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() =>
                                                setPostModalOpen(true)
                                            }
                                            className="flex items-center gap-2"
                                        >
                                            <PenSquare className="h-4 w-4 text-primary" />
                                            Create Post
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Feed */}
                        <InfiniteScroll
                            data="feed"
                            endElement="#feed-scroll-trigger"
                            loading={
                                <div className="flex items-center justify-center py-8">
                                    <Loader2 className="!h-6 !w-6 animate-spin text-muted-foreground" />
                                    <span className="ml-2 text-muted-foreground">
                                        Loading more posts...
                                    </span>
                                </div>
                            }
                        >
                            {normalized.length > 0 ? (
                                <div className="mt-2 sm:mt-4 space-y-2 sm:space-y-4">
                                    {normalized.map(
                                        (post: NormalizedFeedItem) => (
                                            <PostCard
                                                key={post.id}
                                                post={post}
                                                onReact={(type) =>
                                                    handleReaction(
                                                        post.id,
                                                        type,
                                                        post.kind as 'post' | 'share',
                                                    )
                                                }
                                                onCommentClick={() => {
                                                    setSelectedPost(post);
                                                    setCommentModalOpen(true);
                                                }}
                                                onEdit={() => {
                                                    if (post.canEdit) {
                                                        setEditPost(post);
                                                    }
                                                }}
                                                onDelete={() => {
                                                    if (post.canDelete) {
                                                        handleDeletePost(post);
                                                    }
                                                }}
                                                onToggleSave={() =>
                                                    handleToggleSavePost(post)
                                                }
                                                onShareClick={() => {
                                                    setSharePost(post);
                                                    setShareModalOpen(true);
                                                }}
                                            />
                                        ),
                                    )}
                                    {/* Infinite scroll trigger */}
                                    <div id="feed-scroll-trigger" className="flex items-center justify-center py-6">
                                        {((initialFeed.current_page ?? 1) < (initialFeed.last_page ?? 1)) ? (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
                                                <span className="text-sm">Loading more posts...</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <span className="text-sm">No more posts</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <Card className="mt-4">
                                    <CardContent className="p-8 text-center">
                                        <Building2 className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                                        <p className="text-muted-foreground">
                                            No posts yet
                                        </p>
                                        {canPost && (
                                            <p className="mt-2 text-sm text-muted-foreground">
                                                Be the first to share an update!
                                            </p>
                                        )}
                                    </CardContent>
                                </Card>
                            )}
                        </InfiniteScroll>
                    </div>

                    {/* Right Column - Members */}
                    <div className="space-y-4">
                        {/* Officers */}
                        {officers.length > 0 && (
                            <Card className="py-3 rounded-none sm:rounded-xl">
                                <CardHeader className="border-b">
                                    <CardTitle className="text-lg font-semibold">
                                        Officers
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-4">
                                    <MemberList
                                        members={officers}
                                        isOfficerList={true}
                                    />
                                </CardContent>
                            </Card>
                        )}

                        {/* Members */}
                        <Card className="py-3 rounded-none sm:rounded-xl">
                            <CardHeader className="border-b">
                                <CardTitle className="text-lg font-semibold">
                                    Members ({members.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-4">
                                <MemberList
                                    members={regularMembers}
                                    showRole={true}
                                    maxDisplay={10}
                                />
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Organization Post Modal */}
            {postComposer && (
                <OrganizationPostModal
                    open={postModalOpen}
                    onOpenChange={setPostModalOpen}
                    avatar={auth.user.avatar}
                    name={auth.user.name}
                    options={postComposer}
                    onPostCreated={handlePostCreated}
                />
            )}

            {/* Comment Modal */}
            {selectedPost && selectedPost.kind !== 'scholarship' && (
                <CommentModal
                    open={commentModalOpen}
                    onOpenChange={setCommentModalOpen}
                    post={selectedPost}
                    onReact={(type) =>
                        handleReaction(selectedPost.id, type, selectedPost.kind as 'post' | 'share')
                    }
                />
            )}

            {/* Edit Post Modal */}
            {editPost && postComposer && (
                <EditPostModal
                    open={!!editPost}
                    onOpenChange={(open) => {
                        if (!open) setEditPost(null);
                    }}
                    post={editPost}
                    options={{
                        default_visibility: postComposer.default_visibility,
                        visibility_options: postComposer.visibility_options,
                        organizations: [
                            {
                                id: postComposer.organization_id,
                                name: postComposer.organization_name,
                            },
                        ],
                        tags: postComposer.tags,
                        limits: postComposer.limits,
                    }}
                    onPostUpdated={(updated) => {
                        setFeedItems((prev) =>
                            prev.map((item: FeedItem) => {
                                const itemId = String(
                                    item.id ??
                                        (item.data as Record<string, unknown>)
                                            ?.id,
                                );
                                if (itemId !== String(updated.id)) return item;
                                return transformPostPayloadToFeedItem(
                                    updated,
                                    auth.user.id,
                                    organization,
                                );
                            }),
                        );
                        setEditPost(null);
                    }}
                />
            )}

            {/* Share Modal */}
            {sharePost && (
                <ShareModal
                    isOpen={shareModalOpen}
                    onClose={() => {
                        setShareModalOpen(false);
                        setSharePost(null);
                    }}
                    post={{
                        id: sharePost.postId ?? Number(sharePost.id.replace(/^(post|share|scholarship)_/, '')),
                        uuid: sharePost.uuid ?? '',
                        originalPostUuid: sharePost.share?.uuid,
                        kind: sharePost.kind,
                        title: sharePost.title,
                        content: sharePost.body,
                        user: sharePost.primaryActor
                            ? {
                                  id: Number(sharePost.primaryActor.name),
                                  name: sharePost.primaryActor.name,
                                  avatar: sharePost.primaryActor.avatar,
                              }
                            : undefined,
                        organization: sharePost.primaryActor && sharePost.origin === 'organization'
                            ? {
                                  id: organization.id,
                                  name: organization.name,
                                  logo: organization.logo ?? undefined,
                              }
                            : undefined,
                        attachments: sharePost.attachments,
                        images: sharePost.rawImages,
                    }}
                    onShareSuccess={(data) => {
                        // Update the shares count for the original post
                        setFeedItems((prev) =>
                            prev.map((item) => {
                                const itemId = String(
                                    item.id ?? (item.data as Record<string, unknown>)?.id,
                                );
                                if (itemId !== String(data.originalPostId)) return item;
                                return {
                                    ...item,
                                    data: {
                                        ...item.data,
                                        shares_count: data.sharesCount,
                                    },
                                };
                            }),
                        );
                        setShareModalOpen(false);
                        setSharePost(null);
                    }}
                />
            )}
        </AppLayout>
    );
}

// Helper functions
function normalizeFeedItem(item: FeedItem): NormalizedFeedItem {
    const data = item.data ?? {};
    const getNested = (key: string) =>
        data[key] as Record<string, unknown> | undefined;
    const user = (data.user || data.author) as
        | Record<string, unknown>
        | undefined;
    const organization = getNested('organization');
    const group = getNested('group');
    const visibility = String(data.visibility ?? 'public');
    const visibilityMeta = VISIBILITY_META[visibility] ?? {
        label: 'Public',
        tone: 'bg-card text-second-darkest',
    };
    const body = (data.body as string) || (data.content as string) || '';

    const attachments = normalizeAttachments(data);
    const imageAttachments = attachments.filter((a) => a.type === 'image');
    const fileAttachments = attachments.filter((a) => a.type === 'file');
    const linkAttachments = attachments.filter((a) => a.type === 'link');

    const stats = {
        reactions: Number(data.reactions_count ?? 0),
        comments: Number(data.comments_count ?? 0),
        shares: Number(data.shares_count ?? 0),
    };

    const groupId = data.group_id as number | undefined;
    const orgId = data.organization_id as number | undefined;
    const origin = groupId ? 'group' : orgId ? 'organization' : 'user';
    const publishedAt =
        (data.published_at as string) ||
        (data.created_at as string) ||
        item.created_at ||
        undefined;
    const rawTags = Array.isArray(data.tags) ? data.tags : [];
    const tags = normalizeTags(rawTags);
    const currentUserReaction = (data.current_user_reaction as string) || null;
    const reactionCounts =
        (data.reaction_counts as Record<string, number>) || {};

    return {
        id: String(item.id ?? data.id ?? crypto.randomUUID()),
        uuid: (data.uuid as string | undefined) ?? undefined,
        kind: item.type,
        origin,
        primaryActor: resolvePrimaryActor({
            user,
            organization,
            group,
            origin,
        }),
        secondaryActor: resolveSecondaryActor({
            user,
            organization,
            group,
            origin,
        }),
        visibility,
        visibilityLabel: visibilityMeta.label,
        visibilityTone: visibilityMeta.tone,
        publishedAt,
        publishedAtLabel: publishedAt
            ? formatRelativeTime(publishedAt)
            : undefined,
        title: (data.title as string) ?? undefined,
        methodLabel: (data.post_method as Record<string, unknown> | undefined)
            ?.name as string | undefined,
        body,
        tags,
        attachments,
        imageAttachments,
        fileAttachments,
        linkAttachments,
        stats,
        hasImages: imageAttachments.length > 0,
        isPinned: Boolean(data.is_pinned),
        share: null,
        currentUserReaction,
        reactionCounts,
        canEdit: Boolean(data.can_edit),
        canDelete: Boolean(data.can_delete),
        isSaved: Boolean(data.is_saved),
        isReported: Boolean(data.is_reported),
        rawImages: Array.isArray(data.raw_images)
            ? (data.raw_images as string[])
            : undefined,
        status: (data.status as string) ?? undefined,
        facebookEmbedUrl: (data.facebook_embed_url as string) ?? undefined,
    };
}

function normalizeAttachments(data: Record<string, unknown>) {
    const attachments: Array<{
        id: string;
        type: 'image' | 'file' | 'link';
        url: string;
        name?: string;
        previewUrl?: string;
    }> = [];

    if (Array.isArray(data.images)) {
        data.images.forEach((raw, index) => {
            if (!raw) return;
            if (typeof raw === 'string') {
                attachments.push({
                    id: `img-${index}`,
                    type: 'image',
                    url: raw,
                });
            } else {
                const img = raw as Record<string, unknown>;
                attachments.push({
                    id: String(img.id ?? `img-${index}`),
                    type: 'image',
                    url: String(img.url ?? img.path ?? ''),
                    name: img.name as string | undefined,
                });
            }
        });
    }

    if (Array.isArray(data.files)) {
        data.files.forEach((raw, index) => {
            if (!raw) return;
            const file = raw as Record<string, unknown>;
            attachments.push({
                id: String(file.id ?? `file-${index}`),
                type: 'file',
                url: String(file.url ?? ''),
                name: (file.name as string) ?? 'Attachment',
            });
        });
    }

    return attachments;
}

function normalizeTags(raw: unknown[]) {
    return raw.filter(Boolean).map((entry, index) => {
        if (typeof entry === 'string') {
            const label = entry.replace(/^#/, '').trim();
            return { id: `tag-${index}`, label, color: undefined };
        }
        const record = entry as Record<string, unknown>;
        return {
            id: String(record.id ?? `tag-${index}`),
            label: String(record.name ?? record.label ?? ''),
            color: record.color as string | undefined,
        };
    });
}

function resolvePrimaryActor(args: {
    user?: Record<string, unknown>;
    organization?: Record<string, unknown>;
    group?: Record<string, unknown>;
    origin: string;
}) {
    const { user, organization, group, origin } = args;
    if (origin === 'organization') {
        if (organization) {
            return {
                name: String(organization.name ?? 'Organization'),
                avatar: organization.logo as string | undefined,
            };
        }
        return {
            name: String(user?.name ?? 'Organization'),
            avatar: user?.avatar as string | undefined,
        };
    }
    if (origin === 'group') {
        if (group) {
            return {
                name: String(group.name ?? 'Group'),
                avatar: group.logo as string | undefined,
            };
        }
        return {
            name: String(user?.name ?? 'Group'),
            avatar: user?.avatar as string | undefined,
        };
    }
    return {
        name: String(user?.name ?? 'UniLink Member'),
        avatar: user?.avatar as string | undefined,
    };
}

function resolveSecondaryActor(args: {
    user?: Record<string, unknown>;
    organization?: Record<string, unknown>;
    group?: Record<string, unknown>;
    origin: string;
}) {
    const { user, organization, group, origin } = args;
    if ((origin === 'group' || origin === 'organization') && user) {
        return {
            name: String(user.name ?? 'Member'),
            avatar: user.avatar as string | undefined,
        };
    }
    if (origin === 'user' && organization) {
        return {
            name: String(organization.name ?? 'Organization'),
            avatar: organization.logo as string | undefined,
        };
    }
    return undefined;
}

function formatRelativeTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return undefined;

    const diff = Date.now() - date.getTime();
    const intervals: [number, Intl.RelativeTimeFormatUnit][] = [
        [1000 * 60 * 60 * 24 * 365, 'year'],
        [1000 * 60 * 60 * 24 * 30, 'month'],
        [1000 * 60 * 60 * 24 * 7, 'week'],
        [1000 * 60 * 60 * 24, 'day'],
        [1000 * 60 * 60, 'hour'],
        [1000 * 60, 'minute'],
    ];

    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

    for (const [interval, unit] of intervals) {
        if (Math.abs(diff) >= interval) {
            return rtf.format(-Math.round(diff / interval), unit);
        }
    }

    return 'just now';
}

function transformPostPayloadToFeedItem(
    payload: PostResponsePayload,
    currentUserId: number | string,
    organization: Organization,
): FeedItem {
    const counts = payload.counts ?? { comments: 0, reactions: 0, shares: 0 };
    const publishedAt = payload.published_at ?? new Date().toISOString();
    const canEdit = String(payload.user?.id) === String(currentUserId);

    return {
        id: payload.id,
        type: 'post',
        created_at: publishedAt,
        data: {
            id: payload.id,
            title: payload.title ?? '',
            content: payload.content,
            body: payload.content,
            visibility: payload.visibility,
            status: payload.status ?? 'published',
            is_pinned: payload.is_pinned ?? false,
            published_at: publishedAt,
            images: payload.images ?? [],
            raw_images: payload.raw_images ?? [],
            files: payload.files ?? [],
            facebook_embed_url: payload.facebook_embed_url,
            user: payload.user ?? undefined,
            organization: {
                id: organization.id,
                name: organization.name,
                slug: organization.slug,
                logo:
                    payload.organization?.logo ??
                    organization.logo ??
                    undefined,
            },
            post_method: payload.post_method ?? undefined,
            tags: payload.tags ?? [],
            comments_count: counts.comments ?? 0,
            reactions_count: counts.reactions ?? 0,
            shares_count: counts.shares ?? 0,
            current_user_reaction: payload.current_user_reaction ?? null,
            reaction_counts: payload.reaction_counts ?? {
                like: 0,
                love: 0,
                haha: 0,
                wow: 0,
                sad: 0,
                angry: 0,
            },
            can_edit: canEdit,
            can_delete: canEdit,
            is_saved: false,
            is_reported: false,
        },
    };
}
