import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Clock, Check, X, FileText, Users, AlertCircle } from 'lucide-react';
import { Group } from '@/types/group';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useCallback, useState } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface Post {
    id: number;
    title: string;
    content: string;
    type: string;
    images: string[];
    created_at: string;
    user: {
        id: number;
        name: string;
        email: string;
        avatar: string | null;
    };
    post_method?: {
        name: string;
    };
    tags?: Array<{
        id: number;
        name: string;
        color: string;
    }>;
    file_attachments?: Array<{
        id: number;
        original_filename: string;
        formatted_size: string;
        url: string;
    }>;
}

interface PaginatedPosts {
    data: Post[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
}

interface PendingPostsProps {
    group: Group;
    pendingPosts: PaginatedPosts;
    stats: {
        pending: number;
        approved: number;
        rejected: number;
    };
}

export default function PendingPosts({ group, pendingPosts, stats }: PendingPostsProps) {
    const [processingPost, setProcessingPost] = useState<number | null>(null);

    const handleApprovePost = useCallback((postId: number) => {
        setProcessingPost(postId);
        router.post(`/groups/${group.slug}/posts/${postId}/approve`, {}, {
            preserveScroll: true,
            onFinish: () => setProcessingPost(null),
        });
    }, [group.slug]);

    const handleRejectPost = useCallback((postId: number) => {
        if (!confirm('Are you sure you want to reject this post?')) return;
        setProcessingPost(postId);
        router.post(`/groups/${group.slug}/posts/${postId}/reject`, {}, {
            preserveScroll: true,
            onFinish: () => setProcessingPost(null),
        });
    }, [group.slug]);

    const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
    };

    const formatTimeAgo = (date: string) => {
        const diff = Date.now() - new Date(date).getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        if (days > 0) return `${days}d ago`;
        const hours = Math.floor(diff / (1000 * 60 * 60));
        if (hours > 0) return `${hours}h ago`;
        const minutes = Math.floor(diff / (1000 * 60));
        return minutes > 0 ? `${minutes}m ago` : 'just now';
    };

