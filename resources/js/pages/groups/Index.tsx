import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Lock, Plus, Search, Unlock, Users } from 'lucide-react';
import { useState } from 'react';
import { Group } from '@/types/group';
import { Organization, School } from '@/types/organization';
import { GroupCard } from '@/components/groups';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface GroupsIndexProps {
    groups: {
        data: Group[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    schools: School[];
    organizations: Array<{ id: number; name: string }>;
    filters: {
        search?: string;
        visibility?: string;
        organization_id?: string;
        school_id?: string;
    };
}

export default function GroupsIndex({ groups, schools, organizations, filters }: GroupsIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [visibility, setVisibility] = useState(filters.visibility || 'all');
    const [organizationId, setOrganizationId] = useState(filters.organization_id || 'all');
    const [schoolId, setSchoolId] = useState(filters.school_id || 'all');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const applyFilters = () => {
        const params: Record<string, string> = {};
        if (search) params.search = search;
        if (visibility && visibility !== 'all') params.visibility = visibility;
        if (organizationId && organizationId !== 'all') params.organization_id = organizationId;
        if (schoolId && schoolId !== 'all') params.school_id = schoolId;

        router.get('/groups', params, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const clearFilters = () => {
        setSearch('');
        setVisibility('all');
        setOrganizationId('all');
        setSchoolId('all');
        router.get('/groups', {}, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const hasFilters = search || (visibility && visibility !== 'all') || (organizationId && organizationId !== 'all') || (schoolId && schoolId !== 'all');

    return (
        <AppLayout breadcrumbs={[{ title: 'Groups', href: '/groups' }]}>
            <Head title="Groups" />

            <div className="!px-0 p-4 sm:p-6 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">All Groups</h1>
                        <p className="text-muted-foreground mt-1">
                            Discover and join groups to connect with like-minded people
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href="/groups/my">
                                My Groups
                            </Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link href="/groups/create">
                                <Plus className="w-4 h-4 mr-1" />
                                Create Group
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Filters */}
                <div className="rounded-xl border p-4">
                    <form onSubmit={handleSearch} className="flex flex-col lg:flex-row gap-4">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Search groups..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <Select value={visibility} onValueChange={(value) => { setVisibility(value); }}>
                            <SelectTrigger className="w-full lg:w-40">
                                <SelectValue placeholder="Visibility" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Visibility</SelectItem>
                                <SelectItem value="public">
                                    <span className="flex items-center gap-2">
                                        <Unlock className="w-3 h-3" /> Public
                                    </span>
                                </SelectItem>
                                <SelectItem value="private">
                                    <span className="flex items-center gap-2">
                                        <Lock className="w-3 h-3" /> Private
                                    </span>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                        <Select value={schoolId} onValueChange={(value) => { setSchoolId(value); }}>
                            <SelectTrigger className="w-full lg:w-48">
                                <SelectValue placeholder="All Schools" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Schools</SelectItem>
                                {schools.map((school) => (
                                    <SelectItem key={school.id} value={String(school.id)}>
                                        {school.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {organizations.length > 0 && (
                            <Select value={organizationId} onValueChange={(value) => { setOrganizationId(value); }}>
                                <SelectTrigger className="w-full lg:w-48">
                                    <SelectValue placeholder="All Organizations" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Organizations</SelectItem>
                                    {organizations.map((org) => (
                                        <SelectItem key={org.id} value={String(org.id)}>
                                            {org.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                        <div className="flex gap-2">
                            <Button type="submit">Search</Button>
                            {hasFilters && (
                                <Button type="button" variant="ghost" onClick={clearFilters}>
                                    Clear
                                </Button>
                            )}
                        </div>
                    </form>
                </div>

                {/* Groups Grid */}
                {groups.data.length > 0 ? (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {groups.data.map((group) => (
                                <GroupCard key={group.id} group={group} />
                            ))}
                        </div>

                        {/* Pagination */}
                        {groups.last_page > 1 && (
                            <div className="flex justify-center gap-2">
                                {groups.links.map((link, index) => (
                                    <Button
                                        key={index}
                                        variant={link.active ? 'default' : 'outline'}
                                        size="sm"
                                        disabled={!link.url}
                                        onClick={() => link.url && router.get(link.url, {}, { preserveState: true })}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                ) : (
                    <div className="text-center py-12">
                        <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">No groups found</h3>
                        <p className="mt-2 text-muted-foreground">
                            {hasFilters
                                ? 'Try adjusting your search or filters'
                                : 'Be the first to create a group!'
                            }
                        </p>
                        {hasFilters ? (
                            <Button variant="outline" className="mt-4" onClick={clearFilters}>
                                Clear Filters
                            </Button>
                        ) : (
                            <Button asChild className="mt-4">
                                <Link href="/groups/create">
                                    <Plus className="w-4 h-4 mr-1" />
                                    Create Group
                                </Link>
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
