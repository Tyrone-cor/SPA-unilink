export interface ConnectionUser {
    id: number;
    name: string;
    username: string;
    email: string;
    bio: string | null;
    avatar: string | null;
    avatar_url: string;
    profile_url: string;
    connections_count: number;
    connected_count: number;
    posts_count: number;
    has_complete_profile: boolean;
    is_connected: boolean;
    connected_at: string | null;
    created_at: string;
    updated_at: string;
    // Additional fields for discover users
    is_connected_by_current_user?: boolean;
    mutual_connections?: MutualConnection[];
    mutual_connections_count?: number;
    recently_active?: boolean;
}

export interface MutualConnection {
    id: number;
    name: string;
}

export interface ConnectedOrganization {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    logo: string | null;
    logo_url: string;
    website: string | null;
    members_count: number;
    posts_count: number;
    joined_at: string | null;
    role: string;
}

export interface ConnectedGroup {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    logo: string | null;
    logo_url: string;
    visibility: 'public' | 'private';
    members_count: number;
    posts_count: number;
    joined_at: string | null;
    role: string;
    organization: {
        id: number;
        name: string;
    } | null;
    can_moderate: boolean;
    created_by: number;
}

export interface PaginatedResponse<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export type ConnectionTab = 'users' | 'organizations' | 'groups' | 'discover';
export type DiscoverSort = 'recent' | 'popular' | 'new' | 'active';

export interface SearchResult {
    id: number;
    name: string;
    email?: string;
    bio?: string | null;
    description?: string | null;
    avatar_url?: string;
    logo_url?: string;
    profile_url: string;
    type: 'user' | 'organization' | 'group' | 'discover_user';
    has_complete_profile?: boolean;
    members_count?: number;
    connections_count?: number;
}
