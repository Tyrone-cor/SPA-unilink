import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Users, Search, ArrowRight } from 'lucide-react';
import { useState, useCallback, useRef, useEffect } from 'react';
import { ConnectionUser, PaginatedResponse, SearchResult } from '@/types/connection';
import { UserCard } from '@/components/network';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { following, searchFollowers } from '@/actions/App/Http/Controllers/ConnectionManagementController';
import { usePage } from '@inertiajs/react';
import { type SharedData } from '@/types';

interface ConnectionsProps {
    followers: PaginatedResponse<ConnectionUser>;
    search: string | null;
}

export default function Connections({ followers, search }: ConnectionsProps) {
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
            const response = await fetch(`${searchFollowers.url()}?q=${encodeURIComponent(query)}`);
            const data = await response.json();

            if (data.success) {
                setSearchResults(data.followers);
            }
        } catch (error) {
            console.error('Search error:', error);
        } finally {
            setIsSearching(false);
        }
    }, []);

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
            router.get(following.url(), {}, { preserveState: true });
        }
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'My Network', href: '/my/connections' }, { title: 'Connections', href: '/my/connections' }]}>
            <Head title="My Connections" />

            <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6 !px-0 p-4 sm:p-6">
                {/* Header */}
                <div className="bg-card shadow-sm rounded-xl p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">My Connections</h1>
                            <p className="text-muted-foreground mt-1">
                                {followers.total.toLocaleString()} {followers.total === 1 ? 'person' : 'people'} connected with you
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                            <Link
                                href={following.url()}
                                className="text-primary hover:text-primary/80 font-medium transition-colors flex items-center gap-1"
                            >
                                View Connected
                                <ArrowRight className="!h-4 !w-4" />
                            </Link>
                            <Button variant="outline" asChild>
                                <Link href="/profile">Back to Profile</Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Search */}
                <div className="bg-card shadow-sm rounded-xl p-4 sm:p-6">
                    <div className="flex items-center gap-4" ref={searchContainerRef}>
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 !h-5 !w-5 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Search connections by name or email..."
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
                                            {searchResults.map((result) => (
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
                                                        <p className="font-medium text-foreground truncate">
                                                            {result.name}
                                                        </p>
                                                        {result.has_complete_profile ? (
                                                            <>
                                                                <p className="text-sm text-muted-foreground truncate">{result.email}</p>
                                                                {result.bio && (
                                                                    <p className="text-sm text-muted-foreground/80 truncate mt-0.5">
                                                                        {result.bio.substring(0, 40)}{result.bio.length > 40 ? '...' : ''}
                                                                    </p>
                                                                )}
                                                            </>
                                                        ) : (
                                                            <p className="text-sm text-muted-foreground">Basic profile</p>
                                                        )}
                                                    </div>
                                                </Link>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-4 bg-background text-center text-muted-foreground">
                                            No connections found matching "{searchQuery}"
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        {(search || searchQuery) && (
                            <Button variant="ghost" onClick={clearSearch}>
                                Clear
                            </Button>
                        )}
                    </div>
                </div>

                {/* Connections List */}
                <div className="bg-card shadow-sm rounded-xl">
                    {followers.data.length > 0 ? (
                        <>
                            <div className="divide-y divide-border">
                                {followers.data.map((follower) => (
                                    <UserCard
                                        key={follower.id}
                                        user={follower}
                                        showConnectedAt
                                        currentUserId={auth.user.id}
                                    />
                                ))}
                            </div>

                            {/* Pagination */}
                            {followers.last_page > 1 && (
                                <div className="px-4 sm:px-6 py-4 border-t flex justify-center gap-2 flex-wrap">
                                    {followers.links.map((link, index) => (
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
                        </>
                    ) : (
                        <div className="p-8 sm:p-12 bg-background text-center">
                            <Users className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-foreground mb-2">
                                {search ? 'No connections found' : 'No connections yet'}
                            </h3>
                            <p className="text-muted-foreground">
                                {search
                                    ? 'Try adjusting your search terms.'
                                    : 'When people connect with you, they\'ll appear here.'}
                            </p>
                            {search && (
                                <Button
                                    variant="link"
                                    className="mt-4"
                                    onClick={clearSearch}
                                >
                                    View all connections
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
