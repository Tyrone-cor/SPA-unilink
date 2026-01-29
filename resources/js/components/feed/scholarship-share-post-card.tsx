import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/ui/user-avatar';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Calendar,
    Clock,
    DollarSign,
    ExternalLink,
    FileText,
    GraduationCap,
    Link2,
    User,
} from 'lucide-react';
import { useId } from 'react';

interface SharedScholarshipAuthor {
    id?: number;
    slug?: string;
    username?: string;
    name: string;
    avatar?: string;
}

/**
 * Generates the URL for navigating to an entity's show page based on origin type
 */
function getActorUrl(
    origin: 'user' | 'organization' | 'group',
    actor: SharedScholarshipAuthor,
): string | undefined {
    if (origin === 'user') {
        // Users navigate via username only
        if (actor.username) {
            return `/u/${actor.username}`;
        }
        return undefined;
    }

    if (origin === 'organization') {
        if (actor.slug) {
            return `/organizations/${actor.slug}`;
        }
        if (actor.id) {
            return `/organizations/${actor.id}`;
        }
        return undefined;
    }

    if (origin === 'group') {
        if (actor.slug) {
            return `/groups/${actor.slug}`;
        }
        if (actor.id) {
            return `/groups/${actor.id}`;
        }
        return undefined;
    }

    return undefined;
}

interface SharedScholarshipAttachment {
    id: string;
    type: 'image' | 'file' | 'link';
    url: string;
    previewUrl?: string;
    name?: string;
}

interface ScholarshipData {
    slug: string;
    provider?: string;
    amount?: number | null;
    deadline?: string;
    applicationUrl?: string | null;
}

interface ScholarshipSharePostCardProps {
    /** Unique identifier for this card instance, used for React keys */
    cardId?: string;
    author?: SharedScholarshipAuthor;
    /** Secondary author for group posts (the user who posted) */
    secondaryAuthor?: SharedScholarshipAuthor;
    /** Origin type to determine display logic */
    origin?: 'user' | 'organization' | 'group';
    title?: string;
    body?: string;
    attachments?: SharedScholarshipAttachment[];
    publishedAt?: string;
    postUrl?: string;
    className?: string;
    compact?: boolean;
    isDeleted?: boolean;
    scholarship?: ScholarshipData;
}

