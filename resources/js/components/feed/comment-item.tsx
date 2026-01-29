import { ReactionButton } from '@/components/feed/reaction-button';
import { REACTION_META, ReactionIcon, ReactionType } from '@/components/feed/reactions';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { MoreVertical, Pencil, Reply, Trash2 } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

export interface CommentUser {
    id: number;
    username?: string;
    name: string;
    avatar?: string;
    avatar_url?: string;
}

/**
 * Generates the URL for navigating to a user's profile
 */
function getUserProfileUrl(user: CommentUser): string | undefined {
    // Users navigate via username only
    if (user.username) {
        return `/u/${user.username}`;
    }
    return undefined;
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
    depth?: number;
    replyingToId?: number | null;
    editingCommentId?: number | null;
    renderReplyForm?: (comment: CommentData, depth: number) => React.ReactNode;
    renderEditForm?: (comment: CommentData, depth: number) => React.ReactNode;
}

export function CommentItem({
    comment,
    postId,
    onReply,
    onEdit,
    onDelete,
    onReact,
    currentUserId,
    depth = 0,
    replyingToId,
    editingCommentId,
    renderReplyForm,
    renderEditForm,
}: CommentItemProps) {
    const [showMenu, setShowMenu] = useState(false);
    const [showReplies, setShowReplies] = useState(false);

    const indent = depth * 16;
    const isReply = depth > 0;
    const isOwnComment = currentUserId === comment.user.id;
    const avatarUrl = comment.user.avatar_url || comment.user.avatar;
    const timeAgo = formatTimeAgo(comment.created_at);
    const isEdited = comment.created_at !== comment.updated_at;

    const currentUserReaction = comment.user_reaction?.type || null;

    const handleReact = (type: ReactionType) => {
        if (onReact) {
            onReact(comment.id, type);
        }
    };

    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!showMenu) return;

        const handleClickOutside = (e: MouseEvent) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(e.target as Node)
            ) {
                setShowMenu(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, [showMenu]);

    return (
        <div
            className={cn(
                'min-w-fit py-3 transition-colors',
                isReply ? 'pl-1' : 'px-4',
            )}
        >
            <div className="flex gap-1">
                {/* Avatar */}
                <div className="flex-shrink-0">
                    <img
                        src={avatarUrl || DEFAULT_AVATAR}
                        alt={comment.user.name}
                        className="!h-8 !w-8 rounded-full object-cover ring-1 ring-gray-300 dark:ring-gray-600"
                    />
                </div>

                <div className="min-w-0 flex-1">
                    {/* Comment bubble */}
                    <div className="theme-transition inline-block max-w-[300px] min-w-[280px] rounded-2xl bg-secondary p-3 sm:max-w-[400px] sm:min-w-[280px]">
                        <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                                <div className="mb-1 flex items-center gap-2">
                                    {(() => {
                                        const profileUrl = getUserProfileUrl(comment.user);
                                        return profileUrl ? (
                                            <Link
                                                href={profileUrl}
                                                className="text-sm font-semibold text-darkest transition-colors hover:text-primary hover:cursor-pointer"
                                            >
                                                {comment.user.name}
                                            </Link>
                                        ) : (
                                            <span className="text-sm font-semibold text-darkest">
                                                {comment.user.name}
                                            </span>
                                        );
                                    })()}
                                    {comment.organization_role_identifier && (
                                        <span className="text-xs text-primary">
                                            •{' '}
                                            {
                                                comment.organization_role_identifier
                                            }
                                        </span>
                                    )}
                                    <span className="text-xs text-second-darkest">
                                        {timeAgo}
                                    </span>
                                </div>
                                <div className="text-sm break-words whitespace-pre-wrap text-darkest">
                                    {comment.content}
                                </div>
                            </div>

                            {/* Actions menu */}
                            {isOwnComment && (
                                <div className="relative">
                                    <button
                                        onClick={() => setShowMenu(!showMenu)}
                                        className="cursor-pointer rounded-full p-1 text-second-darkest hover:bg-secondary-hover"
                                    >
                                        <MoreVertical className="!h-4 !w-4" />
                                    </button>

                                    {showMenu && (
                                        <div
                                            ref={menuRef}
                                            className="absolute top-8 right-0 z-20 w-36 rounded-lg border bg-secondary py-1 shadow-lg"
                                        >
                                            <button
                                                onClick={() => {
                                                    onEdit?.(comment);
                                                    setShowMenu(false);
                                                }}
                                                className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm text-second-darkest hover:bg-secondary-hover"
                                            >
                                                <Pencil className="!h-4 !w-4" />
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => {
                                                    onDelete?.(comment.id);
                                                    setShowMenu(false);
                                                }}
                                                className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                                            >
                                                <Trash2 className="!h-4 !w-4" />
                                                Delete
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Comment actions */}
                    <div className="mt-1 ml-2 flex items-center gap-4 text-xs">
                        <ReactionButton
                            currentReaction={currentUserReaction}
                            onReact={handleReact}
                            className="text-xs"
                        />

                        {onReply && (
                            <button
                                onClick={() => onReply(comment.id)}
                                className="flex cursor-pointer items-center gap-1 font-medium text-second-darkest hover:text-primary"
                            >
                                <Reply className="!h-5 !w-5" />
                                Reply
                            </button>
                        )}

                        {/* Reaction Summary - Shows reaction count and types if reactions exist */}
                        {comment.reactions_count > 0 && (
                            <div className="ml-2">
                                <div className="flex items-center gap-1">
                                    {/* Reaction Icons */}
                                    <div className="flex -space-x-1">
                                        {Object.entries(comment.reaction_counts)
                                            .filter(([, count]) => count > 0)
                                            .sort(([, a], [, b]) => b - a)
                                            .slice(0, 3)
                                            .map(([type]) => (
                                                <div
                                                    key={type}
                                                    className="flex !h-4 !w-4 items-center justify-center rounded-full ring-1 ring-white dark:ring-gray-800"
                                                    style={{
                                                        background:
                                                            REACTION_META[
                                                                type as ReactionType
                                                            ].gradient,
                                                    }}
                                                >
                                                    <ReactionIcon
                                                        type={type as ReactionType}
                                                        className="!h-3 !w-3"
                                                    />
                                                </div>
                                            ))}
                                    </div>
                                    {/* Reaction Count */}
                                    <span className="text-xs font-medium text-third-darkest">
                                        {comment.reactions_count}
                                    </span>
                                </div>
                            </div>
                        )}

                        {isEdited && (
                            <span className="text-third-darkest italic">
                                • edited
                            </span>
                        )}
                    </div>

                    {replyingToId === comment.id &&
                        renderReplyForm?.(comment, depth)}

                    {editingCommentId === comment.id &&
                        renderEditForm?.(comment, depth)}

                    {/* Replies */}
                    {comment.replies && comment.replies.length > 0 && (
                        <div className="mt-3">
                            <button
                                onClick={() => setShowReplies(!showReplies)}
                                className="ml-2 flex cursor-pointer items-center gap-2 text-sm font-medium text-second-darkest hover:text-darkest"
                            >
                                <svg
                                    className={cn(
                                        'h-4 w-4 transition-transform',
                                        showReplies && 'rotate-180',
                                    )}
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                >
                                    <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
                                </svg>
                                {showReplies ? 'Hide' : 'View'}{' '}
                                {comment.replies.length}{' '}
                                {comment.replies.length === 1
                                    ? 'reply'
                                    : 'replies'}
                            </button>

                            {showReplies && (
                                <div className="mt-3 border-l-2">
                                    {comment.replies.map((reply) => (
                                        <CommentItem
                                            key={reply.id}
                                            comment={reply}
                                            postId={postId}
                                            onEdit={onEdit}
                                            onDelete={onDelete}
                                            onReact={onReact}
                                            onReply={onReply}
                                            currentUserId={currentUserId}
                                            depth={depth + 1}
                                            replyingToId={replyingToId}
                                            editingCommentId={editingCommentId}
                                            renderReplyForm={renderReplyForm}
                                            renderEditForm={renderEditForm}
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
    if (diffInSeconds < 2592000)
        return `${Math.floor(diffInSeconds / 604800)}w`;
    if (diffInSeconds < 31536000)
        return `${Math.floor(diffInSeconds / 2592000)}mo`;
    return `${Math.floor(diffInSeconds / 31536000)}y`;
}
