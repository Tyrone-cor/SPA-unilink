import React from 'react';
import { toggle as toggleReaction } from '@/actions/App/Http/Controllers/ReactionController';
import { CommentModal } from '@/components/feed/comment-modal';
import { PersonalPostModal } from '@/components/feed/personal-post-modal';
import { EditPostModal } from '@/components/feed/edit-post-modal';
import { ReactionButton } from '@/components/feed/reaction-button';
import { REACTION_META, ReactionIcon, ReactionType } from '@/components/feed/reactions';
import { 
    FeedItem, 
    FeedItemType, 
    PostComposerOptions, 
    PostResponsePayload, 
    NormalizedFeedItem,
    NormalizedFeedActor,
    NormalizedAttachment,
    NormalizedTag,
    NormalizedSharePreview
} from '@/components/feed/types';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { UserAvatar } from '@/components/ui/user-avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import {
    Building2,
    Camera,
    ChevronDown,
    FileDown,
    FileText,
    Globe,
    ImageIcon,
    Link2,
    Lock,
    LucideIcon,
    MapPin,
    MessageCircle,
    MoreHorizontal,
    Paperclip,
    Shield,
    Search,
    Share2,
    SlidersHorizontal,
    Sparkles,
    Tag,
    ThumbsUp,
    Users,
    Users2,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

interface UnilinkFeedProps {
    items: FeedItem[];
    composer?: PostComposerOptions;
}

const ORIGIN_FILTERS = [
    { key: 'all', label: 'All' },
    { key: 'user', label: 'User' },
    { key: 'organization', label: 'Organization' },
    { key: 'group', label: 'Group' },
] as const;

const VISIBILITY_META: Record<
    string,
    { label: string; tone: string }
