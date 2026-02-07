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
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { Scholarship } from '@/types/scholarship';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Building2,
    Calendar,
    ExternalLink,
    FileText,
    Globe,
    List,
    Pencil,
    Trash2,
} from 'lucide-react';

const VISIBILITY_CONFIG: Record<
    string,
    { label: string; toneClass: string; icon: typeof Globe }
> = {
    public: {
        label: 'Public',
        toneClass:
            'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
        icon: Globe,
    },
    same_school_only: {
        label: 'Same School Only',
        toneClass:
            'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
        icon: Building2,
    },
};

interface ScholarshipShowProps {
    scholarship: Scholarship;
    canManage: boolean;
}

export default function ScholarshipShow({
    scholarship,
    canManage,
}: ScholarshipShowProps) {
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
        router.delete(`/scholarships/${scholarship.slug}`);
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Scholarships', href: '/scholarships' },
                {
                    title: scholarship.title,
                    href: `/scholarships/${scholarship.slug}`,
                },
            ]}
        >
            <Head title={scholarship.title} />

            <div className="space-y-6 p-4 px-2 sm:px-0 sm:p-6">
                {/* Page Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <Button asChild variant="ghost" size="icon">
                            <Link href="/scholarships">
                                <ArrowLeft className="h-5 w-5" />
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold text-foreground">
                                Scholarship Overview
                            </h1>
                            <p className="mt-1 text-muted-foreground">
                                View scholarship details and application
                                information
                            </p>
                        </div>
                    </div>
                    {canManage && (
                        <div className="flex flex-col sm:flex-row gap-2">
                            <Button asChild variant="outline" size="sm">
                                <Link
                                    href={`/scholarships/${scholarship.slug}/edit`}
                                >
                                    <Pencil className="mr-1 h-4 w-4" />
                                    Edit
                                </Link>
                            </Button>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" size="sm">
                                        <Trash2 className="mr-1 h-4 w-4" />
                                        Delete
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>
                                            Delete Scholarship
                                        </AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Are you sure you want to delete this
                                            scholarship? This action cannot be
                                            undone.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>
                                            Cancel
                                        </AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={handleDelete}
                                        >
                                            Delete
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    )}
                </div>

                <div className="mx-auto max-w-5xl">
                    <div className="overflow-hidden rounded-2xl border dark:border-none bg-card shadow-lg">
                        <div className="px-3 sm:px-6 py-4 sm:py-8">
                            {/* Header */}
                            <header className="mb-6">
                                <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">
                                    {scholarship.title}
                                </h1>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    {scholarship.provider} ·{' '}
                                    <span className="font-medium">
                                        {formatAmount(scholarship.amount)}
                                    </span>
                                </p>
                                <div className="mt-3 flex flex-wrap items-center gap-3">
                                    <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900/30 dark:text-green-400">
                                        {scholarship.status
                                            ? scholarship.status
                                                  .charAt(0)
                                                  .toUpperCase() +
                                              scholarship.status.slice(1)
                                            : 'Active'}
                                    </span>
                                    <VisibilityBadge
                                        visibility={
                                            scholarship.visibility || 'public'
                                        }
                                    />
                                    <time className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Calendar className="h-3 w-3" />
                                        Deadline:{' '}
                                        {formatDate(scholarship.deadline)}
                                    </time>
                                </div>
                            </header>

                            <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
                                {/* Main Content */}
                                <main className="space-y-6 lg:col-span-2">
                                    <section>
                                        <h3 className="text-lg font-medium text-foreground">
                                            Overview
                                        </h3>
                                        <div className="mt-2 text-sm whitespace-pre-line text-muted-foreground">
                                            {scholarship.description}
                                        </div>
                                    </section>

                                    <section>
                                        <h3 className="text-lg font-medium text-foreground">
                                            Application Process
                                        </h3>
                                        <div className="mt-2 text-sm whitespace-pre-line text-muted-foreground">
                                            {scholarship.application_process}
                                        </div>
                                    </section>

                                    <section>
                                        <h3 className="text-lg font-medium text-foreground">
                                            Requirements
                                        </h3>
                                        <div className="mt-2 text-sm whitespace-pre-line text-muted-foreground">
                                            {scholarship.requirements}
                                        </div>
                                    </section>
                                </main>

                                {/* Sidebar */}
                                <aside className="lg:col-span-2">
                                    <div className="sticky top-6 space-y-4">
                                        {/* Quick Info */}
                                        <div className="rounded-lg border bg-secondary p-4">
                                            <h4 className="text-sm font-semibold text-foreground">
                                                Quick Info
                                            </h4>
                                            <dl className="mt-3 text-sm text-muted-foreground">
                                                <div className="flex justify-between py-1">
                                                    <dt>Provider:</dt>
                                                    <dd className="font-medium ml-1 text-foreground">
                                                        {scholarship.provider}
                                                    </dd>
                                                </div>
                                                <div className="flex justify-between py-1">
                                                    <dt>Amount:</dt>
                                                    <dd className="font-medium text-foreground">
                                                        {formatAmount(
                                                            scholarship.amount,
                                                        )}
                                                    </dd>
                                                </div>
                                                <div className="flex justify-between py-1">
                                                    <dt>Deadline:</dt>
                                                    <dd className="font-medium text-foreground">
                                                        {formatDate(
                                                            scholarship.deadline,
                                                        )}
                                                    </dd>
                                                </div>
                                            </dl>

                                            {scholarship.application_url && (
                                                <div className="mt-4">
                                                    <Button
                                                        asChild
                                                        className="w-full"
                                                    >
                                                        <a
                                                            href={
                                                                scholarship.application_url
                                                            }
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                        >
                                                            Apply Now
                                                            <ExternalLink className="ml-2 h-4 w-4" />
                                                        </a>
                                                    </Button>
                                                </div>
                                            )}
                                        </div>

                                        {/* Eligibility */}
                                        {scholarship.eligibility_criteria &&
                                            scholarship.eligibility_criteria
                                                .length > 0 && (
                                                <div className="rounded-lg border bg-card p-4">
                                                    <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                                        <List className="h-4 w-4" />
                                                        Eligibility
                                                    </h4>
                                                    <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-muted-foreground">
                                                        {scholarship.eligibility_criteria.map(
                                                            (crit, index) =>
                                                                crit.trim() !==
                                                                    '' && (
                                                                    <li
                                                                        key={
                                                                            index
                                                                        }
                                                                    >
                                                                        {crit}
                                                                    </li>
                                                                ),
                                                        )}
                                                    </ul>
                                                </div>
                                            )}

                                        {/* Required Documents */}
                                        {scholarship.required_documents &&
                                            scholarship.required_documents
                                                .length > 0 && (
                                                <div className="rounded-lg border bg-card p-4">
                                                    <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                                        <FileText className="h-4 w-4" />
                                                        Required Documents
                                                    </h4>
                                                    <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-muted-foreground">
                                                        {scholarship.required_documents.map(
                                                            (doc, index) =>
                                                                doc.trim() !==
                                                                    '' && (
                                                                    <li
                                                                        key={
                                                                            index
                                                                        }
                                                                    >
                                                                        {doc}
                                                                    </li>
                                                                ),
                                                        )}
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

function VisibilityBadge({
    visibility,
}: {
    visibility: string;
}) {
    const config = VISIBILITY_CONFIG[visibility];
    if (!config) return null;

    const Icon = config.icon;

    return (
        <span className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
            config.toneClass,
        )}>
            <Icon className="!h-3 !w-3" />
            {config.label}
        </span>
    );
}
