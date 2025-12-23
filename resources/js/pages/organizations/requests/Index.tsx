import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { OrganizationRequest } from '@/types/organization';
import { Head, Link } from '@inertiajs/react';
import {
    CheckCircle,
    Clock,
    ExternalLink,
    FileText,
    Plus,
    XCircle,
} from 'lucide-react';

interface OrganizationRequestsIndexProps {
    requests: {
        data: (OrganizationRequest & {
            proof_document_url?: string | null;
            created_organization?: {
                id: number;
                name: string;
                slug: string;
            } | null;
        })[];
        current_page: number;
        last_page: number;
    };
}

export default function OrganizationRequestsIndex({
    requests,
}: OrganizationRequestsIndexProps) {
    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <Badge
                        variant="secondary"
                        className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                    >
                        <Clock className="mr-1 h-3 w-3" />
                        Pending
                    </Badge>
                );
            case 'approved':
                return (
                    <Badge
                        variant="secondary"
                        className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                    >
                        <CheckCircle className="mr-1 h-3 w-3" />
                        Approved
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge
                        variant="secondary"
                        className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
                    >
                        <XCircle className="mr-1 h-3 w-3" />
                        Rejected
                    </Badge>
                );
            default:
                return <Badge variant="secondary">{status}</Badge>;
        }
    };

    const hasPendingRequest = requests.data.some(
        (req) => req.status === 'pending',
    );

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Organizations', href: '/organizations' },
                { title: 'My Requests', href: '/organization-requests' },
            ]}
        >
            <Head title="Organization Requests" />

            <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">
                            Organization Requests
                        </h1>
                        <p className="mt-1 text-muted-foreground">
                            View and manage your organization creation requests
                        </p>
                    </div>

                    <Button asChild disabled={hasPendingRequest}>
                        <Link href="/organization-requests/create">
                            <Plus className="mr-2 h-4 w-4" />
                            New Request
                        </Link>
                    </Button>
                </div>

                {hasPendingRequest && (
                    <Card className="border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-900/10">
                        <CardContent className="flex items-center gap-3 p-4">
                            <Clock className="h-5 w-5 text-amber-600" />
                            <p className="text-sm text-amber-800 dark:text-amber-200">
                                You have a pending request. You can submit a new
                                request once your current one is reviewed.
                            </p>
                        </CardContent>
                    </Card>
                )}

                {/* Requests List */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            Your Requests
                        </CardTitle>
                        <CardDescription>
                            History of your organization creation requests
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {requests.data.length > 0 ? (
                            <div className="space-y-4">
                                {requests.data.map((request) => (
                                    <div
                                        key={request.id}
                                        className="flex items-start justify-between rounded-lg border p-4 transition-colors hover:bg-muted/50"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold">
                                                    {request.organization_name}
                                                </h3>
                                                {getStatusBadge(request.status)}
                                            </div>
                                            {request.description && (
                                                <p className="line-clamp-2 text-sm text-muted-foreground">
                                                    {request.description}
                                                </p>
                                            )}
                                            <p className="text-xs text-muted-foreground">
                                                Submitted:{' '}
                                                {new Date(
                                                    request.created_at,
                                                ).toLocaleDateString()}
                                            </p>

                                            {request.status === 'approved' &&
                                                request.created_organization && (
                                                    <div className="pt-2">
                                                        <Button
                                                            asChild
                                                            variant="outline"
                                                            size="sm"
                                                        >
                                                            <Link
                                                                href={`/organizations/${request.created_organization.slug}`}
                                                            >
                                                                <ExternalLink className="mr-1 h-3 w-3" />
                                                                View
                                                                Organization
                                                            </Link>
                                                        </Button>
                                                    </div>
                                                )}

                                            {request.status === 'approved' &&
                                                !request.organization_created && (
                                                    <div className="pt-2">
                                                        <Button
                                                            asChild
                                                            size="sm"
                                                        >
                                                            <Link
                                                                href={`/organizations/create?organization_request_id=${request.id}`}
                                                            >
                                                                <Plus className="mr-1 h-3 w-3" />
                                                                Create
                                                                Organization
                                                            </Link>
                                                        </Button>
                                                    </div>
                                                )}
                                        </div>

                                        <Button
                                            asChild
                                            variant="ghost"
                                            size="sm"
                                        >
                                            <Link
                                                href={`/organization-requests/${request.id}`}
                                            >
                                                View Details
                                            </Link>
                                        </Button>
                                    </div>
                                ))}

                                {/* Pagination */}
                                {requests.last_page > 1 && (
                                    <div className="flex justify-center gap-2 pt-4">
                                        {requests.current_page > 1 && (
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                            >
                                                <Link
                                                    href={`/organization-requests?page=${requests.current_page - 1}`}
                                                >
                                                    Previous
                                                </Link>
                                            </Button>
                                        )}

                                        <span className="flex items-center px-3 text-sm text-muted-foreground">
                                            Page {requests.current_page} of{' '}
                                            {requests.last_page}
                                        </span>

                                        {requests.current_page <
                                            requests.last_page && (
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                            >
                                                <Link
                                                    href={`/organization-requests?page=${requests.current_page + 1}`}
                                                >
                                                    Next
                                                </Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="py-8 text-center">
                                <FileText className="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
                                <p className="mb-4 text-muted-foreground">
                                    You haven't submitted any organization
                                    requests yet
                                </p>
                                <Button asChild>
                                    <Link href="/organization-requests/create">
                                        <Plus className="mr-2 h-4 w-4" />
                                        Submit Your First Request
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
