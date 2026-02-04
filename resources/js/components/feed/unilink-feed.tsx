import { toggle as toggleReaction } from '@/actions/App/Http/Controllers/ReactionController';
import { CommentModal } from '@/components/feed/comment-modal';
import { EditPostModal } from '@/components/feed/edit-post-modal';
import { EditShareModal } from '@/components/feed/edit-share-modal';
import { PersonalPostModal } from '@/components/feed/personal-post-modal';
import { PostImageGrid } from '@/components/feed/post-image-grid';
import { ReactionButton } from '@/components/feed/reaction-button';
import {
    REACTION_META,
    ReactionIcon,
    ReactionType,
} from '@/components/feed/reactions';
import { ScholarshipPostCard } from '@/components/feed/scholarship-post-card';
import { ScholarshipSharePostCard } from '@/components/feed/scholarship-share-post-card';
import { ShareModal } from '@/components/feed/share-modal';
import { SharedPostCard } from '@/components/feed/shared-post-card';
import {
    FeedItem,
    FeedItemType,
    NormalizedAttachment,
    NormalizedFeedActor,
    NormalizedFeedItem,
    NormalizedSharePreview,
    NormalizedTag,
    PostComposerOptions,
    PostResponsePayload,
} from '@/components/feed/types';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserAvatar } from '@/components/ui/user-avatar';
import { cn, getFetchHeaders } from '@/lib/utils';
import { type SharedData } from '@/types';
import AppLogoIcon from '@/components/app-logo-icon';
import { useInfiniteScroll } from '@/hooks/use-infinite-scroll';
import { Link, usePage } from '@inertiajs/react';
import {
    BookmarkMinus,
    BookmarkPlus,
    Building2,
    Camera,
    ChevronDown,
    ExternalLink,
    FileDown,
    FileText,
    Globe,
    ImageIcon,
    Lock,
    LucideIcon,
    MapPin,
    MessageCircle,
    MoreHorizontal,
    Paperclip,
    Pencil,
    Search,
    Share2,
    Shield,
    SlidersHorizontal,
    Sparkles,
    Tag,
    ThumbsUp,
    Trash2,
    Users,
    Users2,
    X,
} from 'lucide-react';
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

// Re-export ScholarshipPostCard for convenience
export { ScholarshipPostCard } from '@/components/feed/scholarship-post-card';

interface UnilinkFeedProps {
    items: FeedItem[];
    composer?: PostComposerOptions;
    showComposer?: boolean;
    showFilters?: boolean;
    /**
     * @deprecated Use paginationData instead
     */
    hasMorePages?: boolean;
    /**
     * Pagination data for infinite scroll. When provided, enables built-in infinite scroll.
     */
    paginationData?: {
        current_page?: number;
        last_page?: number;
        per_page?: number;
        total?: number;
    };
    /**
     * The prop name used for pagination (used when fetching more data)
     * @default 'feed'
     */
    paginationPropName?: string;
}

const ORIGIN_FILTERS = [
    { key: 'all', label: 'All' },
    { key: 'user', label: 'User' },
    { key: 'organization', label: 'Organization' },
    { key: 'group', label: 'Group' },
] as const;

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

const VISIBILITY_ICONS: Record<string, LucideIcon> = {
    public: Globe,
    connections_only: Users,
    same_school_only: Building2,
    same_campus_only: MapPin,
    organization_only: Building2,
    group_members_only: Users2,
    officers_only: Shield,
    private: Lock,
};

