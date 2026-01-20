import { cn } from '@/lib/utils';
import type { Notification } from '@/types/notification';
import { Link } from '@inertiajs/react';
import { Bell, BellOff, Check, ExternalLink, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

import { NotificationItem } from './notification-item';

interface NotificationDropdownProps {
    notifications: Notification[];
    unreadCount: number;
    isLoading: boolean;
    hasPermission: boolean;
    onMarkAsRead: (id: string) => void;
    onMarkAllAsRead: () => void;
    onRequestPermission: () => void;
    onNotificationClick: (notification: Notification) => void;
}

export function NotificationDropdown({
    notifications,
    unreadCount,
    isLoading,
    hasPermission,
    onMarkAsRead,
    onMarkAllAsRead,
    onRequestPermission,
    onNotificationClick,
}: NotificationDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Close on escape
    useEffect(() => {
        function handleEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        }

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Notification Bell Button */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="relative cursor-pointer rounded-full mr-2 p-2 text-second-darkest transition hover:bg-secondary-hover hover:text-darkest focus:ring-2 focus:ring-primary focus:outline-none"
                aria-label="Notifications"
                aria-expanded={isOpen}
                aria-haspopup="true"
            >
                <Bell className="!h-5 !w-5" />
                {/* Unread badge */}
                {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="fixed sm:absolute left-1/2 sm:left-auto -translate-x-1/2 sm:translate-x-0 sm:right-0 z-50 mt-2 w-[calc(100vw-1rem)] max-w-100 sm:max-w-96 sm:w-100 rounded-lg border bg-card shadow-lg">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b px-4 py-3">
                        <h3 className="text-sm font-semibold text-darkest">
                            Notifications
                        </h3>
                        <div className="flex items-center gap-2">
                            {!hasPermission && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={onRequestPermission}
                                    className="h-7 gap-1 text-xs"
                                    title="Enable browser notifications"
                                >
                                    <BellOff className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">
                                        Enable
                                    </span>
                                </Button>
                            )}
                            {unreadCount > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={onMarkAllAsRead}
                                    className="h-7 gap-1 text-xs"
                                >
                                    <Check className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">
                                        Mark all read
                                    </span>
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Content */}
                    <div className="max-h-[400px] overflow-y-auto">
                        {isLoading ? (
                            // Loading skeleton
                            <div className="p-2">
                                {[...Array(3)].map((_, i) => (
                                    <div
                                        key={i}
                                        className="flex items-start gap-3 rounded-lg p-3"
                                    >
                                        <Skeleton className="h-10 w-10 rounded-full" />
                                        <div className="flex-1 space-y-2">
                                            <Skeleton className="h-4 w-3/4" />
                                            <Skeleton className="h-3 w-1/4" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : notifications.length === 0 ? (
                            // Empty state
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
                                    <Bell className="h-6 w-6 text-second-darkest" />
                                </div>
                                <p className="mt-3 text-sm font-medium text-darkest">
                                    No notifications yet
                                </p>
                                <p className="mt-1 text-xs text-second-darkest">
                                    We'll notify you when something happens
                                </p>
                            </div>
                        ) : (
                            // Notification list
                            <div className="p-2">
                                {notifications.map((notification) => (
                                    <NotificationItem
                                        key={notification.id}
                                        notification={notification}
                                        onMarkAsRead={onMarkAsRead}
                                        onClick={() => {
                                            onNotificationClick(notification);
                                            setIsOpen(false);
                                        }}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    {notifications.length > 0 && (
                        <div className="border-t px-4 py-2">
                            <Link
                                href="/notifications"
                                className="flex items-center justify-center gap-1 rounded-md py-2 text-sm font-medium text-primary transition hover:bg-secondary"
                                onClick={() => setIsOpen(false)}
                            >
                                View all notifications
                                <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
