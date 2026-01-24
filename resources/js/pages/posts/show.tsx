import { type FeedItem } from '@/components/feed/types';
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
        title: 'View Post',
        href: '#',
    },
];

interface PostShowProps {
    post: { data: Record<string, unknown> };
}

export default function PostShow({ post }: PostShowProps) {
    // Extract the actual post data from the wrapped resource
    const postData = post.data;
    
    // Transform the post data to match the expected FeedItem structure
    const feedItem: FeedItem = {
        id: postData.id as number,
        type: 'post',
        created_at: (postData.published_at as string) || new Date().toISOString(),
        data: {
            id: postData.id as number,
            uuid: postData.uuid as string,
            title: (postData.title as string) || '',
            content: postData.content as string,
            body: postData.content as string,
            type: (postData.type as string) || 'general',
            visibility: postData.visibility as string,
            status: (postData.status as string) || 'published',
            is_pinned: (postData.is_pinned as boolean) || false,
            published_at: (postData.published_at as string) || new Date().toISOString(),
            images: (postData.images as string[]) || [],
            raw_images: (postData.raw_images as string[]) || [],
            files: (postData.files as any[]) || [],
            facebook_embed_url: postData.facebook_embed_url as string | undefined,
            user: postData.user as any,
            organization: postData.organization as any,
            group: postData.group as any,
            // Include organization_id and group_id so the feed can determine the correct origin
            // This enables proper profile display (org/group profile instead of user profile)
            organization_id: (postData.organization as any)?.id ?? null,
            group_id: (postData.group as any)?.id ?? null,
            post_method: postData.post_method as any,
            tags: (postData.tags as any[]) || [],
            comments_count: ((postData.counts as any)?.comments as number) || 0,
            reactions_count: ((postData.counts as any)?.reactions as number) || 0,
            shares_count: ((postData.counts as any)?.shares as number) || 0,
            current_user_reaction: (postData.current_user_reaction as string) || null,
            reaction_counts: (postData.reaction_counts as any) || {
                like: 0,
                love: 0,
                haha: 0,
                wow: 0,
                sad: 0,
                angry: 0,
            },
            can_edit: false,
            can_delete: false,
            is_saved: false,
            is_reported: false,
            author: ((postData.user as any)?.name as string) || 'UniLink Member',
        },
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
