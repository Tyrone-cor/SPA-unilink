import { UnilinkFeed } from '@/components/feed/unilink-feed';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AppLayout from '@/layouts/app-layout';
import {
    Campus,
    CampusGroup,
    CampusOfficer,
    CampusOrganization,
    CampusStats,
    CampusStudent,
    PaginatedFeedItems,
} from '@/types/university';
import { Head, InfiniteScroll, Link, router } from '@inertiajs/react';
import {
    Award,
    Building2,
    Loader2,
    MapPin,
    MessageSquare,
    UserCheck,
    Users,
} from 'lucide-react';
import { useState } from 'react';

interface CampusShowProps {
    campus: Campus;
    stats: CampusStats;
    organizations: CampusOrganization[];
    groups: CampusGroup[];
    students: CampusStudent[];
    officers: CampusOfficer[];
    posts: PaginatedFeedItems;
}

export default function CampusShow({
    campus,
    stats,
    organizations,
    groups,
    students,
    officers,
    posts,
}: CampusShowProps) {
    const [activeTab, setActiveTab] = useState('posts');

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'University', href: '/university' },
                { title: 'Campuses', href: '/university/campuses' },
                {
                    title: campus.name,
                    href: `/university/campuses/${campus.id}`,
                },
            ]}
        >
            <Head title={campus.name} />

            <div className="mt-2 sm:mt-6 sm:mx-0 space-y-3 sm:space-y-6">
                <div className='mx-2'>
                    {/* Campus Header */}
                    <div className="overflow-hidden mb-2 rounded-lg bg-card shadow-sm">
                        {/* Campus Image */}
                        <div className="relative h-48 bg-secondary sm:h-64">
                            <img
                                src={campus.image_path}
                                alt={campus.name}
                                className="h-full w-full object-cover"
                                loading="eager"
                            />
                            {campus.is_main_campus && (
                                <div className="absolute top-4 left-4">
                                    <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground">
                                        Main Campus
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Campus Info */}
                        <div className="p-4 sm:p-6">
                            <h1 className="mb-2 text-2xl font-bold text-foreground sm:text-3xl">
                                {campus.name}
                            </h1>
                            {campus.description && (
                                <p className="mb-4 text-muted-foreground">
                                    {campus.description}
                                </p>
                            )}
                            {campus.address && (
                                <div className="flex items-start gap-2">
                                    <MapPin className="mt-0.5 h-5 w-5 text-muted-foreground" />
                                    <p className="text-muted-foreground">
                                        {campus.address}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
                        <StatCard
                            icon={
                                <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                            }
                            bgColor="bg-blue-100 dark:bg-blue-900/30"
                            label="Students"
                            value={stats.total_students}
                        />
                        <StatCard
                            icon={
                                <Building2 className="h-6 w-6 text-green-600 dark:text-green-400" />
                            }
                            bgColor="bg-green-100 dark:bg-green-900/30"
                            label="Organizations"
                            value={stats.total_organizations}
                        />
                        <StatCard
                            icon={
                                <Users className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                            }
                            bgColor="bg-purple-100 dark:bg-purple-900/30"
                            label="Groups"
                            value={stats.total_groups}
                        />
                        <StatCard
                            icon={
                                <Award className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                            }
                            bgColor="bg-indigo-100 dark:bg-indigo-900/30"
                            label="Officers"
                            value={stats.total_officers}
                        />
                        <StatCard
                            icon={
                                <MessageSquare className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                            }
                            bgColor="bg-orange-100 dark:bg-orange-900/30"
                            label="Recent Posts"
                            value={stats.recent_posts}
                            colSpan
                        />
                    </div>
                </div>
                

                {/* Tabbed Content */}
                <Tabs
                    value={activeTab}
                    onValueChange={setActiveTab}
                    className="sm:rounded-lg bg-card shadow-sm"
                >
                    <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
                        <TabsTrigger
                            value="posts"
                            className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent"
                        >
                            Posts ({posts.total})
                        </TabsTrigger>
                        <TabsTrigger
                            value="organizations"
                            className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent"
                        >
                            Organizations ({organizations.length})
                        </TabsTrigger>
                        <TabsTrigger
                            value="groups"
                            className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent"
                        >
                            Groups ({groups.length})
                        </TabsTrigger>
                        <TabsTrigger
                            value="students"
                            className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent"
                        >
                            Students ({students.length})
                        </TabsTrigger>
                        <TabsTrigger
                            value="officers"
                            className="rounded-none border-b-2 border-transparent px-4 py-3 data-[state=active]:border-primary data-[state=active]:bg-transparent"
                        >
                            Officers ({officers.length})
                        </TabsTrigger>
                    </TabsList>

                    <div className="bg-background p-2 sm:p-6">
                        {/* Posts Tab */}
                        <TabsContent value="posts" className="m-0">
                            <PostsTab posts={posts} />
                        </TabsContent>

                        {/* Organizations Tab */}
                        <TabsContent value="organizations" className="m-0">
                            <OrganizationsTab organizations={organizations} />
                        </TabsContent>

                        {/* Groups Tab */}
                        <TabsContent value="groups" className="m-0">
                            <GroupsTab groups={groups} />
                        </TabsContent>

                        {/* Students Tab */}
                        <TabsContent value="students" className="m-0">
                            <StudentsTab students={students} />
                        </TabsContent>

                        {/* Officers Tab */}
                        <TabsContent value="officers" className="m-0">
                            <OfficersTab officers={officers} />
                        </TabsContent>
                    </div>
                </Tabs>
            </div>
        </AppLayout>
    );
}

interface StatCardProps {
    icon: React.ReactNode;
    bgColor: string;
    label: string;
    value: number;
    colSpan?: boolean;
}

function StatCard({ icon, bgColor, label, value, colSpan }: StatCardProps) {
    return (
        <div
            className={`rounded-lg bg-card p-2 sm:p-4 shadow-sm ${colSpan ? 'col-span-2 lg:col-span-1' : ''}`}
        >
            <div className="flex items-center gap-4">
                <div className={`rounded-full p-3 ${bgColor}`}>{icon}</div>
                <div>
                    <p className="text-sm font-medium text-muted-foreground">
                        {label}
                    </p>
                    <p className="text-2xl font-bold text-foreground">
                        {value.toLocaleString()}
                    </p>
                </div>
            </div>
        </div>
    );
}

function PostsTab({ posts }: { posts: PaginatedFeedItems }) {
    if (posts.data.length === 0) {
        return (
            <EmptyState
                icon={<MessageSquare className="h-12 w-12" />}
                title="No Posts"
                description="No recent posts from students in this campus."
            />
        );
    }

    return (
        <InfiniteScroll
            data="posts"
            endElement="#feed-scroll-trigger"
            loading={
                <div className="flex justify-center p-4">
                    <Loader2 className="!h-6 !w-6 animate-spin text-primary" />
                </div>
            }
        >
            <div className="space-y-4">
                {/* UnilinkFeed displays interactive post cards without composer and filters */}
                <UnilinkFeed
                    items={posts.data}
                    showComposer={false}
                    showFilters={false}
                    hasMorePages={(posts.current_page ?? 1) < (posts.last_page ?? 1)}
                />
            </div>
        </InfiniteScroll>
    );
}

function OrganizationsTab({
    organizations,
}: {
    organizations: CampusOrganization[];
}) {
    if (organizations.length === 0) {
        return (
            <EmptyState
                icon={<Building2 className="h-12 w-12" />}
                title="No Organizations"
                description="No organizations are currently registered for this campus."
            />
        );
    }

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {organizations.map((org) => (
                <div
                    key={org.id}
                    className="overflow-hidden rounded-lg bg-card shadow-sm transition-shadow hover:shadow-md"
                >
                    {/* Cover Image */}
                    <div className="relative h-24 bg-gradient-to-r from-blue-500 to-purple-600 sm:h-32">
                        {org.cover_image && (
                            <img
                                src={org.cover_image}
                                alt={org.name}
                                className="h-full w-full object-cover"
                            />
                        )}
                        {/* Logo */}
                        <div className="absolute -bottom-4 left-3 sm:-bottom-6 sm:left-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-card shadow-md sm:h-12 sm:w-12">
                                {org.logo ? (
                                    <img
                                        src={org.logo}
                                        alt={org.name}
                                        className="h-8 w-8 rounded-lg object-cover sm:h-10 sm:w-10"
                                    />
                                ) : (
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 sm:h-10 sm:w-10 dark:bg-blue-900">
                                        <span className="text-xs font-semibold text-blue-600 sm:text-sm dark:text-blue-300">
                                            {org.name.substring(0, 2)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-3 pt-6 sm:p-4 sm:pt-8">
                        <div className="mb-2 flex items-start justify-between">
                            <h3 className="truncate pr-2 text-base font-semibold text-foreground sm:text-lg">
                                {org.name}
                            </h3>
                            <span className="shrink-0 text-xs text-muted-foreground sm:text-sm">
                                {org.active_members_count} members
                            </span>
                        </div>

                        {org.description && (
                            <p className="mb-3 line-clamp-2 text-xs text-muted-foreground sm:mb-4 sm:text-sm">
                                {org.description.length > 100
                                    ? `${org.description.substring(0, 100)}...`
                                    : org.description}
                            </p>
                        )}

                        {org.creator && (
                            <p className="mb-3 text-xs text-muted-foreground sm:mb-4">
                                Created by {org.creator.name}
                            </p>
                        )}

                        <Button asChild className="w-full" size="sm">
                            <Link href={`/organizations/${org.slug}`}>
                                View Details
                            </Link>
                        </Button>
                    </div>
                </div>
            ))}
        </div>
    );
}

function GroupsTab({ groups }: { groups: CampusGroup[] }) {
    if (groups.length === 0) {
        return (
            <EmptyState
                icon={<Users className="h-12 w-12" />}
                title="No Groups"
                description="No student groups are currently active for this campus."
            />
        );
    }

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => (
                <div
                    key={group.id}
                    className="overflow-hidden rounded-lg bg-card shadow-sm transition-shadow hover:shadow-md"
                >
                    {/* Cover Image */}
                    <div className="relative h-24 bg-gradient-to-r from-green-500 to-blue-600 sm:h-32">
                        {group.cover_image && (
                            <img
                                src={group.cover_image}
                                alt={group.name}
                                className="h-full w-full object-cover"
                            />
                        )}
                        {/* Visibility Badge */}
                        <div className="absolute top-2 right-2 sm:top-3 sm:right-3">
                            <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium sm:px-2.5 ${
                                    group.visibility === 'public'
                                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                                }`}
                            >
                                {group.visibility.charAt(0).toUpperCase() +
                                    group.visibility.slice(1)}
                            </span>
                        </div>
                    </div>

                    <div className="p-3 sm:p-4">
                        {/* Group Logo and Info */}
                        <div className="-mt-3 mb-3 flex items-start gap-2 sm:-mt-4 sm:gap-3">
                            <div className="shrink-0">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-card bg-card shadow-md sm:h-12 sm:w-12">
                                    {group.logo ? (
                                        <img
                                            src={group.logo}
                                            alt={group.name}
                                            className="h-8 w-8 rounded-lg object-cover sm:h-10 sm:w-10"
                                        />
                                    ) : (
                                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 sm:h-10 sm:w-10 dark:bg-blue-900">
                                            <span className="text-xs font-bold text-blue-600 sm:text-sm dark:text-blue-300">
                                                {group.name.substring(0, 2)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="min-w-0 flex-1 pt-1 sm:pt-2">
                                <h3 className="truncate text-base font-semibold text-foreground sm:text-lg">
                                    {group.name}
                                </h3>
                                {group.organization && (
                                    <p className="truncate text-xs text-muted-foreground sm:text-sm">
                                        {group.organization.name}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Description */}
                        {group.description && (
                            <p className="mb-3 line-clamp-2 text-xs text-muted-foreground sm:text-sm">
                                {group.description}
                            </p>
                        )}

                        {/* Stats */}
                        <div className="mb-3 flex items-center justify-between text-xs text-muted-foreground sm:text-sm">
                            <div className="flex items-center">
                                <Users className="mr-1 h-3 w-3 sm:h-4 sm:w-4" />
                                {group.active_members_count} members
                            </div>
                            {group.creator && group.visibility === 'public' && (
                                <span className="ml-2 truncate">
                                    {group.creator.name}
                                </span>
                            )}
                        </div>

                        <Button asChild className="w-full" size="sm">
                            <Link href={`/groups/${group.slug}`}>
                                View Group
                            </Link>
                        </Button>
                    </div>
                </div>
            ))}
        </div>
    );
}

function StudentsTab({ students }: { students: CampusStudent[] }) {
    if (students.length === 0) {
        return (
            <EmptyState
                icon={<Users className="h-12 w-12" />}
                title="No Students"
                description="No students are currently registered for this campus."
            />
        );
    }

    return (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {students.map((student) => (
                <UserCard key={student.id} user={student} />
            ))}
        </div>
    );
}

function OfficersTab({ officers }: { officers: CampusOfficer[] }) {
    if (officers.length === 0) {
        return (
            <EmptyState
                icon={<Award className="h-12 w-12" />}
                title="No Officers"
                description="No organization officers are currently registered for this campus."
            />
        );
    }

    return (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {officers.map((officer, index) => (
                <OfficerCard key={`${officer.id}-${index}`} officer={officer} />
            ))}
        </div>
    );
}

interface UserCardProps {
    user: CampusStudent;
}

function UserCard({ user }: UserCardProps) {
    const handleFollow = () => {
        router.post(
            `/users/${user.id}/follow`,
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleUnfollow = () => {
        router.delete(`/users/${user.id}/unfollow`, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    return (
        <div className="rounded-lg bg-card p-3 text-center shadow-sm transition-shadow hover:shadow-md sm:p-4">
            {/* Profile Picture */}
            <div className="relative mb-3">
                <img
                    src={user.avatar || '/default-avatar.svg'}
                    alt={user.name}
                    className="mx-auto h-16 w-16 rounded-full border-2 border-card object-cover shadow-md sm:h-20 sm:w-20 sm:border-4"
                />
            </div>

            {/* Student Info */}
            <div className="mb-3 space-y-1">
                <h4 className="truncate text-sm font-semibold text-foreground sm:text-base">
                    {user.name}
                </h4>
                {user.course_program && (
                    <p className="truncate text-xs font-medium text-muted-foreground sm:text-sm">
                        {user.course_program}
                    </p>
                )}
                {user.year_level && (
                    <p className="text-xs text-muted-foreground">
                        {user.year_level}
                    </p>
                )}
                {user.college_department && (
                    <p className="truncate text-xs text-muted-foreground">
                        {user.college_department}
                    </p>
                )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
                <Button asChild size="sm" className="w-full">
                    <Link href={user.profile_url}>View Profile</Link>
                </Button>
                {user.is_following ? (
                    <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={handleUnfollow}
                    >
                        <UserCheck className="mr-1 h-3 w-3" />
                        Connected
                    </Button>
                ) : (
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={handleFollow}
                    >
                        Connect
                    </Button>
                )}
            </div>
        </div>
    );
}

interface OfficerCardProps {
    officer: CampusOfficer;
}

function OfficerCard({ officer }: OfficerCardProps) {
    const handleFollow = () => {
        router.post(
            `/users/${officer.id}/follow`,
            {},
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleUnfollow = () => {
        router.delete(`/users/${officer.id}/unfollow`, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const formatRole = (role: string) => {
        return role
            .split('_')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    return (
        <div className="rounded-lg bg-card p-3 shadow-sm transition-shadow hover:shadow-md sm:p-4">
            {/* Profile Picture */}
            <div className="relative mb-3">
                <img
                    src={officer.avatar || '/default-avatar.svg'}
                    alt={officer.name}
                    className="mx-auto h-16 w-16 rounded-full border-2 border-card object-cover shadow-md sm:h-20 sm:w-20 sm:border-4"
                />
            </div>

            {/* Officer Info */}
            <div className="mb-3 space-y-1 text-center">
                <h4
                    className="truncate text-sm font-semibold text-foreground sm:text-base"
                    title={officer.name}
                >
                    {officer.name}
                </h4>

                <p
                    className="truncate text-xs font-medium text-muted-foreground sm:text-sm"
                    title={officer.organization.name}
                >
                    {officer.organization.name}
                </p>

                <div className="flex justify-center">
                    <span className="inline-flex max-w-full items-center rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800 sm:px-3 sm:py-1 dark:bg-indigo-900 dark:text-indigo-300">
                        <span className="truncate">
                            {formatRole(officer.pivot_role)}
                        </span>
                    </span>
                </div>

                {officer.course_program && (
                    <p
                        className="truncate text-xs text-muted-foreground"
                        title={officer.course_program}
                    >
                        {officer.course_program}
                    </p>
                )}

                {officer.year_level && (
                    <p className="text-xs text-muted-foreground">
                        {officer.year_level} Year
                    </p>
                )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
                <Button asChild size="sm" className="w-full">
                    <Link href={officer.profile_url}>View Profile</Link>
                </Button>
                {officer.is_following ? (
                    <Button
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={handleUnfollow}
                    >
                        <UserCheck className="mr-1 h-3 w-3" />
                        Connected
                    </Button>
                ) : (
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={handleFollow}
                    >
                        Connect
                    </Button>
                )}
            </div>
        </div>
    );
}

interface EmptyStateProps {
    icon: React.ReactNode;
    title: string;
    description: string;
}

function EmptyState({ icon, title, description }: EmptyStateProps) {
    return (
        <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex justify-center text-muted-foreground">
                {icon}
            </div>
            <h3 className="mb-2 text-lg font-medium text-foreground">
                {title}
            </h3>
            <p className="text-muted-foreground">{description}</p>
        </div>
    );
}
