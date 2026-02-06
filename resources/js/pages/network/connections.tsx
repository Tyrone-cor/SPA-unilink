import {
    following,
    searchFollowers,
} from '@/actions/App/Http/Controllers/ConnectionManagementController';
import { UserCard } from '@/components/network';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import AppLayout from '@/layouts/app-layout';
import { type SharedData } from '@/types';
import {
    ConnectionUser,
    PaginatedResponse,
    SearchResult,
} from '@/types/connection';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, Search, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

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

    const performSearch = useCallback(async (query: string) => {
        if (query.length < 1) {
            setSearchResults([]);
            setShowResults(false);
            return;
        }

        setIsSearching(true);
        setShowResults(true);

        try {
            const response = await fetch(
                `${searchFollowers.url()}?q=${encodeURIComponent(query)}`,
            );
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
        <AppLayout
            breadcrumbs={[
                { title: 'My Network', href: '/my/connections' },
                { title: 'Connections', href: '/my/connections' },
            ]}
        >
            <Head title="My Connections" />

            <div className="mx-auto max-w-6xl space-y-4 p-4 px-2 sm:px-0 sm:space-y-6 sm:p-6">
                {/* Header */}
                <div className="rounded-xl bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                                My Connections
                            </h1>
                            <p className="mt-1 text-muted-foreground">
                                {followers.total.toLocaleString()}{' '}
                                {followers.total === 1 ? 'person' : 'people'}{' '}
                                connected with you
                            </p>
                        </div>
                        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                            <Link
                                href={following.url()}
                                className="flex items-center gap-1 font-medium text-primary transition-colors hover:text-primary/80"
                            >
                                View Connected
                                <ArrowRight className="!h-4 !w-4" />
                            </Link>
                            <Button className='bg-secondary hover:bg-secondary-hover' variant="outline" asChild>
                                <Link href={auth.user.profile_url ?? '/profile'}>Back to Profile</Link>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Search */}
                <div className="rounded-xl bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                    <div
                        className="flex items-center gap-4"
                        ref={searchContainerRef}
                    >
                        <div className="relative border rounded-lg flex-1">
                            <Search className="absolute top-1/2 left-3 !h-5 !w-5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Search connections by name or email..."
                                value={searchQuery}
                                onChange={handleSearchChange}
                                onFocus={() =>
                                    searchQuery.length > 0 &&
                                    setShowResults(true)
                                }
                                onKeyDown={(e) =>
                                    e.key === 'Escape' && setShowResults(false)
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
                                            {searchResults.map((result) => (
                                                <Link
                                                    key={result.id}
                                                    href={result.profile_url}
                                                    className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50"
                                                >
                                                    <img
                                                        src={
                                                            result.avatar_url ||
                                                            '/default-avatar.svg'
                                                        }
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
                                                                    {
                                                                        result.email
                                                                    }
                                                                </p>
                                                                {result.bio && (
                                                                    <p className="mt-0.5 truncate text-sm text-muted-foreground/80">
                                                                        {result.bio.substring(
                                                                            0,
                                                                            40,
                                                                        )}
                                                                        {result
                                                                            .bio
                                                                            .length >
                                                                        40
                                                                            ? '...'
                                                                            : ''}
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
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="bg-background p-4 text-center text-muted-foreground">
                                            No connections found matching "
                                            {searchQuery}"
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
                <div className="rounded-xl bg-card border dark:border-none shadow-sm">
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
                                <div className="flex flex-wrap justify-center gap-2 border-t px-4 py-4 sm:px-6">
                                    {followers.links.map((link, index) => (
                                        <Button
                                            key={index}
                                            variant={
                                                link.active
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            size="sm"
                                            disabled={!link.url}
                                            onClick={() =>
                                                link.url &&
                                                router.get(
                                                    link.url,
                                                    {},
                                                    { preserveState: true },
                                                )
                                            }
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                        />
                                    ))}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="bg-background p-8 text-center sm:p-12">
                            <Users className="mx-auto mb-4 h-16 w-16 text-muted-foreground/50" />
                            <h3 className="mb-2 text-lg font-medium text-foreground">
                                {search
                                    ? 'No connections found'
                                    : 'No connections yet'}
                            </h3>
                            <p className="text-muted-foreground">
                                {search
                                    ? 'Try adjusting your search terms.'
                                    : "When people connect with you, they'll appear here."}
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
