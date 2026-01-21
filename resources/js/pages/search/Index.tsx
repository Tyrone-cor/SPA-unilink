import { index as searchIndex, suggestions as searchSuggestions } from '@/actions/App/Http/Controllers/SearchController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UserAvatar } from '@/components/ui/user-avatar';
import { UserInfo } from '@/components/user-info';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import {
    PaginatedSearchResults,
    SearchFilterType,
    SearchResult,
    SearchResults,
    SearchSuggestions,
} from '@/types/search';
import { Head, Link, router } from '@inertiajs/react';
import {
    Building2,
    Calendar,
    GraduationCap,
    Search,
    Users,
    User,
    Globe,
    Lock,
    X,
} from 'lucide-react';
import { FormEvent, useState, useEffect, useRef } from 'react';

interface SearchPageProps {
    query: string;
    type: SearchFilterType;
    results: SearchResults;
}

const typeFilters: { value: SearchFilterType; label: string; icon: React.ElementType }[] = [
    { value: 'all', label: 'All', icon: Search },
    { value: 'users', label: 'People', icon: User },
    { value: 'organizations', label: 'Organizations', icon: Building2 },
    { value: 'groups', label: 'Groups', icon: Users },
    { value: 'scholarships', label: 'Scholarships', icon: GraduationCap },
];