export function UnilinkFeed({
    items,
    composer,
    showComposer = true,
    showFilters = true,
    hasMorePages: hasMorePagesLegacy = false,
    paginationData,
    paginationPropName = 'feed',
}: UnilinkFeedProps) {
    const {
        props: { auth },
    } = usePage<SharedData>();
    const [feedItems, setFeedItems] = useState(items);
    const [search, setSearch] = useState('');
    const [origin, setOrigin] =
        useState<(typeof ORIGIN_FILTERS)[number]['key']>('all');
    const [visibility, setVisibility] = useState<string>('all');
    const [withMediaOnly, setWithMediaOnly] = useState(false);
    const [pinnedOnly, setPinnedOnly] = useState(false);
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [commentModalOpen, setCommentModalOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState<NormalizedFeedItem | null>(
        null,
    );
    const [editPost, setEditPost] = useState<NormalizedFeedItem | null>(null);
    const [editShare, setEditShare] = useState<NormalizedFeedItem | null>(null);
    const [shareModalOpen, setShareModalOpen] = useState(false);
    const [sharePost, setSharePost] = useState<NormalizedFeedItem | null>(null);

    // Use custom infinite scroll hook when pagination data is provided
    const infiniteScroll = useInfiniteScroll({
        propName: paginationPropName,
        data: paginationData ?? { data: items, current_page: 1, last_page: 1 },
        triggerElementId: 'feed-scroll-trigger',
    });

    // Support both new paginationData and legacy hasMorePages prop
    const hasMorePages = paginationData 
        ? infiniteScroll.hasMorePages 
        : hasMorePagesLegacy;
    const isLoadingMore = paginationData 
        ? infiniteScroll.isLoading 
        : false;

    const updateFeedItemData = useCallback(
        (
            targetId: string,
            mutator: (data: Record<string, unknown>) => Record<string, unknown>,
        ) => {
            const normalizedId = targetId.replace(/^(post|share)_/, '');
            const targetKind: FeedItemType = targetId.startsWith('share_')
                ? 'share'
                : 'post';

            setFeedItems((prev) =>
                prev.map((item) => {
                    const itemNumericId = String(
                        item.id ?? (item.data as any)?.id,
                    );
                    if (
                        item.type !== targetKind ||
                        itemNumericId !== normalizedId
                    ) {
                        return item;
                    }

                    const data = { ...(item.data ?? {}) };
                    return { ...item, data: mutator(data) };
                }),
            );
        },
        [],
    );

    // Sync feed items when props change
    useEffect(() => {
        setFeedItems(items);
    }, [items]);

    const handleCommentCountChange = useCallback(
        (postId: string, nextCount: number) => {
            updateFeedItemData(postId, (data) => ({
                ...data,
                comments_count: nextCount,
                comments: nextCount,
            }));
        },
        [updateFeedItemData],
    );

    // Track which posts we've already fetched comment counts for to avoid duplicate requests
    const fetchedCommentCountsRef = useRef<Set<string>>(new Set());

    // Fetch actual comment counts for all posts to keep card counts in sync
    useEffect(() => {
        const fetchCommentCounts = async () => {
            const postsToFetch: Array<{ postId: string; postType: string }> =
                [];

            for (const item of feedItems) {
                const postType = item.type;
                // Use UUID for posts and shares, numeric ID for scholarships
                const postId =
                    (postType === 'post' || postType === 'share') && (item.data as any)?.uuid
                        ? (item.data as any).uuid
                        : String(
                              item.id ?? (item.data as any)?.id,
                          ).replace(/^(post|share|scholarship)_/, '');
                const cacheKey = `${postType}_${postId}`;

                // Only fetch if we haven't already fetched this post's comment count
                if (!fetchedCommentCountsRef.current.has(cacheKey)) {
                    postsToFetch.push({ postId, postType });
                    fetchedCommentCountsRef.current.add(cacheKey);
                }
            }

            // Fetch all new posts in parallel for better performance
            const fetchPromises = postsToFetch.map(({ postId, postType }) => {
                let endpoint: string;
                if (postType === 'share') {
                    endpoint = `/shares/${postId}/comments`;
                } else if (postType === 'scholarship') {
                    endpoint = `/scholarships/${postId}/comments`;
                } else {
                    endpoint = `/posts/${postId}/comments`;
                }

                return fetch(endpoint, {
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    credentials: 'include',
                })
                    .then((response) => response.json())
                    .then((data) => {
                        if (data.success && typeof data.total === 'number') {
                            updateFeedItemData(
                                `${postType}_${postId}`,
                                (itemData) => ({
                                    ...itemData,
                                    comments_count: data.total,
                                    comments: data.total,
                                }),
                            );
                        }
                    })
                    .catch(() => {
                        // Silently fail - counts will remain as they were
                    });
            });

            // Wait for all requests to complete
            await Promise.all(fetchPromises);
        };

        if (feedItems.length > 0) {
            fetchCommentCounts();
        }
    }, [feedItems, updateFeedItemData]);

    const normalized = useMemo(
        () => feedItems.map((item) => normalizeFeedItem(item)),
        [feedItems],
    );

    useEffect(() => {
        if (!selectedPost) {
            return;
        }

        const updated = normalized.find((item) => item.id === selectedPost.id);
        if (updated && updated !== selectedPost) {
            setSelectedPost(updated);
        }
    }, [normalized, selectedPost]);

    const handlePostCreated = useCallback((payload: PostResponsePayload) => {
        console.log('[Feed] handlePostCreated called with:', payload);
        const currentUserId = auth.user.id;
        const feedItem = transformPostPayloadToFeedItem(payload, currentUserId);
        console.log('[Feed] Transformed to feed item:', feedItem);
        setFeedItems((prev) => {
            console.log('[Feed] Previous items count:', prev.length);
            const updated = [feedItem, ...prev];
            console.log('[Feed] Updated items count:', updated.length);
            return updated;
        });
    }, []);

    const handleReaction = useCallback(
        async (postId: string, type: ReactionType, kind: FeedItemType) => {
            // Extract numeric ID from prefixed ID (e.g., "post_1" -> "1", "scholarship_1" -> "1")
            const numericId = postId.replace(/^(post|share|scholarship)_/, '');

            // Optimistic update
            setFeedItems((prev) => {
                return prev.map((item) => {
                    const itemNumericId = String(
                        item.id ?? item.data?.id,
                    ).replace(/^(post|share|scholarship)_/, '');
                    if (itemNumericId !== numericId || item.type !== kind) {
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
                        // Toggle off
                        data.current_user_reaction = null;
                        counts[type] = Math.max(0, (counts[type] ?? 0) - 1);
                        totalReactions = Math.max(0, totalReactions - 1);
                    } else {
                        // Toggle on or switch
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
                // Map frontend kind to backend reactable_type
                const reactableTypeMap: Record<FeedItemType, string> = {
                    post: 'post',
                    share: 'share',
                    scholarship: 'scholarship',
                };
                const response = await fetch(url, {
                    method: 'POST',
                    headers: getFetchHeaders(),
                    credentials: 'include',
                    body: JSON.stringify({
                        reactable_id: numericId,
                        reactable_type: reactableTypeMap[kind],
                        type,
                    }),
                });

                if (!response.ok) {
                    throw new Error('Failed to toggle reaction');
                }

                const result = await response.json();

                // Update with server data to ensure consistency
                updateFeedItemData(`${kind}_${numericId}`, (data) => {
                    const totalReactions = Object.values(
                        result.counts as Record<string, number>,
                    ).reduce((a, b) => a + b, 0);

                    return {
                        ...data,
                        reaction_counts: result.counts,
                        current_user_reaction: result.current_reaction,
                        reactions_count: totalReactions,
                        likes: totalReactions,
                    };
                });
            } catch (error) {
                console.error('Reaction error:', error);
                // Revert logic could be added here, but for now we rely on the user retrying or page refresh
            }
        },
        [updateFeedItemData],
    );

    const handleDeletePost = useCallback(async (post: NormalizedFeedItem) => {
        const numericId = post.id.replace(/^(post|share|scholarship)_/, '');
        const itemType = post.kind; // 'post', 'share', or 'scholarship'

        const deleteMessage =
            itemType === 'scholarship'
                ? 'Delete this scholarship? This cannot be undone.'
                : 'Delete this post? This cannot be undone.';

        if (!window.confirm(deleteMessage)) {
            return;
        }

        // Optimistic remove - only remove the specific item (post OR share OR scholarship)
        setFeedItems(
            (prev) =>
                prev
                    .map((item) => {
                        const itemNumericId = String(
                            item.id ?? (item.data as any)?.id,
                        );

                        // If deleting a post, mark shares of this post as having deleted original
                        if (itemType === 'post' && item.type === 'share') {
                            const sharePostId = String(
                                (item.data as any)?.post?.id,
                            );
                            if (sharePostId === numericId) {
                                // Mark the nested post as deleted
                                const shareData = { ...item.data } as Record<
                                    string,
                                    unknown
                                >;
                                shareData.post = null; // Set to null to indicate deleted
                                shareData.original_deleted = true;
                                return { ...item, data: shareData };
                            }
                        }

                        // Remove the specific item being deleted
                        if (
                            item.type === itemType &&
                            itemNumericId === numericId
                        ) {
                            return null; // Mark for removal
                        }

                        return item;
                    })
                    .filter(Boolean) as FeedItem[],
        );

        try {
            let endpoint: string;
            if (itemType === 'scholarship') {
                // Scholarships use slug-based routes
                if (post.scholarship?.slug) {
                    endpoint = `/scholarships/${post.scholarship.slug}`;
                } else {
                    console.error('[Delete] Missing scholarship slug for deletion', post);
                    throw new Error('Cannot delete scholarship: missing slug');
                }
            } else if (itemType === 'share') {
                // Shares use UUID-based routes, fallback to numeric ID
                const shareIdentifier = post.uuid ?? numericId;
                endpoint = `/shares/${shareIdentifier}`;
            } else {
                // Posts use UUID-based routes, so use the UUID if available, fallback to numeric ID
                const postIdentifier = post.uuid ?? numericId;
                endpoint = `/posts/${postIdentifier}`;
            }

            const response = await fetch(endpoint, {
                method: 'DELETE',
                headers: getFetchHeaders(false),
                credentials: 'include',
            });

            if (!response.ok) {
                throw new Error(`Failed to delete ${itemType}`);
            }
        } catch (error) {
            console.error('[Delete] Error:', error);
            // We could refetch the feed here if needed.
        }
    }, []);

    const handleToggleSavePost = useCallback(
        async (post: NormalizedFeedItem) => {
            const numericId = post.id.replace(/^(post|share|scholarship)_/, '');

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
                    headers: getFetchHeaders(false),
                    credentials: 'include',
                });

                if (!response.ok) {
                    throw new Error('Failed to toggle save');
                }

                const data = (await response.json()) as { saved?: boolean };
                const saved = Boolean(data.saved);

                setFeedItems((prev) =>
                    prev.map((item) => {
                        const itemNumericId = String(
                            item.id ?? (item.data as any)?.id,
                        ).replace(/^(post|share|scholarship)_/, '');
                        if (itemNumericId !== numericId) {
                            return item;
                        }

                        return {
                            ...item,
                            data: {
                                ...item.data,
                                is_saved: saved,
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

    const filtered = useMemo(() => {
        return normalized.filter((post) => {
            if (search.trim()) {
                const needle = search.trim().toLowerCase();
                const haystack = [
                    post.primaryActor.name,
                    post.secondaryActor?.name ?? '',
                    post.body ?? '',
                    post.tags.map((tag) => tag.label).join(' '),
                ]
                    .join(' ')
                    .toLowerCase();
                if (!haystack.includes(needle)) {
                    return false;
                }
            }

            if (origin !== 'all' && post.origin !== origin) {
                return false;
            }

            if (visibility !== 'all' && post.visibility !== visibility) {
                return false;
            }

            if (withMediaOnly && !post.hasImages) {
                return false;
            }

            if (pinnedOnly && !post.isPinned) {
                return false;
            }

            return true;
        });
    }, [normalized, origin, pinnedOnly, search, visibility, withMediaOnly]);

    return (
        <section className="theme-transition space-y-1 sm:space-y-3">
            {showComposer && (
                <CreatePostComposer
                    avatar={auth.user.avatar}
                    name={auth.user.name}
                    options={composer}
                    onPostCreated={handlePostCreated}
                />
            )}

            {showFilters && (
                <FeedFilters
                    search={search}
                    onSearchChange={setSearch}
                    origin={origin}
                    onOriginChange={setOrigin}
                    visibility={visibility}
                    onVisibilityChange={setVisibility}
                    withMediaOnly={withMediaOnly}
                    onWithMediaChange={setWithMediaOnly}
                    pinnedOnly={pinnedOnly}
                    onPinnedOnlyChange={setPinnedOnly}
                    showAdvanced={showAdvancedFilters}
                    onToggleAdvanced={() =>
                        setShowAdvancedFilters((prev) => !prev)
                    }
                />
            )}

            {showFilters && showAdvancedFilters && <AdvancedFilterHint />}

            <div className="space-y-1 sm:space-y-3">
                {filtered.length === 0 ? (
                    <EmptyFeedState />
                ) : (
                    filtered.map((post) =>
                        post.kind === 'scholarship' ? (
                            <ScholarshipPostCard
                                key={post.id}
                                post={post}
                                onReact={(type) =>
                                    handleReaction(post.id, type, post.kind)
                                }
                                onCommentClick={() => {
                                    setSelectedPost(post);
                                    setCommentModalOpen(true);
                                }}
                                onEdit={() => {
                                    if (post.canEdit && post.scholarship?.slug) {
                                        window.location.href = `/scholarships/${post.scholarship.slug}/edit`;
                                    }
                                }}
                                onDelete={() => {
                                    if (post.canDelete) {
                                        handleDeletePost(post);
                                    }
                                }}
                                onToggleSave={() => {
                                    handleToggleSavePost(post);
                                }}
                                onShareClick={() => {
                                    setSharePost(post);
                                    setShareModalOpen(true);
                                }}
                            />
                        ) : (
                        <PostCard
                            key={post.id}
                            post={post}
                            onReact={(type) =>
                                handleReaction(post.id, type, post.kind)
                            }
                            onCommentClick={() => {
                                setSelectedPost(post);
                                setCommentModalOpen(true);
                            }}
                            onEdit={() => {
                                if (post.canEdit) {
                                    // Differentiate between editing a post vs a share
                                    if (post.kind === 'share') {
                                        setEditShare(post);
                                    } else {
                                        setEditPost(post);
                                    }
                                }
                            }}
                            onDelete={() => {
                                if (post.canDelete) {
                                    handleDeletePost(post);
                                }
                            }}
                            onToggleSave={() => {
                                handleToggleSavePost(post);
                            }}
                            onShareClick={() => {
                                setSharePost(post);
                                setShareModalOpen(true);
                            }}
                            onViewOriginal={() => {
                                // For shared posts, open the comment modal with the original post data
                                if (post.kind === 'share' && post.share) {
                                    // Handle scholarship shares differently
                                    if (post.share.isScholarship && post.share.scholarship) {
                                        // Create a scholarship post object for the modal
                                        let avatarUrl = post.share.author?.avatar;
                                        if (
                                            avatarUrl &&
                                            !avatarUrl.startsWith('/') &&
                                            !avatarUrl.startsWith('http')
                                        ) {
                                            avatarUrl = `/storage/${avatarUrl}`;
                                        }

                                        const originalScholarship: NormalizedFeedItem = {
                                            ...post,
                                            id: `scholarship_${post.share.scholarship.id}`,
                                            kind: 'scholarship',
                                            origin: 'user',
                                            title: post.share.title,
                                            body: post.share.body,
                                            imageAttachments:
                                                post.share.attachments?.filter(
                                                    (a: NormalizedAttachment) =>
                                                        a.type === 'image',
                                                ) || [],
                                            fileAttachments:
                                                post.share.attachments?.filter(
                                                    (a: NormalizedAttachment) =>
                                                        a.type === 'file',
                                                ) || [],
                                            attachments:
                                                post.share.attachments || [],
                                            primaryActor: {
                                                name:
                                                    post.share.author?.name ||
                                                    'Unknown',
                                                avatar: avatarUrl,
                                            },
                                            publishedAtLabel:
                                                post.share.publishedAt,
                                            secondaryActor: undefined,
                                            share: undefined,
                                            scholarship: post.share.scholarship,
                                            stats: {
                                                reactions: 0,
                                                comments: 0,
                                                shares: 0,
                                            },
                                            reactionCounts: {
                                                like: 0,
                                                love: 0,
                                                haha: 0,
                                                wow: 0,
                                                sad: 0,
                                                angry: 0,
                                            },
                                            currentUserReaction: null,
                                            canEdit: false,
                                            canDelete: false,
                                            isSaved: false,
                                            isReported: false,
                                        };
                                        setSelectedPost(originalScholarship);
                                        setCommentModalOpen(true);
                                        return;
                                    }

                                    // Handle regular post shares
                                    if (post.share.postId) {
                                        // Fix avatar path - ensure it has /storage/ prefix if it's just a filename
                                        let avatarUrl = post.share.author?.avatar;
                                        if (
                                            avatarUrl &&
                                            !avatarUrl.startsWith('/') &&
                                            !avatarUrl.startsWith('http')
                                        ) {
                                            avatarUrl = `/storage/${avatarUrl}`;
                                        }

                                        // Create a normalized feed item for the original post
                                        const originalPost: NormalizedFeedItem = {
                                        ...post,
                                        id: `post_${post.share.postId}`,
                                        kind: 'post',
                                        origin: 'user', // Original post is from a user
                                        title: post.share.title,
                                        body: post.share.body,
                                        imageAttachments:
                                            post.share.attachments?.filter(
                                                (a: NormalizedAttachment) =>
                                                    a.type === 'image',
                                            ) || [],
                                        fileAttachments:
                                            post.share.attachments?.filter(
                                                (a: NormalizedAttachment) =>
                                                    a.type === 'file',
                                            ) || [],
                                        attachments:
                                            post.share.attachments || [],
                                        primaryActor: {
                                            name:
                                                post.share.author?.name ||
                                                'Unknown',
                                            avatar: avatarUrl,
                                        },
                                        publishedAtLabel:
                                            post.share.publishedAt,
                                        secondaryActor: undefined, // Remove secondary actor for original post
                                        share: undefined, // Remove share data when viewing original
                                        // Use the original post's stats if available, otherwise use empty stats
                                        stats: {
                                            reactions: 0,
                                            comments: 0,
                                            shares: 0,
                                        },
                                        reactionCounts: {
                                            like: 0,
                                            love: 0,
                                            haha: 0,
                                            wow: 0,
                                            sad: 0,
                                            angry: 0,
                                        },
                                        currentUserReaction: null,
                                        canEdit: false,
                                        canDelete: false,
                                        isSaved: false,
                                            isReported: false,
                                            // Add a marker to identify this as a reconstructed post
                                            rawImages: ['__view_original__'], // Use rawImages as a marker since it's optional
                                        };
                                        setSelectedPost(originalPost);
                                        setCommentModalOpen(true);
                                    }
                                }
                            }}
                        />
                        )
                    )
                )}
            </div>

            {/* Infinite scroll trigger - placed at the end of posts list */}
            <div id="feed-scroll-trigger" className="flex items-center justify-center py-6">
                {hasMorePages || isLoadingMore ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
                        <span className="text-sm">Loading more posts...</span>
                    </div>
                ) : (
                    <FeedFooter />
                )}
            </div>

            {/* Comment Modal */}
            {selectedPost && (
                <CommentModal
                    open={commentModalOpen}
                    onOpenChange={setCommentModalOpen}
                    post={selectedPost}
                    onCommentsCountChange={(nextCount) =>
                        handleCommentCountChange(selectedPost.id, nextCount)
                    }
                    onReact={
                        // Don't allow reactions on reconstructed "View Original" posts
                        selectedPost.rawImages?.[0] === '__view_original__'
                            ? undefined
                            : (type) =>
                                  handleReaction(
                                      selectedPost.id,
                                      type,
                                      selectedPost.kind,
                                  )
                    }
                />
            )}

            {/* Edit Post Modal */}
            {editPost && (
                <EditPostModal
                    open={!!editPost}
                    onOpenChange={(open) => {
                        if (!open) {
                            setEditPost(null);
                        }
                    }}
                    post={editPost}
                    options={composer}
                    onPostUpdated={(updated) => {
                        setFeedItems((prev) =>
                            prev.map((item) => {
                                const itemNumericId = String(
                                    item.id ?? (item.data as any)?.id,
                                );
                                const updatedIdStr = String(updated.id);

                                // Only update posts, not shares
                                if (
                                    item.type === 'post' &&
                                    itemNumericId === updatedIdStr
                                ) {
                                    return transformPostPayloadToFeedItem(
                                        updated,
                                        auth.user.id,
                                    );
                                }

                                // For shares, update the nested post data if it references this post
                                if (item.type === 'share') {
                                    const sharePostId = String(
                                        (item.data as any)?.post?.id,
                                    );
                                    if (sharePostId === updatedIdStr) {
                                        // Update the nested post within the share
                                        const shareData = {
                                            ...item.data,
                                        } as Record<string, unknown>;
                                        const nestedPost = {
                                            ...(shareData.post as Record<
                                                string,
                                                unknown
                                            >),
                                        };
                                        nestedPost.content = updated.content;
                                        nestedPost.title = updated.title;
                                        nestedPost.images =
                                            updated.images ?? [];
                                        nestedPost.files =
                                            updated.files ??
                                            updated.attachments ??
                                            [];
                                        shareData.post = nestedPost;
                                        return { ...item, data: shareData };
                                    }
                                }

                                return item;
                            }),
                        );
                        setEditPost(null);
                    }}
                />
            )}

            {/* Edit Share Modal */}
            {editShare && (
                <EditShareModal
                    isOpen={!!editShare}
                    onClose={() => setEditShare(null)}
                    share={editShare}
                    onShareUpdated={({ id, message, visibility }) => {
                        setFeedItems((prev) =>
                            prev.map((item) => {
                                const itemId = `${item.type}_${String(item.id ?? (item.data as any)?.id)}`;
                                if (itemId !== id) {
                                    return item;
                                }
                                const data = {
                                    ...item.data,
                                    message,
                                    visibility,
                                };
                                return { ...item, data };
                            }),
                        );
                        setEditShare(null);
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
                        originalPostUuid: sharePost.share?.uuid, // Pass original post UUID for shared posts
                        kind: sharePost.share?.isScholarship ? 'scholarship' : sharePost.kind, // If sharing a scholarship, mark as scholarship
                        scholarshipSlug: sharePost.share?.scholarship?.slug || sharePost.scholarship?.slug, // Pass scholarship slug (from share or direct)
                        // For shares, use the original post's data from sharePost.share
                        title: sharePost.kind === 'share' && sharePost.share ? sharePost.share.title : sharePost.title,
                        content: sharePost.kind === 'share' && sharePost.share ? sharePost.share.body : sharePost.body,
                        user: sharePost.kind === 'share' && sharePost.share?.author
                            ? {
                                  id: Number(sharePost.share.author.name), // Note: This is a workaround, ideally should have author id
                                  name: sharePost.share.author.name,
                                  avatar: sharePost.share.author.avatar,
                              }
                            : sharePost.primaryActor
                            ? {
                                  id: Number(sharePost.primaryActor.name),
                                  name: sharePost.primaryActor.name,
                                  avatar: sharePost.primaryActor.avatar,
                              }
                            : undefined,
                        organization: sharePost.secondaryActor
                            ? {
                                  id: Number(sharePost.secondaryActor.name),
                                  name: sharePost.secondaryActor.name,
                                  logo: sharePost.secondaryActor.avatar,
                              }
                            : undefined,
                        // For shares, use the original post's attachments
                        images: sharePost.kind === 'share' && sharePost.share 
                            ? sharePost.share.attachments.filter(a => a.type === 'image').map(a => a.url)
                            : sharePost.imageAttachments.map((a) => a.url),
                        // Exclude images from attachments to avoid duplication (images are passed separately)
                        attachments: sharePost.kind === 'share' && sharePost.share
                            ? sharePost.share.attachments.filter(a => a.type !== 'image').map((a) => ({
                                  id: a.id,
                                  type: a.type,
                                  url: a.url,
                                  previewUrl: a.previewUrl,
                                  name: a.name,
                              }))
                            : sharePost.attachments.filter(a => a.type !== 'image').map((a) => ({
                                  id: a.id,
                                  type: a.type,
                                  url: a.url,
                                  previewUrl: a.previewUrl,
                                  name: a.name,
                              })),
                        // Pass scholarship data for scholarship items
                        scholarship: sharePost.kind === 'scholarship' && sharePost.scholarship
                            ? {
                                  slug: sharePost.scholarship.slug,
                                  provider: sharePost.scholarship.provider,
                                  amount: sharePost.scholarship.amount,
                                  deadline: sharePost.scholarship.deadline,
                                  applicationUrl: sharePost.scholarship.applicationUrl,
                              }
                            : undefined,
                    }}
                    onShareSuccess={({
                        share,
                        sharesCount,
                        originalPostId,
                    }) => {
                        // Add the new share to the feed
                        setFeedItems((prev) => {
                            // Check if share already exists to prevent duplicates
                            const existingShareIndex = prev.findIndex(
                                (item) =>
                                    item.type === 'share' &&
                                    String(
                                        item.id ?? (item.data as any)?.id,
                                    ) === String(share.id),
                            );

                            if (existingShareIndex !== -1) {
                                // Share already exists, don't duplicate
                                return prev;
                            }

                            // Add the new share at the top
                            return [share, ...prev];
                        });

                        const targetPrefix =
                            sharePost?.kind === 'share' ? 'share' : 'post';
                        updateFeedItemData(
                            `${targetPrefix}_${originalPostId}`,
                            (data) => ({
                                ...data,
                                shares_count: sharesCount,
                                shares: sharesCount,
                            }),
                        );
                    }}
                />
            )}
        </section>
    );
}

function CreatePostComposer({
    avatar,
    name,
    options,
    onPostCreated,
}: {
    avatar?: string;
    name: string;
    options?: PostComposerOptions;
    onPostCreated?: (payload: PostResponsePayload) => void;
}) {
    const [open, setOpen] = useState(false);
    const firstName = name.split(' ')[0] ?? name;

    const handleOpen = () => setOpen(true);

    return (
        <>
            <article className="theme-transition bg-card mt-1 sm:mt-3 p-3 shadow-sm sm:rounded-lg sm:p-4">
                <div className="flex items-center gap-3">
                    <UserAvatar avatar={avatar} name={name} size="md" />
                    <button
                        type="button"
                        onClick={handleOpen}
                        className="flex-1 cursor-pointer rounded-full bg-secondary px-4 py-2 text-left text-sm font-medium text-third-darkest transition"
                    >
                        Any updates from school, {firstName}?
                    </button>
                </div>
                <div className="mt-3 flex items-center -mx-2 overflow-x-auto whitespace-nowrap hide-scrollbar border-t pt-2 text-xs text-second-darkest sm:gap-2 sm:overflow-visible sm:whitespace-normal sm:text-sm sm:justify-between">
                    <ComposerAction
                        icon={Paperclip}
                        label="Attachment"
                        tone="text-emerald-500"
                        onClick={handleOpen}
                    />  
                    <ComposerAction
                        icon={ImageIcon}
                        label="Photos"
                        tone="text-sky-500"
                        onClick={handleOpen}
                    />
                    <ComposerAction
                        icon={FileText}
                        label="Documents"
                        tone="text-orange-500"
                        onClick={handleOpen}
                    />
                </div>
            </article>

            <PersonalPostModal
                open={open}
                onOpenChange={setOpen}
                avatar={avatar}
                name={name}
                options={options}
                onPostCreated={onPostCreated}
            />
        </>
    );
}

function ComposerAction({
    icon: Icon,
    label,
    tone,
    onClick,
}: {
    icon: LucideIcon;
    label: string;
    tone?: string;
    onClick?: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-second-darkest transition hover:bg-secondary-hover"
        >
            <span
                className={cn(
                    'rounded-full bg-secondary p-1.5 text-second-darkest',
                    tone,
                )}
            >
                <Icon className="!h-4 !w-4" />
            </span>
            {label}
        </button>
    );
}

function FeedFilters({
    search,
    onSearchChange,
    origin,
    onOriginChange,
    visibility,
    onVisibilityChange,
    withMediaOnly,
    onWithMediaChange,
    pinnedOnly,
    onPinnedOnlyChange,
    showAdvanced,
    onToggleAdvanced,
}: {
    search: string;
    onSearchChange: (value: string) => void;
    origin: (typeof ORIGIN_FILTERS)[number]['key'];
    onOriginChange: (value: (typeof ORIGIN_FILTERS)[number]['key']) => void;
    visibility: string;
    onVisibilityChange: (value: string) => void;
    withMediaOnly: boolean;
    onWithMediaChange: (value: boolean) => void;
    pinnedOnly: boolean;
    onPinnedOnlyChange: (value: boolean) => void;
    showAdvanced: boolean;
    onToggleAdvanced: () => void;
}) {
    return (
        <section className="theme-transition bg-card shadow-sm sm:rounded-lg">
            <div className="space-y-3 p-3 sm:space-y-0 sm:p-4 sm:px-5">
                <div className="flex gap-3 flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-4 !h-4 !w-4 -translate-y-1/2 text-third-darkest" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) =>
                                onSearchChange(event.target.value)
                            }
                            placeholder="Search posts..."
                            className="focus:border-primary w-full rounded-lg border bg-secondary py-2 pr-12 pl-10 text-sm text-darkest placeholder:text-second-darkest focus:ring-2 focus:ring-primary-lightest focus:outline-none"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => onSearchChange('')}
                                className="absolute inset-y-0 right-3 flex cursor-pointer items-center text-third-darkest transition hover:text-darkest"
                                aria-label="Clear search"
                            >
                                <X className="!h-4 !w-4" />
                            </button>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onToggleAdvanced}
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border bg-secondary px-4 py-2 text-sm font-semibold text-second-darkest shadow-sm transition hover:bg-secondary-hover"
                    >
                        <SlidersHorizontal className="!h-4 !w-4 text-third-darkest" />
                        <span className="hidden md:inline">
                            {showAdvanced ? 'Hide filters' : 'Show filters'}
                        </span>
                    </button>
                </div>
            </div>

            {showAdvanced && (
                <div className="space-y-4 border-t px-3 pt-3 pb-3 sm:px-5 sm:pb-5">
                    <div>
                        <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-second-darkest uppercase">
                            Origin
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {ORIGIN_FILTERS.map((option) => (
                                <button
                                    key={option.key}
                                    type="button"
                                    onClick={() => onOriginChange(option.key)}
                                    className={cn(
                                        'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                                        origin === option.key
                                            ? 'bg-primary text-white shadow'
                                            : 'cursor-pointer bg-secondary text-second-darkest hover:bg-secondary hover:bg-secondary-hover',
                                    )}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-sm">
                        <FilterChip
                            label="Media"
                            active={withMediaOnly}
                            onToggle={() => onWithMediaChange(!withMediaOnly)}
                        />
                        <FilterChip
                            label="Pinned"
                            active={pinnedOnly}
                            onToggle={() => onPinnedOnlyChange(!pinnedOnly)}
                        />
                        <VisibilitySelect
                            value={visibility}
                            onChange={onVisibilityChange}
                        />
                    </div>
                </div>
            )}
        </section>
    );
}

function FilterChip({
    label,
    active,
    onToggle,
}: {
    label: string;
    active: boolean;
    onToggle: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onToggle}
            className={cn(
                'inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 font-medium transition-colors',
                active
                    ? 'border-primary bg-primary text-darkest'
                    : 'bg-secondary text-second-darkest hover:bg-secondary-hover',
            )}
        >
            <Tag className="h-3.5 w-3.5" />
            {label}
        </button>
    );
}

function VisibilitySelect({
    value,
    onChange,
}: {
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <div className="relative inline-flex">
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="appearance-none rounded-full bg-secondary px-4 py-1.5 pr-9 text-sm font-medium text-second-darkest transition focus:border-primary focus:outline-none"
            >
                <option value="all">All visibility</option>
                {Object.entries(VISIBILITY_META).map(([key, meta]) => (
                    <option value={key} key={key}>
                        {meta.label}
                    </option>
                ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 !h-4 !w-4 -translate-y-1/2 text-third-darkest" />
        </div>
    );
}

function AdvancedFilterHint() {
    return (
        <div className="rounded-lg border border-primary-lightest bg-primary-lightest p-4 text-sm text-second-darkest dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100">
            More advanced tag and date filters are on the way. For now, the
            quick filters mirror the classic UniLink experience so you can
            narrow posts just like before.
        </div>
    );
}

export function PostCard({
    post,
    onReact,
    onCommentClick,
    onEdit,
    onDelete,
    onToggleSave,
    onShareClick,
    onViewOriginal,
}: {
    post: NormalizedFeedItem;
    onReact?: (type: ReactionType) => void;
    onCommentClick?: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
    onToggleSave?: () => void;
    onShareClick?: () => void;
    onViewOriginal?: () => void;
}) {
    return (
        <article className="post-card theme-transition overflow-hidden bg-card shadow-sm sm:rounded-lg">
            {/* Post Header */}
            <div className="px-2 pt-3 pb-0 sm:px-3">
                <PostHeader
                    post={post}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onToggleSave={onToggleSave}
                    onViewOriginal={onViewOriginal}
                />
            </div>

            {/* Post Content */}
            <div className="theme-transition p-3 pb-0">
                {/* Post Method and Tags */}
                {(post.methodLabel || post.tags.length > 0) && (
                    <div className="scrollbar-hide mb-2 flex items-center gap-1 overflow-x-auto sm:mb-3 sm:gap-2">
                        {post.methodLabel && (
                            <span className="inline-flex items-center rounded-full bg-secondary px-1.5 py-0.5 text-xs font-medium text-darkest sm:px-2.5">
                                {post.methodLabel}
                            </span>
                        )}
                        {post.tags.map((tag) => (
                            <span
                                key={tag.id}
                                className="inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium text-white sm:px-2.5"
                                style={{
                                    backgroundColor: tag.color || '#6B7280',
                                }}
                            >
                                {tag.label}
                            </span>
                        ))}
                    </div>
                )}

                {post.title && (
                    <h4 className="theme-transition mb-2 text-base font-semibold text-darkest sm:text-lg md:text-xl">
                        {post.title}
                    </h4>
                )}

                {post.body && <PostContentWithReadMore content={post.body} />}
            </div>

            {/* Images */}
            {post.imageAttachments.length > 0 && (
                <PostImageGrid images={post.imageAttachments} />
            )}

            {/* File Attachments */}
            {post.fileAttachments.length > 0 && (
                <FileAttachmentList attachments={post.fileAttachments} />
            )}

            {/* Share Preview */}
            {post.share && (
                <div className="mx-2 mb-3 sm:mx-3">
                    {post.share.isScholarship ? (
                        <ScholarshipSharePostCard
                            cardId={`feed-${post.id}`}
                            author={post.share.author}
                            secondaryAuthor={post.share.secondaryAuthor}
                            origin={post.share.origin}
                            title={post.share.title}
                            body={post.share.body}
                            attachments={post.share.attachments}
                            publishedAt={post.share.publishedAt}
                            isDeleted={post.share.isDeleted}
                            scholarship={post.share.scholarship}
                        />
                    ) : (
                        <SharedPostCard
                            cardId={`feed-${post.id}`}
                            author={post.share.author}
                            secondaryAuthor={post.share.secondaryAuthor}
                            origin={post.share.origin}
                            title={post.share.title}
                            body={post.share.body}
                            attachments={post.share.attachments}
                            publishedAt={post.share.publishedAt}
                            isDeleted={post.share.isDeleted}
                        />
                    )}
                </div>
            )}

            {/* Summary Bar */}
            <PostSummaryBar post={post} />

            {/* Actions */}
            <PostActions
                post={post}
                onReact={onReact}
                onCommentClick={onCommentClick}
                onShareClick={onShareClick}
            />
        </article>
    );
}

function PostContentWithReadMore({ content }: { content: string }) {
    const [expanded, setExpanded] = React.useState(false);
    const CHAR_LIMIT = 200;

    if (content.length <= CHAR_LIMIT) {
        return (
            <div className="theme-transition mb-3 text-sm whitespace-pre-line text-second-darkest sm:mb-4 sm:text-base">
                {content}
            </div>
        );
    }

    return (
        <div className="theme-transition mb-3 text-sm text-second-darkest sm:mb-4 sm:text-base">
            <div className="whitespace-pre-line">
                {expanded ? content : `${content.substring(0, CHAR_LIMIT)}...`}
            </div>
            <button
                onClick={() => setExpanded(!expanded)}
                className="mt-1 ml-1 cursor-pointer font-medium text-primary hover:text-primary-lightest"
            >
                {expanded ? 'Show less' : 'Read more'}
            </button>
        </div>
    );
}

/**
 * Generates the URL for navigating to an entity's show page based on origin type
 */
function getActorUrl(
    origin: 'user' | 'organization' | 'group',
    actor: NormalizedFeedActor,
): string | undefined {
    if (origin === 'user') {
        // Users navigate via username only
        if (actor.username) {
            return `/u/${actor.username}`;
        }
        return undefined;
    }

    if (origin === 'organization') {
        // Organizations navigate via slug or ID
        if (actor.slug) {
            return `/organizations/${actor.slug}`;
        }
        if (actor.id) {
            return `/organizations/${actor.id}`;
        }
        return undefined;
    }

    if (origin === 'group') {
        // Groups navigate via slug or ID
        if (actor.slug) {
            return `/groups/${actor.slug}`;
        }
        if (actor.id) {
            return `/groups/${actor.id}`;
        }
        return undefined;
    }

    return undefined;
}

function PostHeader({
    post,
    onEdit,
    onDelete,
    onToggleSave,
    onViewOriginal,
}: {
    post: NormalizedFeedItem;
    onEdit?: () => void;
    onDelete?: () => void;
    onToggleSave?: () => void;
    onViewOriginal?: () => void;
}) {
    const canEdit = post.canEdit;
    const canDelete = post.canDelete;
    const isShare = post.kind === 'share';

    // Generate URLs for clickable names
    const primaryActorUrl = getActorUrl(post.origin, post.primaryActor);
    const secondaryActorUrl = post.secondaryActor
        ? getActorUrl(post.origin === 'group' ? 'user' : 'organization', post.secondaryActor)
        : undefined;

    return (
        <header className="flex items-start gap-2 sm:gap-3">
            {/* Profile Display */}
            {post.origin === 'group' && post.secondaryActor ? (
                // Group posts: Show group avatar with user overlay
                <div className="relative">
                    <UserAvatar
                        avatar={post.primaryActor.avatar}
                        name={post.primaryActor.name}
                    />
                    <div className="absolute -bottom-1 -left-1 rounded-full bg-white ring-2 ring-white dark:bg-gray-800 dark:ring-gray-800">
                        <UserAvatar
                            avatar={post.secondaryActor.avatar}
                            name={post.secondaryActor.name}
                            size="xs"
                        />
                    </div>
                </div>
            ) : (
                // Organization posts: Show organization profile only
                // User posts: Show user profile
                <UserAvatar
                    avatar={post.primaryActor.avatar}
                    name={post.primaryActor.name}
                />
            )}
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {primaryActorUrl ? (
                        <Link
                            href={primaryActorUrl}
                            className="text-sm font-semibold text-darkest transition-colors hover:text-primary hover:cursor-pointer"
                        >
                            {post.primaryActor.name}
                        </Link>
                    ) : (
                        <p className="text-sm font-semibold text-darkest">
                            {post.primaryActor.name}
                        </p>
                    )}
                    {post.secondaryActor && post.origin !== 'organization' && (
                        <p className="text-xs text-second-darkest">
                            via{' '}
                            {secondaryActorUrl ? (
                                <Link
                                    href={secondaryActorUrl}
                                    className="transition-colors hover:text-primary hover:cursor-pointer"
                                >
                                    {post.secondaryActor.name}
                                </Link>
                            ) : (
                                post.secondaryActor.name
                            )}
                        </p>
                    )}
                    <VisibilityBadge
                        label={post.visibilityLabel}
                        toneClass={post.visibilityTone}
                        visibility={post.visibility}
                    />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-second-darkest">
                    {post.publishedAtLabel && (
                        <span>{post.publishedAtLabel}</span>
                    )}
                    {post.isPinned && <PinnedBadge />}
                </div>
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        className="cursor-pointer rounded-full p-2 text-third-darkest transition hover:bg-secondary-hover hover:text-second-darkest"
                        aria-label="Post actions"
                    >
                        <MoreHorizontal className="!h-5 !w-5" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-secondary">
                    {isShare && post.share && (
                        <DropdownMenuItem
                            onClick={() => {
                                onViewOriginal?.();
                            }}
                        >
                            <ExternalLink className="mr-2 h-4 w-4" />
                            View Original
                        </DropdownMenuItem>
                    )}
                    {canEdit && (
                        <DropdownMenuItem
                            onClick={() => {
                                onEdit?.();
                            }}
                        >
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit post
                        </DropdownMenuItem>
                    )}
                    {canDelete && (
                        <DropdownMenuItem
                            onClick={() => {
                                onDelete?.();
                            }}
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete post
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                        onClick={() => {
                            onToggleSave?.();
                        }}
                    >
                        {post.isSaved ? (
                            <>
                                <BookmarkMinus className="mr-2 h-4 w-4" />
                                Unsave post
                            </>
                        ) : (
                            <>
                                <BookmarkPlus className="mr-2 h-4 w-4" />
                                Save post
                            </>
                        )}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </header>
    );
}

function PinnedBadge() {
    return (
        <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-200">
            Pinned
        </span>
    );
}

function PostSummaryBar({ post }: { post: NormalizedFeedItem }) {
    const hasStats =
        post.stats.reactions || post.stats.comments || post.stats.shares;

    if (!hasStats) {
        return null;
    }

    const topReactions = Object.entries(post.reactionCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .filter(([, count]) => count > 0)
        .map(([type]) => type as ReactionType);

    return (
        <div className="theme-transition px-3 py-2 sm:px-4">
            <div className="theme-transition flex items-center justify-between text-xs text-third-darkest sm:text-sm">
                {/* Left: Reactions */}
                <div className="flex items-center space-x-1 sm:space-x-2">
                    {post.stats.reactions > 0 && (
                        <div className="flex items-center gap-1">
                            <div className="flex -space-x-1">
                                {topReactions.map((type) => (
                                    <div
                                        key={type}
                                        className="flex !h-5 !w-5 items-center justify-center rounded-full ring-2 ring-white dark:ring-gray-800"
                                        style={{
                                            background:
                                                REACTION_META[type].gradient,
                                        }}
                                    >
                                        <ReactionIcon
                                            type={type}
                                            className="!h-4 !w-4"
                                        />
                                    </div>
                                ))}
                            </div>
                            <span className="ml-1 cursor-pointer font-medium hover:underline">
                                {post.stats.reactions}
                            </span>
                        </div>
                    )}
                </div>

                {/* Right: Comments and shares */}
                <div className="flex items-center space-x-2 sm:space-x-4">
                    {post.stats.comments > 0 && (
                        <span className="cursor-pointer hover:underline">
                            {post.stats.comments} comment
                            {post.stats.comments !== 1 ? 's' : ''}
                        </span>
                    )}
                    {post.stats.shares > 0 && (
                        <span>
                            {post.stats.shares} share
                            {post.stats.shares !== 1 ? 's' : ''}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}

function PostActions({
    post,
    onReact,
    onCommentClick,
    onShareClick,
}: {
    post: NormalizedFeedItem;
    onReact?: (type: ReactionType) => void;
    onCommentClick?: () => void;
    onShareClick?: () => void;
}) {
    return (
        <div className="theme-transition border-t bg-card py-1 sm:mx-3 sm:mx-4 sm:px-3 sm:px-4">
            <div className="flex items-center justify-between">
                <div className="flex w-full items-center justify-around gap-1 sm:gap-0">
                    <ReactionButton
                        currentReaction={
                            post.currentUserReaction as ReactionType | null
                        }
                        onReact={onReact}
                    />
                    <FeedActionButton
                        icon={MessageCircle}
                        label="Comment"
                        onClick={onCommentClick}
                    />
                    <FeedActionButton
                        icon={Share2}
                        label="Share"
                        onClick={onShareClick}
                    />
                </div>
            </div>
        </div>
    );
}

function FileAttachmentList({
    attachments,
}: {
    attachments: NormalizedAttachment[];
}) {
    return (
        <div className="mx-1 my-1 sm:mx-2 sm:my-2">
            <div className="space-y-2">
                {attachments.map((attachment) => (
                    <div
                        key={attachment.id}
                        className="theme-transition flex items-center space-x-3 rounded-lg border p-1 transition-colors hover:bg-secondary-hover sm:p-2"
                    >
                        <div className="flex-shrink-0">
                            <Paperclip className="!h-4 !w-4 text-second-darkest" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs text-darkest">
                                {attachment.name ?? 'Attachment'}
                            </p>
                            <p className="text-xs text-second-darkest">
                                {/* File size could be added here if available */}
                            </p>
                        </div>
                        <div className="flex-shrink-0">
                            <a
                                href={attachment.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center rounded-md bg-secondary px-2 py-1 text-xs text-primary transition-colors"
                            >
                                <FileDown className="mr-1 h-3 w-3" />
                                Download
                            </a>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function VisibilityBadge({
    label,
    toneClass,
    visibility,
}: {
    label: string;
    toneClass: string;
    visibility?: string;
}) {
    const Icon = (visibility && VISIBILITY_ICONS[visibility]) || Globe;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                toneClass,
            )}
        >
            <Icon className="!h-3 !w-3" />
            {label}
        </span>
    );
}

function TagPill({ tag }: { tag: NormalizedTag }) {
    const accent =
        typeof tag.color === 'string' && tag.color.startsWith('#')
            ? tag.color
            : undefined;

    return (
        <span
            className="rounded-full border bg-secondary px-3 py-0.5 text-xs font-semibold text-second-darkest"
            style={
                accent
                    ? {
                          borderColor: accent,
                          color: accent,
                          backgroundColor: `${accent}1A`,
                      }
                    : undefined
            }
        >
            #{tag.label}
        </span>
    );
}

function FeedActionButton({
    icon: Icon,
    label,
    onClick,
}: {
    icon: typeof ThumbsUp;
    label: string;
    onClick?: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="theme-transition flex cursor-pointer items-center space-x-1 rounded-lg px-2 py-1.5 text-second-darkest transition-colors hover:bg-secondary-hover sm:space-x-2 sm:px-4 sm:py-2"
        >
            <Icon className="!h-5 !w-5" />
            <span className="text-xs font-medium sm:text-sm">{label}</span>
        </button>
    );
}

function EmptyFeedState() {
    return (
        <div className="theme-transition p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-lightest text-primary dark:bg-emerald-500/15 dark:text-emerald-200">
                <Users2 className="!h-6 !w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-darkest">
                No posts yet
            </h3>
            <p className="mt-2 text-sm text-second-darkest">
                Once your campus teams start sharing updates, they will appear
                here just like in the legacy UniLink feed.
            </p>
            <button
                type="button"
                className="text-lightest mt-4 inline-flex cursor-pointer items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-semibold shadow-sm transition hover:bg-primary-lightest"
            >
                Create your first post
            </button>
        </div>
    );
}

function FeedFooter() {
    const currentYear = new Date().getFullYear();
    const appName = 'UniLink';
    const appVersion = 'v1.2.0';

    return (
        <footer className="theme-transition flex flex-col items-center gap-2 px-4 text-center">
            {/* Logo */}
            <AppLogoIcon className="!h-8 !w-8 text-primary opacity-50" />

            {/* App Name & Version */}
            <div className="space-y-1">
                <h3 className="text-sm font-semibold text-darkest">{appName}</h3>
                <p className="text-xs text-third-darkest">{appVersion}</p>
            </div>

            {/* Footer Links */}
            <nav className="flex flex-wrap items-center justify-center gap-4 text-xs">
                <a
                    href="/privacy"
                    className="text-third-darkest transition hover:text-primary"
                >
                    Privacy
                </a>
                <span className="text-third-darkest opacity-30">•</span>
                <a
                    href="/terms"
                    className="text-third-darkest transition hover:text-primary"
                >
                    Terms
                </a>
            </nav>

            {/* Copyright */}
            <p className="text-xs text-third-darkest">
                © {currentYear} {appName}. All rights reserved.
            </p>
        </footer>
    );
}

// `UserAvatar` moved to shared UI component at `@/components/ui/user-avatar`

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
    const body =
        (data.body as string) ||
        (data.content as string) ||
        (data.message as string) || // For shares, the message is the share's comment
        (data.caption as string) ||
        (data.text as string) ||
        '';

    const attachments = normalizeAttachments(data);
    const imageAttachments = attachments.filter(
        (attachment) => attachment.type === 'image',
    );
    const fileAttachments = attachments.filter(
        (attachment) => attachment.type === 'file',
    );
    const linkAttachments = attachments.filter(
        (attachment) => attachment.type === 'link',
    );
    const stats = {
        reactions: Number(data.reactions_count ?? data.likes ?? 0),
        comments: Number(data.comments_count ?? data.comments ?? 0),
        shares: Number(data.shares_count ?? data.shares ?? 0),
    };

    // Determine origin - check for group_id/organization_id first, then check if data exists
    const groupId = data.group_id as number | undefined;
    const orgId = data.organization_id as number | undefined;
    const origin = groupId ? 'group' : orgId ? 'organization' : 'user';

    const publishedAt =
        (data.published_at as string) ||
        (data.created_at as string) ||
        item.created_at ||
        undefined;

    const rawTags = Array.isArray(data.tags)
        ? data.tags
        : Array.isArray(data.hashtags)
          ? data.hashtags
          : [];

    const tags = normalizeTags(rawTags);

    const share = normalizeShare(data);

    const currentUserReaction =
        (data.current_user_reaction as ReactionType) || null;
    const reactionCounts = (data.reaction_counts as Record<
        ReactionType,
        number
    >) || {
        like: 0,
        love: 0,
        haha: 0,
        wow: 0,
        sad: 0,
        angry: 0,
    };

    const canEdit = Boolean((data.can_edit as boolean | undefined) ?? false);
    const canDelete = Boolean(
        (data.can_delete as boolean | undefined) ?? false,
    );
    const isSaved = Boolean((data.is_saved as boolean | undefined) ?? false);
    const isReported = Boolean(
        (data.is_reported as boolean | undefined) ?? false,
    );
    const rawImages = Array.isArray(data.raw_images as unknown[] | undefined)
        ? ((data.raw_images as string[] | undefined) ?? [])
        : undefined;
    const status = (data.status as string | undefined) ?? undefined;
    const facebookEmbedUrl =
        (data.facebook_embed_url as string | undefined) ?? undefined;

    // Handle scholarship-specific data
    const scholarship =
        item.type === 'scholarship'
            ? {
                  slug: (data.slug as string) ?? '',
                  provider: (data.provider as string) ?? '',
                  amount: (data.amount as number | null) ?? null,
                  deadline: (data.deadline as string) ?? '',
                  applicationUrl:
                      (data.application_url as string | null) ?? null,
                  eligibilityCriteria:
                      (data.eligibility_criteria as string[] | null) ?? null,
                  requiredDocuments:
                      (data.required_documents as string[] | null) ?? null,
                  visibility: (data.visibility as string | undefined) ?? 'public',
              }
            : undefined;

    return {
        id: `${item.type}_${String(item.id ?? data.id ?? cryptoRandomId())}`,
        postId: Number(data.id),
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
        isPinned: Boolean(data.is_pinned || data.pinned),
        share,
        currentUserReaction,
        reactionCounts,
        canEdit,
        canDelete,
        isSaved,
        isReported,
        rawImages,
        status,
        facebookEmbedUrl,
        scholarship,
    };
}

function transformPostPayloadToFeedItem(
    payload: PostResponsePayload,
    currentUserId?: number | string,
): FeedItem {
    const counts = payload.counts ?? { comments: 0, reactions: 0, shares: 0 };
    const publishedAt = payload.published_at ?? new Date().toISOString();

    const userIdFromPayload = payload.user?.id;
    const canEdit =
        currentUserId !== undefined &&
        userIdFromPayload !== undefined &&
        String(userIdFromPayload) === String(currentUserId);

    return {
        id: payload.id,
        type: 'post',
        created_at: publishedAt,
        data: {
            id: payload.id,
            uuid: payload.uuid,
            title: payload.title ?? '',
            content: payload.content,
            body: payload.content,
            type: payload.type ?? 'general',
            visibility: payload.visibility,
            status: payload.status ?? 'published',
            is_pinned: payload.is_pinned ?? false,
            published_at: publishedAt,
            group_id: payload.group_id,
            organization_id: payload.organization_id,
            images: payload.images ?? [],
            raw_images: payload.raw_images ?? [],
            files: payload.files ?? payload.attachments ?? [],
            facebook_embed_url: payload.facebook_embed_url,
            user: payload.user ?? undefined,
            organization: payload.organization ?? undefined,
            group: payload.group ?? undefined,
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

function normalizeAttachments(
    data: Record<string, unknown>,
): NormalizedAttachment[] {
    const attachments: NormalizedAttachment[] = [];

    if (Array.isArray(data.images)) {
        for (const [index, raw] of (data.images as unknown[]).entries()) {
            if (!raw) continue;
            if (typeof raw === 'string') {
                attachments.push({
                    id: `img-${index}`,
                    type: 'image',
                    url: raw,
                });
                continue;
            }

            const imageRecord = raw as Record<string, unknown>;
            attachments.push({
                id: String(imageRecord.id ?? `img-${index}`),
                type: 'image',
                url: String(imageRecord.url ?? imageRecord.path ?? ''),
                previewUrl: String(
                    imageRecord.preview_url ?? imageRecord.url ?? '',
                ),
                name: imageRecord.name as string | undefined,
            });
        }
    }

    if (Array.isArray(data.files)) {
        for (const [index, raw] of (data.files as unknown[]).entries()) {
            if (!raw) continue;
            const fileRecord = raw as Record<string, unknown>;
            attachments.push({
                id: String(fileRecord.id ?? `file-${index}`),
                type: 'file',
                url: String(fileRecord.url ?? ''),
                name: (fileRecord.name as string) ?? 'Attachment',
            });
        }
    }

    return attachments;
}

function normalizeTags(raw: unknown): NormalizedTag[] {
    if (!Array.isArray(raw)) {
        return [];
    }

    const normalized: NormalizedTag[] = [];

    raw.forEach((entry, index) => {
        if (!entry) {
            return;
        }

        if (typeof entry === 'string') {
            const label = entry.replace(/^#/, '').trim();
            if (label) {
                normalized.push({ id: `tag-${index}-${label}`, label });
            }
            return;
        }

        const record = entry as Record<string, unknown>;
        const label = String(
            record.name ?? record.label ?? record.slug ?? '',
        ).trim();
        if (!label) {
            return;
        }

        normalized.push({
            id: String(record.id ?? record.slug ?? `tag-${index}`),
            label,
            color: record.color as string | undefined,
        });
    });

    return normalized;
}

function normalizeShare(
    data: Record<string, unknown>,
): NormalizedSharePreview | null {
    // Check if the original post was deleted
    const isDeleted = Boolean(data.original_deleted);

    const share =
        (data.shared_post as Record<string, unknown> | undefined) ||
        (data.original_post as Record<string, unknown> | undefined) ||
        (data.post as Record<string, unknown> | undefined) ||
        undefined;

    // Check if this is a scholarship share
    const scholarship = data.shared_scholarship as Record<string, unknown> | undefined;

    // If no share data exists, this isn't a share item - return null
    if (!share && !scholarship && !isDeleted) {
        return null;
    }

    // If marked as deleted, return a deleted state
    if (isDeleted) {
        return {
            author: undefined,
            title: undefined,
            body: undefined,
            attachments: [],
            publishedAt: undefined,
            isDeleted: true,
            isScholarship: Boolean(scholarship),
        };
    }

    // Determine if this is a scholarship share
    const isScholarship = Boolean(scholarship) ||
        (share && share.type === 'scholarship') ||
        Boolean(share?.slug && share?.provider);

    // Use scholarship data if available, otherwise use share data
    const sourceData = scholarship || share;
    const author = sourceData!.user || sourceData!.author || sourceData!.creator;
    const attachments = normalizeAttachments(sourceData!);

    // Get published_at from the original post
    const publishedAt =
        (sourceData!.published_at as string) ||
        (sourceData!.created_at as string) ||
        undefined;

    // Extract the original post ID
    const postId = sourceData!.id as number | string | undefined;
    const uuid = sourceData!.uuid as string | undefined;

    // Fix avatar path - ensure it has /storage/ prefix if it's just a filename
    let avatarUrl = (author as Record<string, unknown> | undefined)?.avatar as
        | string
        | undefined;
    if (
        avatarUrl &&
        !avatarUrl.startsWith('/') &&
        !avatarUrl.startsWith('http')
    ) {
        avatarUrl = `/storage/${avatarUrl}`;
    }

    // Extract scholarship-specific fields
    const scholarshipData = isScholarship ? {
        id: (sourceData!.id as number) || 0,
        slug: (sourceData!.slug as string) || '',
        provider: (sourceData!.provider as string) || undefined,
        amount: (sourceData!.amount as number | null) ?? null,
        deadline: (sourceData!.deadline as string) || undefined,
        applicationUrl: (sourceData!.application_url as string | null) ?? null,
    } : undefined;

    // Determine origin and actors for the shared post
    const organization = sourceData!.organization as Record<string, unknown> | undefined;
    const group = sourceData!.group as Record<string, unknown> | undefined;
    const user = (sourceData!.user || sourceData!.author || sourceData!.creator) as Record<string, unknown> | undefined;

    const origin: 'user' | 'organization' | 'group' = group
        ? 'group'
        : organization
          ? 'organization'
          : 'user';

    // Primary author is the group/org/user
    let primaryAuthor: { name: string; avatar?: string } | undefined;
    let secondaryAuthor: { name: string; avatar?: string } | undefined;

    if (origin === 'group' && group) {
        // For group posts, show group as primary and user as secondary
        let groupAvatar = group.logo as string | undefined;
        if (
            groupAvatar &&
            !groupAvatar.startsWith('/') &&
            !groupAvatar.startsWith('http')
        ) {
            groupAvatar = `/storage/${groupAvatar}`;
        }
        primaryAuthor = {
            name: String(group.name ?? 'Group'),
            avatar: groupAvatar,
        };
        
        if (user) {
            let userAvatar = user.avatar as string | undefined;
            if (
                userAvatar &&
                !userAvatar.startsWith('/') &&
                !userAvatar.startsWith('http')
            ) {
                userAvatar = `/storage/${userAvatar}`;
            }
            secondaryAuthor = {
                name: String(user.name ?? 'Member'),
                avatar: userAvatar,
            };
        }
    } else if (origin === 'organization' && organization) {
        // For organization posts, show only organization
        let orgAvatar = organization.logo as string | undefined;
        if (
            orgAvatar &&
            !orgAvatar.startsWith('/') &&
            !orgAvatar.startsWith('http')
        ) {
            orgAvatar = `/storage/${orgAvatar}`;
        }
        primaryAuthor = {
            name: String(organization.name ?? 'Organization'),
            avatar: orgAvatar,
        };
    } else if (user) {
        // For user posts, show only user
        let userAvatar = user.avatar as string | undefined;
        if (
            userAvatar &&
            !userAvatar.startsWith('/') &&
            !userAvatar.startsWith('http')
        ) {
            userAvatar = `/storage/${userAvatar}`;
        }
        primaryAuthor = {
            name: String(user.name ?? 'UniLink Member'),
            avatar: userAvatar,
        };
    }

    return {
        postId,
        uuid,
        author: primaryAuthor,
        secondaryAuthor,
        origin,
        title: (sourceData!.title as string) || undefined,
        body:
            (sourceData!.body as string) ||
            (sourceData!.content as string) ||
            (sourceData!.description as string) ||
            (sourceData!.caption as string) ||
            undefined,
        attachments,
        publishedAt: publishedAt ? formatRelativeTime(publishedAt) : undefined,
        isDeleted: false,
        isScholarship,
        scholarship: scholarshipData,
    };
}

function resolvePrimaryActor({
    user,
    organization,
    group,
    origin,
}: {
    user?: Record<string, unknown>;
    organization?: Record<string, unknown>;
    group?: Record<string, unknown>;
    origin: 'user' | 'organization' | 'group';
}): NormalizedFeedActor {
    if (origin === 'organization') {
        if (organization) {
            return {
                id: organization.id as number | undefined,
                slug: organization.slug as string | undefined,
                name: String(organization.name ?? 'Organization'),
                avatar: organization.logo as string | undefined,
            };
        }
        // Fallback to user if organization data is missing
        return {
            id: user?.id as number | undefined,
            username: user?.username as string | undefined,
            name: String(user?.name ?? 'Organization'),
            avatar: (user?.avatar as string) ?? undefined,
        };
    }

    if (origin === 'group') {
        if (group) {
            return {
                id: group.id as number | undefined,
                slug: group.slug as string | undefined,
                name: String(group.name ?? 'Group'),
                avatar: group.logo as string | undefined,
            };
        }
        // Fallback to user if group data is missing
        return {
            id: user?.id as number | undefined,
            username: user?.username as string | undefined,
            name: String(user?.name ?? 'Group'),
            avatar: (user?.avatar as string) ?? undefined,
        };
    }

    return {
        id: user?.id as number | undefined,
        username: user?.username as string | undefined,
        name: String(user?.name ?? 'UniLink Member'),
        avatar: (user?.avatar as string) ?? undefined,
    };
}

function resolveSecondaryActor({
    user,
    organization,
    group,
    origin,
}: {
    user?: Record<string, unknown>;
    organization?: Record<string, unknown>;
    group?: Record<string, unknown>;
    origin: 'user' | 'organization' | 'group';
}): NormalizedFeedActor | undefined {
    if (origin === 'group' && user) {
        return {
            id: user.id as number | undefined,
            username: user.username as string | undefined,
            name: String(user.name ?? 'Member'),
            avatar: user.avatar as string | undefined,
        };
    }

    if (origin === 'organization' && user) {
        return {
            id: user.id as number | undefined,
            username: user.username as string | undefined,
            name: String(user.name ?? 'Officer'),
            avatar: user.avatar as string | undefined,
        };
    }

    if (origin === 'user' && organization) {
        return {
            id: organization.id as number | undefined,
            slug: organization.slug as string | undefined,
            name: String(organization.name ?? 'Organization'),
            avatar: organization.logo as string | undefined,
        };
    }

    return undefined;
}

function formatRelativeTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return undefined;
    }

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
            const value = Math.round(diff / interval);
            return rtf.format(-value, unit);
        }
    }

    return 'just now';
}

function cryptoRandomId() {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return crypto.randomUUID();
    }

    return Math.random().toString(36).slice(2);
}
