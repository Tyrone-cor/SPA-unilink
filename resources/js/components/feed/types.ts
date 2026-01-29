export type FeedItemType = 'post' | 'share' | 'scholarship';

export interface FeedItem {
    id?: number | string;
    type: FeedItemType;
    data: Record<string, unknown>;
    created_at?: string;
}

/**
 * Scholarship-specific data for feed items
 */
export interface ScholarshipFeedData {
    id: number;
    slug: string;
    title: string;
    description: string;
    provider: string;
    amount: number | null;
    deadline: string;
    status: 'active' | 'expired' | 'draft';
    application_url: string | null;
    eligibility_criteria: string[] | null;
    required_documents: string[] | null;
    creator?: {
        id: number;
        name: string;
        avatar?: string;
    };
    reactions_count?: number;
    comments_count?: number;
    shares_count?: number;
    current_user_reaction?: string | null;
    reaction_counts?: Record<string, number>;
    can_edit?: boolean;
    can_delete?: boolean;
    is_saved?: boolean;
}

/**
 * Paginated feed structure returned by Inertia::scroll()
 */
export interface PaginatedFeed {
    data: FeedItem[];
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
    from?: number;
    to?: number;
    has_more_pages?: boolean;
    next_page_url?: string | null;
    prev_page_url?: string | null;
}

export interface NormalizedFeedActor {
    id?: number;
    slug?: string;
    username?: string;
    name: string;
    avatar?: string;
    subtitle?: string;
}

export interface NormalizedAttachment {
    id: string;
    type: 'image' | 'file' | 'link';
    url: string;
    previewUrl?: string;
    name?: string;
}

export interface NormalizedTag {
    id: string;
    label: string;
    color?: string;
}

export interface NormalizedSharePreview {
    postId?: number | string;
    uuid?: string;
    author?: NormalizedFeedActor;
    secondaryAuthor?: NormalizedFeedActor;
    origin?: 'user' | 'organization' | 'group';
    title?: string;
    body?: string;
    attachments: NormalizedAttachment[];
    publishedAt?: string;
    isDeleted?: boolean;
    /** Indicates if this share references a scholarship */
    isScholarship?: boolean;
    /** Scholarship-specific data when share references a scholarship */
    scholarship?: {
        id: number;
        slug: string;
        provider?: string;
        amount?: number | null;
        deadline?: string;
        applicationUrl?: string | null;
        eligibilityCriteria?: string[] | null;
        requiredDocuments?: string[] | null;
    };
}

export interface NormalizedFeedItem {
    id: string;
    postId?: number;
    uuid?: string;
    kind: FeedItemType;
    origin: 'user' | 'organization' | 'group';
    primaryActor: NormalizedFeedActor;
    secondaryActor?: NormalizedFeedActor;
    visibility: string;
    visibilityLabel: string;
    visibilityTone: string;
    publishedAt?: string;
    publishedAtLabel?: string;
    title?: string;
    methodLabel?: string;
    body?: string;
    tags: NormalizedTag[];
    attachments: NormalizedAttachment[];
    imageAttachments: NormalizedAttachment[];
    fileAttachments: NormalizedAttachment[];
    linkAttachments: NormalizedAttachment[];
    stats: { reactions: number; comments: number; shares: number };
    hasImages: boolean;
    isPinned: boolean;
    share?: NormalizedSharePreview | null;
    currentUserReaction?: string | null;
    reactionCounts: Record<string, number>;
    // Optional flags & metadata used by post actions (edit/delete/save/report)
    canEdit?: boolean;
    canDelete?: boolean;
    isSaved?: boolean;
    isReported?: boolean;
    rawImages?: string[];
    status?: string;
    facebookEmbedUrl?: string | null;
    // Scholarship-specific fields
    scholarship?: {
        slug: string;
        provider?: string;
        amount?: number | null;
        deadline?: string;
        applicationUrl?: string | null;
        eligibilityCriteria?: string[] | null;
        requiredDocuments?: string[] | null;
        visibility?: string;
    };
}

export interface PostComposerOptions {
    default_visibility: string;
    visibility_options: Array<{
        value: string;
        label: string;
        description: string;
    }>;
    organizations: Array<{ id: number; name: string }>;
    tags: Array<{ id: number; name: string; slug: string; color: string }>;
    limits: {
        images: number;
        attachments: number;
    };
}

export interface PostResponsePayload {
    id: number | string;
    uuid?: string;
    title?: string | null;
    content: string;
    type?: string | null;
    visibility: string;
    status?: string;
    is_pinned?: boolean;
    published_at?: string | null;
    group_id?: number | null;
    organization_id?: number | null;
    images?: string[];
    raw_images?: string[];
    attachments?: unknown[];
    facebook_embed_url?: string | null;
    user?: {
        id: number;
        name: string;
        avatar?: string | null;
    } | null;
    organization?: {
        id: number;
        name: string;
        slug: string;
        logo?: string | null;
    } | null;
    group?: {
        id: number;
        name: string;
        slug: string;
        logo?: string | null;
    } | null;
    post_method?: {
        id: number;
        name: string;
        slug: string;
    } | null;
    tags?: Array<{
        id: number;
        name: string;
        slug: string;
        color?: string | null;
    }>;
    files?: Array<{
        id: number | string;
        name: string;
        url: string;
        size?: string | null;
        file_size?: number | null;
        type?: string | null;
    }>;
    counts?: {
        comments: number;
        reactions: number;
        shares: number;
    };
    current_user_reaction?: string | null;
    reaction_counts?: {
        like: number;
        love: number;
        haha: number;
        wow: number;
        sad: number;
        angry: number;
    };
}
