export interface Scholarship {
    id: number;
    title: string;
    slug: string;
    description: string;
    amount: number | null;
    provider: string;
    requirements: string;
    application_process: string;
    application_url: string | null;
    deadline: string;
    eligibility_criteria: string[] | null;
    required_documents: string[] | null;
    status: 'active' | 'expired' | 'draft';
    visibility: 'public' | 'same_school_only';
    created_by: number;
    created_at: string;
    updated_at: string;
    creator?: ScholarshipCreator;
}

export interface ScholarshipCreator {
    id: number;
    name: string;
    avatar?: string;
}

export interface ScholarshipFilters {
    search?: string;
    min_amount?: string;
    max_amount?: string;
    deadline_filter?: 'this_month' | 'next_month' | 'this_year' | '';
}

export interface PaginatedScholarships {
    data: Scholarship[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: Array<{ url: string | null; label: string; active: boolean }>;
}
