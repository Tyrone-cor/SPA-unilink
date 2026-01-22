import type { FeedItem } from '@/components/feed/types';

export interface School {
    id: number;
    name: string;
    code: string;
    description: string | null;
    logo: string | null;
    address: string | null;
}

export interface Campus {
    id: number;
    name: string;
    code: string;
    description: string | null;
    address: string | null;
    is_main_campus: boolean;
    image_path: string;
    users_count: number;
    organizations_count: number;
    groups_count: number;
}

export interface UniversityStats {
    total_students: number;
    total_organizations: number;
    total_groups: number;
    total_campuses: number;
}

export interface CampusStats {
    total_students: number;
    total_organizations: number;
    total_groups: number;
    total_officers: number;
    recent_posts: number;
}

export interface CampusOrganization {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    logo: string | null;
    cover_image: string | null;
    active_members_count: number;
    creator: {
        id: number;
        name: string;
    } | null;
}

export interface CampusGroup {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    logo: string | null;
    cover_image: string | null;
    visibility: 'public' | 'private';
    active_members_count: number;
    creator: {
        id: number;
        name: string;
    } | null;
    organization: {
        id: number;
        name: string;
    } | null;
    school: {
        id: number;
        name: string;
    } | null;
    campus: {
        id: number;
        name: string;
    } | null;
}

export interface CampusStudent {
    id: number;
    name: string;
    username: string;
    avatar: string | null;
    profile_url: string;
    course_program: string | null;
    year_level: string | null;
    college_department: string | null;
    is_following: boolean;
}

export interface CampusOfficer extends CampusStudent {
    organization: {
        id: number;
        name: string;
        slug: string;
    };
    pivot_role: string;
}

export interface PaginatedFeedItems {
    data: FeedItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
}

export interface Office {
    name: string;
    description: string;
    contact: string;
    phone: string;
}
