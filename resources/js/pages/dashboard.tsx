import {
    type PaginatedFeed,
    type PostComposerOptions,
} from '@/components/feed/types';
import { UnilinkFeed } from '@/components/feed/unilink-feed';
import AppLayout from '@/layouts/app-layout';
import { dashboard } from '@/routes';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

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
            <div className="flex min-h-screen justify-center">
                <div className="flex w-[100%] max-w-[680px] flex-1 flex-col gap-1 sm:gap-5">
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
