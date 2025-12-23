import React, { useState } from 'react';
import { ReactionButton } from '@/components/feed/reaction-button';
import { REACTION_META, ReactionIcon, ReactionType } from '@/components/feed/reactions';
import { cn } from '@/lib/utils';
import { MoreVertical, Pencil, Reply, Trash2 } from 'lucide-react';
import { useRef, useEffect } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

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
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setShowMenu(false);
            }
        };
        
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showMenu]);

    return (
        <div
            className={cn('py-3 transition-colors min-w-fit', isReply ? 'pl-1' : 'px-4')}
        >
            <div className="flex gap-1">
                {/* Avatar */}
                <div className="flex-shrink-0">
                    <img
                        src={avatarUrl || DEFAULT_AVATAR}
                        alt={comment.user.name}
                        className="!h-8 !w-8 rounded-full ring-1 ring-gray-300 dark:ring-gray-600 object-cover"
                    />
                </div>

                <div className="flex-1 min-w-0">
                    {/* Comment bubble */}
                    <div className="bg-secondary min-w-[280px] max-w-[300px] sm:min-w-[280px] sm:max-w-[400px] rounded-2xl p-3 inline-block theme-transition">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-semibold text-sm text-darkest">
                                        {comment.user.name}
                                    </span>
                                    {comment.organization_role_identifier && (
                                        <span className="text-xs text-primary">
                                            • {comment.organization_role_identifier}
                                        </span>
                                    )}
                                    <span className="text-xs text-second-darkest">{timeAgo}</span>
                                </div>
                                <div className="text-sm text-darkest whitespace-pre-wrap break-words">
                                    {comment.content}
                                </div>
                            </div>

                            {/* Actions menu */}
                            {isOwnComment && (
                                <div className="relative">
                                    <button
                                        onClick={() => setShowMenu(!showMenu)}
                                        className="p-1 rounded-full hover:bg-secondary-hover text-second-darkest cursor-pointer"
                                    >
                                        <MoreVertical className="!h-4 !w-4" />
                                    </button>

                                    {showMenu && (
                                        <div 
                                            ref={menuRef}
                                            className="absolute right-0 top-8 w-36 bg-secondary rounded-lg shadow-lg border py-1 z-20"
                                        >
                                            <button
                                                onClick={() => {
                                                    onEdit?.(comment);
                                                    setShowMenu(false);
                                                }}
                                                className="w-full text-left px-4 py-2 text-sm text-second-darkest hover:bg-secondary-hover flex items-center gap-2 cursor-pointer"
                                            >
                                                <Pencil className="!h-4 !w-4" />
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => {
                                                    onDelete?.(comment.id);
                                                    setShowMenu(false);
                                                }}
                                                className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2 cursor-pointer"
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
                    <div className="flex items-center gap-4 mt-1 ml-2 text-xs">
                        <ReactionButton
                            currentReaction={currentUserReaction}
                            onReact={handleReact}
                            className="text-xs"
                        />

                        {onReply && (
                            <button
                                onClick={() => onReply(comment.id)}
                                className="flex items-center gap-1 text-second-darkest hover:text-primary font-medium cursor-pointer"
                            >
                                <Reply className="!h-5 !w-5" />
                                Reply
                            </button>
                        )}

                        {isEdited && (
                            <span className="text-third-darkest italic">• edited</span>
                        )}
                    </div>

                    {replyingToId === comment.id && renderReplyForm?.(comment, depth)}

                    {editingCommentId === comment.id && renderEditForm?.(comment, depth)}

                    {/* Replies */}
                    {comment.replies && comment.replies.length > 0 && (
                        <div className="mt-3">
                            <button
                                onClick={() => setShowReplies(!showReplies)}
                                className="flex items-center gap-2 text-sm font-medium text-second-darkest hover:text-darkest ml-2 cursor-pointer"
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
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w`;
    if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)}mo`;
    return `${Math.floor(diffInSeconds / 31536000)}y`;
}
