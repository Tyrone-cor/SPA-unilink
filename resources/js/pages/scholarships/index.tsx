import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { Calendar, DollarSign, ExternalLink, GraduationCap, Plus, Search, User } from 'lucide-react';
import { useState } from 'react';
import { PaginatedScholarships, Scholarship, ScholarshipFilters } from '@/types/scholarship';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ScholarshipsIndexProps {
    scholarships: PaginatedScholarships;
    filters: ScholarshipFilters;
    canCreate: boolean;
}

export default function ScholarshipsIndex({ scholarships, filters, canCreate }: ScholarshipsIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [minAmount, setMinAmount] = useState(filters.min_amount || '');
    const [maxAmount, setMaxAmount] = useState(filters.max_amount || '');
    const [deadlineFilter, setDeadlineFilter] = useState(filters.deadline_filter || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const applyFilters = () => {
        const params: Record<string, string> = {};
        if (search) params.search = search;
        if (minAmount) params.min_amount = minAmount;
        if (maxAmount) params.max_amount = maxAmount;
        if (deadlineFilter) params.deadline_filter = deadlineFilter;

        router.get('/scholarships', params, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const clearFilters = () => {
        setSearch('');
        setMinAmount('');
        setMaxAmount('');
        setDeadlineFilter('');
        router.get('/scholarships', {}, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const hasFilters = search || minAmount || maxAmount || deadlineFilter;

    const getDaysLeft = (deadline: string): number => {
        const deadlineDate = new Date(deadline);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffTime = deadlineDate.getTime() - today.getTime();
        return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    };

    const formatDate = (dateString: string): string => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };

    const formatAmount = (amount: number | null): string => {
        if (!amount) return '';
        return `₱${amount.toLocaleString()}`;
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Scholarships', href: '/scholarships' }]}>
            <Head title="Scholarships" />

            <div className="!px-0 p-4 sm:p-6 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Find Scholarships</h1>
                        <p className="text-muted-foreground mt-1">
                            Discover financial aid opportunities for your education
                        </p>
                    </div>
                    {canCreate && (
                        <Button asChild size="sm">
                            <Link href="/scholarships/create">
                                <Plus className="w-4 h-4 mr-1" />
                                Add Scholarship
                            </Link>
                        </Button>
                    )}
                </div>

                {/* Filters */}
                <div className="rounded-xl border p-4">
                    <form onSubmit={handleSearch} className="space-y-4">
                        {/* Search */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Search by title, description, or provider..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            {/* Amount Range */}
                            <div>
                                <label className="block text-sm font-medium text-muted-foreground mb-1">Min Amount</label>
                                <Input
                                    type="number"
                                    placeholder="₱0"
                                    min="0"
                                    step="100"
                                    value={minAmount}
                                    onChange={(e) => setMinAmount(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-muted-foreground mb-1">Max Amount</label>
                                <Input
                                    type="number"
                                    placeholder="₱50,000"
                                    min="0"
                                    step="100"
                                    value={maxAmount}
                                    onChange={(e) => setMaxAmount(e.target.value)}
                                />
                            </div>

                            {/* Deadline Filter */}
                            <div>
                                <label className="block text-sm font-medium text-muted-foreground mb-1">Deadline</label>
                                <Select value={deadlineFilter} onValueChange={setDeadlineFilter}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Deadlines" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Deadlines</SelectItem>
                                        <SelectItem value="this_month">This Month</SelectItem>
                                        <SelectItem value="next_month">Next Month</SelectItem>
                                        <SelectItem value="this_year">This Year</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Submit Button */}
                            <div className="flex items-end">
                                <Button type="submit" className="w-full">Search</Button>
                            </div>
                        </div>

                        {hasFilters && (
                            <div className="flex justify-between items-center pt-2 border-t">
                                <p className="text-sm text-muted-foreground">{scholarships.total} scholarships found</p>
                                <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                                    Clear filters
                                </Button>
                            </div>
                        )}
                    </form>
                </div>

                {/* Scholarships Grid */}
                {scholarships.data.length > 0 ? (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                            {scholarships.data.map((scholarship) => (
                                <ScholarshipCard
                                    key={scholarship.id}
                                    scholarship={scholarship}
                                    getDaysLeft={getDaysLeft}
                                    formatDate={formatDate}
                                    formatAmount={formatAmount}
                                />
                            ))}
                        </div>

                        {/* Pagination */}
                        {scholarships.last_page > 1 && (
                            <div className="flex justify-center gap-2">
                                {scholarships.links.map((link, index) => (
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
                        <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">No scholarships found</h3>
                        <p className="mt-2 text-muted-foreground">
                            {hasFilters
                                ? 'Try adjusting your search criteria.'
                                : 'No scholarships are currently available.'
                            }
                        </p>
                        {hasFilters && (
                            <Button variant="outline" className="mt-4" onClick={clearFilters}>
                                Clear Filters
                            </Button>
                        )}
                        {canCreate && !hasFilters && (
                            <Button asChild className="mt-4">
                                <Link href="/scholarships/create">
                                    Add First Scholarship
                                </Link>
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

interface ScholarshipCardProps {
    scholarship: Scholarship;
    getDaysLeft: (deadline: string) => number;
    formatDate: (dateString: string) => string;
    formatAmount: (amount: number | null) => string;
}

function ScholarshipCard({ scholarship, getDaysLeft, formatDate, formatAmount }: ScholarshipCardProps) {
    const daysLeft = getDaysLeft(scholarship.deadline);

    const getDeadlineBadgeClass = () => {
        if (daysLeft <= 7) {
            return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
        }
        if (daysLeft <= 30) {
            return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
        }
        return '';
    };

    return (
        <div className="bg-card rounded-lg shadow-sm border overflow-hidden hover:shadow-md transition-shadow">
            {/* Header */}
            <div className="p-4 border-b">
                <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-semibold text-foreground line-clamp-2">{scholarship.title}</h3>
                    {scholarship.amount && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-primary/10 text-primary ml-2 flex-shrink-0">
                            {formatAmount(scholarship.amount)}
                        </span>
                    )}
                </div>

                <p className="text-sm text-muted-foreground mb-2">{scholarship.provider}</p>

                {/* Deadline */}
                <div className="flex items-center text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4 mr-1" />
                    Deadline: {formatDate(scholarship.deadline)}
                    {daysLeft <= 30 && (
                        <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getDeadlineBadgeClass()}`}>
                            {daysLeft} days left
                        </span>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="p-4">
                <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                    {scholarship.description.length > 150
                        ? `${scholarship.description.substring(0, 150)}...`
                        : scholarship.description}
                </p>

                {/* Requirements Preview */}
                {scholarship.eligibility_criteria && scholarship.eligibility_criteria.length > 0 && (
                    <div className="mb-4">
                        <h4 className="text-sm font-medium text-foreground mb-2">Key Requirements:</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                            {scholarship.eligibility_criteria.slice(0, 2).map((criteria, index) => (
                                <li key={index} className="flex items-start">
                                    <svg className="w-3 h-3 mt-1 mr-2 text-primary flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                    {criteria}
                                </li>
                            ))}
                            {scholarship.eligibility_criteria.length > 2 && (
                                <li className="text-xs text-muted-foreground">
                                    +{scholarship.eligibility_criteria.length - 2} more requirements
                                </li>
                            )}
                        </ul>
                    </div>
                )}

                {/* Creator Info */}
                {scholarship.creator && (
                    <div className="flex items-center text-xs text-muted-foreground mb-4">
                        <User className="w-4 h-4 mr-1" />
                        Posted by {scholarship.creator.name}
                    </div>
                )}

                {/* Actions */}
                <div className="flex gap-2">
                    <Button asChild className="flex-1" size="sm">
                        <Link href={`/scholarships/${scholarship.id}`}>
                            View Details
                        </Link>
                    </Button>

                    {scholarship.application_url && (
                        <Button asChild variant="secondary" className="flex-1" size="sm">
                            <a href={scholarship.application_url} target="_blank" rel="noopener noreferrer">
                                Apply Now
                                {/* <ExternalLink className="w-3 h-3 ml-1" /> */}
                            </a>
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
