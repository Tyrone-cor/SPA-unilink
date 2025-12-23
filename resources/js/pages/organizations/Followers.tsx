import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import { ArrowLeft, Users } from 'lucide-react';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface Follower {
    id: number;
    name: string;
    avatar: string | null;
}

interface OrganizationFollowersProps {
    organization: Organization & {
        logo_url?: string | null;
    };
    followers: {
        data: Follower[];
        current_page: number;
        last_page: number;
        total: number;
        per_page: number;
    };
}

export default function OrganizationFollowers({
    organization,
    followers,
}: OrganizationFollowersProps) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Organizations', href: '/organizations' },
                {
                    title: organization.name,
                    href: `/organizations/${organization.slug}`,
                },
                {
                    title: 'Followers',
                    href: `/organizations/${organization.slug}/followers`,
                },
            ]}
        >
            <Head title={`${organization.name} - Followers`} />

            <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
                {/* Header */}
                <div>
                    <Button asChild variant="ghost" size="sm" className="mb-4">
                        <Link href={`/organizations/${organization.slug}`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Organization
                        </Link>
                    </Button>
                    <div className="flex items-center gap-3">
                        {organization.logo_url && (
                            <img
                                src={organization.logo_url}
                                alt={organization.name}
                                className="h-12 w-12 rounded-lg object-cover"
                            />
                        )}
                        <div>
                            <h1 className="text-2xl font-bold text-foreground">
                                Followers
                            </h1>
                            <p className="text-muted-foreground">
                                {organization.name}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Followers List */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            All Followers
                            <span className="text-sm font-normal text-muted-foreground">
                                ({followers.total})
                            </span>
                        </CardTitle>
                        <CardDescription>
                            People who follow this organization page
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {followers.data.length > 0 ? (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                                    {followers.data.map((follower) => (
                                        <div
                                            key={follower.id}
                                            className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                                        >
                                            <Avatar className="h-10 w-10">
                                                <AvatarImage
                                                    src={
                                                        follower.avatar ||
                                                        DEFAULT_AVATAR
                                                    }
                                                />
                                                <AvatarFallback>
                                                    <img
                                                        src={DEFAULT_AVATAR}
                                                        alt={follower.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0">
                                                <p className="truncate font-medium">
                                                    {follower.name}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Pagination */}
                                {followers.last_page > 1 && (
                                    <div className="flex justify-center gap-2">
                                        {followers.current_page > 1 && (
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                            >
                                                <Link
                                                    href={`/organizations/${organization.slug}/followers?page=${followers.current_page - 1}`}
                                                    preserveScroll
                                                >
                                                    Previous
                                                </Link>
                                            </Button>
                                        )}

                                        <span className="flex items-center px-3 text-sm text-muted-foreground">
                                            Page {followers.current_page} of{' '}
                                            {followers.last_page}
                                        </span>

                                        {followers.current_page <
                                            followers.last_page && (
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                            >
                                                <Link
                                                    href={`/organizations/${organization.slug}/followers?page=${followers.current_page + 1}`}
                                                    preserveScroll
                                                >
                                                    Next
                                                </Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="py-8 text-center text-muted-foreground">
                                No followers yet
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
