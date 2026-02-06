import { OrgCard } from '@/components/organizations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { Organization, School } from '@/types/organization';
import { Head, Link, router } from '@inertiajs/react';
import { Building2, Plus, Search } from 'lucide-react';
import { useState } from 'react';

interface OrganizationsIndexProps {
    organizations: {
        data: Organization[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    schools: School[];
    filters: {
        search?: string;
        school_id?: string;
        mode?: string;
    };
}

export default function OrganizationsIndex({
    organizations,
    schools,
    filters,
}: OrganizationsIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [schoolId, setSchoolId] = useState(filters.school_id || 'all');
    const [mode, setMode] = useState(filters.mode || 'all');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const applyFilters = () => {
        const params: Record<string, string> = {};
        if (search) params.search = search;
        if (schoolId && schoolId !== 'all') params.school_id = schoolId;
        if (mode && mode !== 'all') params.mode = mode;

        router.get('/organizations', params, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const clearFilters = () => {
        setSearch('');
        setSchoolId('all');
        setMode('all');
        router.get(
            '/organizations',
            {},
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const hasFilters =
        search || (schoolId && schoolId !== 'all') || (mode && mode !== 'all');

    return (
        <AppLayout
            breadcrumbs={[{ title: 'Organizations', href: '/organizations' }]}
        >
            <Head title="Organizations" />

            <div className="pt-2 sm:pt-6 mx-2 sm:mx-0 space-y-3 sm:space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">
                            All Organizations
                        </h1>
                        <p className="mt-1 text-muted-foreground">
                            Discover and join student organizations on campus
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href="/organization-requests">
                                My Requests
                            </Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link href="/organization-requests/create">
                                <Plus className="mr-1 h-4 w-4" />
                                Request Organization
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Filters */}
                <div className="rounded-xl shadow-sm bg-card border dark:border-none p-4">
                    <form
                        onSubmit={handleSearch}
                        className="flex flex-col gap-4 md:flex-row"
                    >
                        <div className="relative flex-1">
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Search organizations..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <Select
                            value={schoolId}
                            onValueChange={(value) => {
                                setSchoolId(value);
                            }}
                        >
                            <SelectTrigger className="w-full md:w-48">
                                <SelectValue placeholder="All Schools" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Schools</SelectItem>
                                {schools.map((school) => (
                                    <SelectItem
                                        key={school.id}
                                        value={String(school.id)}
                                    >
                                        {school.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select
                            value={mode}
                            onValueChange={(value) => {
                                setMode(value);
                            }}
                        >
                            <SelectTrigger className="w-full md:w-40">
                                <SelectValue placeholder="All Types" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                <SelectItem value="organization">
                                    Organizations
                                </SelectItem>
                                <SelectItem value="page">Pages</SelectItem>
                            </SelectContent>
                        </Select>
                        <div className="flex gap-2">
                            <Button type="submit">Search</Button>
                            {hasFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={clearFilters}
                                >
                                    Clear
                                </Button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Organizations Grid */}
                {organizations.data.length > 0 ? (
                    <>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {organizations.data.map((organization) => (
                                <OrgCard
                                    key={organization.id}
                                    organization={organization}
                                />
                            ))}
                        </div>

                        {/* Pagination */}
                        {organizations.last_page > 1 && (
                            <div className="flex justify-center gap-2">
                                {organizations.links.map((link, index) => (
                                    <Button
                                        key={index}
                                        variant={
                                            link.active ? 'default' : 'outline'
                                        }
                                        size="sm"
                                        disabled={!link.url}
                                        onClick={() =>
                                            link.url &&
                                            router.get(
                                                link.url,
                                                {},
                                                { preserveState: true },
                                            )
                                        }
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                ) : (
                    <div className="py-12 text-center">
                        <Building2 className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">
                            No organizations found
                        </h3>
                        <p className="mt-2 text-muted-foreground">
                            {hasFilters
                                ? 'Try adjusting your search or filters'
                                : 'Be the first to create an organization!'}
                        </p>
                        {hasFilters && (
                            <Button
                                variant="outline"
                                className="mt-4"
                                onClick={clearFilters}
                            >
                                Clear Filters
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
