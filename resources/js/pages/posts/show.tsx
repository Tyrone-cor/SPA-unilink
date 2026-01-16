import { type FeedItem } from '@/components/feed/types';
import { UnilinkFeed } from '@/components/feed/unilink-feed';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
    {
        title: 'View Post',
        href: '#',
    },
];

interface PostShowProps {
    post: Record<string, unknown>;
}

export default function PostShow({ post }: PostShowProps) {
    // Wrap the post in the FeedItem format expected by UnilinkFeed
    const feedItem: FeedItem = {
        id: post.id as number,
        type: 'post',
        data: post,
        created_at: post.published_at as string,
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="View Post" />
            <div className="flex min-h-screen justify-center">
                <div className="flex w-[100%] max-w-[680px] flex-1 flex-col gap-1 pt-4 sm:gap-5">
                    <UnilinkFeed items={[feedItem]} showComposer={false} />
                </div>
            </div>
        </AppLayout>
    );
}
