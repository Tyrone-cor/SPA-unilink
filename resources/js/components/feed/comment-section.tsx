import React, { useState, useEffect } from 'react';
import { CommentData, CommentItem } from '@/components/feed/comment-item';
import { ReactionType } from '@/components/feed/reactions';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Send } from 'lucide-react';

interface CommentSectionProps {
    postId: string | number;
    initialComments?: CommentData[];
    commentsCount?: number;
    listOnly?: boolean;
    formOnly?: boolean;
}

export function CommentSection({ postId, initialComments = [], commentsCount = 0, listOnly = false, formOnly = false }: CommentSectionProps) {
    const {
        props: { auth },
    } = usePage<SharedData>();
    const getInitials = useInitials();

    const [comments, setComments] = useState<CommentData[]>(initialComments);
    const [newComment, setNewComment] = useState('');
    const [replyingTo, setReplyingTo] = useState<number | null>(null);
    const [replyContent, setReplyContent] = useState('');
    const [editingComment, setEditingComment] = useState<CommentData | null>(null);
    const [editContent, setEditContent] = useState('');
    const [sortBy, setSortBy] = useState<'most_relevant' | 'newest' | 'oldest'>('most_relevant');
    const [isLoading, setIsLoading] = useState(false);
    const [totalComments, setTotalComments] = useState(commentsCount);

    const avatarUrl = auth.user.avatar;
    const initials = getInitials(auth.user.name);

    useEffect(() => {
        loadComments();
    }, [sortBy, postId]);

    const loadComments = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`/posts/${postId}/comments?sort=${sortBy}`, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            const data = await response.json();
            if (data.success) {
                setComments(data.comments);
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
            const response = await fetch(`/posts/${postId}/comments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    content: newComment,
                }),
            });

            const data = await response.json();
            if (data.success) {
                setComments([data.comment, ...comments]);
                setNewComment('');
                setTotalComments((prev) => prev + 1);
            }
        } catch (error) {
            console.error('Failed to add comment:', error);
        }
    };

    const handleReply = async (parentId: number) => {
        if (!replyContent.trim()) return;

        try {
            const response = await fetch(`/posts/${postId}/comments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    content: replyContent,
                    parent_id: parentId,
                }),
            });

            const data = await response.json();
            if (data.success) {
                // Add reply to the parent comment
                setComments((prev) =>
                    prev.map((comment) =>
                        comment.id === parentId
                            ? {
                                  ...comment,
                                  replies: [...(comment.replies || []), data.comment],
                              }
                            : comment
                    )
                );
                setReplyContent('');
                setReplyingTo(null);
                setTotalComments((prev) => prev + 1);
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
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    content: editContent,
                }),
            });

            const data = await response.json();
            if (data.success) {
                // Update comment in the list
                const updateComment = (commentsList: CommentData[]): CommentData[] => {
                    return commentsList.map((comment) => {
                        if (comment.id === editingComment.id) {
                            return { ...comment, content: editContent, updated_at: new Date().toISOString() };
                        }
                        if (comment.replies) {
                            return { ...comment, replies: updateComment(comment.replies) };
                        }
                        return comment;
                    });
                };

                setComments(updateComment(comments));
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
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
            });

            const data = await response.json();
            if (data.success) {
                // Remove comment from the list
                const removeComment = (commentsList: CommentData[]): CommentData[] => {
                    return commentsList
                        .filter((comment) => comment.id !== commentId)
                        .map((comment) => ({
                            ...comment,
                            replies: comment.replies ? removeComment(comment.replies) : [],
                        }));
                };

                setComments(removeComment(comments));
                setTotalComments((prev) => Math.max(0, prev - 1));
            }
        } catch (error) {
            console.error('Failed to delete comment:', error);
        }
    };

    const handleReact = async (commentId: number, type: ReactionType) => {
        try {
            const response = await fetch(`/comments/${commentId}/like`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                },
            });

            const data = await response.json();
            if (data.success) {
                // Update reaction in the comment
                const updateReaction = (commentsList: CommentData[]): CommentData[] => {
                    return commentsList.map((comment) => {
                        if (comment.id === commentId) {
                            return {
                                ...comment,
                                user_reaction: data.liked ? { type: 'like' } : null,
                                likes_count: data.likes_count,
                                reactions_count: data.reactions_count,
                            };
                        }
                        if (comment.replies) {
                            return { ...comment, replies: updateReaction(comment.replies) };
                        }
                        return comment;
                    });
                };

                setComments(updateReaction(comments));
            }
        } catch (error) {
            console.error('Failed to react to comment:', error);
        }
    };

    const startEdit = (comment: CommentData) => {
        setEditingComment(comment);
        setEditContent(comment.content);
    };

    // If formOnly mode, render only the sticky form
    if (formOnly) {
        return (
            <div className="flex-shrink-0 p-4 border-t theme-transition">
                <form onSubmit={handleAddComment} className="flex gap-3">
                    <div className="flex-shrink-0">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={auth.user.name}
                                className="h-8 w-8 rounded-full ring-1 ring-gray-300 dark:ring-gray-600"
                            />
                        ) : (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary-lightest)] text-xs font-semibold text-[var(--primary-color)]">
                                {initials}
                            </div>
                        )}
                    </div>
                    <div className="flex-1 relative">
                        <textarea
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Write a comment..."
                            className="w-full px-4 py-3 bg-[var(--secondary)] border rounded-full focus:rounded-2xl shadow-sm resize-none text-sm transition-all duration-300 placeholder-[var(--text-third-darkest)] text-[var(--text-darkest)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]/25 focus:border-[var(--primary-color)]"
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
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 bg-[var(--primary-color)] text-white rounded-full hover:bg-[var(--secondary-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--primary-color)] shadow-sm transition-all duration-200 hover:scale-105 cursor-pointer"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        )}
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
                    className="text-sm bg-transparent border-none text-[var(--text-darkest)] focus:ring-0 cursor-pointer"
                >
                    <option value="most_relevant">Most relevant</option>
                    <option value="newest">Newest</option>
                    <option value="oldest">Oldest</option>
                </select>
            </div>

            {/* Comments list */}
            <div className="overflow-y-auto">
                {isLoading ? (
                    <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--primary-color)]"></div>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="text-center py-12 px-4">
                        <div className="w-16 h-16 mx-auto mb-4 bg-[var(--secondary)] rounded-full flex items-center justify-center">
                            <svg
                                className="w-8 h-8 text-[var(--text-third-darkest)]"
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
                        <h3 className="text-lg font-medium text-[var(--text-second-darkest)] mb-2">No comments yet</h3>
                        <p className="text-[var(--text-second-darkest)]">Be the first to share what you think!</p>
                    </div>
                ) : (
                    comments.map((comment) => (
                        <div key={comment.id}>
                            <CommentItem
                                comment={comment}
                                postId={postId}
                                onReply={setReplyingTo}
                                onEdit={startEdit}
                                onDelete={handleDeleteComment}
                                onReact={handleReact}
                                currentUserId={auth.user.id}
                            />

                            {/* Reply form */}
                            {replyingTo === comment.id && (
                                <div className="ml-12 mr-4 mb-3">
                                    <div className="flex gap-3">
                                        <div className="flex-shrink-0">
                                            {avatarUrl ? (
                                                <img
                                                    src={avatarUrl}
                                                    alt={auth.user.name}
                                                    className="h-8 w-8 rounded-full ring-1 ring-gray-300 dark:ring-gray-600"
                                                />
                                            ) : (
                                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary-lightest)] text-xs font-semibold text-[var(--primary-color)]">
                                                    {initials}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <textarea
                                                value={replyContent}
                                                onChange={(e) => setReplyContent(e.target.value)}
                                                placeholder="Write a reply..."
                                                className="w-full px-3 py-2 bg-[var(--secondary)] text-[var(--text-darkest)] border rounded-lg focus:ring-2 focus:ring-[var(--primary-lightest)] focus:border-[var(--primary-color)] resize-none text-sm"
                                                rows={2}
                                            />
                                            <div className="mt-2 flex justify-end gap-2">
                                                <button
                                                    onClick={() => {
                                                        setReplyingTo(null);
                                                        setReplyContent('');
                                                    }}
                                                        className="px-3 py-1.5 text-sm text-[var(--text-second-darkest)] hover:text-[var(--text-darkest)] rounded-md hover:bg-[var(--secondary-hover)] cursor-pointer"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    onClick={() => handleReply(comment.id)}
                                                        className="px-3 py-1.5 bg-[var(--primary-color)] text-white text-sm font-medium rounded-md hover:bg-var(--secondary-hover) cursor-pointer"
                                                >
                                                    Reply
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Edit form */}
                            {editingComment?.id === comment.id && (
                                <div className="ml-12 mr-4 mb-3">
                                    <textarea
                                        value={editContent}
                                        onChange={(e) => setEditContent(e.target.value)}
                                        className="w-full px-3 py-2 bg-[var(--secondary)] text-[var(--text-darkest)] border rounded-lg focus:ring-2 focus:ring-[var(--primary-lightest)] focus:border-[var(--primary-color)] resize-none text-sm"
                                        rows={2}
                                    />
                                    <div className="mt-2 flex justify-end gap-2">
                                        <button
                                            onClick={() => {
                                                setEditingComment(null);
                                                setEditContent('');
                                            }}
                                                className="px-3 py-1.5 text-sm text-[var(--text-second-darkest)] hover:text-[var(--text-darkest)] rounded-md hover:bg-[var(--secondary-hover)] cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={handleEditComment}
                                                className="px-3 py-1.5 bg-[var(--primary-color)] text-white text-sm font-medium rounded-md hover:bg-[var(--secondary-hover)] cursor-pointer"
                                        >
                                            Save
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* Add comment form */}
            {!listOnly && (
            <div className="p-4 border-t bg-[var(--card)] theme-transition">
                <form onSubmit={handleAddComment} className="flex gap-3">
                    <div className="flex-shrink-0">
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={auth.user.name}
                                className="h-8 w-8 rounded-full ring-1 ring-gray-300 dark:ring-gray-600"
                            />
                        ) : (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary-lightest)] text-xs font-semibold text-[var(--primary-color)]">
                                {initials}
                            </div>
                        )}
                    </div>
                    <div className="flex-1 relative">
                        <textarea
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Write a comment..."
                            className="w-full px-4 py-3 bg-[var(--secondary)] border rounded-full focus:rounded-2xl shadow-sm resize-none text-sm transition-all duration-300 placeholder-[var(--text-third-darkest)] text-[var(--text-darkest)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]/25 focus:border-[var(--primary-color)]"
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
                                    className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 bg-[var(--primary-color)] text-white rounded-full hover:bg-[var(--secondary-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--primary-color)] shadow-sm transition-all duration-200 hover:scale-105 cursor-pointer"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </form>
            </div>
            )}
        </>
    );
}
