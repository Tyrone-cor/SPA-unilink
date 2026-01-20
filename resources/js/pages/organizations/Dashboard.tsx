import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { Organization } from '@/types/organization';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    FileText,
    Heart,
    MessageSquare,
    TrendingUp,
    UserPlus,
    Users,
} from 'lucide-react';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface Stats {
    total_members: number;
    total_posts: number;
    total_reactions: number;
    total_comments: number;
    pending_members: number;
}

interface RecentMember {
    id: number;
    name: string;
    avatar: string | null;
    joined_at: string;
    role: string;
}

interface RecentPost {
    id: number;
    title: string | null;
    content: string;
    created_at: string;
    user: {
        id: number;
        name: string;
    };
    reactions_count: number;
    comments_count: number;
}

interface MonthlyGrowth {
    month: string;
    new_members: number;
    new_posts: number;
}

interface OrganizationDashboardProps {
    organization: Organization & {
        logo_url?: string | null;
    };
    stats: Stats;
    recentMembers: RecentMember[];
    recentPosts: RecentPost[];
    monthlyGrowth: MonthlyGrowth[];
}

export default function OrganizationDashboard({
    organization,
    stats,
    recentMembers,
    recentPosts,
    monthlyGrowth,
}: OrganizationDashboardProps) {
    const getRoleBadgeColor = (role: string) => {
        switch (role) {
            case 'president':
                return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
            case 'vice_president':
                return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
            case 'secretary':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
            case 'treasurer':
                return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300';
            case 'officer':
                return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300';
            default:
                return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300';
        }
    };

    const formatRoleName = (role: string) => {
        return role.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    };

    // Calculate max values for the simple bar chart
    const maxNewMembers = Math.max(
        ...monthlyGrowth.map((m) => m.new_members),
        1,
    );
    const maxNewPosts = Math.max(...monthlyGrowth.map((m) => m.new_posts), 1);

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Organizations', href: '/organizations' },
                {
                    title: organization.name,
                    href: `/organizations/${organization.slug}`,
                },
                {
                    title: 'Dashboard',
                    href: `/organizations/${organization.slug}/dashboard`,
                },
            ]}
        >
            <Head title={`${organization.name} Dashboard`} />

            <div className="space-y-3 mx-2 sm:mx-0 sm:space-y-6 p-2 !px-0 sm:p-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="mb-2"
                        >
                            <Link href={`/organizations/${organization.slug}`}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Back to Organization
                            </Link>
                        </Button>
                        <div className="flex items-center gap-3">
                            <Avatar className="h-12 w-12 rounded-lg">
                                <AvatarImage
                                    src={
                                        organization.logo_url || DEFAULT_AVATAR
                                    }
                                    alt={organization.name}
                                    className="object-cover"
                                />
                                <AvatarFallback className="rounded-lg bg-primary/10 text-lg font-semibold text-primary">
                                    <img
                                        src={DEFAULT_AVATAR}
                                        alt={organization.name}
                                        className="h-full w-full rounded-lg object-cover"
                                    />
                                </AvatarFallback>
                            </Avatar>
                            <div>
                                <h1 className="text-2xl font-bold text-foreground">
                                    Dashboard
                                </h1>
                                <p className="text-muted-foreground">
                                    {organization.name}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-5">
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="rounded-lg bg-primary/10 p-2">
                                    <Users className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold">
                                        {stats.total_members}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Members
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="rounded-lg bg-blue-500/10 p-2">
                                    <FileText className="h-5 w-5 text-blue-500" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold">
                                        {stats.total_posts}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Posts
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="rounded-lg bg-rose-500/10 p-2">
                                    <Heart className="h-5 w-5 text-rose-500" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold">
                                        {stats.total_reactions}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Reactions
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="rounded-lg bg-amber-500/10 p-2">
                                    <MessageSquare className="h-5 w-5 text-amber-500" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold">
                                        {stats.total_comments}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Comments
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="rounded-lg bg-violet-500/10 p-2">
                                    <UserPlus className="h-5 w-5 text-violet-500" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold">
                                        {stats.pending_members}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Pending
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Content Grid */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Monthly Growth Chart */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <TrendingUp className="h-5 w-5" />
                                Monthly Growth
                            </CardTitle>
                            <CardDescription>
                                New members and posts over the last 6 months
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-6">
                                {/* Members Growth */}
                                <div>
                                    <p className="mb-3 text-sm font-medium text-muted-foreground">
                                        New Members
                                    </p>
                                    <div className="space-y-2">
                                        {monthlyGrowth.map((month, index) => (
                                            <div
                                                key={`members-${index}`}
                                                className="flex items-center gap-3"
                                            >
                                                <span className="w-16 shrink-0 text-xs text-muted-foreground">
                                                    {month.month}
                                                </span>
                                                <div className="h-6 flex-1 overflow-hidden rounded bg-muted">
                                                    <div
                                                        className="h-full bg-primary transition-all"
                                                        style={{
                                                            width: `${(month.new_members / maxNewMembers) * 100}%`,
                                                        }}
                                                    />
                                                </div>
                                                <span className="w-8 text-right text-sm font-medium">
                                                    {month.new_members}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Posts Growth */}
                                <div>
                                    <p className="mb-3 text-sm font-medium text-muted-foreground">
                                        New Posts
                                    </p>
                                    <div className="space-y-2">
                                        {monthlyGrowth.map((month, index) => (
                                            <div
                                                key={`posts-${index}`}
                                                className="flex items-center gap-3"
                                            >
                                                <span className="w-16 shrink-0 text-xs text-muted-foreground">
                                                    {month.month}
                                                </span>
                                                <div className="h-6 flex-1 overflow-hidden rounded bg-muted">
                                                    <div
                                                        className="h-full bg-blue-500 transition-all"
                                                        style={{
                                                            width: `${(month.new_posts / maxNewPosts) * 100}%`,
                                                        }}
                                                    />
                                                </div>
                                                <span className="w-8 text-right text-sm font-medium">
                                                    {month.new_posts}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Recent Members */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <UserPlus className="h-5 w-5" />
                                Recent Members
                            </CardTitle>
                            <CardDescription>
                                Members who joined in the last 30 days
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {recentMembers.length > 0 ? (
                                <div className="space-y-3">
                                    {recentMembers.map((member) => (
                                        <div
                                            key={member.id}
                                            className="flex items-center gap-3"
                                        >
                                            <Avatar className="!h-8 !w-8">
                                                <AvatarImage
                                                    src={
                                                        member.avatar ||
                                                        DEFAULT_AVATAR
                                                    }
                                                />
                                                <AvatarFallback className="text-xs">
                                                    <img
                                                        src={DEFAULT_AVATAR}
                                                        alt={member.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {member.name}
                                                </p>
                                                <div className="flex items-center gap-2">
                                                    <Badge
                                                        variant="secondary"
                                                        className={`text-xs ${getRoleBadgeColor(member.role)}`}
                                                    >
                                                        {formatRoleName(
                                                            member.role,
                                                        )}
                                                    </Badge>
                                                </div>
                                            </div>
                                            <span className="text-xs text-muted-foreground">
                                                {new Date(
                                                    member.joined_at,
                                                ).toLocaleDateString()}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="py-4 text-center text-sm text-muted-foreground">
                                    No new members in the last 30 days
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Recent Posts */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            Recent Posts
                        </CardTitle>
                        <CardDescription>
                            Latest posts from the organization
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {recentPosts.length > 0 ? (
                            <div className="space-y-4">
                                {recentPosts.map((post) => (
                                    <div
                                        key={post.id}
                                        className="flex items-start gap-4 rounded-lg p-3 transition-colors hover:bg-muted/50"
                                    >
                                        <div className="min-w-0 flex-1">
                                            {post.title && (
                                                <h4 className="truncate font-medium text-foreground">
                                                    {post.title}
                                                </h4>
                                            )}
                                            <p className="line-clamp-2 text-sm text-muted-foreground">
                                                {post.content}
                                            </p>
                                            <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                                                <span>{post.user.name}</span>
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="h-3 w-3" />
                                                    {new Date(
                                                        post.created_at,
                                                    ).toLocaleDateString()}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Heart className="h-3 w-3" />
                                                    {post.reactions_count}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <MessageSquare className="h-3 w-3" />
                                                    {post.comments_count}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                No posts yet
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
