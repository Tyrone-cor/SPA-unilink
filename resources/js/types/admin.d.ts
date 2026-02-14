import type { User } from '@/types';

// ---- Pagination ----
export interface PaginatedData<T> {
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

// ---- Stats ----
export interface OverviewStats {
    totalUsers: number;
    totalPosts: number;
    totalOrganizations: number;
    totalGroups: number;
    totalScholarships: number;
    totalComments: number;
    totalReactions: number;
    totalShares: number;
    pendingReports: number;
    pendingOrgRequests: number;
    activeUsersToday: number;
    newUsersToday: number;
    newUsersThisWeek: number;
    newUsersThisMonth: number;
}

export interface GrowthRates {
    users: number;
    posts: number;
    organizations: number;
}

export interface EngagementMetrics {
    engagementRate: number;
    avgPostsPerUser: number;
    avgCommentsPerPost: number;
    avgReactionsPerPost: number;
}

// ---- Charts ----
export interface RegistrationTrend {
    date: string;
    count: number;
}

export interface ContentActivityTrend {
    date: string;
    posts: number;
    comments: number;
    reactions: number;
}

export interface DepartmentStat {
    department: string;
    users: number;
    posts: number;
}

// ---- Activity ----
export interface ActivityItem {
    type:
        | 'user_registered'
        | 'post_created'
        | 'organization_created'
        | 'post_reported';
    description: string;
    user: {
        id: number;
        name: string;
        avatar: string | null;
    } | null;
    created_at: string;
}

// ---- Admin User (extended) ----
export interface AdminUser {
    id: number;
    name: string;
    username: string | null;
    email: string;
    avatar: string | null;
    role: string;
    bio: string | null;
    student_id: string | null;
    enrollment_status: string | null;
    college_department: string | null;
    course_program: string | null;
    phone: string | null;
    email_verified_at: string | null;
    two_factor_confirmed_at: string | null;
    created_at: string;
    updated_at: string;
    school?: { id: number; name: string } | null;
    roles?: AdminRole[];
}

// ---- Posts ----
export interface AdminPost {
    id: number;
    uuid: string;
    title: string | null;
    content: string;
    type: string | null;
    status: string;
    visibility: string;
    is_pinned: boolean;
    approval_status: string | null;
    created_at: string;
    updated_at: string;
    comments_count: number;
    reactions_count: number;
    shares_count?: number;
    user?: { id: number; name: string; username: string | null; avatar: string | null };
    organization?: { id: number; name: string; slug: string } | null;
    tags?: { id: number; name: string; slug: string; color: string | null }[];
}

// ---- Organizations ----
export interface AdminOrganization {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    status: string;
    logo: string | null;
    cover_image: string | null;
    is_page_mode: boolean;
    created_at: string;
    members_count: number;
    posts_count?: number;
    followers_count?: number;
    creator?: { id: number; name: string; username: string | null; avatar: string | null } | null;
    school?: { id: number; name: string } | null;
}

// ---- Groups ----
export interface AdminGroup {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    status: string;
    visibility: string;
    logo: string | null;
    created_at: string;
    members_count: number;
    posts_count?: number;
    creator?: { id: number; name: string; username: string | null; avatar: string | null } | null;
    organization?: { id: number; name: string } | null;
}

// ---- Scholarships ----
export interface AdminScholarship {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    provider: string | null;
    amount: string | null;
    deadline: string | null;
    status: string;
    visibility: string;
    created_at: string;
    comments_count?: number;
    reactions_count?: number;
    creator?: { id: number; name: string; username: string | null; avatar: string | null } | null;
}

// ---- Moderation ----
export interface ReportedPostEntry {
    id: number;
    reason: string;
    description: string | null;
    created_at: string;
    post?: {
        id: number;
        uuid: string;
        title: string | null;
        content: string;
        user?: { id: number; name: string; username: string | null; avatar: string | null };
    };
    user?: { id: number; name: string; username: string | null; avatar: string | null };
}

export interface OrgRequestEntry {
    id: number;
    organization_name: string;
    description: string | null;
    proof_document: string | null;
    status: string;
    admin_notes: string | null;
    created_at: string;
    user?: { id: number; name: string; username: string | null; avatar: string | null };
}

// ---- Audit Logs ----
export interface AuditLogEntry {
    id: number;
    action: string;
    model_type: string | null;
    model_id: number | null;
    description: string;
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
    ip_address: string | null;
    user_agent: string | null;
    created_at: string;
    user?: { id: number; name: string; username: string | null; avatar: string | null } | null;
}

// ---- Roles & Permissions ----
export interface AdminRole {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    color: string;
    is_system: boolean;
    is_active: boolean;
    users_count?: number;
    permissions?: AdminPermission[];
}

export interface AdminPermission {
    id: number;
    name: string;
    slug: string;
    group: string;
    description: string | null;
}

// ---- System Settings ----
export interface SystemSettingEntry {
    id: number;
    key: string;
    value: string | null;
    type: string;
    group: string;
    description: string | null;
    is_public: boolean;
}

// ---- Filters ----
export interface AdminFilters {
    search?: string;
    sort?: string;
    direction?: 'asc' | 'desc';
    [key: string]: string | undefined;
}
