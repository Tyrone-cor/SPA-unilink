import { OrgCard } from '@/components/organizations';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Organization } from '@/types/organization';
import { Head, Link } from '@inertiajs/react';
import { Building2, Plus } from 'lucide-react';

interface MyOrganizationsProps {
    organizations: Organization[];
}

export default function MyOrganizations({
    organizations,
}: MyOrganizationsProps) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Organizations', href: '/organizations' },
                { title: 'My Organizations', href: '/organizations/my' },
            ]}
        >
            <Head title="My Organizations" />

            <div className="space-y-6 p-4 !px-0 sm:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">
                            My Organizations
                        </h1>
                        <p className="mt-1 text-muted-foreground">
                            Organizations you are a member of
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href="/organizations">Browse All</Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link href="/organization-requests/create">
                                <Plus className="mr-1 h-4 w-4" />
                                Request Organization
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Organizations Grid */}
                {organizations.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {organizations.map((organization) => (
                            <OrgCard
                                key={organization.id}
                                organization={organization}
                                showActions={true}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="py-12 text-center">
                        <Building2 className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">
                            No organizations yet
                        </h3>
                        <p className="mt-2 text-muted-foreground">
                            You haven&apos;t joined any organizations yet.
                        </p>
                        <Button asChild variant="default" className="mt-4">
                            <Link href="/organizations">
                                Browse Organizations
                            </Link>
                        </Button>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
