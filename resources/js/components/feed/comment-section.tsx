import { toggle as toggleReaction } from '@/actions/App/Http/Controllers/ReactionController';
import { CommentData, CommentItem } from '@/components/feed/comment-item';
import { ReactionType } from '@/components/feed/reactions';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { getFetchHeaders } from '@/lib/utils';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import EmojiPicker, {
    EmojiClickData,
    EmojiStyle,
    Theme,
} from 'emoji-picker-react';
import { Send, Smile } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

const normalizeReactionCounts = (
    counts?: Partial<Record<ReactionType, number>>,
): Record<ReactionType, number> => {
    const base: Record<ReactionType, number> = {
        like: 0,
        love: 0,
        haha: 0,
        wow: 0,
        sad: 0,
        angry: 0,
    };

    return {
        ...base,
        ...(counts ?? {}),
    };
};

const updateCommentTree = (
    commentsList: CommentData[],
    commentId: number,
    updater: (comment: CommentData) => CommentData,
): CommentData[] => {
    return commentsList.map((comment) => {
        if (comment.id === commentId) {
            return updater(comment);
        }

        if (comment.replies && comment.replies.length > 0) {
            return {
                ...comment,
                replies: updateCommentTree(comment.replies, commentId, updater),
            };
        }

        return comment;
    });
};

const addReplyToTree = (
    commentsList: CommentData[],
    parentId: number,
    reply: CommentData,
): CommentData[] => {
    return commentsList.map((comment) => {
        if (comment.id === parentId) {
            return {
                ...comment,
                replies: [...(comment.replies ?? []), reply],
            };
        }

        if (comment.replies && comment.replies.length > 0) {
            return {
                ...comment,
                replies: addReplyToTree(comment.replies, parentId, reply),
            };
        }

        return comment;
    });
};

const normalizeCommentTree = (comment: CommentData): CommentData => {
    const normalizedCounts = normalizeReactionCounts(comment.reaction_counts);

    return {
        ...comment,
        reaction_counts: normalizedCounts,
        likes_count: normalizedCounts.like ?? comment.likes_count,
        replies: comment.replies?.map(normalizeCommentTree),
    };
};

const countCommentsDeep = (commentsList: CommentData[]): number => {
    return commentsList.reduce((total, comment) => {
        const repliesCount = comment.replies
            ? countCommentsDeep(comment.replies)
            : 0;

        return total + 1 + repliesCount;
    }, 0);
};

interface CommentSectionProps {
    postId: string | number;
    initialComments?: CommentData[];
    commentsCount?: number;
    listOnly?: boolean;
    formOnly?: boolean;
    onCommentAdded?: (comment: CommentData) => void;
    onCommentsCountChange?: (nextCount: number) => void;
    entityType?: 'post' | 'share' | 'scholarship'; // Determines which API to use
}

