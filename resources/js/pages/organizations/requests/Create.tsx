import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, FileText, Info, Upload, X } from 'lucide-react';
import { FormEvent, useState } from 'react';

export default function CreateOrganizationRequest() {
    const [documentPreview, setDocumentPreview] = useState<string | null>(null);
    const [documentName, setDocumentName] = useState<string | null>(null);

    const { data, setData, post, processing, errors } = useForm({
        organization_name: '',
        description: '',
        reason: '',
        proof_document: null as File | null,
    });

    const handleDocumentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setData('proof_document', file);
            setDocumentName(file.name);

            // Preview for images
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setDocumentPreview(reader.result as string);
                };
                reader.readAsDataURL(file);
            } else {
                setDocumentPreview(null);
            }
        }
    };

    const clearDocument = () => {
        setData('proof_document', null);
        setDocumentPreview(null);
        setDocumentName(null);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/organization-requests', {
            forceFormData: true,
        });
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Organizations', href: '/organizations' },
                { title: 'Requests', href: '/organization-requests' },
                { title: 'New Request', href: '/organization-requests/create' },
            ]}
        >
            <Head title="Request New Organization" />

            <div className="mx-auto max-w-3xl p-4 sm:p-6">
                <div className="mb-6">
                    <Button asChild variant="ghost" size="sm" className="mb-4">
                        <Link href="/organization-requests">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Requests
                        </Link>
                    </Button>
                    <h1 className="text-2xl font-bold text-foreground">
                        Request New Organization
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        Submit a request to create a new organization
                    </p>
                </div>

                {/* Info Alert */}
                <Alert className="mb-6">
                    <Info className="!h-4 !w-4" />
                    <AlertTitle>How it works</AlertTitle>
                    <AlertDescription>
                        <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
                            <li>
                                Submit your request with the organization
                                details
                            </li>
                            <li>An administrator will review your request</li>
                            <li>
                                Once approved, you can create the organization
                            </li>
                            <li>
                                You will automatically become the organization's
                                president
                            </li>
                        </ul>
                    </AlertDescription>
                </Alert>

                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        {/* Organization Details */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>Organization Details</CardTitle>
                                <CardDescription>
                                    Provide information about the organization
                                    you want to create
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="organization_name">
                                        Organization Name *
                                    </Label>
                                    <Input
                                        id="organization_name"
                                        value={data.organization_name}
                                        onChange={(e) =>
                                            setData(
                                                'organization_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Enter the official name of the organization"
                                        required
                                    />
                                    {errors.organization_name && (
                                        <p className="text-sm text-destructive">
                                            {errors.organization_name}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="description">
                                        Description
                                    </Label>
                                    <Textarea
                                        id="description"
                                        value={data.description}
                                        onChange={(e) =>
                                            setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Brief description of the organization's purpose and activities..."
                                        rows={3}
                                    />
                                    {errors.description && (
                                        <p className="text-sm text-destructive">
                                            {errors.description}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="reason">
                                        Reason for Request *
                                    </Label>
                                    <Textarea
                                        id="reason"
                                        value={data.reason}
                                        onChange={(e) =>
                                            setData('reason', e.target.value)
                                        }
                                        placeholder="Explain why you want to create this organization and your role in it..."
                                        rows={4}
                                        required
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Provide details about your affiliation
                                        with the organization and why it should
                                        be added to the platform
                                    </p>
                                    {errors.reason && (
                                        <p className="text-sm text-destructive">
                                            {errors.reason}
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Supporting Document */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>
                                    Supporting Document (Optional)
                                </CardTitle>
                                <CardDescription>
                                    Upload a document to verify your association
                                    with the organization
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {documentName ? (
                                        <div className="flex items-center gap-4 rounded-lg border p-4">
                                            {documentPreview ? (
                                                <img
                                                    src={documentPreview}
                                                    alt="Document preview"
                                                    className="h-20 w-20 rounded object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-20 w-20 items-center justify-center rounded bg-muted">
                                                    <FileText className="h-8 w-8 text-muted-foreground" />
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate font-medium">
                                                    {documentName}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    Click the X button to remove
                                                </p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={clearDocument}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <label className="flex h-40 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors hover:bg-muted/50">
                                            <Upload className="h-10 w-10 text-muted-foreground" />
                                            <span className="mt-2 text-sm text-muted-foreground">
                                                Click to upload document
                                            </span>
                                            <span className="mt-1 text-xs text-muted-foreground">
                                                PDF, JPG, PNG (Max 5MB)
                                            </span>
                                            <input
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                className="hidden"
                                                onChange={handleDocumentChange}
                                            />
                                        </label>
                                    )}

                                    <p className="text-sm text-muted-foreground">
                                        Examples: Official organization letter,
                                        ID card, certificate, or any document
                                        proving your role in the organization
                                    </p>

                                    {errors.proof_document && (
                                        <p className="text-sm text-destructive">
                                            {errors.proof_document}
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Submit Button */}
                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" asChild>
                                <Link href="/organization-requests">
                                    Cancel
                                </Link>
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {processing
                                    ? 'Submitting...'
                                    : 'Submit Request'}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
