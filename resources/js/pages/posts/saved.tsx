import {
    type PaginatedFeed,
    type PostComposerOptions,
} from '@/components/feed/types';
import { UnilinkFeed } from '@/components/feed/unilink-feed';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, InfiniteScroll } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/',
    },
    {
        title: 'Saved posts',
        href: '/saved-posts',
    },
];

interface SavedPostsProps {
    feed: PaginatedFeed;
    postComposer: PostComposerOptions;
}

export default function SavedPosts({ feed, postComposer }: SavedPostsProps) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Saved posts" />
            <div className="flex flex-1 flex-col gap-4 pt-1 sm:gap-5 sm:pt-4">
                <InfiniteScroll
                    data="feed"
                    endElement="#feed-scroll-trigger"
                    loading={
                        <div className="flex justify-center p-4">
                            <Loader2 className="!h-6 !w-6 animate-spin text-primary" />
                        </div>
                    }
                >
                    <UnilinkFeed items={feed.data} composer={postComposer} hasMorePages={(feed.current_page ?? 1) < (feed.last_page ?? 1)} />
                </InfiniteScroll>
            </div>
        </AppLayout>
    );
}
