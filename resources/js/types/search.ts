export type SearchResultType = 'user' | 'organization' | 'group' | 'scholarship';

export interface SearchResult {
    id: number;
    name: string;
    avatar: string | null;
    subtitle: string | null;
    extra?: string | null;
    amount?: string | null;
    type: SearchResultType;
    url: string;
    slug?: string;
    username?: string;
    email?: string;
    visibility?: 'public' | 'private';
}

export interface SearchSuggestions {
    users: SearchResult[];
    organizations: SearchResult[];
    groups: SearchResult[];
    scholarships: SearchResult[];
}

export interface PaginatedSearchResults {
    data: SearchResult[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: Array<{ url: string | null; label: string; active: boolean }>;
}

export interface SearchResults {
    users: PaginatedSearchResults | SearchResult[];
    organizations: PaginatedSearchResults | SearchResult[];
    groups: PaginatedSearchResults | SearchResult[];
    scholarships: PaginatedSearchResults | SearchResult[];
}

export type SearchFilterType = 'all' | 'users' | 'organizations' | 'groups' | 'scholarships';
