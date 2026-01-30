import {
    type PostComposerOptions,
} from '@/components/feed/types';
import { UnilinkFeed } from '@/components/feed/unilink-feed';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

interface ShareShowProps {
    share: any;
    postComposer: PostComposerOptions;
}

export default function ShareShow({ share, postComposer }: ShareShowProps) {
    // Create breadcrumbs based on share context
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: 'Dashboard',
            href: '/',
        },
        {
            title: 'Share',
            href: `/shares/${share.data.uuid}`,
        },
    ];

    // Convert the share to feed format
    const feedItem = {
        id: `share_${share.data.id}`,
        type: 'share',
        data: share.data,
        kind: 'share',
        primaryActor: {
            id: share.data.user.id,
            name: share.data.user.name,
            username: share.data.user.username,
            avatar: share.data.user.avatar,
        },
        uuid: share.data.uuid,
        title: share.data.message || `${share.data.user.name} shared a ${share.data.post ? 'post' : 'scholarship'}`,
        content: share.data.message,
        createdAt: share.created_at || share.data.created_at,
        reactionCounts: share.data.reaction_counts || {
            like: 0,
            love: 0,
            haha: 0,
            wow: 0,
            sad: 0,
            angry: 0,
        },
        commentsCount: share.data.comments_count || 0,
        currentUserReaction: share.data.current_user_reaction,
        canEdit: share.data.can_edit || false,
        canDelete: share.data.can_delete || false,
        isSaved: share.data.is_saved || false,
        // Add shared post or scholarship data if available
        ...(share.data.post && {
            sharedPost: {
                id: share.data.post.id,
                uuid: share.data.post.uuid,
                title: share.data.post.title,
                content: share.data.post.content,
                user: share.data.post.user,
                author: share.data.post.author,
                organization: share.data.post.organization,
                group: share.data.post.group,
                images: share.data.post.images || [],
                files: share.data.post.files || [],
            }
        }),
        ...(share.data.shared_scholarship && {
            sharedScholarship: share.data.shared_scholarship
        }),
    };

    const pageTitle = share.data.post 
        ? `Share: ${share.data.post.title}`
        : share.data.shared_scholarship
        ? `Share: ${share.data.shared_scholarship.title}`
        : 'Share';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={pageTitle} />
            <div className="flex flex-1 flex-col gap-4 pt-1 sm:gap-5 sm:pt-4">
                <UnilinkFeed 
                    items={[feedItem]} 
                    composer={postComposer}
                    hasMorePages={false}
                />
            </div>
        </AppLayout>
    );
}