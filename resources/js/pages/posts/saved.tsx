import {
    type PaginatedFeed,
    type PostComposerOptions,
} from '@/components/feed/types';
import { UnilinkFeed } from '@/components/feed/unilink-feed';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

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
                <UnilinkFeed
                    items={feed.data}
                    composer={postComposer}
                    paginationData={feed}
                    paginationPropName="feed"
                />
            </div>
        </AppLayout>
    );
}
