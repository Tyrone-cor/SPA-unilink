import React, { useState, useCallback } from 'react';
import { CommentSection } from '@/components/feed/comment-section';
import { CommentData } from '@/components/feed/comment-item';
import { REACTION_META, ReactionIcon, ReactionType } from '@/components/feed/reactions';
import { ReactionButton } from '@/components/feed/reaction-button';
import { NormalizedFeedItem } from '@/components/feed/types';
import { cn } from '@/lib/utils';
import { MessageCircle, Share2, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface CommentModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    post: NormalizedFeedItem;
    onReact?: (type: ReactionType) => void;
    onCommentsCountChange?: (nextCount: number) => void;
}

export function CommentModal({ open, onOpenChange, post, onReact, onCommentsCountChange }: CommentModalProps) {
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

    // Extract numeric ID from "post_15" or "share_5" format
    const numericPostId = post.id.replace(/^(post|share)_/, '');
    
    // Determine entity type from post.kind
    const entityType = post.kind === 'share' ? 'share' : 'post';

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
            <DialogContent className="max-w-2xl h-[92.5vh] sm:h-[90vh] p-0 flex flex-col gap-0">
                {/* Modal Header */}
                <DialogHeader className="flex-shrink-0 p-4 py-3 border-b">
                    <div className="flex items-center justify-between">
                        <DialogTitle className="text-md sm:text-lg text-darkest">
                            {postTitle}
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            View and add comments to this post
                        </DialogDescription>
                        <button
                            onClick={() => onOpenChange(false)}
                            className="text-second-darkest hover:text-third-darkest cursor-pointer transition-colors"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </DialogHeader>

                {/* Scrollable Content */}
                <div className="flex-1 min-h-0 overflow-y-auto">
                    {/* Post Content */}
                    <div className="p-4 pb-0">
                        {/* Post Header */}
                        <div className="flex items-center gap-3 mb-4">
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
                                <p className="text-sm text-second-darkest">{post.publishedAtLabel}</p>
                            </div>
                        </div>

                        {/* Post Title and Content */}
                        {post.title && (
                            <h4 className="text-base sm:text-xl font-semibold text-darkest mb-2">
                                {post.title}
                            </h4>
                        )}
                        {post.body && (
                            <div className="text-sm sm:text-base text-second-darkest mb-4 whitespace-pre-line">
                                {post.body}
                            </div>
                        )}

                        {/* Post Images */}
                        {post.imageAttachments.length > 0 && (
                            <div className="mb-4 -mx-4">
                                {post.imageAttachments.length === 1 ? (
                                    <img
                                        src={post.imageAttachments[0].url}
                                        alt="Post image"
                                        className="w-full max-h-96 object-cover cursor-pointer"
                                    />
                                ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                        {post.imageAttachments.slice(0, 4).map((image, index) => (
                                            <div key={image.id} className="relative">
                                                <img
                                                    src={image.url}
                                                    alt={`Post image ${index + 1}`}
                                                    className="w-full h-48 object-cover cursor-pointer"
                                                />
                                                {index === 3 && post.imageAttachments.length > 4 && (
                                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center cursor-pointer">
                                                        <span className="text-white text-xl font-bold">
                                                            +{post.imageAttachments.length - 4}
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
                    {(post.stats.reactions > 0 || post.stats.comments > 0 || post.stats.shares > 0) && (
                        <div className="px-4 py-3 border-b">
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
                                                        style={{ background: REACTION_META[type].gradient }}
                                                    >
                                                        <ReactionIcon type={type} className="!h-4 !w-4" />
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
                                <div className="flex items-center gap-4">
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
                    )}

                    {/* Action Buttons */}
                    <div className="px-4 py-2 border-b">
                        <div className="flex items-center justify-around">
                            <ReactionButton
                                currentReaction={post.currentUserReaction as ReactionType | null}
                                onReact={onReact}
                            />

                            <button
                                type="button"
                                className="flex items-center gap-2 text-second-darkest transition-colors py-2 px-4 rounded-lg hover:bg-secondary-hover"
                            >
                                <MessageCircle className="!h-5 !w-5" />
                                <span className="text-sm">Comment</span>
                            </button>

                            <button
                                type="button"
                                className="flex items-center gap-2 text-second-darkest transition-colors py-2 px-4 rounded-lg hover:bg-secondary-hover"
                            >
                                <Share2 className="!h-5 !w-5" />
                                <span className="text-sm">Share</span>
                            </button>
                        </div>
                    </div>

                    {/* Comments List Only */}
                    <CommentSection
                        key={`comments-${post.id}-${open}-${commentUpdateKey}`}
                        postId={numericPostId}
                        commentsCount={post.stats.comments}
                        listOnly={true}
                        entityType={entityType}
                        onCommentsCountChange={handleCommentsCountChange}
                    />
                </div>

                {/* Comment Form - Sticky at Bottom */}
                <CommentSection
                    postId={numericPostId}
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
