import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Users, Building2, UsersRound, Sparkles, Search, ArrowRight, Globe, Lock, ExternalLink } from 'lucide-react';
import { useState, useCallback, useRef, useEffect } from 'react';
import { ConnectionUser, ConnectedOrganization, ConnectedGroup, PaginatedResponse, SearchResult, ConnectionTab, DiscoverSort } from '@/types/connection';
import { UserCard } from '@/components/network';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { followers, following, searchFollowing } from '@/actions/App/Http/Controllers/ConnectionManagementController';
import { show as showOrg } from '@/actions/App/Http/Controllers/OrganizationController';
import { show as showGroup, members as groupMembers, leave as leaveGroup } from '@/actions/App/Http/Controllers/GroupController';
import { usePage } from '@inertiajs/react';
import { type SharedData } from '@/types';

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
            if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
                setShowResults(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const performSearch = useCallback(async (query: string) => {
        if (query.length < 1) {
            setSearchResults([]);
            setShowResults(false);
            return;
        }

        setIsSearching(true);
        setShowResults(true);

        try {
            const response = await fetch(`${searchFollowing.url()}?q=${encodeURIComponent(query)}&tab=${currentTab}`);
            const data = await response.json();

            if (data.success) {
                setSearchResults(data.results);
            }
        } catch (error) {
            console.error('Search error:', error);
        } finally {
            setIsSearching(false);
        }
    }, [currentTab]);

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
            router.get(following.url(), { tab: currentTab }, { preserveState: true });
        }
    };

    const handleTabChange = (tab: ConnectionTab) => {
        setSearchQuery('');
        setSearchResults([]);
        setShowResults(false);
        router.get(following.url(), { tab }, { preserveState: true });
    };

    const handleSortChange = (newSort: string) => {
        router.get(following.url(), { tab: currentTab, sort: newSort, search }, { preserveState: true });
    };

    const tabs = [
        { id: 'users' as const, label: 'Users', icon: Users, count: followingUsers?.total },
        { id: 'organizations' as const, label: 'Organizations', icon: Building2, count: organizations?.total },
        { id: 'groups' as const, label: 'Groups', icon: UsersRound, count: groups?.total },
        { id: 'discover' as const, label: 'Discover Users', icon: Sparkles, count: discoverUsers?.total },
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
        const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

        if (diffInSeconds < 60) return 'just now';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
        if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w ago`;
        return date.toLocaleDateString();
    };

    const renderSearchResult = (result: SearchResult) => {
        if (result.type === 'user' || result.type === 'discover_user') {
            return (
                <Link
                    key={result.id}
                    href={result.profile_url}
                    className="p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors"
                >
                    <img
                        src={result.avatar_url || '/default-avatar.svg'}
                        alt={result.name}
                        className="h-10 w-10 rounded-full object-cover"
                    />
                    <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{result.name}</p>
                        {result.has_complete_profile ? (
                            <>
                                <p className="text-sm text-muted-foreground truncate">{result.email}</p>
                                {result.bio && (
                                    <p className="text-sm text-muted-foreground/80 truncate mt-0.5">
                                        {result.bio.substring(0, 40)}{result.bio.length > 40 ? '...' : ''}
                                    </p>
                                )}
                                {result.type === 'discover_user' && result.connections_count !== undefined && (
                                    <p className="text-xs text-muted-foreground mt-1">{result.connections_count} connections</p>
                                )}
                            </>
                        ) : (
                            <p className="text-sm text-muted-foreground">Basic profile</p>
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
                    className="p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors"
                >
                    <img
                        src={result.logo_url || '/default-avatar.svg'}
                        alt={result.name}
                        className="h-10 w-10 rounded-lg object-cover"
                    />
                    <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{result.name}</p>
                        {result.description && (
                            <p className="text-sm text-muted-foreground truncate mt-0.5">
                                {result.description.substring(0, 100)}{result.description.length > 100 ? '...' : ''}
                            </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">{result.members_count} members</p>
                    </div>
                </Link>
            );
        }

        return null;
    };

    const renderPagination = (data: PaginatedResponse<unknown>) => {
        if (data.last_page <= 1) return null;

        return (
            <div className="px-4 sm:px-6 py-4 border-t flex justify-center gap-2 flex-wrap">
                {data.links.map((link, index) => (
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
        );
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'My Network', href: '/my/connections' }, { title: 'Connected', href: '/my/connected-with' }]}>
            <Head title="Connected" />

            <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6 !px-0 p-4 sm:p-6">
                {/* Header */}
                <div className="bg-card shadow-sm rounded-xl p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Connected</h1>
                            <p className="text-muted-foreground mt-1">Manage your connections</p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                            <Link
                                href={followers.url()}
                                className="text-primary hover:text-primary/80 font-medium transition-colors flex items-center gap-1"
                            >
                                View Connections
                                <ArrowRight className="!h-4 !w-4" />
                            </Link>
                            <Button variant="outline" asChild>
                                <Link href="/profile">Back to Profile</Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Tabs Navigation */}
                <div className="bg-card shadow-sm rounded-xl">
                    {/* Tabs */}
                    <div className="border-b overflow-x-auto scrollbar-hide">
                        <nav className="flex min-w-max sm:min-w-0 sm:flex-wrap sm:justify-start gap-1 sm:gap-2 px-4 sm:px-6 py-2">
                            {tabs.map((tab) => {
                                const Icon = tab.icon;
                                const isActive = currentTab === tab.id;

                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => handleTabChange(tab.id)}
                                        className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm sm:text-base font-medium transition-colors ${
                                            isActive
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        <Icon className="!h-5 !w-5" />
                                        <span>{tab.label}</span>
                                        {tab.count !== undefined && (
                                            <Badge
                                                variant={isActive ? 'secondary' : 'outline'}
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
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3" ref={searchContainerRef}>
                            <div className="flex-1 relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 !h-5 !w-5 text-muted-foreground" />
                                <Input
                                    type="text"
                                    placeholder={getSearchPlaceholder()}
                                    value={searchQuery}
                                    onChange={handleSearchChange}
                                    onFocus={() => searchQuery.length > 0 && setShowResults(true)}
                                    onKeyDown={(e) => e.key === 'Escape' && setShowResults(false)}
                                    className="pl-10"
                                />

                                {/* Search Results Dropdown */}
                                {showResults && (
                                    <div className="absolute top-full left-0 right-0 bg-card border rounded-lg shadow-lg mt-1 max-h-96 overflow-y-auto z-50">
                                        {isSearching ? (
                                            <div className="p-4 space-y-3">
                                                {[1, 2, 3].map((i) => (
                                                    <div key={i} className="flex items-center gap-3">
                                                        <Skeleton className="h-10 w-10 rounded-full" />
                                                        <div className="space-y-2 flex-1">
                                                            <Skeleton className="h-4 w-32" />
                                                            <Skeleton className="h-3 w-48" />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : searchResults.length > 0 ? (
                                            <div className="divide-y">
                                                {searchResults.map(renderSearchResult)}
                                            </div>
                                        ) : (
                                            <div className="p-4 text-center text-muted-foreground">
                                                No {currentTab === 'discover' ? 'users' : currentTab} found matching "{searchQuery}"
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            {(search || searchQuery) && (
                                <Button variant="ghost" onClick={clearSearch} className="shrink-0">
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Tab Content */}
                <div className="bg-card shadow-sm rounded-xl">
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
                                <div className="p-8 sm:p-12 text-center">
                                    <Users className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-foreground mb-2">
                                        {search ? 'No users found' : 'Not connected with anyone yet'}
                                    </h3>
                                    <p className="text-muted-foreground">
                                        {search
                                            ? 'Try adjusting your search terms.'
                                            : 'Start connecting with users to see them here.'}
                                    </p>
                                    {search ? (
                                        <Button variant="link" className="mt-4" onClick={clearSearch}>
                                            View all connected
                                        </Button>
                                    ) : (
                                        <Button className="mt-4" onClick={() => handleTabChange('discover')}>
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
                                                className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between hover:bg-muted/50 transition-colors"
                                            >
                                                <div className="flex items-start sm:items-center gap-4">
                                                    <Link href={showOrg.url(org.slug)}>
                                                        <Avatar className="h-14 w-14 sm:h-16 sm:w-16 rounded-lg shrink-0">
                                                            <AvatarImage src={org.logo_url || DEFAULT_AVATAR} alt={org.name} className="rounded-lg" />
                                                            <AvatarFallback className="rounded-lg">
                                                                <img src={DEFAULT_AVATAR} alt={org.name} className="h-full w-full object-cover rounded-lg" />
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    </Link>
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="text-base sm:text-lg font-semibold text-foreground truncate">
                                                            <Link
                                                                href={showOrg.url(org.slug)}
                                                                className="hover:text-primary transition-colors"
                                                            >
                                                                {org.name}
                                                            </Link>
                                                        </h3>
                                                        {org.description && (
                                                            <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                                                                {org.description.length > 40 ? `${org.description.substring(0, 40)}...` : org.description}
                                                            </p>
                                                        )}
                                                        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
                                                            <span>{org.members_count} members</span>
                                                            <span>{org.posts_count} posts</span>
                                                            <span>Member since {formatTimeAgo(org.joined_at)}</span>
                                                        </div>
                                                        {org.website && (
                                                            <a
                                                                href={org.website}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="text-primary hover:text-primary/80 text-sm mt-2 inline-flex items-center gap-1"
                                                            >
                                                                {org.website}
                                                                <ExternalLink className="!h-3 !w-3" />
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex justify-end sm:justify-start gap-2 mt-4 sm:mt-0 sm:ml-4">
                                                    <Button variant="outline" size="sm" asChild>
                                                        <Link href={showOrg.url(org.slug)}>View</Link>
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    {renderPagination(organizations)}
                                </>
                            ) : (
                                <div className="p-8 sm:p-12 text-center">
                                    <Building2 className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-foreground mb-2">
                                        {search ? 'No organizations found' : 'Not a member of any organizations yet'}
                                    </h3>
                                    <p className="text-muted-foreground">
                                        {search
                                            ? 'Try adjusting your search terms.'
                                            : 'Join organizations to see them here.'}
                                    </p>
                                    {search ? (
                                        <Button variant="link" className="mt-4" onClick={clearSearch}>
                                            View all organizations
                                        </Button>
                                    ) : (
                                        <Button className="mt-4" asChild>
                                            <Link href="/organizations">Discover Organizations</Link>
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
                                                className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between hover:bg-muted/50 transition-colors"
                                            >
                                                <div className="flex items-start sm:items-center gap-4">
                                                    <Link href={showGroup.url(group.slug)}>
                                                        <Avatar className="h-14 w-14 sm:h-16 sm:w-16 rounded-lg shrink-0">
                                                            <AvatarImage src={group.logo_url || DEFAULT_AVATAR} alt={group.name} className="rounded-lg" />
                                                            <AvatarFallback className="rounded-lg">
                                                                <img src={DEFAULT_AVATAR} alt={group.name} className="h-full w-full object-cover rounded-lg" />
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    </Link>
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="text-base sm:text-lg font-semibold text-foreground truncate">
                                                            <Link
                                                                href={showGroup.url(group.slug)}
                                                                className="hover:text-primary transition-colors"
                                                            >
                                                                {group.name}
                                                            </Link>
                                                        </h3>
                                                        {group.description && (
                                                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                                                {group.description.length > 80 ? `${group.description.substring(0, 80)}...` : group.description}
                                                            </p>
                                                        )}
                                                        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
                                                            <span>{group.members_count} members</span>
                                                            <span>{group.posts_count} posts</span>
                                                            <span className="capitalize">{group.visibility} group</span>
                                                            {group.organization && (
                                                                <span>{group.organization.name}</span>
                                                            )}
                                                            <span>Joined {formatTimeAgo(group.joined_at)}</span>
                                                        </div>
                                                        <div className="flex flex-wrap gap-2 mt-2">
                                                            {group.visibility === 'private' ? (
                                                                <Badge variant="outline" className="gap-1">
                                                                    <Lock className="!h-3 !w-3" />
                                                                    Private
                                                                </Badge>
                                                            ) : (
                                                                <Badge variant="secondary" className="gap-1 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                                                                    <Globe className="!h-3 !w-3" />
                                                                    Public
                                                                </Badge>
                                                            )}
                                                            {group.role !== 'member' && (
                                                                <Badge variant="default" className="capitalize">
                                                                    {group.role}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex justify-end sm:justify-start gap-2 mt-4 sm:mt-0 sm:ml-4 flex-wrap">
                                                    {group.can_moderate && (
                                                        <Button size="sm" asChild>
                                                            <Link href={groupMembers.url(group.slug)}>Manage</Link>
                                                        </Button>
                                                    )}
                                                    <Button variant="outline" size="sm" asChild>
                                                        <Link href={showGroup.url(group.slug)}>View</Link>
                                                    </Button>
                                                    {group.created_by !== auth.user.id && !group.can_moderate && (
                                                        <Button
                                                            variant="destructive"
                                                            size="sm"
                                                            onClick={() => {
                                                                if (confirm('Are you sure you want to leave this group?')) {
                                                                    router.delete(leaveGroup.url(group.slug));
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
                                <div className="p-8 sm:p-12 text-center">
                                    <UsersRound className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-foreground mb-2">
                                        {search ? 'No groups found' : 'Not a member of any groups yet'}
                                    </h3>
                                    <p className="text-muted-foreground">
                                        {search
                                            ? 'Try adjusting your search terms.'
                                            : 'Join groups to see them here.'}
                                    </p>
                                    {search ? (
                                        <Button variant="link" className="mt-4" onClick={clearSearch}>
                                            View all groups
                                        </Button>
                                    ) : (
                                        <Button className="mt-4" asChild>
                                            <Link href="/groups">Discover Groups</Link>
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
                            <div className="px-4 sm:px-6 py-4 border-b bg-muted/30">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-medium text-foreground">Discover Users</h3>
                                    <div className="flex items-center gap-2">
                                        <label className="text-sm text-muted-foreground">Sort by:</label>
                                        <Select value={sort} onValueChange={handleSortChange}>
                                            <SelectTrigger className="w-40">
                                                <SelectValue placeholder="Sort by" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="recent">Recently Active</SelectItem>
                                                <SelectItem value="popular">Most Popular</SelectItem>
                                                <SelectItem value="new">Newest Users</SelectItem>
                                                <SelectItem value="active">Most Active</SelectItem>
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
                                <div className="p-8 sm:p-12 text-center">
                                    <Sparkles className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-foreground mb-2">
                                        {search ? 'No users found' : 'No users to discover'}
                                    </h3>
                                    <p className="text-muted-foreground">
                                        {search
                                            ? 'Try adjusting your search terms or filters.'
                                            : "You're already connected with all users on the platform."}
                                    </p>
                                    {search && (
                                        <Button variant="link" className="mt-4" onClick={clearSearch}>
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
