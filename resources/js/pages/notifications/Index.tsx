import { NotificationItem } from '@/components/notifications';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import type { Notification } from '@/types/notification';
import { Head, router } from '@inertiajs/react';
import { Bell, Check, Trash2 } from 'lucide-react';
import { useState } from 'react';

interface PaginatedNotifications {
    data: Notification[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    next_page_url: string | null;
    prev_page_url: string | null;
}

interface NotificationsIndexProps {
    notifications: PaginatedNotifications;
    unreadCount: number;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Notifications',
        href: '/notifications',
    },
];

export default function NotificationsIndex({
    notifications,
    unreadCount,
}: NotificationsIndexProps) {
    const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);

    const handleMarkAsRead = async (id: string) => {
        await fetch(`/notifications/${id}/read`, {
            method: 'POST',
            credentials: 'include',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': getXsrfToken(),
            },
        });
        router.reload({ only: ['notifications', 'unreadCount'] });
    };

    const handleMarkAllAsRead = async () => {
        setIsMarkingAllRead(true);
        try {
            await fetch('/notifications/read-all', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
            });
            router.reload({ only: ['notifications', 'unreadCount'] });
        } finally {
            setIsMarkingAllRead(false);
        }
    };

    const handleDelete = async (id: string) => {
        await fetch(`/notifications/${id}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: {
                Accept: 'application/json',
                'X-XSRF-TOKEN': getXsrfToken(),
            },
        });
        router.reload({ only: ['notifications', 'unreadCount'] });
    };

    const handleLoadMore = () => {
        if (notifications.next_page_url) {
            router.visit(notifications.next_page_url, {
                preserveScroll: true,
                preserveState: true,
            });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Notifications" />

            <div className="mx-auto max-w-3xl p-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <Bell className="h-5 w-5" />
                                Notifications
                            </CardTitle>
                            <CardDescription className="mt-1">
                                {unreadCount > 0 ? (
                                    <>
                                        You have{' '}
                                        <span className="font-medium text-primary">
                                            {unreadCount} unread
                                        </span>{' '}
                                        notification
                                        {unreadCount !== 1 ? 's' : ''}
                                    </>
                                ) : (
                                    'All caught up!'
                                )}
                            </CardDescription>
                        </div>
                        {unreadCount > 0 && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleMarkAllAsRead}
                                disabled={isMarkingAllRead}
                            >
                                <Check className="mr-2 h-4 w-4" />
                                Mark all read
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent className="p-0">
                        {notifications.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 text-center">
                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
                                    <Bell className="h-8 w-8 text-second-darkest" />
                                </div>
                                <p className="mt-4 text-lg font-medium text-darkest">
                                    No notifications yet
                                </p>
                                <p className="mt-1 text-sm text-second-darkest">
                                    We'll notify you when something happens
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y">
                                {notifications.data.map((notification) => (
                                    <div
                                        key={notification.id}
                                        className="group relative"
                                    >
                                        <NotificationItem
                                            notification={notification}
                                            onMarkAsRead={handleMarkAsRead}
                                            onDelete={handleDelete}
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDelete(notification.id)
                                            }
                                            className="absolute top-3 right-3 rounded-full p-1 text-second-darkest opacity-0 transition-opacity hover:bg-secondary hover:text-red-500 group-hover:opacity-100"
                                            title="Delete notification"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Pagination */}
                        {notifications.last_page > 1 && (
                            <div className="flex items-center justify-between border-t px-4 py-3">
                                <p className="text-sm text-second-darkest">
                                    Page {notifications.current_page} of{' '}
                                    {notifications.last_page}
                                </p>
                                <div className="flex gap-2">
                                    {notifications.prev_page_url && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                router.visit(
                                                    notifications.prev_page_url!,
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            Previous
                                        </Button>
                                    )}
                                    {notifications.next_page_url && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={handleLoadMore}
                                        >
                                            Next
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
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
