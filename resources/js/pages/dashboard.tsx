import {
    type PaginatedFeed,
    type PostComposerOptions,
} from '@/components/feed/types';
import { UnilinkFeed } from '@/components/feed/unilink-feed';
import { Alert, AlertDescription } from '@/components/ui/alert';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import { CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: dashboard().url,
    },
];

type DashboardFilters = {
    connected: boolean;
    type: string;
    organization?: string | null;
    with_images: boolean;
    pinned: boolean;
    page: number;
};

type DashboardStats = Record<string, number>;

type Announcement = {
    id?: number | string;
    title: string;
    summary?: string;
    published_at?: string;
};

interface DashboardProps {
    filters: DashboardFilters;
    stats: DashboardStats;
    feed: PaginatedFeed;
    announcements: Announcement[];
    postComposer: PostComposerOptions;
}

export default function Dashboard({ feed, postComposer }: DashboardProps) {
    const { url } = usePage();
    const [showVerifiedMessage, setShowVerifiedMessage] = useState(false);

    useEffect(() => {
        // Check if user just verified their email
        const params = new URLSearchParams(url.split('?')[1]);
        if (params.get('verified') === '1') {
            setShowVerifiedMessage(true);
            // Remove the query param from URL without refresh
            router.visit(dashboard().url, {
                replace: true,
                preserveState: true,
            });
        }
    }, [url]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex min-h-screen justify-center">
                <div className="flex w-[100%] max-w-[680px] flex-1 flex-col gap-1 sm:gap-5">
                    {showVerifiedMessage && (
                        <Alert className="relative border-green-500/50 bg-green-500/10">
                            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                            <AlertDescription className="text-green-700 dark:text-green-300">
                                Your email has been successfully verified.
                                Welcome to Unilink!
                            </AlertDescription>
                            <button
                                onClick={() => setShowVerifiedMessage(false)}
                                className="absolute right-2 top-2 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                aria-label="Dismiss"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </Alert>
                    )}
                    <UnilinkFeed
                        items={feed.data}
                        composer={postComposer}
                        paginationData={feed}
                        paginationPropName="feed"
                    />
                </div>
            </div>
        </AppLayout>
    );
}
