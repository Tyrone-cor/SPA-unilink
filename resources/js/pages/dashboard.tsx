import {
    type PaginatedFeed,
    type PostComposerOptions,
} from '@/components/feed/types';
import { UnilinkFeed } from '@/components/feed/unilink-feed';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { Head, InfiniteScroll } from '@inertiajs/react';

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
    // Calculate if there are more pages available
    const hasMorePages = (feed.current_page ?? 1) < (feed.last_page ?? 1);
    
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex min-h-screen justify-center">
                <div className="flex w-[100%] max-w-[680px] flex-1 flex-col gap-1 sm:gap-5">
                    <InfiniteScroll
                        data="feed"
                        endElement="#feed-scroll-trigger"
                        loading={
                            <div className="flex items-center justify-center py-8">
                                <div className="!h-8 !w-8 animate-spin rounded-full border-b-2 border-primary"></div>
                            </div>
                        }
                    >
                        <UnilinkFeed
                            items={feed.data}
                            composer={postComposer}
                            hasMorePages={hasMorePages}
                        />
                    </InfiniteScroll>
                </div>
            </div>
        </AppLayout>
    );
}
