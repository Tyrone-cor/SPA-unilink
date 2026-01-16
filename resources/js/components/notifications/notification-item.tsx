import { cn } from '@/lib/utils';
import type { Notification, NotificationType } from '@/types/notification';
import {
    Heart,
    MessageCircle,
    Share2,
    SmilePlus,
    ThumbsUp,
    UserPlus,
    Users,
} from 'lucide-react';

import { UserAvatar } from '@/components/ui/user-avatar';

interface NotificationItemProps {
    notification: Notification;
    onMarkAsRead?: (id: string) => void;
    onDelete?: (id: string) => void;
    onClick?: () => void;
}

/**
 * Get icon component for notification type
 */
function getNotificationIcon(type: NotificationType) {
    switch (type) {
        case 'post_reacted':
        case 'comment_reacted':
        case 'share_reacted':
            return ThumbsUp;
        case 'post_commented':
        case 'comment_replied':
        case 'share_commented':
            return MessageCircle;
        case 'post_shared':
            return Share2;
        case 'user_connected':
            return UserPlus;
        case 'group_member_joined':
        case 'organization_member_joined':
            return Users;
        case 'new_chat_message':
            return MessageCircle;
        default:
            return SmilePlus;
    }
}

/**
 * Get icon color for notification type
 */
function getIconColor(type: NotificationType): string {
    switch (type) {
        case 'post_reacted':
        case 'comment_reacted':
        case 'share_reacted':
            return 'text-blue-500';
        case 'post_commented':
        case 'comment_replied':
        case 'share_commented':
            return 'text-green-500';
        case 'post_shared':
            return 'text-purple-500';
        case 'user_connected':
            return 'text-primary';
        case 'group_member_joined':
        case 'organization_member_joined':
            return 'text-orange-500';
        case 'new_chat_message':
            return 'text-cyan-500';
        default:
            return 'text-gray-500';
    }
}

/**
 * Get reaction emoji for reaction type
 */
function getReactionEmoji(reactionType: string): string {
    switch (reactionType) {
        case 'like':
            return '👍';
        case 'heart':
            return '❤️';
        case 'haha':
            return '😂';
        case 'wow':
            return '😮';
        case 'sad':
            return '😢';
        case 'angry':
            return '😠';
        default:
            return '👍';
    }
}

export function NotificationItem({
    notification,
    onMarkAsRead,
    onDelete,
    onClick,
}: NotificationItemProps) {
    const Icon = getNotificationIcon(notification.type);
    const iconColor = getIconColor(notification.type);
    const isUnread = !notification.read_at;

    // Get reaction emoji if applicable
    const reactionType =
        notification.data &&
        'reaction_type' in notification.data &&
        notification.data.reaction_type;

    const handleClick = (e: React.MouseEvent) => {
        // If onClick handler is provided, use it instead of default navigation
        if (onClick) {
            e.preventDefault();
            onClick();
            return;
        }
        
        // Default behavior: just mark as read (Link will handle navigation)
        if (isUnread && onMarkAsRead) {
            onMarkAsRead(notification.id);
        }
    };

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={handleClick}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleClick(e as unknown as React.MouseEvent);
                }
            }}
            className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg p-3 transition-colors hover:bg-secondary',
                isUnread && 'bg-primary/5',
            )}
        >
            {/* Avatar */}
            <div className="relative flex-shrink-0">
                {notification.actor ? (
                    <UserAvatar
                        name={notification.actor.name}
                        avatar={notification.actor.avatar}
                        size="md"
                    />
                ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
                        <Icon className={cn('h-5 w-5', iconColor)} />
                    </div>
                )}
                {/* Icon badge */}
                <div
                    className={cn(
                        'absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-background',
                        'bg-secondary',
                    )}
                >
                    {reactionType ? (
                        <span className="text-xs">
                            {getReactionEmoji(reactionType as string)}
                        </span>
                    ) : (
                        <Icon className={cn('h-3 w-3', iconColor)} />
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="min-w-0 flex-1">
                <p
                    className={cn(
                        'text-sm text-second-darkest',
                        isUnread && 'font-medium text-darkest',
                    )}
                >
                    {notification.message}
                </p>
                <p className="mt-0.5 text-xs text-second-darkest">
                    {notification.time_ago}
                </p>
            </div>

            {/* Unread indicator */}
            {isUnread && (
                <div className="flex-shrink-0">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                </div>
            )}
        </div>
    );
}
