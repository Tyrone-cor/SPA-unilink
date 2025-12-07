import { UnilinkFeed } from '@/components/feed/unilink-feed';
import { type PaginatedFeed, type PostComposerOptions } from '@/components/feed/types';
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
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="flex items-center justify-center min-h-screen">
                <div className="flex flex-1 flex-col gap-4 pt-1 w-[100%] max-w-[680px] sm:pt-4 sm:gap-5">
                    <InfiniteScroll 
                        data="feed"
                        loading={
                            <div className="flex items-center justify-center py-8">
                                <div className="animate-spin rounded-full !h-8 !w-8 border-b-2 border-primary"></div>
                            </div>
                        }
                    >
                        <UnilinkFeed items={feed.data} composer={postComposer} />
                    </InfiniteScroll>
                </div>
            </div>
        </AppLayout>
    );
}
