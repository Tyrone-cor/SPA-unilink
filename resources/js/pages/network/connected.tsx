import {
    followers,
    following,
    searchFollowing,
} from '@/actions/App/Http/Controllers/ConnectionManagementController';
import {
    members as groupMembers,
    leave as leaveGroup,
    show as showGroup,
} from '@/actions/App/Http/Controllers/GroupController';
import { show as showOrg } from '@/actions/App/Http/Controllers/OrganizationController';
import { UserCard } from '@/components/network';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import AppLayout from '@/layouts/app-layout';
import { type SharedData } from '@/types';
import {
    ConnectedGroup,
    ConnectedOrganization,
    ConnectionTab,
    ConnectionUser,
    DiscoverSort,
    PaginatedResponse,
    SearchResult,
} from '@/types/connection';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Building2,
    ExternalLink,
    Globe,
    Lock,
    Search,
    Sparkles,
    Users,
    UsersRound,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface ConnectedProps {
    currentTab: ConnectionTab;
    search: string | null;
    sort: DiscoverSort;
    following?: PaginatedResponse<ConnectionUser>;
    organizations?: PaginatedResponse<ConnectedOrganization>;
    groups?: PaginatedResponse<ConnectedGroup>;
    discoverUsers?: PaginatedResponse<ConnectionUser>;
}

