import { CommentData } from '@/components/feed/comment-item';
import { CommentSection } from '@/components/feed/comment-section';
import { ReactionButton } from '@/components/feed/reaction-button';
import {
    REACTION_META,
    ReactionIcon,
    ReactionType,
} from '@/components/feed/reactions';
import { ScholarshipSharePostCard } from '@/components/feed/scholarship-share-post-card';
import { SharedPostCard } from '@/components/feed/shared-post-card';
import { NormalizedFeedActor, NormalizedFeedItem } from '@/components/feed/types';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import {
    Calendar,
    DollarSign,
    ExternalLink,
    GraduationCap,
    MessageCircle,
    Share2,
    User,
    X,
} from 'lucide-react';
import { useCallback, useState } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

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
        if (actor.slug) {
            return `/organizations/${actor.slug}`;
        }
        if (actor.id) {
            return `/organizations/${actor.id}`;
        }
        return undefined;
    }

    if (origin === 'group') {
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

// Format amount for display
const formatAmount = (amount: number | null | undefined): string => {
    if (!amount) return 'Variable';
    return `₱${amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

// Format deadline for display
const formatDeadline = (dateString?: string): string => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const formattedDate = date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });

    if (diffDays < 0) {
        return `Expired ${formattedDate}`;
    } else if (diffDays === 0) {
        return 'Deadline Today!';
    } else if (diffDays <= 7) {
        return `${diffDays} day${diffDays > 1 ? 's' : ''} left`;
    }
    return formattedDate;
};

// Get deadline urgency class
const getDeadlineUrgency = (dateString?: string): string => {
    if (!dateString) return 'text-muted-foreground';
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return 'text-muted-foreground';
    } else if (diffDays <= 3) {
        return 'text-red-600 dark:text-red-400';
    } else if (diffDays <= 7) {
        return 'text-amber-600 dark:text-amber-400';
    }
    return 'text-emerald-600 dark:text-emerald-400';
};

interface CommentModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    post: NormalizedFeedItem;
    onReact?: (type: ReactionType) => void;
    onCommentsCountChange?: (nextCount: number) => void;
}

export function CommentModal({
    open,
    onOpenChange,
    post,
    onReact,
    onCommentsCountChange,
}: CommentModalProps) {
    const [commentUpdateKey, setCommentUpdateKey] = useState(0);

    // Callback to trigger a refresh of the comments list when a new comment is added
    const handleCommentAdded = useCallback((_comment: CommentData) => {
        setCommentUpdateKey((prev) => prev + 1);
    }, []);

    const handleCommentsCountChange = useCallback(
        (nextCount: number) => {
            onCommentsCountChange?.(nextCount);
        },
        [onCommentsCountChange],
    );

    // Determine entity type from post.kind
    const entityType: 'post' | 'share' | 'scholarship' =
        post.kind === 'share'
            ? 'share'
            : post.kind === 'scholarship'
              ? 'scholarship'
              : 'post';

    // Use UUID for posts, numeric ID for shares and scholarships
    const postIdentifier =
        entityType === 'post' && post.uuid
            ? post.uuid
            : post.id.replace(/^(post|share|scholarship)_/, '');

    const topReactions = Object.entries(post.reactionCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .filter(([, count]) => count > 0)
        .map(([type]) => type as ReactionType);

    const postTitle = post.secondaryActor
        ? `${post.primaryActor.name}'s post`
        : post.title
          ? post.title
          : `${post.primaryActor.name}'s post`;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex h-[92.5vh] max-w-2xl flex-col gap-0 p-0 sm:h-[90vh]">
                {/* Modal Header */}
                <DialogHeader className="flex-shrink-0 border-b p-4 py-3">
                    <div className="flex items-center justify-between">
                        <DialogTitle className="text-md text-darkest sm:text-lg">
                            {postTitle}
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            View and add comments to this post
                        </DialogDescription>
                        <button
                            onClick={() => onOpenChange(false)}
                            className="cursor-pointer text-second-darkest transition-colors hover:text-third-darkest"
                        >
                            <X className="h-6 w-6" />
                        </button>
                    </div>
                </DialogHeader>

                {/* Scrollable Content */}
                <div className="min-h-0 flex-1 overflow-y-auto">
                    {/* Post Content */}
                    <div className="p-4 pb-0">
                        {/* Post Header */}
                        <div className="mb-4 flex items-center gap-3">
                            {/* Profile Display */}
                            {post.origin === 'group' && post.secondaryActor ? (
                                // Group posts: Show group avatar with user overlay
                                <div className="relative">
                                    <img
                                        src={post.primaryActor.avatar || DEFAULT_AVATAR}
                                        alt={post.primaryActor.name}
                                        className="h-10 w-10 rounded-full object-cover"
                                    />
                                    <div className="absolute -bottom-1 -left-1 rounded-full bg-white ring-2 ring-white dark:bg-gray-800 dark:ring-gray-800">
                                        <img
                                            src={post.secondaryActor.avatar || DEFAULT_AVATAR}
                                            alt={post.secondaryActor.name}
                                            className="!h-6 !w-6 rounded-full object-cover"
                                        />
                                    </div>
                                </div>
                            ) : (
                                // Organization posts: Show organization profile only
                                // User posts: Show user profile
                                <img
                                    src={post.primaryActor.avatar || DEFAULT_AVATAR}
                                    alt={post.primaryActor.name}
                                    className="h-10 w-10 rounded-full object-cover"
                                />
                            )}
                            <div>
                                {(() => {
                                    const primaryActorUrl = getActorUrl(post.origin, post.primaryActor);
                                    return primaryActorUrl ? (
                                        <Link
                                            href={primaryActorUrl}
                                            className="font-semibold text-darkest transition-colors hover:text-primary hover:cursor-pointer"
                                        >
                                            {post.primaryActor.name}
                                        </Link>
                                    ) : (
                                        <p className="font-semibold text-darkest">
                                            {post.primaryActor.name}
                                        </p>
                                    );
                                })()}
                                {post.secondaryActor && post.origin !== 'organization' && (
                                    <p className="text-xs text-second-darkest">
                                        via{' '}
                                        {(() => {
                                            const secondaryActorUrl = getActorUrl(
                                                post.origin === 'group' ? 'user' : 'organization',
                                                post.secondaryActor
                                            );
                                            return secondaryActorUrl ? (
                                                <Link
                                                    href={secondaryActorUrl}
                                                    className="transition-colors hover:text-primary hover:cursor-pointer"
                                                >
                                                    {post.secondaryActor.name}
                                                </Link>
                                            ) : (
                                                post.secondaryActor.name
                                            );
                                        })()}
                                    </p>
                                )}
                                <p className="text-sm text-second-darkest">
                                    {post.publishedAtLabel}
                                </p>
                            </div>
                        </div>

                        {/* Scholarship Banner - Only for scholarship posts */}
                        {post.kind === 'scholarship' && post.scholarship && (
                            <div className="relative -mx-4 mb-4 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-4 py-2">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                                            <GraduationCap className="h-4 w-4 text-white" />
                                        </div>
                                        <span className="text-sm font-semibold text-white">
                                            Scholarship Opportunity
                                        </span>
                                    </div>
                                    {post.scholarship.deadline &&
                                    new Date(post.scholarship.deadline) <
                                        new Date() ? (
                                        <span className="rounded-full bg-red-500/80 px-2.5 py-0.5 text-xs font-medium text-white">
                                            Expired
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                                            Open
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Post Title and Content */}
                        {post.title && (
                            <h4 className="mb-2 text-base font-semibold text-darkest sm:text-xl">
                                {post.title}
                            </h4>
                        )}

                        {/* Scholarship Provider */}
                        {post.kind === 'scholarship' &&
                            post.scholarship?.provider && (
                                <p className="mb-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                                    by {post.scholarship.provider}
                                </p>
                            )}

                        {/* Scholarship Key Info - Amount and Deadline */}
                        {post.kind === 'scholarship' && post.scholarship && (
                            <div className="mb-4 grid grid-cols-2 gap-3">
                                {/* Amount */}
                                <div className="rounded-lg bg-emerald-100/50 p-3 dark:bg-emerald-900/30">
                                    <div className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                                        <DollarSign className="h-3.5 w-3.5" />
                                        Amount
                                    </div>
                                    <div className="mt-1 text-base font-bold text-emerald-800 dark:text-emerald-200">
                                        {formatAmount(post.scholarship.amount)}
                                    </div>
                                </div>

                                {/* Deadline */}
                                <div
                                    className={cn(
                                        'rounded-lg p-3',
                                        post.scholarship.deadline &&
                                            new Date(
                                                post.scholarship.deadline,
                                            ) < new Date()
                                            ? 'bg-gray-100/50 dark:bg-gray-900/30'
                                            : 'bg-amber-100/50 dark:bg-amber-900/30',
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'flex items-center gap-1 text-xs font-medium',
                                            post.scholarship.deadline &&
                                                new Date(
                                                    post.scholarship.deadline,
                                                ) < new Date()
                                                ? 'text-gray-600 dark:text-gray-400'
                                                : 'text-amber-700 dark:text-amber-300',
                                        )}
                                    >
                                        <Calendar className="h-3.5 w-3.5" />
                                        Deadline
                                    </div>
                                    <div
                                        className={cn(
                                            'mt-1 text-base font-bold',
                                            getDeadlineUrgency(
                                                post.scholarship.deadline,
                                            ),
                                        )}
                                    >
                                        {formatDeadline(
                                            post.scholarship.deadline,
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {post.body && (
                            <div className="mb-4 text-sm whitespace-pre-line text-second-darkest sm:text-base">
                                {post.body}
                            </div>
                        )}

                        {/* Post Images */}
                        {post.imageAttachments.length > 0 && (
                            <div className="-mx-4 mb-4">
                                {post.imageAttachments.length === 1 ? (
                                    <img
                                        src={post.imageAttachments[0].url}
                                        alt="Post image"
                                        className="max-h-96 w-full cursor-pointer object-cover"
                                    />
                                ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                        {post.imageAttachments
                                            .slice(0, 4)
                                            .map((image, index) => (
                                                <div
                                                    key={image.id}
                                                    className="relative"
                                                >
                                                    <img
                                                        src={image.url}
                                                        alt={`Post image ${index + 1}`}
                                                        className="h-48 w-full cursor-pointer object-cover"
                                                    />
                                                    {index === 3 &&
                                                        post.imageAttachments
                                                            .length > 4 && (
                                                            <div className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/50">
                                                                <span className="text-xl font-bold text-white">
                                                                    +
                                                                    {post
                                                                        .imageAttachments
                                                                        .length -
                                                                        4}
                                                                </span>
                                                            </div>
                                                        )}
                                                </div>
                                            ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Scholarship Action Buttons */}
                        {post.kind === 'scholarship' && post.scholarship && (
                            <div className="mb-4 flex flex-wrap gap-2">
                                <Button
                                    asChild
                                    size="sm"
                                    className="bg-primary text-white hover:bg-primary-dark"
                                >
                                    <Link
                                        href={`/scholarships/${post.scholarship.slug}`}
                                    >
                                        <User className="mr-1.5 h-4 w-4" />
                                        View Details
                                    </Link>
                                </Button>
                                {post.scholarship.applicationUrl &&
                                    !(
                                        post.scholarship.deadline &&
                                        new Date(post.scholarship.deadline) <
                                            new Date()
                                    ) && (
                                        <Button asChild variant="outline" size="sm">
                                            <a
                                                href={
                                                    post.scholarship
                                                        .applicationUrl
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                <ExternalLink className="mr-1.5 h-4 w-4" />
                                                Apply Now
                                            </a>
                                        </Button>
                                    )}
                            </div>
                        )}

                        {/* Shared Post Card - For share posts that reference a regular post */}
                        {post.kind === 'share' &&
                            post.share &&
                            !post.share.isScholarship && (
                                <div className="mb-4">
                                    <SharedPostCard
                                        cardId={`modal-share-${post.id}`}
                                        author={post.share.author}
                                        secondaryAuthor={post.share.secondaryAuthor}
                                        origin={post.share.origin}
                                        title={post.share.title}
                                        body={post.share.body}
                                        attachments={post.share.attachments}
                                        publishedAt={post.share.publishedAt}
                                        postUrl={
                                            post.share.uuid
                                                ? `/posts/${post.share.uuid}`
                                                : undefined
                                        }
                                        isDeleted={post.share.isDeleted}
                                    />
                                </div>
                            )}

                        {/* Scholarship Share Card - For share posts that reference a scholarship */}
                        {post.kind === 'share' &&
                            post.share &&
                            post.share.isScholarship &&
                            post.share.scholarship && (
                                <div className="mb-4">
                                    <ScholarshipSharePostCard
                                        cardId={`modal-scholarship-share-${post.id}`}
                                        author={post.share.author}
                                        secondaryAuthor={post.share.secondaryAuthor}
                                        origin={post.share.origin}
                                        title={post.share.title}
                                        body={post.share.body}
                                        attachments={post.share.attachments}
                                        publishedAt={post.share.publishedAt}
                                        postUrl={`/scholarships/${post.share.scholarship.slug}`}
                                        isDeleted={post.share.isDeleted}
                                        scholarship={post.share.scholarship}
                                    />
                                </div>
                            )}
                    </div>

                    {/* Summary Bar */}
                    {(post.stats.reactions > 0 ||
                        post.stats.comments > 0 ||
                        post.stats.shares > 0) && (
                        <div className="border-b px-4 py-3">
                            <div className="flex items-center justify-between text-sm text-third-darkest">
                                {/* Left: Reactions */}
                                <div className="flex items-center gap-2">
                                    {post.stats.reactions > 0 && (
                                        <div className="flex items-center gap-1">
                                            <div className="flex -space-x-1">
                                                {topReactions.map((type) => (
                                                    <div
                                                        key={type}
                                                        className="flex !h-5 !w-5 items-center justify-center rounded-full ring-2 ring-white dark:ring-gray-800"
                                                        style={{
                                                            background:
                                                                REACTION_META[
                                                                    type
                                                                ].gradient,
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
                                <div className="flex items-center gap-4">
                                    {post.stats.comments > 0 && (
                                        <span className="cursor-pointer hover:underline">
                                            {post.stats.comments} comment
                                            {post.stats.comments !== 1
                                                ? 's'
                                                : ''}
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
                    )}

                    {/* Action Buttons */}
                    <div className="border-b px-4 py-2">
                        <div className="flex items-center justify-around">
                            <ReactionButton
                                currentReaction={
                                    post.currentUserReaction as ReactionType | null
                                }
                                onReact={onReact}
                            />

                            <button
                                type="button"
                                className="flex items-center gap-2 rounded-lg px-4 py-2 text-second-darkest transition-colors hover:bg-secondary-hover"
                            >
                                <MessageCircle className="!h-5 !w-5" />
                                <span className="text-sm">Comment</span>
                            </button>

                            <button
                                type="button"
                                className="flex items-center gap-2 rounded-lg px-4 py-2 text-second-darkest transition-colors hover:bg-secondary-hover"
                            >
                                <Share2 className="!h-5 !w-5" />
                                <span className="text-sm">Share</span>
                            </button>
                        </div>
                    </div>

                    {/* Comments List Only */}
                    <CommentSection
                        key={`comments-${post.id}-${open}-${commentUpdateKey}`}
                        postId={postIdentifier}
                        commentsCount={post.stats.comments}
                        listOnly={true}
                        entityType={entityType}
                        onCommentsCountChange={handleCommentsCountChange}
                    />
                </div>

                {/* Comment Form - Sticky at Bottom */}
                <CommentSection
                    postId={postIdentifier}
                    commentsCount={post.stats.comments}
                    formOnly={true}
                    onCommentAdded={handleCommentAdded}
                    onCommentsCountChange={handleCommentsCountChange}
                    entityType={entityType}
                />
            </DialogContent>
        </Dialog>
    );
}
