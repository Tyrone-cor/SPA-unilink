import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Award, Building2, MapPin, MessageSquare, UserCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UnilinkFeed } from '@/components/feed/unilink-feed';
import type { FeedItem } from '@/components/feed/types';
import {
    Campus,
    CampusGroup,
    CampusOfficer,
    CampusOrganization,
    CampusStats,
    CampusStudent,
    PaginatedFeedItems,
} from '@/types/university';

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
                { title: campus.name, href: `/university/campuses/${campus.id}` },
            ]}
        >
            <Head title={campus.name} />

            <div className="space-y-6 mt-6">
                {/* Campus Header */}
                <div className="bg-card rounded-lg shadow-sm overflow-hidden">
                    {/* Campus Image */}
                    <div className="relative h-48 sm:h-64 bg-secondary">
                        <img
                            src={campus.image_path}
                            alt={campus.name}
                            className="w-full h-full object-cover"
                            loading="eager"
                        />
                        {campus.is_main_campus && (
                            <div className="absolute top-4 left-4">
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary text-primary-foreground">
                                    Main Campus
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Campus Info */}
                    <div className="p-4 sm:p-6">
                        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">{campus.name}</h1>
                        {campus.description && (
                            <p className="text-muted-foreground mb-4">{campus.description}</p>
                        )}
                        {campus.address && (
                            <div className="flex items-start gap-2">
                                <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                                <p className="text-muted-foreground">{campus.address}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Statistics Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                    <StatCard
                        icon={<Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />}
                        bgColor="bg-blue-100 dark:bg-blue-900/30"
                        label="Students"
                        value={stats.total_students}
                    />
                    <StatCard
                        icon={<Building2 className="w-6 h-6 text-green-600 dark:text-green-400" />}
                        bgColor="bg-green-100 dark:bg-green-900/30"
                        label="Organizations"
                        value={stats.total_organizations}
                    />
                    <StatCard
                        icon={<Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />}
                        bgColor="bg-purple-100 dark:bg-purple-900/30"
                        label="Groups"
                        value={stats.total_groups}
                    />
                    <StatCard
                        icon={<Award className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />}
                        bgColor="bg-indigo-100 dark:bg-indigo-900/30"
                        label="Officers"
                        value={stats.total_officers}
                    />
                    <StatCard
                        icon={<MessageSquare className="w-6 h-6 text-orange-600 dark:text-orange-400" />}
                        bgColor="bg-orange-100 dark:bg-orange-900/30"
                        label="Recent Posts"
                        value={stats.recent_posts}
                        colSpan
                    />
                </div>

                {/* Tabbed Content */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="bg-card rounded-lg shadow-sm">
                    <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent overflow-x-auto">
                        <TabsTrigger
                            value="posts"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
                        >
                            Posts ({posts.total})
                        </TabsTrigger>
                        <TabsTrigger
                            value="organizations"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
                        >
                            Organizations ({organizations.length})
                        </TabsTrigger>
                        <TabsTrigger
                            value="groups"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
                        >
                            Groups ({groups.length})
                        </TabsTrigger>
                        <TabsTrigger
                            value="students"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
                        >
                            Students ({students.length})
                        </TabsTrigger>
                        <TabsTrigger
                            value="officers"
                            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-3"
                        >
                            Officers ({officers.length})
                        </TabsTrigger>
                    </TabsList>

                    <div className="p-4 sm:p-6 bg-background">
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
        <div className={`bg-card rounded-lg shadow-sm p-4 ${colSpan ? 'col-span-2 lg:col-span-1' : ''}`}>
            <div className="flex items-center gap-4">
                <div className={`p-3 rounded-full ${bgColor}`}>{icon}</div>
                <div>
                    <p className="text-sm font-medium text-muted-foreground">{label}</p>
                    <p className="text-2xl font-bold text-foreground">{value.toLocaleString()}</p>
                </div>
            </div>
        </div>
    );
}

function PostsTab({ posts }: { posts: PaginatedFeedItems }) {
    if (posts.data.length === 0) {
        return (
            <EmptyState
                icon={<MessageSquare className="w-12 h-12" />}
                title="No Posts"
                description="No recent posts from students in this campus."
            />
        );
    }

    return (
        <div className="space-y-4">
            {/* UnilinkFeed displays interactive post cards without composer and filters */}
            <UnilinkFeed items={posts.data} showComposer={false} showFilters={false} />

            {/* Pagination */}
            {posts.last_page > 1 && (
                <div className="flex justify-center gap-2 pt-4">
                    {posts.links.map((link, index) => (
                        <Button
                            key={index}
                            variant={link.active ? 'default' : 'outline'}
                            size="sm"
                            disabled={!link.url}
                            onClick={() => link.url && router.get(link.url, {}, { preserveState: true })}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

function OrganizationsTab({ organizations }: { organizations: CampusOrganization[] }) {
    if (organizations.length === 0) {
        return (
            <EmptyState
                icon={<Building2 className="w-12 h-12" />}
                title="No Organizations"
                description="No organizations are currently registered for this campus."
            />
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {organizations.map((org) => (
                <div key={org.id} className="bg-card rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                    {/* Cover Image */}
                    <div className="h-24 sm:h-32 bg-gradient-to-r from-blue-500 to-purple-600 relative">
                        {org.cover_image && (
                            <img src={org.cover_image} alt={org.name} className="w-full h-full object-cover" />
                        )}
                        {/* Logo */}
                        <div className="absolute -bottom-4 sm:-bottom-6 left-3 sm:left-4">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-card rounded-lg shadow-md flex items-center justify-center">
                                {org.logo ? (
                                    <img src={org.logo} alt={org.name} className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg object-cover" />
                                ) : (
                                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                                        <span className="text-blue-600 dark:text-blue-300 font-semibold text-xs sm:text-sm">
                                            {org.name.substring(0, 2)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-3 sm:p-4 pt-6 sm:pt-8">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="text-base sm:text-lg font-semibold text-foreground truncate pr-2">
                                {org.name}
                            </h3>
                            <span className="text-xs sm:text-sm text-muted-foreground shrink-0">
                                {org.active_members_count} members
                            </span>
                        </div>

                        {org.description && (
                            <p className="text-muted-foreground text-xs sm:text-sm mb-3 sm:mb-4 line-clamp-2">
                                {org.description.length > 100 ? `${org.description.substring(0, 100)}...` : org.description}
                            </p>
                        )}

                        {org.creator && (
                            <p className="text-xs text-muted-foreground mb-3 sm:mb-4">Created by {org.creator.name}</p>
                        )}

                        <Button asChild className="w-full" size="sm">
                            <Link href={`/organizations/${org.slug}`}>View Details</Link>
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
                icon={<Users className="w-12 h-12" />}
                title="No Groups"
                description="No student groups are currently active for this campus."
            />
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((group) => (
                <div key={group.id} className="bg-card rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                    {/* Cover Image */}
                    <div className="h-24 sm:h-32 bg-gradient-to-r from-green-500 to-blue-600 relative">
                        {group.cover_image && (
                            <img src={group.cover_image} alt={group.name} className="w-full h-full object-cover" />
                        )}
                        {/* Visibility Badge */}
                        <div className="absolute top-2 sm:top-3 right-2 sm:right-3">
                            <span
                                className={`inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    group.visibility === 'public'
                                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                                }`}
                            >
                                {group.visibility.charAt(0).toUpperCase() + group.visibility.slice(1)}
                            </span>
                        </div>
                    </div>

                    <div className="p-3 sm:p-4">
                        {/* Group Logo and Info */}
                        <div className="flex items-start gap-2 sm:gap-3 -mt-3 sm:-mt-4 mb-3">
                            <div className="shrink-0">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-card rounded-lg shadow-md flex items-center justify-center border-2 border-card">
                                    {group.logo ? (
                                        <img src={group.logo} alt={group.name} className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg object-cover" />
                                    ) : (
                                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                                            <span className="text-blue-600 dark:text-blue-300 font-bold text-xs sm:text-sm">
                                                {group.name.substring(0, 2)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex-1 min-w-0 pt-1 sm:pt-2">
                                <h3 className="text-base sm:text-lg font-semibold text-foreground truncate">
                                    {group.name}
                                </h3>
                                {group.organization && (
                                    <p className="text-xs sm:text-sm text-muted-foreground truncate">{group.organization.name}</p>
                                )}
                            </div>
                        </div>

                        {/* Description */}
                        {group.description && (
                            <p className="text-muted-foreground text-xs sm:text-sm mb-3 line-clamp-2">{group.description}</p>
                        )}

                        {/* Stats */}
                        <div className="flex items-center justify-between text-xs sm:text-sm text-muted-foreground mb-3">
                            <div className="flex items-center">
                                <Users className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                                {group.active_members_count} members
                            </div>
                            {group.creator && group.visibility === 'public' && (
                                <span className="truncate ml-2">{group.creator.name}</span>
                            )}
                        </div>

                        <Button asChild className="w-full" size="sm">
                            <Link href={`/groups/${group.slug}`}>View Group</Link>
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
                icon={<Users className="w-12 h-12" />}
                title="No Students"
                description="No students are currently registered for this campus."
            />
        );
    }

    return (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
                icon={<Award className="w-12 h-12" />}
                title="No Officers"
                description="No organization officers are currently registered for this campus."
            />
        );
    }

    return (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
        router.post(`/users/${user.id}/follow`, {}, { preserveState: true, preserveScroll: true });
    };

    const handleUnfollow = () => {
        router.delete(`/users/${user.id}/unfollow`, { preserveState: true, preserveScroll: true });
    };

    return (
        <div className="bg-card rounded-lg shadow-sm p-3 sm:p-4 text-center hover:shadow-md transition-shadow">
            {/* Profile Picture */}
            <div className="relative mb-3">
                {user.avatar ? (
                    <img
                        src={user.avatar}
                        alt={user.name}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-full mx-auto object-cover border-2 sm:border-4 border-card shadow-md"
                    />
                ) : (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mx-auto flex items-center justify-center border-2 sm:border-4 border-card shadow-md">
                        <span className="text-white font-bold text-lg sm:text-2xl">{user.name.charAt(0)}</span>
                    </div>
                )}
            </div>

            {/* Student Info */}
            <div className="space-y-1 mb-3">
                <h4 className="text-sm sm:text-base font-semibold text-foreground truncate">{user.name}</h4>
                {user.course_program && (
                    <p className="text-xs sm:text-sm text-muted-foreground font-medium truncate">{user.course_program}</p>
                )}
                {user.year_level && <p className="text-xs text-muted-foreground">{user.year_level}</p>}
                {user.college_department && (
                    <p className="text-xs text-muted-foreground truncate">{user.college_department}</p>
                )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
                <Button asChild size="sm" className="w-full">
                    <Link href={`/profile/${user.id}`}>View Profile</Link>
                </Button>
                {user.is_following ? (
                    <Button variant="secondary" size="sm" className="w-full" onClick={handleUnfollow}>
                        <UserCheck className="w-3 h-3 mr-1" />
                        Connected
                    </Button>
                ) : (
                    <Button variant="outline" size="sm" className="w-full" onClick={handleFollow}>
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
        router.post(`/users/${officer.id}/follow`, {}, { preserveState: true, preserveScroll: true });
    };

    const handleUnfollow = () => {
        router.delete(`/users/${officer.id}/unfollow`, { preserveState: true, preserveScroll: true });
    };

    const formatRole = (role: string) => {
        return role
            .split('_')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    };

    return (
        <div className="bg-card rounded-lg shadow-sm p-3 sm:p-4 hover:shadow-md transition-shadow">
            {/* Profile Picture */}
            <div className="relative mb-3">
                {officer.avatar ? (
                    <img
                        src={officer.avatar}
                        alt={officer.name}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-full mx-auto object-cover border-2 sm:border-4 border-card shadow-md"
                    />
                ) : (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full mx-auto flex items-center justify-center border-2 sm:border-4 border-card shadow-md">
                        <span className="text-white font-bold text-lg sm:text-2xl">{officer.name.charAt(0)}</span>
                    </div>
                )}
            </div>

            {/* Officer Info */}
            <div className="text-center space-y-1 mb-3">
                <h4 className="text-sm sm:text-base font-semibold text-foreground truncate" title={officer.name}>
                    {officer.name}
                </h4>

                <p className="text-xs sm:text-sm text-muted-foreground font-medium truncate" title={officer.organization.name}>
                    {officer.organization.name}
                </p>

                <div className="flex justify-center">
                    <span className="inline-flex items-center px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-xs font-medium bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-300 max-w-full">
                        <span className="truncate">{formatRole(officer.pivot_role)}</span>
                    </span>
                </div>

                {officer.course_program && (
                    <p className="text-xs text-muted-foreground truncate" title={officer.course_program}>
                        {officer.course_program}
                    </p>
                )}

                {officer.year_level && <p className="text-xs text-muted-foreground">{officer.year_level} Year</p>}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
                <Button asChild size="sm" className="w-full">
                    <Link href={`/profile/${officer.id}`}>View Profile</Link>
                </Button>
                {officer.is_following ? (
                    <Button variant="secondary" size="sm" className="w-full" onClick={handleUnfollow}>
                        <UserCheck className="w-3 h-3 mr-1" />
                        Connected
                    </Button>
                ) : (
                    <Button variant="outline" size="sm" className="w-full" onClick={handleFollow}>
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
        <div className="text-center py-8">
            <div className="flex justify-center mx-auto mb-4 text-muted-foreground">
                {icon}
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">{title}</h3>
            <p className="text-muted-foreground">{description}</p>
        </div>
    );
}
