import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { Building2, Plus } from 'lucide-react';
import { Organization } from '@/types/organization';
import { OrgCard } from '@/components/organizations';
import { Button } from '@/components/ui/button';

interface MyOrganizationsProps {
    organizations: Organization[];
}

export default function MyOrganizations({ organizations }: MyOrganizationsProps) {
    return (
        <AppLayout breadcrumbs={[
            { title: 'Organizations', href: '/organizations' },
            { title: 'My Organizations', href: '/organizations/my' },
        ]}>
            <Head title="My Organizations" />

            <div className="!px-0 p-4 sm:p-6 space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">My Organizations</h1>
                        <p className="text-muted-foreground mt-1">
                            Organizations you are a member of
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href="/organizations">
                                Browse All
                            </Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link href="/organization-requests/create">
                                <Plus className="w-4 h-4 mr-1" />
                                Request Organization
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Organizations Grid */}
                {organizations.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {organizations.map((organization) => (
                            <OrgCard key={organization.id} organization={organization} showActions={true} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <Building2 className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">No organizations yet</h3>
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
