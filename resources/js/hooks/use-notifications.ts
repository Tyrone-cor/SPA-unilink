import { echo } from '@laravel/echo-react';
import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

import type {
    BroadcastNotificationEvent,
    Notification,
    NotificationListResponse,
    NotificationType,
} from '@/types/notification';

interface UseNotificationsOptions {
    userId: number;
    initialLimit?: number;
    enableBrowserNotifications?: boolean;
}

interface UseNotificationsReturn {
    notifications: Notification[];
    unreadCount: number;
    isLoading: boolean;
    error: string | null;
    hasPermission: boolean;
    fetchNotifications: () => Promise<void>;
    markAsRead: (id: string) => Promise<void>;
    markAllAsRead: () => Promise<void>;
    deleteNotification: (id: string) => Promise<void>;
    requestBrowserPermission: () => Promise<boolean>;
    handleNotificationClick: (notification: Notification) => void;
}

/**
 * Get the navigation URL for a notification based on its type
 */
function getNotificationUrl(notification: Notification): string | null {
    // Use the URL from the notification if available
    if (notification.url) {
        return notification.url;
    }

    // Fallback URL building based on notification type and data
    const data = notification.data;

    switch (notification.type) {
        case 'post_reacted':
        case 'post_commented':
            if (data && 'post_id' in data) {
                return `/posts/${data.post_id}`;
            }
            break;
        case 'post_shared':
            // For post shared notifications, redirect to the share page using share_uuid
            if (data && 'share_uuid' in data) {
                return `/shares/${data.share_uuid}`;
            }
            // Handle existing notifications that only have share_id
            if (data && 'share_id' in data) {
                // We need to get the share UUID from the share ID
                // For now, this will require a lookup or we can update the notification data
                // But as a temporary solution, try to build URL using the share_id
                // The backend should handle UUID-based routing, so this may work if the share_id is the UUID
                return `/shares/${data.share_id}`;
            }
            // Fallback to post if share info is not available
            if (data && 'post_id' in data) {
                return `/posts/${data.post_id}`;
            }
            break;
        case 'share_reacted':
        case 'share_commented':
            // Handle share reaction and comment notifications
            if (data && 'share_uuid' in data) {
                return `/shares/${data.share_uuid}`;
            }
            // Handle existing notifications with share_id
            if (data && 'share_id' in data) {
                return `/shares/${data.share_id}`;
            }
            // Fallback to post if share info is not available
            if (data && 'post_id' in data) {
                return `/posts/${data.post_id}`;
            }
            break;
        case 'comment_reacted':
        case 'comment_replied':
            // Check if this is a reply to a comment on a share
            if (data && data.commentable_type === 'App\\Models\\Share') {
                if (data && 'share_uuid' in data) {
                    return `/shares/${data.share_uuid}`;
                }
                // Handle existing notifications with share_id or commentable_id
                if (data && 'share_id' in data) {
                    return `/shares/${data.share_id}`;
                }
                if (data && 'commentable_id' in data) {
                    return `/shares/${data.commentable_id}`;
                }
            }
            // Handle comments on posts
            if (data && 'comment_id' in data) {
                return `/posts/${data.post_id}#comment-${data.comment_id}`;
            }
            break;
        case 'user_connected':
            if (notification.actor?.username) {
                return `/@${notification.actor.username}`;
            }
            break;
        case 'group_member_joined':
            if (data && 'group_slug' in data) {
                return `/groups/${data.group_slug}`;
            }
            break;
        case 'organization_member_joined':
            if (data && 'organization_slug' in data) {
                return `/organizations/${data.organization_slug}`;
            }
            break;
        case 'new_chat_message':
            if (data && 'conversation_uuid' in data) {
                return `/messages/conversations/${data.conversation_uuid}`;
            }
            break;
        case 'share_reacted':
        case 'share_commented':
            // Use share_uuid for share-related notifications
            if (data && 'share_uuid' in data) {
                return `/shares/${data.share_uuid}`;
            }
            // Fallback to numeric share_id if UUID is not available
            if (data && 'share_id' in data) {
                return `/shares/${data.share_id}`;
            }
            break;
    }

    return null;
}

/**
 * Custom hook for managing notifications with real-time updates
 */
