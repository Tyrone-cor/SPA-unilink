import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { Plus, Clock, CheckCircle, XCircle, FileText, ExternalLink } from 'lucide-react';
import { OrganizationRequest } from '@/types/organization';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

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

export default function OrganizationRequestsIndex({ requests }: OrganizationRequestsIndexProps) {
    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return (
                    <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                        <Clock className="w-3 h-3 mr-1" />
                        Pending
                    </Badge>
                );
            case 'approved':
                return (
                    <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Approved
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">
                        <XCircle className="w-3 h-3 mr-1" />
                        Rejected
                    </Badge>
                );
            default:
                return <Badge variant="secondary">{status}</Badge>;
        }
    };

    const hasPendingRequest = requests.data.some(req => req.status === 'pending');

    return (
        <AppLayout breadcrumbs={[
            { title: 'Organizations', href: '/organizations' },
            { title: 'My Requests', href: '/organization-requests' },
        ]}>
            <Head title="Organization Requests" />

            <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Organization Requests</h1>
                        <p className="text-muted-foreground mt-1">
                            View and manage your organization creation requests
                        </p>
                    </div>

                    <Button asChild disabled={hasPendingRequest}>
                        <Link href="/organization-requests/create">
                            <Plus className="w-4 h-4 mr-2" />
                            New Request
                        </Link>
                    </Button>
                </div>

                {hasPendingRequest && (
                    <Card className="border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-900/10">
                        <CardContent className="p-4 flex items-center gap-3">
                            <Clock className="w-5 h-5 text-amber-600" />
                            <p className="text-sm text-amber-800 dark:text-amber-200">
                                You have a pending request. You can submit a new request once your current one is reviewed.
                            </p>
                        </CardContent>
                    </Card>
                )}

                {/* Requests List */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileText className="w-5 h-5" />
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
                                        className="flex items-start justify-between p-4 rounded-lg border hover:bg-muted/50 transition-colors"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold">{request.organization_name}</h3>
                                                {getStatusBadge(request.status)}
                                            </div>
                                            {request.description && (
                                                <p className="text-sm text-muted-foreground line-clamp-2">
                                                    {request.description}
                                                </p>
                                            )}
                                            <p className="text-xs text-muted-foreground">
                                                Submitted: {new Date(request.created_at).toLocaleDateString()}
                                            </p>
                                            
                                            {request.status === 'approved' && request.created_organization && (
                                                <div className="pt-2">
                                                    <Button asChild variant="outline" size="sm">
                                                        <Link href={`/organizations/${request.created_organization.slug}`}>
                                                            <ExternalLink className="w-3 h-3 mr-1" />
                                                            View Organization
                                                        </Link>
                                                    </Button>
                                                </div>
                                            )}

                                            {request.status === 'approved' && !request.organization_created && (
                                                <div className="pt-2">
                                                    <Button asChild size="sm">
                                                        <Link href={`/organizations/create?organization_request_id=${request.id}`}>
                                                            <Plus className="w-3 h-3 mr-1" />
                                                            Create Organization
                                                        </Link>
                                                    </Button>
                                                </div>
                                            )}
                                        </div>

                                        <Button asChild variant="ghost" size="sm">
                                            <Link href={`/organization-requests/${request.id}`}>
                                                View Details
                                            </Link>
                                        </Button>
                                    </div>
                                ))}

                                {/* Pagination */}
                                {requests.last_page > 1 && (
                                    <div className="flex justify-center gap-2 pt-4">
                                        {requests.current_page > 1 && (
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/organization-requests?page=${requests.current_page - 1}`}>
                                                    Previous
                                                </Link>
                                            </Button>
                                        )}
                                        
                                        <span className="flex items-center px-3 text-sm text-muted-foreground">
                                            Page {requests.current_page} of {requests.last_page}
                                        </span>
                                        
                                        {requests.current_page < requests.last_page && (
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/organization-requests?page=${requests.current_page + 1}`}>
                                                    Next
                                                </Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="text-center py-8">
                                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                                <p className="text-muted-foreground mb-4">
                                    You haven't submitted any organization requests yet
                                </p>
                                <Button asChild>
                                    <Link href="/organization-requests/create">
                                        <Plus className="w-4 h-4 mr-2" />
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
