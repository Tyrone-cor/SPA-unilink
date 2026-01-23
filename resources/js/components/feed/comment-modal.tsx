import { CommentData } from '@/components/feed/comment-item';
import { CommentSection } from '@/components/feed/comment-section';
import { ReactionButton } from '@/components/feed/reaction-button';
import {
    REACTION_META,
    ReactionIcon,
    ReactionType,
} from '@/components/feed/reactions';
import { NormalizedFeedItem } from '@/components/feed/types';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { MessageCircle, Share2, X } from 'lucide-react';
import { useCallback, useState } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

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
                            <img
                                src={post.primaryActor.avatar || DEFAULT_AVATAR}
                                alt={post.primaryActor.name}
                                className="h-10 w-10 rounded-full object-cover"
                            />
                            <div>
                                <p className="font-semibold text-darkest">
                                    {post.primaryActor.name}
                                </p>
                                {post.secondaryActor && (
                                    <p className="text-xs text-second-darkest">
                                        via {post.secondaryActor.name}
                                    </p>
                                )}
                                <p className="text-sm text-second-darkest">
                                    {post.publishedAtLabel}
                                </p>
                            </div>
                        </div>

                        {/* Post Title and Content */}
                        {post.title && (
                            <h4 className="mb-2 text-base font-semibold text-darkest sm:text-xl">
                                {post.title}
                            </h4>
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