export function useNotifications({
    userId,
    initialLimit = 10,
    enableBrowserNotifications = true,
}: UseNotificationsOptions): UseNotificationsReturn {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [hasPermission, setHasPermission] = useState(false);

    // Track notification IDs to prevent duplicates
    const notificationIds = useRef<Set<string>>(new Set());

    // Track if we've set up the channel subscription
    const channelSubscribed = useRef(false);

    // Track if component is mounted
    const isMounted = useRef(true);

    // Check browser notification permission on mount
    useEffect(() => {
        isMounted.current = true;

        if (typeof window !== 'undefined' && 'Notification' in window) {
            setHasPermission(Notification.permission === 'granted');
        }

        return () => {
            isMounted.current = false;
        };
    }, []);

    // Fetch notifications from API
    const fetchNotifications = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);

            const response = await fetch(
                `/api/notifications?limit=${initialLimit}`,
                {
                    credentials: 'include',
                    headers: {
                        Accept: 'application/json',
                    },
                },
            );

            if (!response.ok) {
                throw new Error('Failed to fetch notifications');
            }

            const data: NotificationListResponse = await response.json();

            if (isMounted.current) {
                // Update the ID set for deduplication
                notificationIds.current = new Set(
                    data.notifications.map((n) => n.id),
                );
                setNotifications(data.notifications);
                setUnreadCount(data.unread_count);
            }
        } catch (err) {
            if (isMounted.current) {
                setError(
                    err instanceof Error
                        ? err.message
                        : 'Failed to fetch notifications',
                );
            }
        } finally {
            if (isMounted.current) {
                setIsLoading(false);
            }
        }
    }, [initialLimit]);

    // Handle notification click - navigate and mark as read
    const handleNotificationClick = useCallback(
        (notification: Notification) => {
            const url = getNotificationUrl(notification);

            // Mark as read if unread
            if (!notification.read_at) {
                // Fire and forget - don't wait for response
                fetch(`/notifications/${notification.id}/read`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        'X-XSRF-TOKEN': getXsrfToken(),
                    },
                }).catch(console.error);

                // Optimistically update local state
                setNotifications((prev) =>
                    prev.map((n) =>
                        n.id === notification.id
                            ? { ...n, read_at: new Date().toISOString() }
                            : n,
                    ),
                );
                setUnreadCount((prev) => Math.max(0, prev - 1));
            }

            // Navigate to the URL
            if (url) {
                // Use Inertia router for SPA navigation
                router.visit(url);
            }
        },
        [],
    );

    // Mark a notification as read
    const markAsRead = useCallback(async (id: string) => {
        try {
            const response = await fetch(`/notifications/${id}/read`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
            });

            if (!response.ok) {
                throw new Error('Failed to mark notification as read');
            }

            const data = await response.json();

            // Update local state
            setNotifications((prev) =>
                prev.map((n) =>
                    n.id === id
                        ? { ...n, read_at: new Date().toISOString() }
                        : n,
                ),
            );
            setUnreadCount(data.unread_count);
        } catch (err) {
            console.error('Error marking notification as read:', err);
        }
    }, []);

    // Mark all notifications as read
    const markAllAsRead = useCallback(async () => {
        try {
            const response = await fetch('/notifications/read-all', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
            });

            if (!response.ok) {
                throw new Error('Failed to mark all notifications as read');
            }

            // Update local state
            setNotifications((prev) =>
                prev.map((n) => ({
                    ...n,
                    read_at: n.read_at || new Date().toISOString(),
                })),
            );
            setUnreadCount(0);
        } catch (err) {
            console.error('Error marking all notifications as read:', err);
        }
    }, []);

    // Delete a notification
    const deleteNotification = useCallback(async (id: string) => {
        try {
            const response = await fetch(`/notifications/${id}`, {
                method: 'DELETE',
                credentials: 'include',
                headers: {
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
            });

            if (!response.ok) {
                throw new Error('Failed to delete notification');
            }

            const data = await response.json();

            // Update local state
            notificationIds.current.delete(id);
            setNotifications((prev) => prev.filter((n) => n.id !== id));
            setUnreadCount(data.unread_count);
        } catch (err) {
            console.error('Error deleting notification:', err);
        }
    }, []);

    // Request browser notification permission
    const requestBrowserPermission = useCallback(async (): Promise<boolean> => {
        if (typeof window === 'undefined' || !('Notification' in window)) {
            console.log('Browser notifications not supported');
            return false;
        }

        if (Notification.permission === 'granted') {
            setHasPermission(true);
            return true;
        }

        if (Notification.permission === 'denied') {
            console.log('Browser notifications denied by user');
            return false;
        }

        try {
            const permission = await Notification.requestPermission();
            const granted = permission === 'granted';
            setHasPermission(granted);
            console.log('Browser notification permission:', permission);
            return granted;
        } catch (err) {
            console.error('Error requesting notification permission:', err);
            return false;
        }
    }, []);

    // Show browser notification
    const showBrowserNotification = useCallback(
        (notification: Notification) => {
            // Check all conditions for showing browser notification
            if (!enableBrowserNotifications) {
                console.log('Browser notifications disabled in options');
                return;
            }

            if (typeof window === 'undefined') {
                return;
            }

            if (!('Notification' in window)) {
                console.log('Browser notifications not supported');
                return;
            }

            if (Notification.permission !== 'granted') {
                console.log(
                    'Browser notification permission not granted:',
                    Notification.permission,
                );
                return;
            }

            try {
                const options: NotificationOptions = {
                    body: notification.message,
                    icon: notification.actor?.avatar || '/favicon.ico',
                    badge: '/favicon.ico',
                    tag: notification.id, // Prevents duplicate notifications with same ID
                    requireInteraction: false,
                    silent: false,
                    data: {
                        url: getNotificationUrl(notification),
                        notificationId: notification.id,
                    },
                };

                const browserNotification = new window.Notification(
                    'UniLink',
                    options,
                );

                browserNotification.onclick = (event) => {
                    event.preventDefault();
                    window.focus();

                    const url = getNotificationUrl(notification);
                    if (url) {
                        router.visit(url);
                    }

                    browserNotification.close();
                };

                // Auto-close after 5 seconds
                setTimeout(() => {
                    try {
                        browserNotification.close();
                    } catch {
                        // Notification may already be closed
                    }
                }, 5000);

                console.log('Browser notification shown for:', notification.type);
            } catch (err) {
                console.error('Error showing browser notification:', err);
            }
        },
        [enableBrowserNotifications],
    );

    // Set up real-time channel subscription
    useEffect(() => {
        if (!userId || channelSubscribed.current) {
            return;
        }

        try {
            console.log('Setting up notification channel for user:', userId);

            const channel = echo()
                .private(`App.Models.User.${userId}`)
                .notification((event: BroadcastNotificationEvent) => {
                    console.log('Received notification broadcast:', event);

                    // Extract notification data from the broadcast event
                    const notificationData = event.data || event;

                    // Create the notification object
                    const newNotification: Notification = {
                        id: event.id,
                        type: notificationData.type as NotificationType,
                        message: notificationData.message,
                        url: notificationData.url,
                        actor: notificationData.actor,
                        data: notificationData,
                        read_at: null,
                        created_at:
                            event.created_at || new Date().toISOString(),
                        time_ago: 'just now',
                    };

                    // Check for duplicates using the Set
                    if (notificationIds.current.has(newNotification.id)) {
                        console.log(
                            'Duplicate notification ignored:',
                            newNotification.id,
                        );
                        return;
                    }

                    // Add to tracking set
                    notificationIds.current.add(newNotification.id);

                    // Add new notification to the top of the list
                    setNotifications((prev) => {
                        // Double-check for duplicates in state
                        if (prev.some((n) => n.id === newNotification.id)) {
                            return prev;
                        }
                        return [newNotification, ...prev];
                    });

                    setUnreadCount((prev) => prev + 1);

                    // Show browser notification
                    showBrowserNotification(newNotification);
                });

            channelSubscribed.current = true;
            console.log('Notification channel subscribed successfully');

            return () => {
                console.log('Cleaning up notification channel');
                try {
                    channel.stopListening(
                        '.Illuminate\\Notifications\\Events\\BroadcastNotificationCreated',
                    );
                } catch {
                    // Channel may already be disconnected
                }
                channelSubscribed.current = false;
            };
        } catch (err) {
            console.error('Error setting up notification channel:', err);
        }
    }, [userId, showBrowserNotification]);

    // Fetch notifications on mount
    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    return {
        notifications,
        unreadCount,
        isLoading,
        error,
        hasPermission,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        requestBrowserPermission,
        handleNotificationClick,
    };
}

/**
 * Get XSRF token from cookies
 */
function getXsrfToken(): string {
    if (typeof document === 'undefined') {
        return '';
    }

    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    if (match) {
        return decodeURIComponent(match[1]);
    }
    return '';
}
