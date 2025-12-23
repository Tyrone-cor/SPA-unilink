import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import AppLayout from '@/layouts/app-layout';
import { OrganizationRequest } from '@/types/organization';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    CheckCircle,
    Clock,
    ExternalLink,
    FileText,
    Plus,
    User,
    XCircle,
} from 'lucide-react';

interface OrganizationRequestShowProps {
    organizationRequest: OrganizationRequest & {
        proof_document_url?: string | null;
        reviewer?: {
            id: number;
            name: string;
        } | null;
        created_organization?: {
            id: number;
            name: string;
            slug: string;
        } | null;
    };
}

export default function OrganizationRequestShow({
    organizationRequest,
}: OrganizationRequestShowProps) {
    const getStatusBadge = () => {
        switch (organizationRequest.status) {
            case 'pending':
                return (
                    <Badge
                        variant="secondary"
                        className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300"
                    >
                        <Clock className="mr-1 h-3 w-3" />
                        Pending Review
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
                return (
                    <Badge variant="secondary">
                        {organizationRequest.status}
                    </Badge>
                );
        }
    };

    const getStatusAlert = () => {
        switch (organizationRequest.status) {
            case 'pending':
                return (
                    <Alert className="border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-900/10">
                        <Clock className="!h-4 !w-4 text-amber-600" />
                        <AlertTitle className="text-amber-800 dark:text-amber-200">
                            Request Pending
                        </AlertTitle>
                        <AlertDescription className="text-amber-700 dark:text-amber-300">
                            Your request is currently under review. You will be
                            notified once a decision is made.
                        </AlertDescription>
                    </Alert>
                );
            case 'approved':
                if (organizationRequest.organization_created) {
                    return (
                        <Alert className="border-green-200 bg-green-50 dark:border-green-900/50 dark:bg-green-900/10">
                            <CheckCircle className="!h-4 !w-4 text-green-600" />
                            <AlertTitle className="text-green-800 dark:text-green-200">
                                Organization Created
                            </AlertTitle>
                            <AlertDescription className="text-green-700 dark:text-green-300">
                                <p>
                                    Your organization has been successfully
                                    created!
                                </p>
                                {organizationRequest.created_organization && (
                                    <Button
                                        asChild
                                        variant="outline"
                                        size="sm"
                                        className="mt-2"
                                    >
                                        <Link
                                            href={`/organizations/${organizationRequest.created_organization.slug}`}
                                        >
                                            <ExternalLink className="mr-1 h-3 w-3" />
                                            View Organization
                                        </Link>
                                    </Button>
                                )}
                            </AlertDescription>
                        </Alert>
                    );
                }
                return (
                    <Alert className="border-green-200 bg-green-50 dark:border-green-900/50 dark:bg-green-900/10">
                        <CheckCircle className="!h-4 !w-4 text-green-600" />
                        <AlertTitle className="text-green-800 dark:text-green-200">
                            Request Approved!
                        </AlertTitle>
                        <AlertDescription className="text-green-700 dark:text-green-300">
                            <p>
                                Congratulations! Your request has been approved.
                                You can now create your organization.
                            </p>
                            <Button asChild size="sm" className="mt-2">
                                <Link
                                    href={`/organizations/create?organization_request_id=${organizationRequest.id}`}
                                >
                                    <Plus className="mr-1 h-3 w-3" />
                                    Create Organization Now
                                </Link>
                            </Button>
                        </AlertDescription>
                    </Alert>
                );
            case 'rejected':
                return (
                    <Alert className="border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-900/10">
                        <XCircle className="!h-4 !w-4 text-red-600" />
                        <AlertTitle className="text-red-800 dark:text-red-200">
                            Request Rejected
                        </AlertTitle>
                        <AlertDescription className="text-red-700 dark:text-red-300">
                            <p>
                                Unfortunately, your request has been rejected.
                            </p>
                            {organizationRequest.admin_notes && (
                                <p className="mt-2">
                                    <strong>Reason:</strong>{' '}
                                    {organizationRequest.admin_notes}
                                </p>
                            )}
                            <p className="mt-2">
                                You can submit a new request with updated
                                information.
                            </p>
                        </AlertDescription>
                    </Alert>
                );
            default:
                return null;
        }
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Organizations', href: '/organizations' },
                { title: 'Requests', href: '/organization-requests' },
                {
                    title: organizationRequest.organization_name,
                    href: `/organization-requests/${organizationRequest.id}`,
                },
            ]}
        >
            <Head title={`Request: ${organizationRequest.organization_name}`} />

            <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
                {/* Header */}
                <div>
                    <Button asChild variant="ghost" size="sm" className="mb-4">
                        <Link href="/organization-requests">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Requests
                        </Link>
                    </Button>
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-foreground">
                                {organizationRequest.organization_name}
                            </h1>
                            <p className="mt-1 text-muted-foreground">
                                Organization Request
                            </p>
                        </div>
                        {getStatusBadge()}
                    </div>
                </div>

                {/* Status Alert */}
                {getStatusAlert()}

                {/* Request Details */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            Request Details
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <h4 className="mb-1 text-sm font-medium text-muted-foreground">
                                Organization Name
                            </h4>
                            <p className="text-foreground">
                                {organizationRequest.organization_name}
                            </p>
                        </div>

                        {organizationRequest.description && (
                            <div>
                                <h4 className="mb-1 text-sm font-medium text-muted-foreground">
                                    Description
                                </h4>
                                <p className="whitespace-pre-wrap text-foreground">
                                    {organizationRequest.description}
                                </p>
                            </div>
                        )}

                        <div>
                            <h4 className="mb-1 text-sm font-medium text-muted-foreground">
                                Reason for Request
                            </h4>
                            <p className="whitespace-pre-wrap text-foreground">
                                {organizationRequest.reason}
                            </p>
                        </div>

                        <Separator />

                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Calendar className="h-4 w-4" />
                                <span>
                                    Submitted:{' '}
                                    {new Date(
                                        organizationRequest.created_at,
                                    ).toLocaleDateString()}
                                </span>
                            </div>

                            {organizationRequest.reviewed_at && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <CheckCircle className="h-4 w-4" />
                                    <span>
                                        Reviewed:{' '}
                                        {new Date(
                                            organizationRequest.reviewed_at,
                                        ).toLocaleDateString()}
                                    </span>
                                </div>
                            )}

                            {organizationRequest.reviewer && (
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <User className="h-4 w-4" />
                                    <span>
                                        Reviewed by:{' '}
                                        {organizationRequest.reviewer.name}
                                    </span>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Proof Document */}
                {organizationRequest.proof_document_url && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileText className="h-5 w-5" />
                                Supporting Document
                            </CardTitle>
                            <CardDescription>
                                Document uploaded to verify organization
                                affiliation
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {organizationRequest.proof_document_url.match(
                                /\.(jpg|jpeg|png|gif)$/i,
                            ) ? (
                                <div className="space-y-4">
                                    <img
                                        src={
                                            organizationRequest.proof_document_url
                                        }
                                        alt="Proof document"
                                        className="max-h-96 max-w-full rounded-lg border"
                                    />
                                    <Button asChild variant="outline" size="sm">
                                        <a
                                            href={
                                                organizationRequest.proof_document_url
                                            }
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <ExternalLink className="mr-1 h-3 w-3" />
                                            Open in New Tab
                                        </a>
                                    </Button>
                                </div>
                            ) : (
                                <Button asChild variant="outline">
                                    <a
                                        href={
                                            organizationRequest.proof_document_url
                                        }
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <FileText className="mr-2 h-4 w-4" />
                                        View Document
                                    </a>
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* Admin Notes (if rejected) */}
                {organizationRequest.status === 'rejected' &&
                    organizationRequest.admin_notes && (
                        <Card className="border-red-200 dark:border-red-900/50">
                            <CardHeader>
                                <CardTitle className="text-red-700 dark:text-red-400">
                                    Admin Feedback
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="whitespace-pre-wrap text-muted-foreground">
                                    {organizationRequest.admin_notes}
                                </p>
                            </CardContent>
                        </Card>
                    )}

                {/* Actions */}
                {organizationRequest.status === 'approved' &&
                    !organizationRequest.organization_created && (
                        <div className="flex justify-center">
                            <Button asChild size="lg">
                                <Link
                                    href={`/organizations/create?organization_request_id=${organizationRequest.id}`}
                                >
                                    <Plus className="mr-2 h-5 w-5" />
                                    Create Your Organization
                                </Link>
                            </Button>
                        </div>
                    )}
            </div>
        </AppLayout>
    );
}
