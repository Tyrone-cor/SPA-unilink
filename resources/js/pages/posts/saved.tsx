import { UnilinkFeed } from '@/components/feed/unilink-feed';
import { type PaginatedFeed, type PostComposerOptions } from '@/components/feed/types';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, InfiniteScroll } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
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
            <div className="flex flex-1 flex-col gap-4 pt-1 sm:pt-4 sm:gap-5">
                <InfiniteScroll
                    data="feed"
                    loading={
                        <div className="flex justify-center p-4">
                            <Loader2 className="!h-6 !w-6 animate-spin text-primary" />
                        </div>
                    }
                >
                    <UnilinkFeed items={feed.data} composer={postComposer} />
                </InfiniteScroll>
            </div>
        </AppLayout>
    );
}
