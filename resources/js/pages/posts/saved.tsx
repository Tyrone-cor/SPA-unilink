import { UnilinkFeed } from '@/components/feed/unilink-feed';
import { type FeedItem, type PostComposerOptions } from '@/components/feed/types';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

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
    feed: FeedItem[];
    postComposer: PostComposerOptions;
}

export default function SavedPosts({ feed, postComposer }: SavedPostsProps) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Saved posts" />
            <div className="flex flex-1 flex-col gap-4 pt-1 sm:pt-4 sm:gap-5">
                <UnilinkFeed items={feed} composer={postComposer} />
            </div>
        </AppLayout>
    );
}