    return (
        <AppLayout breadcrumbs={[
            { title: 'Groups', href: '/groups' },
            { title: group.name, href: `/groups/${group.slug}` },
            { title: 'Pending Posts', href: `/groups/${group.slug}/pending-posts` },
        ]}>
            <Head title={`${group.name} - Pending Posts`} />

            <div className="p-4 sm:p-6 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Pending Posts</h1>
                        <p className="text-muted-foreground mt-1">{group.name} - Posts awaiting approval</p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href={`/groups/${group.slug}`}>
                                Back to Group
                            </Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link href={`/groups/${group.slug}/members`}>
                                <Users className="w-4 h-4 mr-1" />
                                Manage Members
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                        <CardContent className="p-4 flex items-center gap-4">
                            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
                                <Clock className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Pending Posts</p>
                                <p className="text-2xl font-bold">{stats.pending}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4 flex items-center gap-4">
                            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
                                <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Approved Posts</p>
                                <p className="text-2xl font-bold">{stats.approved}</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4 flex items-center gap-4">
                            <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
                                <X className="w-5 h-5 text-red-600 dark:text-red-400" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Rejected Posts</p>
                                <p className="text-2xl font-bold">{stats.rejected}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Pending Posts List */}
                {pendingPosts.data.length > 0 ? (
                    <div className="space-y-4">
                        {pendingPosts.data.map((post) => (
                            <Card key={post.id} className="overflow-hidden">
                                {/* Post Header */}
                                <div className="p-4 border-b bg-yellow-50 dark:bg-yellow-900/20">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarImage src={post.user.avatar || DEFAULT_AVATAR} alt={post.user.name} />
                                                <AvatarFallback>
                                                    <img src={DEFAULT_AVATAR} alt={post.user.name} className="h-full w-full object-cover" />
                                                </AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <h3 className="text-sm font-medium">{post.user.name}</h3>
                                                <p className="text-sm text-muted-foreground">{formatTimeAgo(post.created_at)}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                                                Pending Approval
                                            </Badge>
                                            <Badge variant="secondary" className="capitalize">
                                                {post.type}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>

                                {/* Post Content */}
                                <CardContent className="p-4">
                                    {post.title && (
                                        <h2 className="text-lg font-semibold mb-2">{post.title}</h2>
                                    )}

                                    {/* Post Method and Tags */}
                                    {(post.post_method || (post.tags && post.tags.length > 0)) && (
                                        <div className="flex flex-wrap items-center gap-2 mb-3">
                                            {post.post_method && (
                                                <Badge variant="outline">{post.post_method.name}</Badge>
                                            )}
                                            {post.tags?.map((tag) => (
                                                <Badge
                                                    key={tag.id}
                                                    style={{ backgroundColor: tag.color }}
                                                    className="text-white"
                                                >
                                                    {tag.name}
                                                </Badge>
                                            ))}
                                        </div>
                                    )}

                                    <div className="text-foreground whitespace-pre-wrap mb-4">
                                        {post.content}
                                    </div>

                                    {/* Post Images */}
                                    {post.images && post.images.length > 0 && (
                                        <div className="mb-4">
                                            <div className={`grid gap-2 ${
                                                post.images.length === 1 ? 'grid-cols-1' :
                                                post.images.length === 2 ? 'grid-cols-2' :
                                                'grid-cols-2 md:grid-cols-3'
                                            }`}>
                                                {post.images.map((image, index) => (
                                                    <img
                                                        key={index}
                                                        src={image}
                                                        alt={`Post image ${index + 1}`}
                                                        className="rounded-lg object-cover h-32 w-full"
                                                    />
                                                ))}
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-2">
                                                {post.images.length} {post.images.length === 1 ? 'image' : 'images'}
                                            </p>
                                        </div>
                                    )}

                                    {/* Post Attachments */}
                                    {post.file_attachments && post.file_attachments.length > 0 && (
                                        <div className="mb-4">
                                            <h4 className="text-sm font-medium mb-2">Attachments:</h4>
                                            <div className="space-y-2">
                                                {post.file_attachments.map((attachment) => (
                                                    <div key={attachment.id} className="flex items-center gap-2 p-2 bg-muted rounded-md">
                                                        <FileText className="w-4 h-4 text-muted-foreground" />
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-sm font-medium truncate">{attachment.original_filename}</p>
                                                            <p className="text-xs text-muted-foreground">{attachment.formatted_size}</p>
                                                        </div>
                                                        <a
                                                            href={attachment.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-sm text-primary hover:underline"
                                                        >
                                                            Download
                                                        </a>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Post Meta */}
                                    <div className="text-sm text-muted-foreground">
                                        Posted {formatDate(post.created_at)}
                                    </div>
                                </CardContent>

                                {/* Moderation Actions */}
                                <div className="px-4 py-3 bg-muted/50 border-t flex items-center justify-between">
                                    <div className="text-sm text-muted-foreground">
                                        <strong>Moderation Required:</strong> This post needs your approval before it becomes visible to group members.
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="default"
                                            size="sm"
                                            onClick={() => handleApprovePost(post.id)}
                                            disabled={processingPost === post.id}
                                        >
                                            <Check className="w-4 h-4 mr-1" />
                                            Approve
                                        </Button>
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            onClick={() => handleRejectPost(post.id)}
                                            disabled={processingPost === post.id}
                                        >
                                            <X className="w-4 h-4 mr-1" />
                                            Reject
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        ))}

                        {/* Pagination */}
                        {pendingPosts.last_page > 1 && (
                            <div className="flex justify-center gap-2 mt-6">
                                {pendingPosts.links.map((link, index) => (
                                    <Button
                                        key={index}
                                        variant={link.active ? 'default' : 'outline'}
                                        size="sm"
                                        disabled={!link.url}
                                        onClick={() => link.url && router.visit(link.url)}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <Card className="p-12 text-center">
                        <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-2 text-sm font-medium">No pending posts</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            All posts in this group have been reviewed. New posts requiring approval will appear here.
                        </p>
                        <div className="mt-6">
                            <Button asChild>
                                <Link href={`/groups/${group.slug}`}>
                                    Back to Group
                                </Link>
                            </Button>
                        </div>
                    </Card>
                )}

                {/* Moderation Guidelines */}
                <Alert className="border-blue-200 bg-blue-50 dark:border-blue-800/50 dark:bg-blue-900/20">
                    <AlertCircle className="!h-4 !w-4 text-blue-600 dark:text-blue-400" />
                    <AlertTitle className="text-blue-900 dark:text-blue-100">📋 Moderation Guidelines</AlertTitle>
                    <AlertDescription>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4 text-sm text-blue-800 dark:text-blue-200">
                            <div>
                                <h4 className="font-semibold mb-2">✅ Approve posts that:</h4>
                                <ul className="list-disc list-inside space-y-1">
                                    <li>Are relevant to the group's purpose</li>
                                    <li>Follow community guidelines</li>
                                    <li>Contribute positively to discussions</li>
                                    <li>Share valuable resources or information</li>
                                </ul>
                            </div>
                            <div>
                                <h4 className="font-semibold mb-2">❌ Reject posts that:</h4>
                                <ul className="list-disc list-inside space-y-1">
                                    <li>Contain spam or promotional content</li>
                                    <li>Are off-topic or irrelevant</li>
                                    <li>Violate community standards</li>
                                    <li>Contain inappropriate content</li>
                                </ul>
                            </div>
                        </div>
                    </AlertDescription>
                </Alert>
            </div>
        </AppLayout>
    );
}
