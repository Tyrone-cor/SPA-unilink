export interface Organization {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    about: string | null;
    logo: string | null;
    logo_url: string | null;
    cover_image: string | null;
    cover_image_url: string | null;
    email: string | null;
    phone: string | null;
    website: string | null;
    social_links: Record<string, string> | null;
    contact_info: string | null;
    status: 'active' | 'inactive' | 'pending';
    is_page_mode: boolean;
    allow_public_posts: boolean;
    founded_date: string | null;
    created_by: number;
    school_id: number | null;
    campus_id: number | null;
    created_at: string;
    updated_at: string;
    active_members_count?: number;
    is_member?: boolean;
    is_following?: boolean;
    user_role?: string | null;
    creator?: {
        id: number;
        name: string;
        avatar?: string | null;
    };
    school?: {
        id: number;
        name: string;
    } | null;
    campus?: {
        id: number;
        name: string;
    } | null;
}

export interface OrganizationMembership {
    role:
        | 'member'
        | 'officer'
        | 'secretary'
        | 'treasurer'
        | 'vice_president'
        | 'president';
    custom_role_title: string | null;
    status: 'active' | 'pending' | 'inactive';
    joined_at: string | null;
}

export interface OrganizationMember {
    id: number;
    name: string;
    avatar?: string | null;
    role?: string;
    custom_role_title?: string | null;
    joined_at?: string;
}

export interface OrganizationRequest {
    id: number;
    user_id: number;
    organization_name: string;
    description: string | null;
    reason: string | null;
    proof_document: string | null;
    proof_document_url: string | null;
    status: 'pending' | 'approved' | 'rejected';
    admin_notes: string | null;
    reviewed_by: number | null;
    reviewed_at: string | null;
    organization_created: boolean;
    created_organization_id: number | null;
    school_id: number | null;
    campus_id: number | null;
    created_at: string;
    updated_at: string;
    reviewer?: {
        id: number;
        name: string;
    } | null;
    createdOrganization?: {
        id: number;
        name: string;
        slug: string;
    } | null;
}

export interface School {
    id: number;
    name: string;
    campuses?: Campus[];
}

export interface Campus {
    id: number;
    name: string;
    school_id: number;
}