export function ScholarshipSharePostCard({
    cardId,
    author,
    secondaryAuthor,
    origin = 'user',
    title,
    body,
    attachments = [],
    publishedAt,
    postUrl,
    className,
    compact = false,
    isDeleted = false,
    scholarship,
}: ScholarshipSharePostCardProps) {
    // Create a unique prefix for keys to avoid collisions across different instances
    const generatedId = useId();
    const keyPrefix = cardId || generatedId;

    // Format amount for display
    const formatAmount = (amount: number | null | undefined): string => {
        if (!amount) return 'Variable';
        return `₱${amount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    // Format deadline for display
    const formatDeadline = (dateString?: string): string => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = date.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        const formattedDate = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });

        if (diffDays < 0) {
            return `Expired ${formattedDate}`;
        } else if (diffDays === 0) {
            return 'Deadline Today!';
        } else if (diffDays <= 7) {
            return `${diffDays} day${diffDays > 1 ? 's' : ''} left`;
        }
        return formattedDate;
    };

    // Get deadline urgency class
    const getDeadlineUrgency = (dateString?: string): string => {
        if (!dateString) return 'text-muted-foreground';
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = date.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 0) {
            return 'text-muted-foreground';
        } else if (diffDays <= 3) {
            return 'text-red-600 dark:text-red-400';
        } else if (diffDays <= 7) {
            return 'text-amber-600 dark:text-amber-400';
        }
        return 'text-emerald-600 dark:text-emerald-400';
    };

    const isExpired = scholarship?.deadline
        ? new Date(scholarship.deadline) < new Date()
        : false;

    // If the original scholarship was deleted, show a fallback state
    if (isDeleted) {
        return (
            <div
                className={cn(
                    'overflow-hidden rounded-lg border border-border bg-secondary/30',
                    className,
                )}
            >
                <div className="flex items-center gap-3 p-4 text-muted-foreground">
                    <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                    <div className="text-sm">
                        <p className="font-medium">
                            This scholarship has been deleted
                        </p>
                        <p className="text-xs">
                            The original scholarship is no longer available.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    const imageAttachments = attachments.filter((a) => a.type === 'image');
    const fileAttachments = attachments.filter((a) => a.type === 'file');
    const linkAttachments = attachments.filter((a) => a.type === 'link');

    return (
        <div
            className={cn(
                'overflow-hidden rounded-lg border border-emerald-200 bg-gradient-to-b from-emerald-50/50 to-background dark:border-emerald-800 dark:from-emerald-950/30 dark:to-background',
                'transition-colors hover:border-emerald-300 dark:hover:border-emerald-700',
                className,
            )}
        >
            {/* Scholarship Banner */}
            <div className="relative bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-3 py-1.5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                            <GraduationCap className="h-3 w-3 text-white" />
                        </div>
                        <span className="text-xs font-semibold text-white">
                            Scholarship
                        </span>
                    </div>
                    {isExpired ? (
                        <span className="rounded-full bg-red-500/80 px-2 py-0.5 text-[10px] font-medium text-white">
                            Expired
                        </span>
                    ) : (
                        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                            Open
                        </span>
                    )}
                </div>
            </div>

            {/* Original Post Header */}
            <div className="border-b border-emerald-100 bg-emerald-50/50 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/20">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                        {author && (
                            <>
                                {/* Profile Display */}
                                {origin === 'group' && secondaryAuthor ? (
                                    // Group posts: Show group avatar with user overlay
                                    <div className="relative flex-shrink-0">
                                        <UserAvatar
                                            avatar={author.avatar}
                                            name={author.name}
                                            size="sm"
                                        />
                                        <div className="absolute -bottom-0.5 -left-0.5 rounded-full bg-white ring-2 ring-white dark:bg-gray-800 dark:ring-gray-800">
                                            <UserAvatar
                                                avatar={secondaryAuthor.avatar}
                                                name={secondaryAuthor.name}
                                                size="xs"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    // Organization posts: Show organization profile only
                                    // User posts: Show user profile
                                    <div className="flex-shrink-0">
                                        <UserAvatar
                                            avatar={author.avatar}
                                            name={author.name}
                                            size="sm"
                                        />
                                    </div>
                                )}
                                <div className="min-w-0">
                                    {(() => {
                                        const actorUrl = getActorUrl(origin, author);
                                        return actorUrl ? (
                                            <Link
                                                href={actorUrl}
                                                className="block truncate text-sm font-medium text-foreground transition-colors hover:text-primary hover:cursor-pointer"
                                            >
                                                {author.name}
                                            </Link>
                                        ) : (
                                            <span className="block truncate text-sm font-medium text-foreground">
                                                {author.name}
                                            </span>
                                        );
                                    })()}
                                    {publishedAt && (
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <Clock className="h-3 w-3" />
                                            {publishedAt}
                                        </span>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                    {postUrl && (
                        <a
                            href={postUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-shrink-0 text-emerald-600 transition-colors hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
                            title="View original scholarship"
                        >
                            <ExternalLink className="h-4 w-4" />
                        </a>
                    )}
                </div>
            </div>

            {/* Scholarship Content */}
            <div className="p-3">
                {/* Title */}
                {title && (
                    <h4 className="mb-2 line-clamp-2 text-sm font-semibold text-foreground">
                        {title}
                    </h4>
                )}

                {/* Provider */}
                {scholarship?.provider && (
                    <p className="mb-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        by {scholarship.provider}
                    </p>
                )}

                {/* Key Info - Amount and Deadline */}
                {scholarship && !compact && (
                    <div className="mb-2 grid grid-cols-2 gap-2">
                        {/* Amount */}
                        <div className="rounded-md bg-emerald-100/50 p-2 dark:bg-emerald-900/30">
                            <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                                <DollarSign className="h-3 w-3" />
                                Amount
                            </div>
                            <div className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                                {formatAmount(scholarship.amount)}
                            </div>
                        </div>

                        {/* Deadline */}
                        <div
                            className={cn(
                                'rounded-md p-2',
                                isExpired
                                    ? 'bg-gray-100/50 dark:bg-gray-900/30'
                                    : 'bg-amber-100/50 dark:bg-amber-900/30',
                            )}
                        >
                            <div
                                className={cn(
                                    'flex items-center gap-1 text-[10px] font-medium',
                                    isExpired
                                        ? 'text-gray-600 dark:text-gray-400'
                                        : 'text-amber-700 dark:text-amber-300',
                                )}
                            >
                                <Calendar className="h-3 w-3" />
                                Deadline
                            </div>
                            <div
                                className={cn(
                                    'text-sm font-bold',
                                    getDeadlineUrgency(scholarship.deadline),
                                )}
                            >
                                {formatDeadline(scholarship.deadline)}
                            </div>
                        </div>
                    </div>
                )}

                {/* Body Content */}
                {body && (
                    <p
                        className={cn(
                            'text-sm text-muted-foreground',
                            compact ? 'line-clamp-2' : 'line-clamp-3',
                            'mb-2',
                        )}
                    >
                        {body}
                    </p>
                )}

                {/* Image Preview */}
                {imageAttachments.length > 0 && (
                    <div
                        className={cn(
                            '-mx-3 mt-2 overflow-hidden',
                            imageAttachments.length === 1
                                ? ''
                                : 'grid grid-cols-2 gap-1',
                        )}
                    >
                        {imageAttachments.slice(0, 4).map((img, index) => (
                            <div
                                key={`${keyPrefix}-img-${img.id}`}
                                className="relative"
                            >
                                <img
                                    src={img.url}
                                    alt="Shared scholarship"
                                    className={cn(
                                        'w-full object-cover',
                                        imageAttachments.length === 1
                                            ? compact
                                                ? 'max-h-32'
                                                : 'max-h-48'
                                            : compact
                                              ? 'h-20'
                                              : 'h-24',
                                    )}
                                    loading="lazy"
                                />
                                {index === 3 && imageAttachments.length > 4 && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                                        <span className="text-sm font-semibold text-white">
                                            +{imageAttachments.length - 4}
                                        </span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* File Attachments */}
                {fileAttachments.length > 0 && !compact && (
                    <div className="mt-2 space-y-1 rounded bg-emerald-50/50 p-2 dark:bg-emerald-950/30">
                        {fileAttachments.slice(0, 2).map((file) => (
                            <div
                                key={`${keyPrefix}-file-${file.id}`}
                                className="flex items-center gap-2 text-xs text-muted-foreground"
                            >
                                <FileText className="h-4 w-4 flex-shrink-0" />
                                <span className="truncate">
                                    {file.name || 'File attachment'}
                                </span>
                            </div>
                        ))}
                        {fileAttachments.length > 2 && (
                            <span className="text-xs text-muted-foreground">
                                +{fileAttachments.length - 2} more files
                            </span>
                        )}
                    </div>
                )}

                {/* Link Preview */}
                {linkAttachments.length > 0 && !compact && (
                    <div className="mt-2 flex items-center gap-2 rounded bg-emerald-50/50 p-2 text-xs text-muted-foreground dark:bg-emerald-950/30">
                        <Link2 className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">
                            {linkAttachments[0].name || 'Link attachment'}
                        </span>
                    </div>
                )}

                {/* Action Buttons */}
                {scholarship && !compact && (
                    <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                            asChild
                            size="sm"
                            className="bg-primary text-white hover:bg-primary-dark"
                        >
                            <Link href={`/scholarships/${scholarship.slug}`}>
                                <User className="mr-1.5 h-4 w-4" />
                                View Details
                            </Link>
                        </Button>
                        {scholarship.applicationUrl &&
                            !(
                                scholarship.deadline &&
                                new Date(scholarship.deadline) < new Date()
                            ) && (
                                <Button asChild variant="outline" size="sm">
                                    <a
                                        href={scholarship.applicationUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <ExternalLink className="mr-1.5 h-4 w-4" />
                                        Apply Now
                                    </a>
                                </Button>
                            )}
                    </div>
                )}

                {/* Empty State - only show when truly empty */}
                {!title && !body && attachments.length === 0 && (
                    <p className="py-2 text-xs text-muted-foreground italic">
                        Original scholarship content unavailable
                    </p>
                )}
            </div>
        </div>
    );
}
