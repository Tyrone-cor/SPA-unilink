import { toggle as toggleReaction } from '@/actions/App/Http/Controllers/ReactionController';
import { ReactionType } from '@/components/feed/reactions';
import {
    FeedItem,
    NormalizedFeedItem,
    PostResponsePayload,
} from '@/components/feed/types';
import { PostCard } from '@/components/feed/unilink-feed';
import { OrganizationPostModal } from '@/components/organizations';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { UserAvatar } from '@/components/ui/user-avatar';
import AppLayout from '@/layouts/app-layout';
import { getFetchHeaders } from '@/lib/utils';
import { SharedData } from '@/types';
import { Organization, OrganizationMembership } from '@/types/organization';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    BellOff,
    Building2,
    Calendar,
    Crown,
    Mail,
    MapPin,
    PenSquare,
    Settings,
    User,
    Users,
} from 'lucide-react';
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

interface Officer {
    id: number;
    name: string;
    avatar: string | null;
    pivot?: {
        role: string;
        custom_role_title: string | null;
    };
}

interface OrganizationPageProps {
    organization: Organization & {
        logo_url?: string | null;
        cover_image_url?: string | null;
        officers?: Officer[];
    };
    userFollowing: boolean;
    userMembership: OrganizationMembership | null;
    followersCount: number;
    feed: FeedItem[];
    canPost: boolean;
    postComposer: OrganizationPostComposerOptions | null;
    canManage: boolean;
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

export default function OrganizationPage({
    organization,
    userFollowing,
    userMembership,
    followersCount,
    feed: initialFeed,
    canPost,
    postComposer,
    canManage,
}: OrganizationPageProps) {
    const {
        props: { auth },
    } = usePage<SharedData>();
    const officers = organization.officers || [];

    const [feedItems, setFeedItems] = useState(initialFeed);
    const [postModalOpen, setPostModalOpen] = useState(false);
    const [commentModalOpen, setCommentModalOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState<NormalizedFeedItem | null>(
        null,
    );
    const [editPost, setEditPost] = useState<NormalizedFeedItem | null>(null);

    useEffect(() => {
        setFeedItems(initialFeed);
    }, [initialFeed]);

    // Normalize feed items
    const normalized = useMemo(
        () => feedItems.map((item) => normalizeFeedItem(item)),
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
            setFeedItems((prev) => {
                return prev.map((item) => {
                    const itemId = String(item.id ?? item.data?.id);
                    if (itemId !== postId) return item;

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

                if (!response.ok) throw new Error('Failed to toggle reaction');

                const result = await response.json();
                setFeedItems((prev) =>
                    prev.map((item) => {
                        const itemId = String(item.id ?? item.data?.id);
                        if (itemId !== postId) return item;
                        const data = { ...item.data };
                        data.reaction_counts = result.counts;
                        data.current_user_reaction = result.current_reaction;
                        data.reactions_count = Object.values(
                            result.counts as Record<string, number>,
                        ).reduce((a, b) => a + b, 0);
                        return { ...item, data };
                    }),
                );
            } catch (error) {
                console.error('Reaction error:', error);
            }
        },
        [],
    );

    const handleDeletePost = useCallback(async (post: NormalizedFeedItem) => {
        const numericId = post.id.replace(/^(post|share)_/, '');
        if (!window.confirm('Delete this post? This cannot be undone.')) return;

        setFeedItems((prev) =>
            prev.filter((item) => {
                const itemId = String(
                    item.id ?? (item.data as Record<string, unknown>)?.id,
                );
                return itemId !== String(numericId);
            }),
        );

        try {
            // Posts use UUID-based routes, so use the UUID if available, fallback to numeric ID
            const postIdentifier = post.uuid ?? numericId;
            await fetch(`/posts/${postIdentifier}`, {
                method: 'DELETE',
                headers: getFetchHeaders(false),
                credentials: 'include',
            });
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
                setFeedItems((prev) =>
                    prev.map((item) => {
                        const itemId = String(
                            item.id ??
                                (item.data as Record<string, unknown>)?.id,
                        );
                        if (itemId !== String(numericId)) return item;
                        return {
                            ...item,
                            data: {
                                ...item.data,
                                is_saved: Boolean(data.saved),
                            },
                        };
                    }),
                );
            } catch (error) {
                console.error('[Post Save] Error:', error);
            }
        },
        [],
    );

    const handleFollow = () => {
        router.post(
            `/organizations/${organization.slug}/follow`,
            {},
            { preserveScroll: true },
        );
    };

    const handleUnfollow = () => {
        router.delete(`/organizations/${organization.slug}/follow`, {
            preserveScroll: true,
        });
    };

    const getRoleBadgeColor = (role: string) => {
        switch (role) {
            case 'president':
                return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
            case 'vice_president':
                return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
            case 'secretary':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
            case 'treasurer':
                return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300';
            case 'officer':
                return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300';
            default:
                return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300';
        }
    };

    const formatRoleName = (role: string) => {
        return role.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    };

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

            <div className="min-h-screen">
                {/* Cover Image */}
                <div className="relative h-48 bg-gradient-to-r from-primary/20 to-primary/40 md:h-64 lg:h-80">
                    {organization.cover_image_url && (
                        <img
                            src={organization.cover_image_url}
                            alt={`${organization.name} cover`}
                            className="h-full w-full object-cover"
                        />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
                </div>

                {/* Page Header */}
                <div className="relative z-10 mx-auto -mt-16 max-w-6xl px-4 sm:px-6">
                    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
                        {/* Logo */}
                        <div className="h-32 w-32 overflow-hidden rounded-xl border-4 border-background bg-muted shadow-lg">
                            {organization.logo_url ? (
                                <img
                                    src={organization.logo_url}
                                    alt={organization.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center bg-primary/10">
                                    <Building2 className="h-12 w-12 text-primary" />
                                </div>
                            )}
                        </div>

                        {/* Info & Actions */}
                        <div className="flex-1 pb-4">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h1 className="text-2xl font-bold text-foreground md:text-3xl">
                                            {organization.name}
                                        </h1>
                                        <Badge
                                            variant="secondary"
                                            className="bg-primary/10 text-primary"
                                        >
                                            Page
                                        </Badge>
                                    </div>
                                    <p className="mt-1 text-muted-foreground">
                                        {organization.description}
                                    </p>
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        <Users className="mr-1 inline h-4 w-4" />
                                        {followersCount} followers
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    {userFollowing ? (
                                        <Button
                                            variant="outline"
                                            onClick={handleUnfollow}
                                        >
                                            <BellOff className="mr-2 h-4 w-4" />
                                            Following
                                        </Button>
                                    ) : (
                                        <Button onClick={handleFollow}>
                                            <Bell className="mr-2 h-4 w-4" />
                                            Follow
                                        </Button>
                                    )}

                                    {canManage && (
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="icon"
                                        >
                                            <Link
                                                href={`/organizations/${organization.slug}/edit`}
                                            >
                                                <Settings className="h-4 w-4" />
                                            </Link>
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        {/* Main Content - Posts */}
                        <div className="space-y-6 lg:col-span-2">
                            <h2 className="text-xl font-semibold">Posts</h2>

                            {/* Post Composer */}
                            {canPost && postComposer && (
                                <Card className="overflow-hidden">
                                    <CardContent className="p-4">
                                        <div className="flex items-center gap-3">
                                            <UserAvatar
                                                avatar={auth.user.avatar}
                                                name={auth.user.name}
                                                size="lg"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPostModalOpen(true)
                                                }
                                                className="flex-1 cursor-pointer rounded-full bg-secondary px-4 py-2 text-left text-sm font-medium text-third-darkest transition hover:bg-secondary-hover"
                                            >
                                                Share an update with your
                                                followers...
                                            </button>
                                        </div>
                                        <div className="mt-3 flex items-center justify-center gap-2 border-t pt-3">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    setPostModalOpen(true)
                                                }
                                                className="flex-1"
                                            >
                                                <PenSquare className="mr-2 h-4 w-4 text-primary" />
                                                Create Post
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {normalized.length > 0 ? (
                                <div className="space-y-4">
                                    {normalized.map((post) => (
                                        <PostCard
                                            key={post.id}
                                            post={post}
                                            onReact={(type) =>
                                                handleReaction(
                                                    post.id,
                                                    type,
                                                    post.kind,
                                                )
                                            }
                                            onCommentClick={() => {
                                                setSelectedPost(post);
                                                setCommentModalOpen(true);
                                            }}
                                            onEdit={() => {
                                                if (post.canEdit)
                                                    setEditPost(post);
                                            }}
                                            onDelete={() => {
                                                if (post.canDelete)
                                                    handleDeletePost(post);
                                            }}
                                            onToggleSave={() =>
                                                handleToggleSavePost(post)
                                            }
                                        />
                                    ))}
                                </div>
                            ) : (
                                <Card>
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
                        </div>

                        {/* Sidebar */}
                        <div className="space-y-6">
                            {/* About */}
                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-lg">
                                        About
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {organization.about ? (
                                        <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                                            {organization.about}
                                        </p>
                                    ) : (
                                        <p className="text-sm text-muted-foreground">
                                            {organization.description ||
                                                'No information available'}
                                        </p>
                                    )}

                                    <Separator />

                                    <div className="space-y-3 text-sm">
                                        {organization.founded_date && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Calendar className="h-4 w-4" />
                                                <span>
                                                    Founded{' '}
                                                    {new Date(
                                                        organization.founded_date,
                                                    ).toLocaleDateString()}
                                                </span>
                                            </div>
                                        )}

                                        {organization.school && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Building2 className="h-4 w-4" />
                                                <span>
                                                    {organization.school.name}
                                                </span>
                                            </div>
                                        )}

                                        {organization.campus && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <MapPin className="h-4 w-4" />
                                                <span>
                                                    {organization.campus.name}
                                                </span>
                                            </div>
                                        )}

                                        {organization.contact_info && (
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <Mail className="h-4 w-4" />
                                                <span>
                                                    {organization.contact_info}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Team */}
                            {officers.length > 0 && (
                                <Card>
                                    <CardHeader className="border-b p-4">
                                        <CardTitle className="text-lg font-semibold">
                                            Officers
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="p-4">
                                        <div className="space-y-3">
                                            {officers.map((officer) => (
                                                <div
                                                    key={officer.id}
                                                    className="flex items-center space-x-3"
                                                >
                                                    <Avatar className="h-10 w-10">
                                                        <AvatarImage
                                                            src={
                                                                officer.avatar ||
                                                                '/default-avatar.svg'
                                                            }
                                                        />
                                                        <AvatarFallback>
                                                            <img
                                                                src="/default-avatar.svg"
                                                                alt={
                                                                    officer.name
                                                                }
                                                                className="h-full w-full object-cover"
                                                            />
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-medium text-foreground">
                                                            {officer.name}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {officer.pivot
                                                                ?.custom_role_title ||
                                                                formatRoleName(
                                                                    officer
                                                                        .pivot
                                                                        ?.role ||
                                                                        'officer',
                                                                )}
                                                        </p>
                                                    </div>
                                                    {officer.pivot?.role ===
                                                    'president' ? (
                                                        <Crown className="!h-5 !w-5 flex-shrink-0 text-purple-500 dark:text-purple-400" />
                                                    ) : (
                                                        <User className="!h-5 !w-5 flex-shrink-0 text-blue-500 dark:text-blue-400" />
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {/* Followers Link */}
                            <Button
                                asChild
                                variant="outline"
                                className="w-full"
                            >
                                <Link
                                    href={`/organizations/${organization.slug}/followers`}
                                >
                                    <Users className="mr-2 h-4 w-4" />
                                    View All Followers ({followersCount})
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Post Modal */}
            {postComposer && (
                <OrganizationPostModal
                    open={postModalOpen}
                    onOpenChange={setPostModalOpen}
                    name={auth.user.name}
                    avatar={auth.user.avatar}
                    options={postComposer}
                    onPostCreated={handlePostCreated}
                />
            )}
        </AppLayout>
    );
}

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
    organization: { id: number; name: string; slug: string },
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