export function CommentSection({
    postId,
    initialComments = [],
    commentsCount = 0,
    listOnly = false,
    formOnly = false,
    onCommentAdded,
    onCommentsCountChange,
    entityType = 'post',
}: CommentSectionProps) {
    const {
        props: { auth },
    } = usePage<SharedData>();

    const [comments, setComments] = useState<CommentData[]>(initialComments);
    const [newComment, setNewComment] = useState('');
    const [replyingTo, setReplyingTo] = useState<number | null>(null);
    const [replyContent, setReplyContent] = useState('');
    const [editingComment, setEditingComment] = useState<CommentData | null>(
        null,
    );
    const [editContent, setEditContent] = useState('');
    const [sortBy, setSortBy] = useState<'most_relevant' | 'newest' | 'oldest'>(
        'most_relevant',
    );
    const [isLoading, setIsLoading] = useState(false);
    const [totalComments, setTotalComments] = useState(commentsCount);

    // Input refs for auto-focus and emoji insertion
    const newCommentRef = useRef<HTMLTextAreaElement | null>(null);
    const replyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
    const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);

    // Emoji picker open states
    const [emojiOpenNew, setEmojiOpenNew] = useState(false);
    const [emojiOpenReply, setEmojiOpenReply] = useState(false);

    const getEmojiPickerTheme = (): Theme => {
        const prefersDark =
            typeof window !== 'undefined' &&
            window.matchMedia &&
            window.matchMedia('(prefers-color-scheme: dark)').matches;
        const hasDarkClass =
            typeof document !== 'undefined' &&
            document.documentElement.classList.contains('dark');
        return (prefersDark || hasDarkClass ? 'dark' : 'light') as Theme;
    };

    const avatarUrl = auth.user.avatar;
    const initials = auth.user.name
        ? auth.user.name
              .split(' ')
              .map((n) => n.charAt(0))
              .slice(0, 2)
              .join('')
              .toUpperCase()
        : '';

    useEffect(() => {
        setTotalComments(commentsCount);
    }, [commentsCount]);

    useEffect(() => {
        loadComments();
    }, [sortBy, postId, entityType]);

    // Auto-focus: when starting a reply, focus the reply textarea
    useEffect(() => {
        if (replyingTo && replyTextareaRef.current) {
            replyTextareaRef.current.focus();
        }
    }, [replyingTo]);

    // Auto-focus: when starting an edit, focus the edit textarea
    useEffect(() => {
        if (editingComment && editTextareaRef.current) {
            editTextareaRef.current.focus();
        }
    }, [editingComment]);

    const loadComments = async () => {
        setIsLoading(true);
        try {
            // Use different endpoint based on entity type
            let endpoint: string;
            if (entityType === 'share') {
                endpoint = `/shares/${postId}/comments?sort=${sortBy}`;
            } else if (entityType === 'scholarship') {
                endpoint = `/scholarships/${postId}/comments?sort=${sortBy}`;
            } else {
                endpoint = `/posts/${postId}/comments?sort=${sortBy}`;
            }

            const response = await fetch(endpoint, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                },
                credentials: 'include',
            });
            const data = await response.json();
            if (data.success) {
                const normalizedComments = (data.comments ?? []).map(
                    normalizeCommentTree,
                );
                const nextCount = Number(
                    data.total ??
                        countCommentsDeep(normalizedComments) ??
                        commentsCount ??
                        0,
                );

                setComments(normalizedComments);
                setTotalComments(nextCount);
                onCommentsCountChange?.(nextCount);
            }
        } catch (error) {
            console.error('Failed to load comments:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddComment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        try {
            // Use different endpoint based on entity type
            let endpoint: string;
            if (entityType === 'share') {
                endpoint = `/shares/${postId}/comments`;
            } else if (entityType === 'scholarship') {
                endpoint = `/scholarships/${postId}/comments`;
            } else {
                endpoint = `/posts/${postId}/comments`;
            }

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: getFetchHeaders(),
                credentials: 'include',
                body: JSON.stringify({
                    content: newComment,
                }),
            });

            const data = await response.json();
            if (data.success) {
                const updatedTotal = totalComments + 1;
                setComments((prev) => [
                    normalizeCommentTree(data.comment),
                    ...prev,
                ]);
                setNewComment('');
                setTotalComments(updatedTotal);
                onCommentsCountChange?.(updatedTotal);
                // Notify parent component that a comment was added
                if (onCommentAdded) {
                    onCommentAdded(data.comment);
                }
            }
        } catch (error) {
            console.error('Failed to add comment:', error);
        }
    };

    const handleReply = async (parentId: number) => {
        if (!replyContent.trim()) return;

        try {
            // Use different endpoint based on entity type
            let endpoint: string;
            if (entityType === 'share') {
                endpoint = `/shares/${postId}/comments`;
            } else if (entityType === 'scholarship') {
                endpoint = `/scholarships/${postId}/comments`;
            } else {
                endpoint = `/posts/${postId}/comments`;
            }

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: getFetchHeaders(),
                credentials: 'include',
                body: JSON.stringify({
                    content: replyContent,
                    parent_id: parentId,
                }),
            });

            const data = await response.json();
            if (data.success) {
                const normalizedReply = normalizeCommentTree(data.comment);

                // Add reply to the parent comment anywhere in the tree
                setComments((prev) =>
                    addReplyToTree(prev, parentId, normalizedReply),
                );
                const updatedTotal = totalComments + 1;
                setReplyContent('');
                setReplyingTo(null);
                setTotalComments(updatedTotal);
                onCommentsCountChange?.(updatedTotal);
            }
        } catch (error) {
            console.error('Failed to add reply:', error);
        }
    };

    const handleEditComment = async () => {
        if (!editingComment || !editContent.trim()) return;

        try {
            const response = await fetch(`/comments/${editingComment.id}`, {
                method: 'PUT',
                headers: getFetchHeaders(),
                credentials: 'include',
                body: JSON.stringify({
                    content: editContent,
                }),
            });

            const data = await response.json();
            if (data.success) {
                setComments((prev) =>
                    updateCommentTree(prev, editingComment.id, (comment) => ({
                        ...comment,
                        content: editContent,
                        updated_at: new Date().toISOString(),
                    })),
                );
                setEditingComment(null);
                setEditContent('');
            }
        } catch (error) {
            console.error('Failed to edit comment:', error);
        }
    };

    const handleDeleteComment = async (commentId: number) => {
        if (!confirm('Are you sure you want to delete this comment?')) return;

        try {
            const response = await fetch(`/comments/${commentId}`, {
                method: 'DELETE',
                headers: getFetchHeaders(false),
                credentials: 'include',
            });

            const data = await response.json();
            if (data.success) {
                // Remove comment from the list
                const removeComment = (
                    commentsList: CommentData[],
                ): CommentData[] => {
                    return commentsList
                        .filter((comment) => comment.id !== commentId)
                        .map((comment) => ({
                            ...comment,
                            replies: comment.replies
                                ? removeComment(comment.replies)
                                : [],
                        }));
                };

                const updatedComments = removeComment(comments);
                const updatedTotal = Math.max(0, totalComments - 1);
                setComments(updatedComments);
                setTotalComments(updatedTotal);
                onCommentsCountChange?.(updatedTotal);
            }
        } catch (error) {
            console.error('Failed to delete comment:', error);
        }
    };

    const handleReact = async (commentId: number, type: ReactionType) => {
        // Optimistic update
        setComments((prev) =>
            updateCommentTree(prev, commentId, (comment) => {
                const currentReaction = comment.user_reaction?.type ?? null;
                const counts = normalizeReactionCounts(comment.reaction_counts);
                let reactionsCount = comment.reactions_count ?? 0;

                if (currentReaction === type) {
                    counts[type] = Math.max(0, counts[type] - 1);
                    reactionsCount = Math.max(0, reactionsCount - 1);

                    return {
                        ...comment,
                        user_reaction: null,
                        reaction_counts: counts,
                        likes_count: counts.like ?? 0,
                        reactions_count: reactionsCount,
                    };
                }

                if (currentReaction) {
                    counts[currentReaction] = Math.max(
                        0,
                        counts[currentReaction] - 1,
                    );
                } else {
                    reactionsCount += 1;
                }

                counts[type] = (counts[type] ?? 0) + 1;

                return {
                    ...comment,
                    user_reaction: { type },
                    reaction_counts: counts,
                    likes_count: counts.like ?? 0,
                    reactions_count: reactionsCount,
                };
            }),
        );

        try {
            const response = await fetch(toggleReaction.url(), {
                method: 'POST',
                headers: getFetchHeaders(),
                credentials: 'include',
                body: JSON.stringify({
                    reactable_id: commentId,
                    reactable_type: 'comment',
                    type,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to toggle reaction');
            }

            const result = await response.json();
            const normalizedCounts = normalizeReactionCounts(
                result.counts as Partial<Record<ReactionType, number>>,
            );
            const reactionsCount = Object.values(normalizedCounts).reduce(
                (total, count) => total + count,
                0,
            );

            setComments((prev) =>
                updateCommentTree(prev, commentId, (comment) => ({
                    ...comment,
                    user_reaction: result.current_reaction
                        ? { type: result.current_reaction as ReactionType }
                        : null,
                    reaction_counts: normalizedCounts,
                    likes_count: normalizedCounts.like ?? 0,
                    reactions_count: reactionsCount,
                })),
            );
        } catch (error) {
            console.error('Failed to react to comment:', error);
        }
    };

    const startEdit = (comment: CommentData) => {
        setEditingComment(comment);
        setEditContent(comment.content);
    };

    const handleReplyTarget = (commentId: number) => {
        setReplyingTo(commentId);
        setReplyContent('');
    };

    const renderReplyForm = (comment: CommentData, depth: number) => (
        <div className="mr-4 mb-3" style={{ marginLeft: (depth + 1) * 16 }}>
            <div className="flex gap-1">
                <div className="flex-shrink-0">
                    <img
                        src={avatarUrl || DEFAULT_AVATAR}
                        alt={auth.user.name}
                        className="!h-8 !w-8 rounded-full object-cover ring-1 ring-gray-300 dark:ring-gray-600"
                    />
                </div>
                <div className="flex-1">
                    <div className="relative">
                        <textarea
                            ref={replyTextareaRef}
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    if (replyContent.trim()) {
                                        handleReply(comment.id);
                                    }
                                }
                            }}
                            placeholder="Write a reply..."
                            className="w-full min-w-[300px] resize-none rounded-lg border bg-secondary px-3 py-2 pr-10 text-sm text-darkest focus:ring-primary"
                            rows={2}
                        />
                        {/* Reply Emoji Picker (inside input) */}
                        <Popover
                            open={emojiOpenReply}
                            onOpenChange={setEmojiOpenReply}
                        >
                            <PopoverTrigger asChild>
                                <button
                                    type="button"
                                    className="absolute top-2 right-2 cursor-pointer rounded-full bg-transparent p-1.5 text-second-darkest hover:bg-secondary-hover hover:text-darkest"
                                    aria-label="Add emoji"
                                >
                                    <Smile className="h-4 w-4" />
                                </button>
                            </PopoverTrigger>
                            <PopoverContent
                                side="top"
                                align="end"
                                className="w-auto border-0 p-0 [&_.epr-body]:touch-pan-y"
                                onInteractOutside={(e) => {
                                    // Prevent closing when clicking on textarea
                                    if (
                                        replyTextareaRef.current?.contains(
                                            e.target as Node,
                                        )
                                    ) {
                                        e.preventDefault();
                                    }
                                }}
                            >
                                <EmojiPicker
                                    onEmojiClick={(
                                        emojiData: EmojiClickData,
                                    ) => {
                                        const el = replyTextareaRef.current;
                                        if (!el) return;
                                        const start =
                                            el.selectionStart ??
                                            replyContent.length;
                                        const end = el.selectionEnd ?? start;
                                        const emoji = emojiData.emoji;
                                        const currentValue = replyContent ?? '';
                                        const newValue =
                                            currentValue.substring(0, start) +
                                            emoji +
                                            currentValue.substring(end);
                                        setReplyContent(newValue);
                                        // Move cursor after emoji without closing picker
                                        requestAnimationFrame(() => {
                                            const newPos = start + emoji.length;
                                            el.setSelectionRange(
                                                newPos,
                                                newPos,
                                            );
                                        });
                                    }}
                                    theme={getEmojiPickerTheme()}
                                    emojiStyle={EmojiStyle.APPLE}
                                    height={400}
                                    width={350}
                                    searchPlaceHolder="Search emoji..."
                                    previewConfig={{ showPreview: false }}
                                    lazyLoadEmojis={true}
                                />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <div className="mt-2 flex justify-end gap-2">
                        <button
                            onClick={() => {
                                setReplyingTo(null);
                                setReplyContent('');
                            }}
                            className="cursor-pointer rounded-md px-3 py-1.5 text-sm text-second-darkest hover:bg-secondary-hover hover:text-darkest"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={() => handleReply(comment.id)}
                            className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-secondary-hover"
                        >
                            Reply
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderEditForm = (comment: CommentData, depth: number) => (
        <div className="mr-4 mb-3" style={{ marginLeft: (depth + 1) * 16 }}>
            <textarea
                ref={editTextareaRef}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        if (editContent.trim()) {
                            handleEditComment();
                        }
                    }
                }}
                className="w-full resize-none rounded-lg border bg-secondary px-3 py-2 text-sm text-darkest focus:border-primary focus:ring-2 focus:ring-primary-lightest"
                rows={2}
            />
            <div className="mt-2 flex justify-end gap-2">
                <button
                    onClick={() => {
                        setEditingComment(null);
                        setEditContent('');
                    }}
                    className="cursor-pointer rounded-md px-3 py-1.5 text-sm text-second-darkest hover:bg-secondary-hover hover:text-darkest"
                >
                    Cancel
                </button>
                <button
                    onClick={handleEditComment}
                    className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-secondary-hover"
                >
                    Save
                </button>
            </div>
        </div>
    );

    // If formOnly mode, render only the sticky form
    if (formOnly) {
        return (
            <div className="theme-transition flex-shrink-0 border-t p-4">
                <form
                    onSubmit={handleAddComment}
                    className="flex items-center gap-3"
                >
                    <div className="flex-shrink-0">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={auth.user.name}
                                className="!h-8 !w-8 rounded-full ring-1 ring-gray-300 dark:ring-gray-600"
                            />
                        ) : (
                            <div className="flex !h-8 !w-8 items-center justify-center rounded-full bg-primary-lightest text-xs font-semibold text-primary">
                                {initials}
                            </div>
                        )}
                    </div>
                    <div className="flex w-full items-center gap-2">
                        <div className="relative flex-1">
                            <textarea
                                ref={newCommentRef}
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        if (newComment.trim()) {
                                            handleAddComment(e as any);
                                        }
                                    }
                                }}
                                placeholder="Write a comment..."
                                className="placeholder-text-third-darkest w-full resize-none rounded-full border bg-secondary px-4 py-3 pr-12 text-sm text-darkest shadow-sm transition-all duration-300 focus:rounded-2xl focus:border-primary focus:ring-2 focus:ring-primary-lightest focus:outline-none"
                                rows={1}
                                onFocus={(e) => {
                                    e.target.style.minHeight = '100px';
                                }}
                                onBlur={(e) => {
                                    if (!newComment) {
                                        e.target.style.minHeight = '40px';
                                    }
                                }}
                            />
                            {newComment.trim() && (
                                <button
                                    type="submit"
                                    className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full bg-primary p-2 text-white shadow-sm transition-all duration-200 hover:scale-105 hover:bg-secondary-hover focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:outline-none"
                                >
                                    <Send className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                        <Popover
                            open={emojiOpenNew}
                            onOpenChange={setEmojiOpenNew}
                        >
                            <PopoverTrigger asChild>
                                <button
                                    type="button"
                                    className="cursor-pointer rounded-full bg-secondary p-2 text-second-darkest hover:bg-secondary-hover hover:text-darkest"
                                    aria-label="Add emoji"
                                >
                                    <Smile className="h-4 w-4" />
                                </button>
                            </PopoverTrigger>
                            <PopoverContent
                                side="top"
                                align="end"
                                className="w-auto border-0 p-0 [&_.epr-body]:touch-pan-y"
                                onInteractOutside={(e) => {
                                    // Prevent closing when clicking on textarea
                                    if (
                                        newCommentRef.current?.contains(
                                            e.target as Node,
                                        )
                                    ) {
                                        e.preventDefault();
                                    }
                                }}
                            >
                                <EmojiPicker
                                    onEmojiClick={(
                                        emojiData: EmojiClickData,
                                    ) => {
                                        const el = newCommentRef.current;
                                        if (!el) return;
                                        const start =
                                            el.selectionStart ??
                                            newComment.length;
                                        const end = el.selectionEnd ?? start;
                                        const emoji = emojiData.emoji;
                                        const currentValue = newComment ?? '';
                                        const newValue =
                                            currentValue.substring(0, start) +
                                            emoji +
                                            currentValue.substring(end);
                                        setNewComment(newValue);
                                        requestAnimationFrame(() => {
                                            const newPos = start + emoji.length;
                                            el.setSelectionRange(
                                                newPos,
                                                newPos,
                                            );
                                        });
                                    }}
                                    theme={getEmojiPickerTheme()}
                                    emojiStyle={EmojiStyle.APPLE}
                                    height={400}
                                    width={350}
                                    searchPlaceHolder="Search emoji..."
                                    previewConfig={{ showPreview: false }}
                                    lazyLoadEmojis={true}
                                />
                            </PopoverContent>
                        </Popover>
                    </div>
                </form>
            </div>
        );
    }

    return (
        <>
            {/* Sort dropdown */}
            <div className="px-4 py-2">
                <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="cursor-pointer border-none bg-transparent text-sm text-darkest focus:ring-0"
                >
                    <option value="most_relevant">Most relevant</option>
                    <option value="newest">Newest</option>
                    <option value="oldest">Oldest</option>
                </select>
            </div>

            {/* Comments list */}
            <div className="overflow-x-auto overflow-y-auto">
                {isLoading ? (
                    <div className="flex items-center justify-center py-8">
                        <div className="!h-8 !w-8 animate-spin rounded-full border-b-2 border-primary"></div>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="px-4 py-12 text-center">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
                            <svg
                                className="h-8 w-8 text-third-darkest"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                                />
                            </svg>
                        </div>
                        <h3 className="mb-2 text-lg font-medium text-second-darkest">
                            No comments yet
                        </h3>
                        <p className="text-second-darkest">
                            Be the first to share what you think!
                        </p>
                    </div>
                ) : (
                    comments.map((comment) => (
                        <CommentItem
                            key={comment.id}
                            comment={comment}
                            postId={postId}
                            onReply={handleReplyTarget}
                            onEdit={startEdit}
                            onDelete={handleDeleteComment}
                            onReact={handleReact}
                            currentUserId={auth.user.id}
                            depth={0}
                            replyingToId={replyingTo}
                            editingCommentId={editingComment?.id ?? null}
                            renderReplyForm={renderReplyForm}
                            renderEditForm={renderEditForm}
                        />
                    ))
                )}
            </div>

            {/* Add comment form */}
            {!listOnly && (
                <div className="theme-transition border-t bg-card p-4">
                    <form
                        onSubmit={handleAddComment}
                        className="flex items-center gap-3"
                    >
                        <div className="flex-shrink-0">
                            <img
                                src={avatarUrl || DEFAULT_AVATAR}
                                alt={auth.user.name}
                                className="!h-8 !w-8 rounded-full object-cover ring-1 ring-gray-300 dark:ring-gray-600"
                            />
                        </div>
                        <div className="flex w-full items-center gap-2">
                            <div className="relative flex-1">
                                <textarea
                                    ref={newCommentRef}
                                    value={newComment}
                                    onChange={(e) =>
                                        setNewComment(e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            if (newComment.trim()) {
                                                handleAddComment(e as any);
                                            }
                                        }
                                    }}
                                    placeholder="Write a comment..."
                                    className="placeholder-text-third-darkest w-full resize-none rounded-full border bg-secondary px-4 py-3 pr-12 text-sm text-darkest shadow-sm transition-all duration-300 focus:rounded-2xl focus:border-primary focus:ring-2 focus:ring-primary-lightest focus:outline-none"
                                    rows={1}
                                    onFocus={(e) => {
                                        e.target.style.minHeight = '100px';
                                    }}
                                    onBlur={(e) => {
                                        if (!newComment) {
                                            e.target.style.minHeight = '40px';
                                        }
                                    }}
                                />
                                {newComment.trim() && (
                                    <button
                                        type="submit"
                                        className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full bg-primary p-2 text-white shadow-sm transition-all duration-200 hover:scale-105 hover:bg-secondary-hover focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:outline-none"
                                    >
                                        <Send className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                            <Popover
                                open={emojiOpenNew}
                                onOpenChange={setEmojiOpenNew}
                            >
                                <PopoverTrigger asChild>
                                    <button
                                        type="button"
                                        className="cursor-pointer rounded-full bg-secondary p-2 text-second-darkest hover:bg-secondary-hover hover:text-darkest"
                                        aria-label="Add emoji"
                                    >
                                        <Smile className="h-4 w-4" />
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent
                                    side="top"
                                    align="end"
                                    className="w-auto border-0 p-0 [&_.epr-body]:touch-pan-y"
                                    onInteractOutside={(e) => {
                                        // Prevent closing when clicking on textarea
                                        if (
                                            newCommentRef.current?.contains(
                                                e.target as Node,
                                            )
                                        ) {
                                            e.preventDefault();
                                        }
                                    }}
                                >
                                    <EmojiPicker
                                        onEmojiClick={(
                                            emojiData: EmojiClickData,
                                        ) => {
                                            const el = newCommentRef.current;
                                            if (!el) return;
                                            const start =
                                                el.selectionStart ??
                                                newComment.length;
                                            const end =
                                                el.selectionEnd ?? start;
                                            const emoji = emojiData.emoji;
                                            const currentValue =
                                                newComment ?? '';
                                            const newValue =
                                                currentValue.substring(
                                                    0,
                                                    start,
                                                ) +
                                                emoji +
                                                currentValue.substring(end);
                                            setNewComment(newValue);
                                            requestAnimationFrame(() => {
                                                const newPos =
                                                    start + emoji.length;
                                                el.setSelectionRange(
                                                    newPos,
                                                    newPos,
                                                );
                                            });
                                        }}
                                        theme={getEmojiPickerTheme()}
                                        emojiStyle={EmojiStyle.APPLE}
                                        height={400}
                                        width={350}
                                        searchPlaceHolder="Search emoji..."
                                        previewConfig={{ showPreview: false }}
                                        lazyLoadEmojis={true}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
