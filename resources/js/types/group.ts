export interface Group {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    logo: string | null;
    logo_url: string | null;
    cover_image: string | null;
    cover_image_url: string | null;
    visibility: 'public' | 'private';
    post_approval: 'none' | 'required';
    allow_file_sharing: boolean;
    allowed_file_types: string[] | null;
    max_file_size_mb: number;
    status: 'active' | 'inactive' | 'suspended';
    created_by: number;
    organization_id: number | null;
    school_id: number | null;
    campus_id: number | null;
    created_at: string;
    updated_at: string;
    active_members_count?: number;
    is_member?: boolean;
    user_role?: string | null;
    pending_membership?: boolean;
    creator?: {
        id: number;
        name: string;
        avatar?: string | null;
    };
    organization?: {
        id: number;
        name: string;
        slug: string;
        logo?: string | null;
    } | null;
    school?: {
        id: number;
        name: string;
    } | null;
    campus?: {
        id: number;
        name: string;
    } | null;
}

export interface GroupMembership {
    role: 'member' | 'moderator' | 'admin';
    status: 'active' | 'pending' | 'banned';
    joined_at: string | null;
}

export interface GroupMember {
    id: number;
    name: string;
    email?: string;
    avatar?: string | null;
    role?: 'member' | 'moderator' | 'admin';
    joined_at?: string;
    requested_at?: string;
    pivot?: {
        role?: string;
        status?: string;
        joined_at?: string;
        created_at?: string;
    };
}

export interface GroupPostComposerOptions {
    group_id: number;
    group_name: string;
    default_visibility: string;
    visibility_options: Array<{
        value: string;
        label: string;
        description: string;
    }>;
    tags: Array<{ id: number; name: string; slug: string; color: string }>;
    requires_approval: boolean;
    limits: {
        images: number;
        attachments: number;
    };
}