export default function Connected({
    currentTab,
    search,
    sort,
    following: followingUsers,
    organizations,
    groups,
    discoverUsers,
}: ConnectedProps) {
    const { auth } = usePage<SharedData>().props;
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const searchTimeout = useRef<NodeJS.Timeout | null>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);

    // Hide search results when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                searchContainerRef.current &&
                !searchContainerRef.current.contains(event.target as Node)
            ) {
                setShowResults(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const performSearch = useCallback(
        async (query: string) => {
            if (query.length < 1) {
                setSearchResults([]);
                setShowResults(false);
                return;
            }

            setIsSearching(true);
            setShowResults(true);

            try {
                const response = await fetch(
                    `${searchFollowing.url()}?q=${encodeURIComponent(query)}&tab=${currentTab}`,
                );
                const data = await response.json();

                if (data.success) {
                    setSearchResults(data.results);
                }
            } catch (error) {
                console.error('Search error:', error);
            } finally {
                setIsSearching(false);
            }
        },
        [currentTab],
    );

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const query = e.target.value;
        setSearchQuery(query);

        if (searchTimeout.current) {
            clearTimeout(searchTimeout.current);
        }

        const delay = query.length === 1 ? 300 : 150;
        searchTimeout.current = setTimeout(() => {
            performSearch(query);
        }, delay);
    };

    const clearSearch = () => {
        setSearchQuery('');
        setSearchResults([]);
        setShowResults(false);
        if (search) {
            router.get(
                following.url(),
                { tab: currentTab },
                { preserveState: true },
            );
        }
    };

    const handleTabChange = (tab: ConnectionTab) => {
        setSearchQuery('');
        setSearchResults([]);
        setShowResults(false);
        router.get(following.url(), { tab }, { preserveState: true });
    };

    const handleSortChange = (newSort: string) => {
        router.get(
            following.url(),
            { tab: currentTab, sort: newSort, search },
            { preserveState: true },
        );
    };

    const tabs = [
        {
            id: 'users' as const,
            label: 'Users',
            icon: Users,
            count: followingUsers?.total,
        },
        {
            id: 'organizations' as const,
            label: 'Organizations',
            icon: Building2,
            count: organizations?.total,
        },
        {
            id: 'groups' as const,
            label: 'Groups',
            icon: UsersRound,
            count: groups?.total,
        },
        {
            id: 'discover' as const,
            label: 'Discover Users',
            icon: Sparkles,
            count: discoverUsers?.total,
        },
    ];

    const getSearchPlaceholder = () => {
        switch (currentTab) {
            case 'users':
                return 'Search connected users...';
            case 'organizations':
                return 'Search organizations...';
            case 'groups':
                return 'Search groups...';
            case 'discover':
                return 'Search users by name, email, or bio...';
        }
    };

    const formatTimeAgo = (dateString: string | null) => {
        if (!dateString) return 'recently';
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor(
            (now.getTime() - date.getTime()) / 1000,
        );

        if (diffInSeconds < 60) return 'just now';
        if (diffInSeconds < 3600)
            return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400)
            return `${Math.floor(diffInSeconds / 3600)}h ago`;
        if (diffInSeconds < 604800)
            return `${Math.floor(diffInSeconds / 86400)}d ago`;
        if (diffInSeconds < 2592000)
            return `${Math.floor(diffInSeconds / 604800)}w ago`;
        return date.toLocaleDateString();
    };

    const renderSearchResult = (result: SearchResult) => {
        if (result.type === 'user' || result.type === 'discover_user') {
            return (
                <Link
                    key={result.id}
                    href={result.profile_url}
                    className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50"
                >
                    <img
                        src={result.avatar_url || '/default-avatar.svg'}
                        alt={result.name}
                        className="h-10 w-10 rounded-full object-cover"
                    />
                    <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">
                            {result.name}
                        </p>
                        {result.has_complete_profile ? (
                            <>
                                <p className="truncate text-sm text-muted-foreground">
                                    {result.email}
                                </p>
                                {result.bio && (
                                    <p className="mt-0.5 truncate text-sm text-muted-foreground/80">
                                        {result.bio.substring(0, 40)}
                                        {result.bio.length > 40 ? '...' : ''}
                                    </p>
                                )}
                                {result.type === 'discover_user' &&
                                    result.connections_count !== undefined && (
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {result.connections_count}{' '}
                                            connections
                                        </p>
                                    )}
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                Basic profile
                            </p>
                        )}
                    </div>
                </Link>
            );
        }

        if (result.type === 'organization' || result.type === 'group') {
            return (
                <Link
                    key={`${result.type}-${result.id}`}
                    href={result.profile_url}
                    className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50"
                >
                    <img
                        src={result.logo_url || '/default-avatar.svg'}
                        alt={result.name}
                        className="h-10 w-10 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-foreground">
                            {result.name}
                        </p>
                        {result.description && (
                            <p className="mt-0.5 truncate text-sm text-muted-foreground">
                                {result.description.substring(0, 100)}
                                {result.description.length > 100 ? '...' : ''}
                            </p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">
                            {result.members_count} members
                        </p>
                    </div>
                </Link>
            );
        }

        return null;
    };

    const renderPagination = (data: PaginatedResponse<unknown>) => {
        if (data.last_page <= 1) return null;

        return (
            <div className="flex flex-wrap justify-center gap-2 border-t px-4 py-4 sm:px-6">
                {data.links.map((link, index) => (
                    <Button
                        key={index}
                        variant={link.active ? 'default' : 'outline'}
                        size="sm"
                        disabled={!link.url}
                        onClick={() =>
                            link.url &&
                            router.get(link.url, {}, { preserveState: true })
                        }
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                ))}
            </div>
        );
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'My Network', href: '/my/connections' },
                { title: 'Connected', href: '/my/connected-with' },
            ]}
        >
            <Head title="Connected" />

            <div className="mx-auto max-w-6xl space-y-4 p-4 px-2 sm:px-0 sm:space-y-6 sm:p-6">
                {/* Header */}
                <div className="rounded-xl bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                                Connected
                            </h1>
                            <p className="mt-1 text-muted-foreground">
                                Manage your connections
                            </p>
                        </div>
                        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                            <Link
                                href={followers.url()}
                                className="flex items-center gap-1 font-medium text-primary transition-colors hover:text-primary/80"
                            >
                                View Connections
                                <ArrowRight className="!h-4 !w-4" />
                            </Link>
                            <Button className='bg-secondary hover:bg-secondary-hover' variant="outline" asChild>
                                <Link href={auth.user.profile_url ?? '/profile'}>Back to Profile</Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Tabs Navigation */}
                <div className="rounded-xl bg-card shadow-sm">
                    {/* Tabs */}
                    <div className="scrollbar-hide overflow-x-auto border-b">
                        <nav className="flex min-w-max gap-1 px-4 py-2 sm:min-w-0 sm:flex-wrap sm:justify-start sm:gap-2 sm:px-6">
                            {tabs.map((tab) => {
                                const Icon = tab.icon;
                                const isActive = currentTab === tab.id;

                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => handleTabChange(tab.id)}
                                        className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors sm:text-base ${
                                            isActive
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                        }`}
                                    >
                                        <Icon className="!h-5 !w-5" />
                                        <span>{tab.label}</span>
                                        {tab.count !== undefined && (
                                            <Badge
                                                variant={
                                                    isActive
                                                        ? 'secondary'
                                                        : 'outline'
                                                }
                                                className="ml-1"
                                            >
                                                {tab.count}
                                            </Badge>
                                        )}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Search Bar */}
                    <div className="p-4 sm:p-6">
                        <div
                            className="flex flex-col gap-3 sm:flex-row sm:items-center"
                            ref={searchContainerRef}
                        >
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 !h-5 !w-5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    type="text"
                                    placeholder={getSearchPlaceholder()}
                                    value={searchQuery}
                                    onChange={handleSearchChange}
                                    onFocus={() =>
                                        searchQuery.length > 0 &&
                                        setShowResults(true)
                                    }
                                    onKeyDown={(e) =>
                                        e.key === 'Escape' &&
                                        setShowResults(false)
                                    }
                                    className="pl-10"
                                />

                                {/* Search Results Dropdown */}
                                {showResults && (
                                    <div className="absolute top-full right-0 left-0 z-50 mt-1 max-h-96 overflow-y-auto rounded-lg border dark:border-none bg-card shadow-lg">
                                        {isSearching ? (
                                            <div className="space-y-3 p-4">
                                                {[1, 2, 3].map((i) => (
                                                    <div
                                                        key={i}
                                                        className="flex items-center gap-3"
                                                    >
                                                        <Skeleton className="h-10 w-10 rounded-full" />
                                                        <div className="flex-1 space-y-2">
                                                            <Skeleton className="h-4 w-32" />
                                                            <Skeleton className="h-3 w-48" />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : searchResults.length > 0 ? (
                                            <div className="divide-y">
                                                {searchResults.map(
                                                    renderSearchResult,
                                                )}
                                            </div>
                                        ) : (
                                            <div className="p-4 text-center text-muted-foreground">
                                                No{' '}
                                                {currentTab === 'discover'
                                                    ? 'users'
                                                    : currentTab}{' '}
                                                found matching "{searchQuery}"
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            {(search || searchQuery) && (
                                <Button
                                    variant="ghost"
                                    onClick={clearSearch}
                                    className="shrink-0"
                                >
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Tab Content */}
                <div className="rounded-xl bg-card border dark:border-none shadow-sm">
                    {/* Users Tab */}
                    {currentTab === 'users' && followingUsers && (
                        <>
                            {followingUsers.data.length > 0 ? (
                                <>
                                    <div className="divide-y divide-border">
                                        {followingUsers.data.map((user) => (
                                            <UserCard
                                                key={user.id}
                                                user={user}
                                                showConnectedAt
                                                currentUserId={auth.user.id}
                                            />
                                        ))}
                                    </div>
                                    {renderPagination(followingUsers)}
                                </>
                            ) : (
                                <div className="p-8 text-center sm:p-12">
                                    <Users className="mx-auto mb-4 h-16 w-16 text-muted-foreground/50" />
                                    <h3 className="mb-2 text-lg font-medium text-foreground">
                                        {search
                                            ? 'No users found'
                                            : 'Not connected with anyone yet'}
                                    </h3>
                                    <p className="text-muted-foreground">
                                        {search
                                            ? 'Try adjusting your search terms.'
                                            : 'Start connecting with users to see them here.'}
                                    </p>
                                    {search ? (
                                        <Button
                                            variant="link"
                                            className="mt-4"
                                            onClick={clearSearch}
                                        >
                                            View all connected
                                        </Button>
                                    ) : (
                                        <Button
                                            className="mt-4"
                                            onClick={() =>
                                                handleTabChange('discover')
                                            }
                                        >
                                            Discover Users
                                        </Button>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    {/* Organizations Tab */}
                    {currentTab === 'organizations' && organizations && (
                        <>
                            {organizations.data.length > 0 ? (
                                <>
                                    <div className="divide-y divide-border">
                                        {organizations.data.map((org) => (
                                            <div
                                                key={org.id}
                                                className="flex flex-col p-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between sm:p-6"
                                            >
                                                <div className="flex items-start gap-4 sm:items-center">
                                                    <Link
                                                        href={showOrg.url(
                                                            org.slug,
                                                        )}
                                                    >
                                                        <Avatar className="h-14 w-14 shrink-0 rounded-lg sm:h-16 sm:w-16">
                                                            <AvatarImage
                                                                src={
                                                                    org.logo_url ||
                                                                    DEFAULT_AVATAR
                                                                }
                                                                alt={org.name}
                                                                className="rounded-lg"
                                                            />
                                                            <AvatarFallback className="rounded-lg">
                                                                <img
                                                                    src={
                                                                        DEFAULT_AVATAR
                                                                    }
                                                                    alt={
                                                                        org.name
                                                                    }
                                                                    className="h-full w-full rounded-lg object-cover"
                                                                />
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    </Link>
                                                    <div className="min-w-0 flex-1">
                                                        <h3 className="truncate text-base font-semibold text-foreground sm:text-lg">
                                                            <Link
                                                                href={showOrg.url(
                                                                    org.slug,
                                                                )}
                                                                className="transition-colors hover:text-primary"
                                                            >
                                                                {org.name}
                                                            </Link>
                                                        </h3>
                                                        {org.description && (
                                                            <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                                                                {org.description
                                                                    .length > 40
                                                                    ? `${org.description.substring(0, 40)}...`
                                                                    : org.description}
                                                            </p>
                                                        )}
                                                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                                            <span>
                                                                {
                                                                    org.members_count
                                                                }{' '}
                                                                members
                                                            </span>
                                                            <span>
                                                                {
                                                                    org.posts_count
                                                                }{' '}
                                                                posts
                                                            </span>
                                                            <span>
                                                                Member since{' '}
                                                                {formatTimeAgo(
                                                                    org.joined_at,
                                                                )}
                                                            </span>
                                                        </div>
                                                        {org.website && (
                                                            <a
                                                                href={
                                                                    org.website
                                                                }
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:text-primary/80"
                                                            >
                                                                {org.website}
                                                                <ExternalLink className="!h-3 !w-3" />
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="mt-4 flex justify-end gap-2 sm:mt-0 sm:ml-4 sm:justify-start">
                                                    <Button
                                                        className='bg-secondary hover:bg-secondary-hover'
                                                        variant="outline"
                                                        size="sm"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={showOrg.url(
                                                                org.slug,
                                                            )}
                                                        >
                                                            View
                                                        </Link>
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    {renderPagination(organizations)}
                                </>
                            ) : (
                                <div className="p-8 text-center sm:p-12">
                                    <Building2 className="mx-auto mb-4 h-16 w-16 text-muted-foreground/50" />
                                    <h3 className="mb-2 text-lg font-medium text-foreground">
                                        {search
                                            ? 'No organizations found'
                                            : 'Not a member of any organizations yet'}
                                    </h3>
                                    <p className="text-muted-foreground">
                                        {search
                                            ? 'Try adjusting your search terms.'
                                            : 'Join organizations to see them here.'}
                                    </p>
                                    {search ? (
                                        <Button
                                            variant="link"
                                            className="mt-4"
                                            onClick={clearSearch}
                                        >
                                            View all organizations
                                        </Button>
                                    ) : (
                                        <Button className="mt-4" asChild>
                                            <Link href="/organizations">
                                                Discover Organizations
                                            </Link>
                                        </Button>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    {/* Groups Tab */}
                    {currentTab === 'groups' && groups && (
                        <>
                            {groups.data.length > 0 ? (
                                <>
                                    <div className="divide-y divide-border">
                                        {groups.data.map((group) => (
                                            <div
                                                key={group.id}
                                                className="flex flex-col p-4 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between sm:p-6"
                                            >
                                                <div className="flex items-start gap-4 sm:items-center">
                                                    <Link
                                                        href={showGroup.url(
                                                            group.slug,
                                                        )}
                                                    >
                                                        <Avatar className="h-14 w-14 shrink-0 rounded-lg sm:h-16 sm:w-16">
                                                            <AvatarImage
                                                                src={
                                                                    group.logo_url ||
                                                                    DEFAULT_AVATAR
                                                                }
                                                                alt={group.name}
                                                                className="rounded-lg"
                                                            />
                                                            <AvatarFallback className="rounded-lg">
                                                                <img
                                                                    src={
                                                                        DEFAULT_AVATAR
                                                                    }
                                                                    alt={
                                                                        group.name
                                                                    }
                                                                    className="h-full w-full rounded-lg object-cover"
                                                                />
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    </Link>
                                                    <div className="min-w-0 flex-1">
                                                        <h3 className="truncate text-base font-semibold text-foreground sm:text-lg">
                                                            <Link
                                                                href={showGroup.url(
                                                                    group.slug,
                                                                )}
                                                                className="transition-colors hover:text-primary"
                                                            >
                                                                {group.name}
                                                            </Link>
                                                        </h3>
                                                        {group.description && (
                                                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                                                {group
                                                                    .description
                                                                    .length > 80
                                                                    ? `${group.description.substring(0, 80)}...`
                                                                    : group.description}
                                                            </p>
                                                        )}
                                                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                                            <span>
                                                                {
                                                                    group.members_count
                                                                }{' '}
                                                                members
                                                            </span>
                                                            <span>
                                                                {
                                                                    group.posts_count
                                                                }{' '}
                                                                posts
                                                            </span>
                                                            <span className="capitalize">
                                                                {
                                                                    group.visibility
                                                                }{' '}
                                                                group
                                                            </span>
                                                            {group.organization && (
                                                                <span>
                                                                    {
                                                                        group
                                                                            .organization
                                                                            .name
                                                                    }
                                                                </span>
                                                            )}
                                                            <span>
                                                                Joined{' '}
                                                                {formatTimeAgo(
                                                                    group.joined_at,
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div className="mt-2 flex flex-wrap gap-2">
                                                            {group.visibility ===
                                                            'private' ? (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="gap-1"
                                                                >
                                                                    <Lock className="!h-3 !w-3" />
                                                                    Private
                                                                </Badge>
                                                            ) : (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="gap-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                                                                >
                                                                    <Globe className="!h-3 !w-3" />
                                                                    Public
                                                                </Badge>
                                                            )}
                                                            {group.role !==
                                                                'member' && (
                                                                <Badge
                                                                    variant="default"
                                                                    className="capitalize"
                                                                >
                                                                    {group.role}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="mt-4 flex flex-wrap justify-end gap-2 sm:mt-0 sm:ml-4 sm:justify-start">
                                                    {group.can_moderate && (
                                                        <Button
                                                            size="sm"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={groupMembers.url(
                                                                    group.slug,
                                                                )}
                                                            >
                                                                Manage
                                                            </Link>
                                                        </Button>
                                                    )}
                                                    <Button
                                                        className='bg-secondary hover:bg-secondary-hover'
                                                        variant="outline"
                                                        size="sm"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={showGroup.url(
                                                                group.slug,
                                                            )}
                                                        >
                                                            View
                                                        </Link>
                                                    </Button>
                                                    {group.created_by !==
                                                        auth.user.id &&
                                                        !group.can_moderate && (
                                                            <Button
                                                                variant="destructive"
                                                                size="sm"
                                                                onClick={() => {
                                                                    if (
                                                                        confirm(
                                                                            'Are you sure you want to leave this group?',
                                                                        )
                                                                    ) {
                                                                        router.delete(
                                                                            leaveGroup.url(
                                                                                group.slug,
                                                                            ),
                                                                        );
                                                                    }
                                                                }}
                                                            >
                                                                Leave
                                                            </Button>
                                                        )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    {renderPagination(groups)}
                                </>
                            ) : (
                                <div className="p-8 text-center sm:p-12">
                                    <UsersRound className="mx-auto mb-4 h-16 w-16 text-muted-foreground/50" />
                                    <h3 className="mb-2 text-lg font-medium text-foreground">
                                        {search
                                            ? 'No groups found'
                                            : 'Not a member of any groups yet'}
                                    </h3>
                                    <p className="text-muted-foreground">
                                        {search
                                            ? 'Try adjusting your search terms.'
                                            : 'Join groups to see them here.'}
                                    </p>
                                    {search ? (
                                        <Button
                                            variant="link"
                                            className="mt-4"
                                            onClick={clearSearch}
                                        >
                                            View all groups
                                        </Button>
                                    ) : (
                                        <Button className="mt-4" asChild>
                                            <Link href="/groups">
                                                Discover Groups
                                            </Link>
                                        </Button>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    {/* Discover Tab */}
                    {currentTab === 'discover' && discoverUsers && (
                        <>
                            {/* Sorting Options */}
                            <div className="border-b bg-muted/30 px-4 py-4 sm:px-6">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-medium text-foreground">
                                        Discover Users
                                    </h3>
                                    <div className="flex items-center gap-2">
                                        <label className="text-sm text-muted-foreground">
                                            Sort by:
                                        </label>
                                        <Select
                                            value={sort}
                                            onValueChange={handleSortChange}
                                        >
                                            <SelectTrigger className="w-40">
                                                <SelectValue placeholder="Sort by" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="recent">
                                                    Recently Active
                                                </SelectItem>
                                                <SelectItem value="popular">
                                                    Most Popular
                                                </SelectItem>
                                                <SelectItem value="new">
                                                    Newest Users
                                                </SelectItem>
                                                <SelectItem value="active">
                                                    Most Active
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>

                            {discoverUsers.data.length > 0 ? (
                                <>
                                    <div className="divide-y divide-border">
                                        {discoverUsers.data.map((user) => (
                                            <UserCard
                                                key={user.id}
                                                user={user}
                                                showMutualConnections
                                                currentUserId={auth.user.id}
                                            />
                                        ))}
                                    </div>
                                    {renderPagination(discoverUsers)}
                                </>
                            ) : (
                                <div className="p-8 text-center sm:p-12">
                                    <Sparkles className="mx-auto mb-4 h-16 w-16 text-muted-foreground/50" />
                                    <h3 className="mb-2 text-lg font-medium text-foreground">
                                        {search
                                            ? 'No users found'
                                            : 'No users to discover'}
                                    </h3>
                                    <p className="text-muted-foreground">
                                        {search
                                            ? 'Try adjusting your search terms or filters.'
                                            : "You're already connected with all users on the platform."}
                                    </p>
                                    {search && (
                                        <Button
                                            variant="link"
                                            className="mt-4"
                                            onClick={clearSearch}
                                        >
                                            View all users
                                        </Button>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <style>{`
                .scrollbar-hide::-webkit-scrollbar {
                    display: none;
                }
                .scrollbar-hide {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </AppLayout>
    );
}
