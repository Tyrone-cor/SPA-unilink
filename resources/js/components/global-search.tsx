import { index as searchIndex, suggestions as searchSuggestions } from '@/actions/App/Http/Controllers/SearchController';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';
import { SearchResult, SearchSuggestions } from '@/types/search';
import { router } from '@inertiajs/react';
import { UserInfo } from '@/components/user-info';
import {
    ArrowLeft,
    Building2,
    GraduationCap,
    Loader2,
    Search,
    User,
    Users,
    X,
} from 'lucide-react';
import {
    FormEvent,
    KeyboardEvent,
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

interface GlobalSearchProps {
    isMobileExpanded?: boolean;
    onMobileToggle?: (expanded: boolean) => void;
    className?: string;
}

const typeConfig: Record<
    SearchResult['type'],
    { icon: React.ElementType; label: string }
> = {
    user: { icon: User, label: 'Person' },
    organization: { icon: Building2, label: 'Organization' },
    group: { icon: Users, label: 'Group' },
    scholarship: { icon: GraduationCap, label: 'Scholarship' },
};

export function GlobalSearch({
    isMobileExpanded = false,
    onMobileToggle,
    className,
}: GlobalSearchProps) {
    const [query, setQuery] = useState('');
    const [suggestions, setSuggestions] = useState<SearchSuggestions | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);

    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const debouncedQuery = useDebounce(query, 300);

    // Flatten results for keyboard navigation
    const allResults = suggestions
        ? [
              ...suggestions.users,
              ...suggestions.organizations,
              ...suggestions.groups,
              ...suggestions.scholarships,
          ]
        : [];

    // Fetch suggestions
    const fetchSuggestions = useCallback(async (searchQuery: string) => {
        if (searchQuery.length < 2) {
            setSuggestions(null);
            setIsOpen(false);
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(
                searchSuggestions.url({ query: { q: searchQuery } })
            );
            const data: SearchSuggestions = await response.json();
            setSuggestions(data);
            setIsOpen(true);
            setSelectedIndex(-1);
        } catch (error) {
            console.error('Search error:', error);
            setSuggestions(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Effect for debounced search
    useEffect(() => {
        fetchSuggestions(debouncedQuery);
    }, [debouncedQuery, fetchSuggestions]);

    // Close dropdown on outside click
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Focus input when mobile search expands
    useEffect(() => {
        if (isMobileExpanded && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isMobileExpanded]);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (query.trim()) {
            setIsOpen(false);
            router.visit(searchIndex.url({ query: { q: query.trim() } }));
            if (onMobileToggle) {
                onMobileToggle(false);
            }
        }
    };

    const handleResultClick = (result: SearchResult) => {
        setIsOpen(false);
        setQuery('');
        router.visit(result.url);
        if (onMobileToggle) {
            onMobileToggle(false);
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (!isOpen || allResults.length === 0) {
            if (e.key === 'Escape' && onMobileToggle) {
                onMobileToggle(false);
            }
            return;
        }

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelectedIndex((prev) =>
                    prev < allResults.length - 1 ? prev + 1 : 0
                );
                break;
            case 'ArrowUp':
                e.preventDefault();
                setSelectedIndex((prev) =>
                    prev > 0 ? prev - 1 : allResults.length - 1
                );
                break;
            case 'Enter':
                e.preventDefault();
                if (selectedIndex >= 0 && allResults[selectedIndex]) {
                    handleResultClick(allResults[selectedIndex]);
                } else {
                    handleSubmit(e as unknown as FormEvent);
                }
                break;
            case 'Escape':
                setIsOpen(false);
                if (onMobileToggle) {
                    onMobileToggle(false);
                }
                break;
        }
    };

    const handleMobileClose = () => {
        setQuery('');
        setSuggestions(null);
        setIsOpen(false);
        if (onMobileToggle) {
            onMobileToggle(false);
        }
    };

    const clearQuery = () => {
        setQuery('');
        setSuggestions(null);
        setIsOpen(false);
        inputRef.current?.focus();
    };

    const renderResultItem = (
        result: SearchResult,
        index: number,
        globalIndex: number
    ) => {
        const config = typeConfig[result.type];
        const Icon = config.icon;
        const isSelected = globalIndex === selectedIndex;

        return (
            <button
                key={`${result.type}-${result.id}`}
                type="button"
                onClick={() => handleResultClick(result)}
                className={cn(
                    'flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors',
                    isSelected
                        ? 'bg-secondary'
                        : 'hover:bg-secondary-hover'
                )}
            >
                {result.type === 'user' ? (
                    <>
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
                    </>
                ) : (
                    <>
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
                            {result.avatar ? (
                                <img
                                    src={result.avatar}
                                    alt={result.name}
                                    className="h-10 w-10 rounded-full object-cover"
                                />
                            ) : (
                                <Icon className="h-5 w-5 text-second-darkest" />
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
                    </>
                )}
                <span className="shrink-0 rounded-full bg-tertiary px-2 py-0.5 text-xs font-medium text-second-darkest">
                    {config.label}
                </span>
            </button>
        );
    };

    const renderSection = (
        title: string,
        items: SearchResult[],
        startIndex: number
    ) => {
        if (items.length === 0) return null;

        return (
            <div>
                <div className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-second-darkest">
                    {title}
                </div>
                {items.map((item, index) =>
                    renderResultItem(item, index, startIndex + index)
                )}
            </div>
        );
    };

    const hasResults =
        suggestions &&
        (suggestions.users.length > 0 ||
            suggestions.organizations.length > 0 ||
            suggestions.groups.length > 0 ||
            suggestions.scholarships.length > 0);

    return (
        <div ref={containerRef} className={cn('relative', className)}>
            <form onSubmit={handleSubmit}>
                <div className="relative">
                    {isMobileExpanded && (
                        <button
                            type="button"
                            onClick={handleMobileClose}
                            className="absolute left-2 top-1/2 -translate-y-1/2 p-1 text-second-darkest transition hover:text-darkest md:hidden"
                            aria-label="Close search"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                    )}
                    <input
                        ref={inputRef}
                        type="text"
                        placeholder="Search users, organizations, groups, scholarships..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onFocus={() => {
                            if (query.length >= 2 && suggestions) {
                                setIsOpen(true);
                            }
                        }}
                        className={cn(
                            'w-full rounded-full border bg-tertiary py-2 text-sm text-darkest placeholder:text-second-darkest focus:ring-2 focus:ring-primary focus:outline-none',
                            isMobileExpanded ? 'pl-10 pr-16' : 'pl-4 pr-12'
                        )}
                    />
                    <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                        {isLoading && (
                            <Loader2 className="h-4 w-4 animate-spin text-second-darkest" />
                        )}
                        {query && !isLoading && (
                            <button
                                type="button"
                                onClick={clearQuery}
                                className="p-1 text-second-darkest transition hover:text-darkest"
                                aria-label="Clear search"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                        <button
                            type="submit"
                            className="p-1 text-second-darkest transition hover:text-primary"
                            aria-label="Search"
                        >
                            <Search className="h-5 w-5" />
                        </button>
                    </div>
                </div>
            </form>

            {/* Suggestions Dropdown */}
            {isOpen && query.length >= 2 && (
                <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border bg-card shadow-xl">
                    {hasResults ? (
                        <div className="divide-y">
                            {renderSection(
                                'People',
                                suggestions!.users,
                                0
                            )}
                            {renderSection(
                                'Organizations',
                                suggestions!.organizations,
                                suggestions!.users.length
                            )}
                            {renderSection(
                                'Groups',
                                suggestions!.groups,
                                suggestions!.users.length +
                                    suggestions!.organizations.length
                            )}
                            {renderSection(
                                'Scholarships',
                                suggestions!.scholarships,
                                suggestions!.users.length +
                                    suggestions!.organizations.length +
                                    suggestions!.groups.length
                            )}
                        </div>
                    ) : (
                        <div className="px-4 py-8 text-center">
                            <Search className="mx-auto h-8 w-8 text-second-darkest/50" />
                            <p className="mt-2 text-sm text-second-darkest">
                                No results found for "{query}"
                            </p>
                        </div>
                    )}

                    {/* View all results link */}
                    <button
                        type="button"
                        onClick={() => handleSubmit({ preventDefault: () => {} } as FormEvent)}
                        className="flex w-full items-center justify-center gap-2 border-t px-4 py-3 text-sm font-medium text-primary transition hover:bg-secondary"
                    >
                        <Search className="h-4 w-4" />
                        View all results for "{query}"
                    </button>
                </div>
            )}
        </div>
    );
}