> = {
    public: { label: 'Public', tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-200' },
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

export function UnilinkFeed({ items, composer }: UnilinkFeedProps) {
    const {
        props: { auth },
    } = usePage<SharedData>();
    const getInitials = useInitials();
    const [feedItems, setFeedItems] = useState(items);
    const [search, setSearch] = useState('');
    const [origin, setOrigin] = useState<typeof ORIGIN_FILTERS[number]['key']>('all');
    const [visibility, setVisibility] = useState<string>('all');
    const [withMediaOnly, setWithMediaOnly] = useState(false);
    const [pinnedOnly, setPinnedOnly] = useState(false);
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [commentModalOpen, setCommentModalOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState<NormalizedFeedItem | null>(null);
    const [editPost, setEditPost] = useState<NormalizedFeedItem | null>(null);

    useEffect(() => {
        setFeedItems(items);
    }, [items]);

    const normalized = useMemo(() => feedItems.map((item) => normalizeFeedItem(item)), [feedItems]);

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

    const handleReaction = useCallback(async (postId: string, type: ReactionType, kind: FeedItemType) => {
        // Optimistic update
        setFeedItems((prev) => {
            return prev.map((item) => {
                const itemId = String(item.id ?? item.data?.id);
                if (itemId !== postId) {
                    return item;
                }

                const data = { ...item.data };
                const currentReaction = data.current_user_reaction as ReactionType | null;
                const counts = { ...(data.reaction_counts as Record<ReactionType, number> ?? {}) };
                let totalReactions = Number(data.reactions_count ?? 0);

                if (currentReaction === type) {
                    // Toggle off
                    data.current_user_reaction = null;
                    counts[type] = Math.max(0, (counts[type] ?? 0) - 1);
                    totalReactions = Math.max(0, totalReactions - 1);
                } else {
                    // Toggle on or switch
                    if (currentReaction) {
                        counts[currentReaction] = Math.max(0, (counts[currentReaction] ?? 0) - 1);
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
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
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
            
            // Update with server data to ensure consistency
            setFeedItems((prev) => {
                return prev.map((item) => {
                    const itemId = String(item.id ?? item.data?.id);
                    if (itemId !== postId) {
                        return item;
                    }
                    
                    const data = { ...item.data };
                    data.reaction_counts = result.counts;
                    data.current_user_reaction = result.current_reaction;
                    // Recalculate total from counts
                    data.reactions_count = Object.values(result.counts as Record<string, number>).reduce((a, b) => a + b, 0);
                    
                    return { ...item, data };
                });
            });

        } catch (error) {
            console.error('Reaction error:', error);
            // Revert logic could be added here, but for now we rely on the user retrying or page refresh
        }
    }, []);

    const handleDeletePost = useCallback(async (post: NormalizedFeedItem) => {
        const numericId = post.id.replace(/^(post|share)_/, '');
        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

        if (!csrfToken) {
            console.error('[Post Delete] CSRF token not found');
            return;
        }

        if (!window.confirm('Delete this post? This cannot be undone.')) {
            return;
        }

        // Optimistic remove
        setFeedItems((prev) =>
            prev.filter((item) => {
                const itemId = String(item.id ?? (item.data as any)?.id);
                return itemId !== String(numericId);
            }),
        );

        try {
            const response = await fetch(`/posts/${numericId}`, {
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
            // We could refetch the feed here if needed.
        }
    }, []);

    const handleToggleSavePost = useCallback(async (post: NormalizedFeedItem) => {
        const numericId = post.id.replace(/^(post|share)_/, '');
        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

        if (!csrfToken) {
            console.error('[Post Save] CSRF token not found');
            return;
        }

        try {
            const response = await fetch(`/posts/${numericId}/save`, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken,
                },
                credentials: 'same-origin',
            });

            if (!response.ok) {
                throw new Error('Failed to toggle save');
            }

            const data = (await response.json()) as { saved?: boolean };
            const saved = Boolean(data.saved);

            setFeedItems((prev) =>
                prev.map((item) => {
                    const itemId = String(item.id ?? (item.data as any)?.id);
                    if (itemId !== String(numericId)) {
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
    }, []);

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
        <section className="space-y-1 sm:space-y-3 theme-transition">
            <CreatePostComposer
                avatar={auth.user.avatar}
                name={auth.user.name}
                initials={getInitials(auth.user.name)}
                options={composer}
                onPostCreated={handlePostCreated}
            />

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
                onToggleAdvanced={() => setShowAdvancedFilters((prev) => !prev)}
            />

            {showAdvancedFilters && (
                <AdvancedFilterHint />
            )}

            <div className="space-y-1 sm:space-y-3">
                {filtered.length === 0 ? (
                    <EmptyFeedState />
                ) : (
                    filtered.map((post) => (
                        <PostCard 
                            key={post.id} 
                            post={post} 
                            onReact={(type) => handleReaction(post.id, type, post.kind)}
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
                            onToggleSave={() => {
                                handleToggleSavePost(post);
                            }}
                        />
                    ))
                )}
            </div>

            {/* Comment Modal */}
            {selectedPost && (
                <CommentModal
                    open={commentModalOpen}
                    onOpenChange={setCommentModalOpen}
                    post={selectedPost}
                    onReact={(type) => handleReaction(selectedPost.id, type, selectedPost.kind)}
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
                                const itemId = String(item.id ?? (item.data as any)?.id);
                                if (itemId !== String(updated.id)) {
                                    return item;
                                }
                                return transformPostPayloadToFeedItem(updated, auth.user.id);
                            }),
                        );
                        setEditPost(null);
                    }}
                />
            )}
        </section>
    );
}

function CreatePostComposer({
    avatar,
    name,
    initials,
    options,
    onPostCreated,
}: {
    avatar?: string;
    name: string;
    initials: string;
    options?: PostComposerOptions;
    onPostCreated?: (payload: PostResponsePayload) => void;
}) {
    const [open, setOpen] = useState(false);
    const firstName = name.split(' ')[0] ?? name;

    const handleOpen = () => setOpen(true);

    return (
        <>
            <article className="p-3 shadow-sm theme-transition bg-card sm:rounded-lg sm:p-4">
                <div className="flex items-center gap-3">
                    <UserAvatar avatar={avatar} initials={initials} name={name} size="lg" />
                    <button
                        type="button"
                        onClick={handleOpen}
                        className="flex-1 rounded-full px-4 py-2 text-left text-sm cursor-pointer font-medium transition bg-secondary text-third-darkest"
                    >
                        Any updates from school, {firstName}?
                    </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-sm font-medium text-second-darkest">
                    <ComposerAction icon={Sparkles} label="Title" tone="text-emerald-500" onClick={handleOpen} />
                    <ComposerAction icon={Users2} label="Audience" tone="text-orange-500" onClick={handleOpen} />
                    <ComposerAction icon={Tag} label="Tags" tone="text-sky-500" onClick={handleOpen} />
                    <ComposerAction icon={Camera} label="Photos" tone="text-green-500" onClick={handleOpen} />
                    <ComposerAction icon={FileText} label="Files" tone="text-purple-500" onClick={handleOpen} />
                    <ComposerAction icon={Link2} label="Facebook" tone="text-blue-500" onClick={handleOpen} />
                </div>
            </article>

            <PersonalPostModal
                open={open}
                onOpenChange={setOpen}
                avatar={avatar}
                initials={initials}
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
            className="flex items-center cursor-pointer gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-second-darkest transition hover:bg-secondary-hover"
        >
            <span className={cn('rounded-full p-1.5 text-second-darkest bg-secondary', tone)}>
                <Icon className="h-4 w-4" />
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
    origin: typeof ORIGIN_FILTERS[number]['key'];
    onOriginChange: (value: typeof ORIGIN_FILTERS[number]['key']) => void;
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
        <section className="bg-card sm:rounded-lg shadow-sm theme-transition">
            <div className="space-y-3 p-3 sm:space-y-0 sm:p-4 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-third-darkest" />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => onSearchChange(event.target.value)}
                            placeholder="Search posts..."
                            className="w-full rounded-lg border bg-secondary py-2 pl-10 pr-12 text-sm text-darkest placeholder:text-second-darkest focus:border--primary focus:outline-none focus:ring-2 focus:ring-primary-lightest"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => onSearchChange('')}
                                className="absolute inset-y-0 right-3 flex items-center text-third-darkest transition hover:text-darkest cursor-pointer"
                                aria-label="Clear search"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onToggleAdvanced}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border bg-secondary px-4 py-2 text-sm font-semibold text-second-darkest shadow-sm transition hover:bg-secondary-hover cursor-pointer"
                    >
                        <SlidersHorizontal className="h-4 w-4 text-third-darkest" />
                        {showAdvanced ? 'Hide filters' : 'Show filters'}
                    </button>
                </div>
            </div>

            {showAdvanced && (
                <div className="space-y-4 border-t px-3 pb-3 pt-3 sm:px-5 sm:pb-5">
                    <div>
                        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-second-darkest">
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
                                            : 'text-second-darkest hover:bg-secondary bg-secondary hover:bg-secondary-hover cursor-pointer',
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
                        <VisibilitySelect value={visibility} onChange={onVisibilityChange} />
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
                'inline-flex items-center cursor-pointer gap-2 rounded-full px-3 py-1.5 font-medium transition-colors',
                active
                    ? 'border-primary bg-primary text-darkest'
                    : 'text-second-darkest bg-secondary hover:bg-secondary-hover',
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
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-third-darkest" />
        </div>
    );
}

function AdvancedFilterHint() {
    return (
        <div className="rounded-lg border border-primary-lightest bg-primary-lightest p-4 text-sm text-second-darkest dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100">
            More advanced tag and date filters are on the way. For now, the quick filters mirror the classic UniLink experience so you can narrow posts just like before.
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
}: {
    post: NormalizedFeedItem;
    onReact: (type: ReactionType) => void;
    onCommentClick?: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
    onToggleSave?: () => void;
}) {
    return (
        <article className="post-card bg-card sm:rounded-lg shadow-sm overflow-hidden theme-transition">
            {/* Post Header */}
            <div className="px-2 pt-3 pb-0 sm:px-3">
                <PostHeader post={post} onEdit={onEdit} onDelete={onDelete} onToggleSave={onToggleSave} />
            </div>

            {/* Post Content */}
            <div className="pb-0 p-3 theme-transition">
                {/* Post Method and Tags */}
                {(post.methodLabel || post.tags.length > 0) && (
                    <div className="mb-2 sm:mb-3 flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-hide">
                        {post.methodLabel && (
                            <span className="inline-flex items-center px-1.5 sm:px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-darkest">
                                {post.methodLabel}
                            </span>
                        )}
                        {post.tags.map((tag) => (
                            <span
                                key={tag.id}
                                className="inline-flex items-center px-1.5 sm:px-2.5 py-0.5 rounded-full text-xs font-medium text-white"
                                style={{ backgroundColor: tag.color || '#6B7280' }}
                            >
                                {tag.label}
                            </span>
                        ))}
                    </div>
                )}

                {post.title && (
                    <h4 className="text-base sm:text-lg md:text-xl font-semibold text-darkest mb-2 theme-transition">
                        {post.title}
                    </h4>
                )}

                {post.body && <PostContentWithReadMore content={post.body} />}
            </div>

            {/* Images */}
            {post.imageAttachments.length > 0 && <PostImageGrid images={post.imageAttachments} />}

            {/* File Attachments */}
            {post.fileAttachments.length > 0 && <FileAttachmentList attachments={post.fileAttachments} />}

            {/* Share Preview */}
            {post.share && <SharePreview share={post.share} />}

            {/* Summary Bar */}
            <PostSummaryBar post={post} />
            
            {/* Actions */}
            <PostActions post={post} onReact={onReact} onCommentClick={onCommentClick} />
        </article>
    );
}

function PostContentWithReadMore({ content }: { content: string }) {
    const [expanded, setExpanded] = React.useState(false);
    const CHAR_LIMIT = 200;

    if (content.length <= CHAR_LIMIT) {
        return (
            <div className="text-sm sm:text-base text-second-darkest mb-3 sm:mb-4 theme-transition whitespace-pre-line">
                {content}
            </div>
        );
    }

    return (
        <div className="text-sm sm:text-base text-second-darkest mb-3 sm:mb-4 theme-transition">
            <div className="whitespace-pre-line">
                {expanded ? content : `${content.substring(0, CHAR_LIMIT)}...`}
            </div>
            <button
                onClick={() => setExpanded(!expanded)}
                className="text-primary hover:text-primary-lightest font-medium ml-1 mt-1 cursor-pointer"
            >
                {expanded ? 'Show less' : 'Read more'}
            </button>
        </div>
    );
}

function PostImageGrid({ images }: { images: NormalizedAttachment[] }) {
    if (images.length === 0) return null;

    if (images.length === 1) {
        return (
            <div>
                <img
                    src={images[0].url}
                    alt="Post image"
                    className="w-full max-h-96 object-cover cursor-pointer hover:opacity-95 transition-opacity"
                    loading="eager"
                />
            </div>
        );
    }

    return (
        <div className="grid grid-cols-2 gap-1">
            {images.slice(0, 4).map((image, index) => (
                <div key={image.id} className="relative">
                    <img
                        src={image.url}
                        alt="Post image"
                        className="w-full h-48 object-cover cursor-pointer hover:opacity-95 transition-opacity"
                        loading={index === 0 ? 'eager' : 'lazy'}
                    />
                    {index === 3 && images.length > 4 && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center cursor-pointer">
                            <span className="text-white text-lg font-semibold">+{images.length - 4}</span>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

function PostHeader({
    post,
    onEdit,
    onDelete,
    onToggleSave,
}: {
    post: NormalizedFeedItem;
    onEdit?: () => void;
    onDelete?: () => void;
    onToggleSave?: () => void;
}) {
    const canEdit = post.canEdit;
    const canDelete = post.canDelete;

    return (
        <header className="flex items-start gap-2 sm:gap-3">
            <UserAvatar
                avatar={post.primaryActor.avatar}
                initials={post.primaryActor.name.charAt(0)}
                name={post.primaryActor.name}
            />
            <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-semibold text-darkest">
                        {post.primaryActor.name}
                    </p>
                    {post.secondaryActor && (
                        <p className="text-xs text-second-darkest">via {post.secondaryActor.name}</p>
                    )}
                    <VisibilityBadge
                        label={post.visibilityLabel}
                        toneClass={post.visibilityTone}
                        visibility={post.visibility}
                    />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-second-darkest">
                    {post.publishedAtLabel && <span>{post.publishedAtLabel}</span>}
                    {post.isPinned && <PinnedBadge />}
                </div>
            </div>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        className="rounded-full p-2 text-third-darkest transition hover:bg-secondary-hover hover:text-second-darkest cursor-pointer"
                        aria-label="Post actions"
                    >
                        <MoreHorizontal className="h-5 w-5" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                    {canEdit && (
                        <DropdownMenuItem
                            onClick={() => {
                                onEdit?.();
                            }}
                        >
                            Edit post
                        </DropdownMenuItem>
                    )}
                    {canDelete && (
                        <DropdownMenuItem
                            onClick={() => {
                                onDelete?.();
                            }}
                        >
                            Delete post
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                        onClick={() => {
                            onToggleSave?.();
                        }}
                    >
                        {post.isSaved ? 'Unsave post' : 'Save post'}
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
    const hasStats = post.stats.reactions || post.stats.comments || post.stats.shares;

    if (!hasStats) {
        return null;
    }

    const topReactions = Object.entries(post.reactionCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .filter(([, count]) => count > 0)
        .map(([type]) => type as ReactionType);

    return (
        <div className="px-3 sm:px-4 py-2 theme-transition">
            <div className="flex items-center justify-between text-xs sm:text-sm text-third-darkest theme-transition">
                {/* Left: Reactions */}
                <div className="flex items-center space-x-1 sm:space-x-2">
                    {post.stats.reactions > 0 && (
                        <div className="flex items-center gap-1">
                            <div className="flex -space-x-1">
                                {topReactions.map((type) => (
                                    <div
                                        key={type}
                                        className="flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-white dark:ring-gray-800"
                                        style={{ background: REACTION_META[type].gradient }}
                                    >
                                        <ReactionIcon type={type} className="h-4 w-4" />
                                    </div>
                                ))}
                            </div>
                            <span className="font-medium hover:underline cursor-pointer ml-1">
                                {post.stats.reactions}
                            </span>
                        </div>
                    )}
                </div>

                {/* Right: Comments and shares */}
                <div className="flex items-center space-x-2 sm:space-x-4">
                    {post.stats.comments > 0 && (
                        <span className="hover:underline cursor-pointer">
                            {post.stats.comments} comment{post.stats.comments !== 1 ? 's' : ''}
                        </span>
                    )}
                    {post.stats.shares > 0 && (
                        <span>
                            {post.stats.shares} share{post.stats.shares !== 1 ? 's' : ''}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}

function PostActions({ post, onReact, onCommentClick }: { post: NormalizedFeedItem; onReact: (type: ReactionType) => void; onCommentClick?: () => void }) {
    return (
        <div className="sm:px-3 sm:mx-3 sm:mx-4 sm:px-4 py-1 bg-card border-t theme-transition">
            <div className="flex items-center justify-between">
                <div className="flex items-center justify-around w-full gap-1 sm:gap-0">
                    <ReactionButton currentReaction={post.currentUserReaction as ReactionType | null} onReact={onReact} />
                    <FeedActionButton icon={MessageCircle} label="Comment" onClick={onCommentClick} />
                    <FeedActionButton icon={Share2} label="Share" />
                </div>
            </div>
        </div>
    );
}

function FileAttachmentList({ attachments }: { attachments: NormalizedAttachment[] }) {
    return (
        <div className="my-1 mx-1 sm:my-2 sm:mx-2">
            <div className="space-y-2">
                {attachments.map((attachment) => (
                    <div
                        key={attachment.id}
                        className="flex items-center space-x-3 p-1 sm:p-2 border rounded-lg hover:bg-secondary-hover transition-colors theme-transition"
                    >
                        <div className="flex-shrink-0">
                            <Paperclip className="h-4 w-4 text-second-darkest" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs text-darkest truncate">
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
                                className="inline-flex items-center px-2 py-1 bg-secondary text-xs rounded-md text-primary transition-colors"
                            >
                                <FileDown className="w-3 h-3 mr-1" />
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
        <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold gap-1', toneClass)}>
            <Icon className="h-3 w-3" />
            {label}
        </span>
    );
}

function TagPill({ tag }: { tag: NormalizedTag }) {
    const accent = typeof tag.color === 'string' && tag.color.startsWith('#') ? tag.color : undefined;

    return (
        <span
            className="rounded-full border px-3 py-0.5 text-xs font-semibold text-second-darkest bg-secondary"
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



function SharePreview({ share }: { share: NormalizedSharePreview }) {
    if (!share) {
        return null;
    }

    return (
        <div className="mt-4 rounded-xl border p-4 theme-transition bg-secondary">
            {share.author?.name && (
                <p className="text-sm font-semibold text-darkest">
                    {share.author.name}
                </p>
            )}
            {share.body && (
                <p className="mt-2 text-sm text-second-darkest">{share.body}</p>
            )}
            {share.attachments.length > 0 && (
                <div className="mt-3 rounded-lg bg-secondary p-2">
                    {share.attachments.slice(0, 2).map((attachment) => (
                        <div
                            key={`share-${attachment.id}`}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-second-darkest hover:bg-secondary-hover"
                        >
                            <ImageIcon className="h-4 w-4" />
                            <span className="truncate">{attachment.name ?? attachment.url}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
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
            className="flex items-center space-x-1 sm:space-x-2 text-second-darkest cursor-pointer transition-colors py-1.5 sm:py-2 px-2 sm:px-4 rounded-lg hover:bg-secondary-hover theme-transition"
        >
            <Icon className="h-5 w-5" />
            <span className="text-xs sm:text-sm font-medium">{label}</span>
        </button>
    );
}

function EmptyFeedState() {
    return (
        <div className="p-8 text-center theme-transition">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-lightest text-primary dark:bg-emerald-500/15 dark:text-emerald-200">
                <Users2 className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-darkest">
                No posts yet
            </h3>
            <p className="mt-2 text-sm text-second-darkest">
                Once your campus teams start sharing updates, they will appear here just like in the legacy UniLink feed.
            </p>
            <button
                type="button"
                className="mt-4 inline-flex items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-lightest shadow-sm transition hover:bg-primary-lightest cursor-pointer"
            >
                Create your first post
            </button>
        </div>
    );
}

// `UserAvatar` moved to shared UI component at `@/components/ui/user-avatar`

function normalizeFeedItem(item: FeedItem): NormalizedFeedItem {
    const data = item.data ?? {};
    const getNested = (key: string) => data[key] as Record<string, unknown> | undefined;
    const user = (data.user || data.author) as Record<string, unknown> | undefined;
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
        (data.caption as string) ||
        (data.text as string) ||
        '';

    const attachments = normalizeAttachments(data);
    const imageAttachments = attachments.filter((attachment) => attachment.type === 'image');
    const fileAttachments = attachments.filter((attachment) => attachment.type === 'file');
    const linkAttachments = attachments.filter((attachment) => attachment.type === 'link');
    const stats = {
        reactions: Number(data.reactions_count ?? data.likes ?? 0),
        comments: Number(data.comments_count ?? data.comments ?? 0),
        shares: Number(data.shares_count ?? data.shares ?? 0),
    };

    const origin = group ? 'group' : organization ? 'organization' : 'user';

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

    const currentUserReaction = (data.current_user_reaction as ReactionType) || null;
    const reactionCounts = (data.reaction_counts as Record<ReactionType, number>) || {
        like: 0,
        love: 0,
        haha: 0,
        wow: 0,
        sad: 0,
        angry: 0,
    };

    const canEdit = Boolean((data.can_edit as boolean | undefined) ?? false);
    const canDelete = Boolean((data.can_delete as boolean | undefined) ?? false);
    const isSaved = Boolean((data.is_saved as boolean | undefined) ?? false);
    const isReported = Boolean((data.is_reported as boolean | undefined) ?? false);
    const rawImages = Array.isArray((data.raw_images as unknown[] | undefined))
        ? ((data.raw_images as string[] | undefined) ?? [])
        : undefined;
    const status = (data.status as string | undefined) ?? undefined;
    const facebookEmbedUrl = (data.facebook_embed_url as string | undefined) ?? undefined;

    return {
        id: String(item.id ?? data.id ?? cryptoRandomId()),
        kind: item.type,
        origin,
        primaryActor: resolvePrimaryActor({ user, organization, group, origin }),
        secondaryActor: resolveSecondaryActor({ user, organization, group, origin }),
        visibility,
        visibilityLabel: visibilityMeta.label,
        visibilityTone: visibilityMeta.tone,
        publishedAt,
        publishedAtLabel: publishedAt ? formatRelativeTime(publishedAt) : undefined,
        title: (data.title as string) ?? undefined,
        methodLabel: (data.post_method as Record<string, unknown> | undefined)?.name as string | undefined,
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
    };
}

function transformPostPayloadToFeedItem(payload: PostResponsePayload, currentUserId?: number | string): FeedItem {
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
            title: payload.title ?? '',
            content: payload.content,
            body: payload.content,
            type: payload.type ?? 'general',
            visibility: payload.visibility,
            status: payload.status ?? 'published',
            is_pinned: payload.is_pinned ?? false,
            published_at: publishedAt,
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

function normalizeAttachments(data: Record<string, unknown>): NormalizedAttachment[] {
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
                previewUrl: String(imageRecord.preview_url ?? imageRecord.url ?? ''),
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
        const label = String(record.name ?? record.label ?? record.slug ?? '').trim();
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

function normalizeShare(data: Record<string, unknown>): NormalizedSharePreview | null {
    const share =
        (data.shared_post as Record<string, unknown> | undefined) ||
        (data.original_post as Record<string, unknown> | undefined) ||
        undefined;

    if (!share) {
        return null;
    }

    const author = share.user || share.author;
    const attachments = normalizeAttachments(share);

    return {
        author: author
            ? {
                  name: String((author as Record<string, unknown>).name ?? 'Shared post'),
                  avatar: (author as Record<string, unknown>).avatar as string | undefined,
              }
            : undefined,
        body:
            (share.body as string) ||
            (share.content as string) ||
            (share.caption as string) ||
            undefined,
        attachments,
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
    if (origin === 'organization' && organization) {
        return {
            name: String(organization.name ?? 'Organization'),
            avatar: organization.logo as string | undefined,
        };
    }

    if (origin === 'group' && group) {
        return {
            name: String(group.name ?? 'Group'),
            avatar: group.logo as string | undefined,
        };
    }

    return {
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
            name: String(user.name ?? 'Member'),
            avatar: user.avatar as string | undefined,
        };
    }

    if (origin === 'organization' && user) {
        return {
            name: String(user.name ?? 'Officer'),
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
