import React, { useState } from 'react';
import { ReactionButton } from '@/components/feed/reaction-button';
import { REACTION_META, ReactionIcon, ReactionType } from '@/components/feed/reactions';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { MoreVertical, Pencil, Reply, Trash2 } from 'lucide-react';

export interface CommentUser {
    id: number;
    name: string;
    avatar?: string;
    avatar_url?: string;
}

export interface CommentData {
    id: number;
    content: string;
    user: CommentUser;
    created_at: string;
    updated_at: string;
    reactions_count: number;
    likes_count: number;
    user_reaction?: { type: ReactionType } | null;
    reaction_counts: Record<ReactionType, number>;
    organization_role_identifier?: string | null;
    replies?: CommentData[];
    parent_id?: number | null;
}

interface CommentItemProps {
    comment: CommentData;
    postId: string | number;
    onReply?: (commentId: number) => void;
    onEdit?: (comment: CommentData) => void;
    onDelete?: (commentId: number) => void;
    onReact?: (commentId: number, type: ReactionType) => void;
    currentUserId?: number;
    isReply?: boolean;
}

export function CommentItem({
    comment,
    postId,
    onReply,
    onEdit,
    onDelete,
    onReact,
    currentUserId,
    isReply = false,
}: CommentItemProps) {
    const getInitials = useInitials();
    const [showMenu, setShowMenu] = useState(false);
    const [showReplies, setShowReplies] = useState(false);

    const isOwnComment = currentUserId === comment.user.id;
    const avatarUrl = comment.user.avatar_url || comment.user.avatar;
    const initials = getInitials(comment.user.name);
    const timeAgo = formatTimeAgo(comment.created_at);
    const isEdited = comment.created_at !== comment.updated_at;

    const currentUserReaction = comment.user_reaction?.type || null;

    const handleReact = (type: ReactionType) => {
        if (onReact) {
            onReact(comment.id, type);
        }
    };

    return (
        <div className={cn('py-3 transition-colors', isReply ? 'ml-8' : 'px-4')}>
            <div className="flex gap-3">
                {/* Avatar */}
                <div className="flex-shrink-0">
                    {avatarUrl ? (
                        <img
                            src={avatarUrl}
                            alt={comment.user.name}
                            className="h-8 w-8 rounded-full ring-1 ring-gray-300 dark:ring-gray-600"
                        />
                    ) : (
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary-lightest)] text-xs font-semibold text-[var(--primary-color)] ring-1 ring-gray-300 dark:ring-gray-600">
                            {initials}
                        </div>
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    {/* Comment bubble */}
                    <div className="bg-[var(--secondary)] rounded-2xl p-3 inline-block max-w-full theme-transition">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-semibold text-sm text-[var(--text-darkest)]">
                                        {comment.user.name}
                                    </span>
                                    {comment.organization_role_identifier && (
                                        <span className="text-xs text-[var(--primary-color)]">
                                            • {comment.organization_role_identifier}
                                        </span>
                                    )}
                                    <span className="text-xs text-[var(--text-second-darkest)]">{timeAgo}</span>
                                </div>
                                <div className="text-sm text-[var(--text-darkest)] whitespace-pre-wrap break-words">
                                    {comment.content}
                                </div>
                            </div>

                            {/* Actions menu */}
                            {isOwnComment && (
                                <div className="relative">
                                    <button
                                        onClick={() => setShowMenu(!showMenu)}
                                        className="p-1 rounded-full hover:bg-[var(--secondary-hover)] text-[var(--text-second-darkest)] cursor-pointer"
                                    >
                                        <MoreVertical className="h-4 w-4" />
                                    </button>

                                    {showMenu && (
                                        <>
                                            <div
                                                className="fixed inset-0 z-10"
                                                onClick={() => setShowMenu(false)}
                                            />
                                            <div className="absolute right-0 top-8 w-36 bg-[var(--secondary)] rounded-lg shadow-lg border py-1 z-20">
                                                <button
                                                    onClick={() => {
                                                        onEdit?.(comment);
                                                        setShowMenu(false);
                                                    }}
                                                    className="w-full text-left px-4 py-2 text-sm text-[var(--text-second-darkest)] hover:bg-[var(--secondary-hover)] flex items-center gap-2 cursor-pointer"
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                    Edit
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        onDelete?.(comment.id);
                                                        setShowMenu(false);
                                                    }}
                                                    className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 cursor-pointer"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                    Delete
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Comment actions */}
                    <div className="flex items-center gap-4 mt-1 ml-2 text-xs">
                        <ReactionButton
                            currentReaction={currentUserReaction}
                            onReact={handleReact}
                            className="text-xs"
                        />

                        {!isReply && onReply && (
                            <button
                                onClick={() => onReply(comment.id)}
                                className="flex items-center gap-1 text-[var(--text-second-darkest)] hover:text-blue-600 font-medium cursor-pointer"
                            >
                                <Reply className="h-3 w-3" />
                                Reply
                            </button>
                        )}

                        {isEdited && (
                            <span className="text-[var(--text-third-darkest)] italic">• edited</span>
                        )}
                    </div>

                    {/* Replies */}
                    {!isReply && comment.replies && comment.replies.length > 0 && (
                        <div className="mt-3">
                            <button
                                onClick={() => setShowReplies(!showReplies)}
                                className="flex items-center gap-2 text-sm font-medium text-[var(--text-second-darkest)] hover:text-[var(--text-darkest)] ml-2 cursor-pointer"
                            >
                                <svg
                                    className={cn('w-4 h-4 transition-transform', showReplies && 'rotate-180')}
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                >
                                    <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
                                </svg>
                                {showReplies ? 'Hide' : 'View'} {comment.replies.length}{' '}
                                {comment.replies.length === 1 ? 'reply' : 'replies'}
                            </button>

                            {showReplies && (
                                <div className="mt-3 space-y-3 border-l-2 border pl-4">
                                    {comment.replies.map((reply) => (
                                        <CommentItem
                                            key={reply.id}
                                            comment={reply}
                                            postId={postId}
                                            onEdit={onEdit}
                                            onDelete={onDelete}
                                            onReact={onReact}
                                            currentUserId={currentUserId}
                                            isReply={true}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function formatTimeAgo(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w`;
    if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)}mo`;
    return `${Math.floor(diffInSeconds / 31536000)}y`;
}