const typeConfig: Record<SearchResult['type'], { icon: React.ElementType; label: string; color: string }> = {
    user: { icon: User, label: 'Person', color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
    organization: { icon: Building2, label: 'Organization', color: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' },
    group: { icon: Users, label: 'Group', color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' },
    scholarship: { icon: GraduationCap, label: 'Scholarship', color: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' },
};

function isPaginated(data: PaginatedSearchResults | SearchResult[]): data is PaginatedSearchResults {
    return 'data' in data && 'current_page' in data;
}

function getResultData(results: PaginatedSearchResults | SearchResult[]): SearchResult[] {
    if (isPaginated(results)) {
        return results.data;
    }
    return results;
}

function getTotalCount(results: PaginatedSearchResults | SearchResult[]): number {
    if (isPaginated(results)) {
        return results.total;
    }
    return results.length;
}

export default function SearchIndex({ query, type, results }: SearchPageProps) {
    const [searchQuery, setSearchQuery] = useState(query);
    const [suggestions, setSuggestions] = useState<SearchSuggestions | null>(null);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const suggestionsRef = useRef<HTMLDivElement>(null);
    const debouncedQuery = useDebounce(searchQuery, 300);

    // Fetch suggestions when query changes
    useEffect(() => {
        const fetchSuggestions = async () => {
            if (debouncedQuery.trim().length < 2) {
                setSuggestions(null);
                setShowSuggestions(false);
                return;
            }

            setIsLoadingSuggestions(true);
            try {
                const response = await fetch(
                    searchSuggestions.url({ query: { q: debouncedQuery } })
                );
                const data = await response.json();
                setSuggestions(data);
                setShowSuggestions(true);
            } catch (error) {
                console.error('Failed to fetch suggestions:', error);
            } finally {
                setIsLoadingSuggestions(false);
            }
        };

        fetchSuggestions();
    }, [debouncedQuery]);

    // Close suggestions when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                suggestionsRef.current &&
                !suggestionsRef.current.contains(event.target as Node) &&
                searchInputRef.current &&
                !searchInputRef.current.contains(event.target as Node)
            ) {
                setShowSuggestions(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            router.get(searchIndex.url({ query: { q: searchQuery, type } }), {}, { preserveState: true });
        }
    };

    const handleTypeChange = (newType: SearchFilterType) => {
        router.get(searchIndex.url({ query: { q: query, type: newType } }), {}, { preserveState: true });
    };

    const totalResults =
        getTotalCount(results.users) +
        getTotalCount(results.organizations) +
        getTotalCount(results.groups) +
        getTotalCount(results.scholarships);

    const renderResultCard = (result: SearchResult) => {
        const config = typeConfig[result.type];
        const Icon = config.icon;

        return (
            <Link
                key={`${result.type}-${result.id}`}
                href={result.url}
                className="group flex items-start gap-4 rounded-xl border bg-card p-4 transition-all hover:border-primary hover:shadow-md"
            >
                {result.type === 'user' ? (
                    <div className="flex-1">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <UserInfo
                                    user={{
                                        id: result.id,
                                        name: result.name,
                                        email: result.email || result.subtitle || '',
                                        avatar: result.avatar || undefined,
                                        email_verified_at: null,
                                        created_at: '',
                                        updated_at: '',
                                    }}
                                    showEmail={true}
                                />
                            </div>
                            <span className={cn(
                                'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium',
                                config.color
                            )}>
                                {config.label}
                            </span>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="relative shrink-0">
                            {result.avatar ? (
                                <UserAvatar
                                    avatar={result.avatar}
                                    name={result.name}
                                    size="lg"
                                />
                            ) : (
                                <div className={cn(
                                    'flex h-12 w-12 items-center justify-center rounded-full',
                                    config.color
                                )}>
                                    <Icon className="h-6 w-6" />
                                </div>
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <h3 className="truncate font-semibold text-foreground group-hover:text-primary">
                                        {result.name}
                                    </h3>
                                    {result.username && (
                                        <p className="text-sm text-muted-foreground">
                                            @{result.username}
                                        </p>
                                    )}
                                </div>
                                <span className={cn(
                                    'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium',
                                    config.color
                                )}>
                                    {config.label}
                                </span>
                            </div>

                            {result.subtitle && (
                                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                    {result.subtitle}
                                </p>
                            )}

                            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                {result.extra && (
                                    <span className="flex items-center gap-1">
                                        {result.type === 'scholarship' ? (
                                            <Calendar className="h-3 w-3" />
                                        ) : (
                                            <Users className="h-3 w-3" />
                                        )}
                                        {result.extra}
                                    </span>
                                )}
                                {result.amount && (
                                    <span className="font-medium text-primary">
                                {result.amount}
                            </span>
                        )}
                        {result.visibility && (
                            <span className="flex items-center gap-1">
                                {result.visibility === 'public' ? (
                                    <Globe className="h-3 w-3" />
                                ) : (
                                    <Lock className="h-3 w-3" />
                                )}
                                {result.visibility === 'public' ? 'Public' : 'Private'}
                            </span>
                        )}
                    </div>
                        </div>
                    </>
                )}
            </Link>
        );
    };

    const renderSection = (
        title: string,
        icon: React.ElementType,
        sectionResults: PaginatedSearchResults | SearchResult[],
        sectionType: SearchFilterType
    ) => {
        const Icon = icon;
        const data = getResultData(sectionResults);
        const total = getTotalCount(sectionResults);

        if (data.length === 0) return null;

        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Icon className="h-5 w-5 text-muted-foreground" />
                        <h2 className="text-lg font-semibold text-foreground">
                            {title}
                        </h2>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {total}
                        </span>
                    </div>
                    {type === 'all' && total > 6 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleTypeChange(sectionType)}
                        >
                            See all
                        </Button>
                    )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {data.map(renderResultCard)}
                </div>

                {/* Pagination for filtered view */}
                {type !== 'all' && isPaginated(sectionResults) && sectionResults.last_page > 1 && (
                    <div className="flex justify-center gap-2 pt-4">
                        {sectionResults.links.map((link, index) => (
                            <Button
                                key={index}
                                variant={link.active ? 'default' : 'outline'}
                                size="sm"
                                disabled={!link.url}
                                onClick={() => {
                                    if (link.url) {
                                        router.visit(link.url, { preserveState: true });
                                    }
                                }}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Search', href: '/search' }]}>
            <Head title={query ? `Search: ${query}` : 'Search'} />

            <div className="space-y-6 p-4 px-2 sm:px-0 sm:p-6">
                {/* Search Header */}
                <div className="space-y-4">
                    <h1 className="text-2xl font-bold text-foreground">Search</h1>

                    <form onSubmit={handleSearch} className="relative flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                ref={searchInputRef}
                                type="text"
                                placeholder="Search users, organizations, groups, scholarships..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onFocus={() => {
                                    if (suggestions && searchQuery.trim().length >= 2) {
                                        setShowSuggestions(true);
                                    }
                                }}
                                className="pl-10"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchQuery('');
                                        setSuggestions(null);
                                        setShowSuggestions(false);
                                    }}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}

                            {/* Suggestions Dropdown */}
                            {showSuggestions && suggestions && (
                                <div
                                    ref={suggestionsRef}
                                    className="absolute left-0 top-full z-50 mt-2 w-full rounded-lg border bg-popover shadow-lg"
                                >
                                    <div className="max-h-96 overflow-y-auto p-2">
                                        {suggestions.users.length > 0 && (
                                            <div className="mb-2">
                                                <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">
                                                    PEOPLE
                                                </div>
                                                {suggestions.users.map((result) => (
                                                    <Link
                                                        key={`user-${result.id}`}
                                                        href={result.url}
                                                        className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-secondary"
                                                        onClick={() => setShowSuggestions(false)}
                                                    >
                                                        <UserInfo
                                                            user={{
                                                                id: result.id,
                                                                name: result.name,
                                                                email: result.email || result.subtitle || '',
                                                                avatar: result.avatar || undefined,
                                                                email_verified_at: null,
                                                                created_at: '',
                                                                updated_at: '',
                                                            }}
                                                            showEmail={true}
                                                        />
                                                        <span className="ml-auto shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                                                            Person
                                                        </span>
                                                    </Link>
                                                ))}
                                            </div>
                                        )}

                                        {suggestions.organizations.length > 0 && (
                                            <div className="mb-2">
                                                <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">
                                                    ORGANIZATIONS
                                                </div>
                                                {suggestions.organizations.map((result) => (
                                                    <Link
                                                        key={`org-${result.id}`}
                                                        href={result.url}
                                                        className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-secondary"
                                                        onClick={() => setShowSuggestions(false)}
                                                    >
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                                                            {result.avatar ? (
                                                                <img
                                                                    src={result.avatar}
                                                                    alt={result.name}
                                                                    className="h-10 w-10 rounded-full object-cover"
                                                                />
                                                            ) : (
                                                                <Building2 className="h-5 w-5 text-second-darkest" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate font-medium text-darkest">
                                                                {result.name}
                                                            </p>
                                                            {result.subtitle && (
                                                                <p className="truncate text-sm text-second-darkest">
                                                                    {result.subtitle}
                                                                </p>
                                                            )}
                                                        </div>
                                                        <span className="ml-auto shrink-0 rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
                                                            Organization
                                                        </span>
                                                    </Link>
                                                ))}
                                            </div>
                                        )}

                                        {suggestions.groups.length > 0 && (
                                            <div className="mb-2">
                                                <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">
                                                    GROUPS
                                                </div>
                                                {suggestions.groups.map((result) => (
                                                    <Link
                                                        key={`group-${result.id}`}
                                                        href={result.url}
                                                        className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-secondary"
                                                        onClick={() => setShowSuggestions(false)}
                                                    >
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                                                            {result.avatar ? (
                                                                <img
                                                                    src={result.avatar}
                                                                    alt={result.name}
                                                                    className="h-10 w-10 rounded-full object-cover"
                                                                />
                                                            ) : (
                                                                <Users className="h-5 w-5 text-second-darkest" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate font-medium text-darkest">
                                                                {result.name}
                                                            </p>
                                                            {result.subtitle && (
                                                                <p className="truncate text-sm text-second-darkest">
                                                                    {result.subtitle}
                                                                </p>
                                                            )}
                                                        </div>
                                                        <span className="ml-auto shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-600 dark:bg-green-900/30 dark:text-green-400">
                                                            Group
                                                        </span>
                                                    </Link>
                                                ))}
                                            </div>
                                        )}

                                        {suggestions.scholarships.length > 0 && (
                                            <div className="mb-2">
                                                <div className="px-3 py-2 text-xs font-semibold text-muted-foreground">
                                                    SCHOLARSHIPS
                                                </div>
                                                {suggestions.scholarships.map((result) => (
                                                    <Link
                                                        key={`scholarship-${result.id}`}
                                                        href={result.url}
                                                        className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-secondary"
                                                        onClick={() => setShowSuggestions(false)}
                                                    >
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                                                            <GraduationCap className="h-5 w-5 text-second-darkest" />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate font-medium text-darkest">
                                                                {result.name}
                                                            </p>
                                                            {result.subtitle && (
                                                                <p className="truncate text-sm text-second-darkest">
                                                                    {result.subtitle}
                                                                </p>
                                                            )}
                                                        </div>
                                                        <span className="ml-auto shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
                                                            Scholarship
                                                        </span>
                                                    </Link>
                                                ))}
                                            </div>
                                        )}

                                        {suggestions.users.length === 0 &&
                                            suggestions.organizations.length === 0 &&
                                            suggestions.groups.length === 0 &&
                                            suggestions.scholarships.length === 0 && (
                                                <div className="px-3 py-8 text-center text-sm text-muted-foreground">
                                                    No suggestions found
                                                </div>
                                            )}
                                    </div>
                                </div>
                            )}
                        </div>
                        <Button type="submit">Search</Button>
                    </form>

                    {/* Type Filters */}
                    <div className="flex flex-wrap gap-2">
                        {typeFilters.map((filter) => {
                            const Icon = filter.icon;
                            return (
                                <Button
                                    key={filter.value}
                                    variant={type === filter.value ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => handleTypeChange(filter.value)}
                                    className="gap-1.5"
                                >
                                    <Icon className="h-4 w-4" />
                                    {filter.label}
                                </Button>
                            );
                        })}
                    </div>
                </div>

                {/* Results */}
                {query ? (
                    <div className="space-y-8">
                        {totalResults === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-xl py-16">
                                <Search className="h-12 w-12 text-muted-foreground/50" />
                                <h3 className="mt-4 text-lg font-semibold text-foreground">
                                    No results found
                                </h3>
                                <p className="mt-2 text-center text-muted-foreground">
                                    We couldn't find anything matching "{query}".
                                    <br />
                                    Try different keywords or check your spelling.
                                </p>
                            </div>
                        ) : (
                            <>
                                <p className="text-sm text-muted-foreground">
                                    {totalResults} result{totalResults !== 1 ? 's' : ''} for "{query}"
                                </p>

                                {(type === 'all' || type === 'users') &&
                                    renderSection('People', User, results.users, 'users')}

                                {(type === 'all' || type === 'organizations') &&
                                    renderSection('Organizations', Building2, results.organizations, 'organizations')}

                                {(type === 'all' || type === 'groups') &&
                                    renderSection('Groups', Users, results.groups, 'groups')}

                                {(type === 'all' || type === 'scholarships') &&
                                    renderSection('Scholarships', GraduationCap, results.scholarships, 'scholarships')}
                            </>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border bg-card py-16">
                        <Search className="h-12 w-12 text-muted-foreground/50" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">
                            Search UniLink
                        </h3>
                        <p className="mt-2 text-center text-muted-foreground">
                            Find people, organizations, groups, and scholarships.
                        </p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
