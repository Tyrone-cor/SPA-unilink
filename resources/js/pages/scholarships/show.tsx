import AppLayout from '@/layouts/app-layout';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Calendar, ExternalLink, FileText, List, Pencil, Trash2 } from 'lucide-react';
import { Scholarship } from '@/types/scholarship';
import { Button } from '@/components/ui/button';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface ScholarshipShowProps {
    scholarship: Scholarship;
    canManage: boolean;
}

export default function ScholarshipShow({ scholarship, canManage }: ScholarshipShowProps) {
    const formatDate = (dateString: string): string => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
    };

    const formatAmount = (amount: number | null): string => {
        if (!amount) return 'N/A';
        return `₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const handleDelete = () => {
        router.delete(`/scholarships/${scholarship.id}`);
    };

    return (
        <AppLayout breadcrumbs={[
            { title: 'Scholarships', href: '/scholarships' },
            { title: scholarship.title, href: `/scholarships/${scholarship.id}` },
        ]}>
            <Head title={scholarship.title} />

            <div className="!px-0 p-4 sm:p-6 space-y-6">
                {/* Page Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <Button asChild variant="ghost" size="icon">
                            <Link href="/scholarships">
                                <ArrowLeft className="w-5 h-5" />
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold text-foreground">Scholarship Overview</h1>
                            <p className="text-muted-foreground mt-1">View scholarship details and application information</p>
                        </div>
                    </div>
                    {canManage && (
                        <div className="flex gap-2">
                            <Button asChild variant="outline" size="sm">
                                <Link href={`/scholarships/${scholarship.id}/edit`}>
                                    <Pencil className="w-4 h-4 mr-1" />
                                    Edit
                                </Link>
                            </Button>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" size="sm">
                                        <Trash2 className="w-4 h-4 mr-1" />
                                        Delete
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Delete Scholarship</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Are you sure you want to delete this scholarship? This action cannot be undone.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    )}
                </div>

                <div className="max-w-5xl mx-auto">
                    <div className="bg-card shadow-lg rounded-2xl overflow-hidden border">
                        <div className="px-6 py-8 sm:px-10 sm:py-10">
                            {/* Header */}
                            <header className="mb-6">
                                <h1 className="text-2xl sm:text-3xl font-semibold text-foreground">{scholarship.title}</h1>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    {scholarship.provider} · <span className="font-medium">{formatAmount(scholarship.amount)}</span>
                                </p>
                                <div className="mt-3 flex items-center space-x-3">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                                        {scholarship.status ? scholarship.status.charAt(0).toUpperCase() + scholarship.status.slice(1) : 'Active'}
                                    </span>
                                    <time className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        Deadline: {formatDate(scholarship.deadline)}
                                    </time>
                                </div>
                            </header>

                            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                                {/* Main Content */}
                                <main className="lg:col-span-2 space-y-6">
                                    <section>
                                        <h3 className="text-lg font-medium text-foreground">Overview</h3>
                                        <div className="mt-2 text-sm text-muted-foreground whitespace-pre-line">
                                            {scholarship.description}
                                        </div>
                                    </section>

                                    <section>
                                        <h3 className="text-lg font-medium text-foreground">Application Process</h3>
                                        <div className="mt-2 text-sm text-muted-foreground whitespace-pre-line">
                                            {scholarship.application_process}
                                        </div>
                                    </section>

                                    <section>
                                        <h3 className="text-lg font-medium text-foreground">Requirements</h3>
                                        <div className="mt-2 text-sm text-muted-foreground whitespace-pre-line">
                                            {scholarship.requirements}
                                        </div>
                                    </section>
                                </main>

                                {/* Sidebar */}
                                <aside className="lg:col-span-2">
                                    <div className="sticky top-6 space-y-4">
                                        {/* Quick Info */}
                                        <div className="p-4 bg-secondary rounded-lg border">
                                            <h4 className="text-sm font-semibold text-foreground">Quick Info</h4>
                                            <dl className="mt-3 text-sm text-muted-foreground">
                                                <div className="flex justify-between py-1">
                                                    <dt>Provider</dt>
                                                    <dd className="font-medium text-foreground">{scholarship.provider}</dd>
                                                </div>
                                                <div className="flex justify-between py-1">
                                                    <dt>Amount</dt>
                                                    <dd className="font-medium text-foreground">{formatAmount(scholarship.amount)}</dd>
                                                </div>
                                                <div className="flex justify-between py-1">
                                                    <dt>Deadline</dt>
                                                    <dd className="font-medium text-foreground">{formatDate(scholarship.deadline)}</dd>
                                                </div>
                                            </dl>

                                            {scholarship.application_url && (
                                                <div className="mt-4">
                                                    <Button asChild className="w-full">
                                                        <a href={scholarship.application_url} target="_blank" rel="noopener noreferrer">
                                                            Apply Now
                                                            <ExternalLink className="w-4 h-4 ml-2" />
                                                        </a>
                                                    </Button>
                                                </div>
                                            )}
                                        </div>

                                        {/* Eligibility */}
                                        {scholarship.eligibility_criteria && scholarship.eligibility_criteria.length > 0 && (
                                            <div className="p-4 bg-card rounded-lg border">
                                                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                                    <List className="w-4 h-4" />
                                                    Eligibility
                                                </h4>
                                                <ul className="mt-3 list-disc list-inside text-sm text-muted-foreground space-y-1">
                                                    {scholarship.eligibility_criteria.map((crit, index) => (
                                                        crit.trim() !== '' && <li key={index}>{crit}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        {/* Required Documents */}
                                        {scholarship.required_documents && scholarship.required_documents.length > 0 && (
                                            <div className="p-4 bg-card rounded-lg border">
                                                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                                    <FileText className="w-4 h-4" />
                                                    Required Documents
                                                </h4>
                                                <ul className="mt-3 list-disc list-inside text-sm text-muted-foreground space-y-1">
                                                    {scholarship.required_documents.map((doc, index) => (
                                                        doc.trim() !== '' && <li key={index}>{doc}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                </aside>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
