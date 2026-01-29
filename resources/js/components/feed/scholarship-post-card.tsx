import { ReactionButton } from '@/components/feed/reaction-button';
import {
    REACTION_META,
    ReactionIcon,
    ReactionType,
} from '@/components/feed/reactions';
import { NormalizedFeedActor, NormalizedFeedItem } from '@/components/feed/types';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserAvatar } from '@/components/ui/user-avatar';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import {
    Award,
    BookmarkMinus,
    BookmarkPlus,
    Building2,
    Calendar,
    DollarSign,
    ExternalLink,
    Globe,
    GraduationCap,
    MessageCircle,
    MoreHorizontal,
    Pencil,
    Share2,
    Trash2,
    User,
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

/**
 * Generates the URL for navigating to an entity's show page based on origin type
 */
function getActorUrl(
    origin: 'user' | 'organization' | 'group',
    actor: NormalizedFeedActor,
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

interface ScholarshipPostCardProps {
    post: NormalizedFeedItem;
    onReact?: (type: ReactionType) => void;
    onCommentClick?: () => void;
    onEdit?: () => void;
    onDelete?: () => void;
    onToggleSave?: () => void;
    onShareClick?: () => void;
}

export function ScholarshipPostCard({
    post,
    onReact,
    onCommentClick,
    onEdit,
    onDelete,
    onToggleSave,
    onShareClick,
}: ScholarshipPostCardProps) {
    const scholarship = post.scholarship;

    // Format amount for display
    const formatAmount = (amount: number | null): string => {
        if (!amount) return 'Variable';
        return `₱${amount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    // Format deadline for display
    const formatDeadline = (dateString: string): string => {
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
    const getDeadlineUrgency = (dateString: string): string => {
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

    const isExpired = scholarship && scholarship.deadline
        ? new Date(scholarship.deadline) < new Date()
        : false;

    // Generate URL for clickable name
    const primaryActorUrl = getActorUrl(post.origin, post.primaryActor);

    return (
        <article className="scholarship-post-card theme-transition overflow-hidden bg-card shadow-sm sm:rounded-lg">
            {/* Scholarship Banner */}
            <div className="relative bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-3 py-2 sm:px-4 sm:py-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                            <GraduationCap className="h-4 w-4 text-white" />
                        </div>
                        <span className="text-sm font-semibold text-white">
                            Scholarship Opportunity
                        </span>
                    </div>
                    {isExpired ? (
                        <span className="rounded-full bg-red-500/80 px-2.5 py-0.5 text-xs font-medium text-white">
                            Expired
                        </span>
                    ) : (
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                            {post.status === 'active' ? 'Open' : post.status}
                        </span>
                    )}
                </div>
            </div>

            {/* Header with Actor Info */}
            <div className="px-3 pt-3 pb-0 sm:px-4">
                <header className="flex items-start justify-between">
                    <div className="flex min-w-0 items-start space-x-2 sm:space-x-3">
                        <UserAvatar
                            avatar={post.primaryActor.avatar}
                            name={post.primaryActor.name}
                        />
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                {primaryActorUrl ? (
                                    <Link
                                        href={primaryActorUrl}
                                        className="truncate text-sm font-semibold text-darkest transition-colors hover:text-primary hover:cursor-pointer sm:text-base"
                                    >
                                        {post.primaryActor.name}
                                    </Link>
                                ) : (
                                    <span className="truncate text-sm font-semibold text-darkest sm:text-base">
                                        {post.primaryActor.name}
                                    </span>
                                )}
                                <VisibilityBadge
                                    visibility={
                                        post.scholarship?.visibility ||
                                        post.visibility ||
                                        'public'
                                    }
                                />
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-1 text-xs text-third-darkest sm:gap-x-2 sm:text-sm">
                                {post.publishedAtLabel && (
                                    <span>{post.publishedAtLabel}</span>
                                )}
                            </div>
                        </div>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                className="cursor-pointer rounded-full p-2 text-third-darkest transition hover:bg-secondary-hover hover:text-second-darkest"
                                aria-label="Scholarship actions"
                            >
                                <MoreHorizontal className="!h-5 !w-5" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            align="end"
                            className="w-48 bg-secondary"
                        >
                            {post.canEdit && (
                                <DropdownMenuItem onClick={onEdit}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit scholarship
                                </DropdownMenuItem>
                            )}
                            {post.canDelete && (
                                <DropdownMenuItem onClick={onDelete}>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete scholarship
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={onToggleSave}>
                                {post.isSaved ? (
                                    <>
                                        <BookmarkMinus className="mr-2 h-4 w-4" />
                                        Unsave scholarship
                                    </>
                                ) : (
                                    <>
                                        <BookmarkPlus className="mr-2 h-4 w-4" />
                                        Save scholarship
                                    </>
                                )}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </header>
            </div>

            {/* Scholarship Content */}
            <div className="p-3 sm:p-4">
                {/* Title */}
                <Link
                    href={`/scholarships/${scholarship?.slug}`}
                    className="group block"
                >
                    <h3 className="text-lg font-bold text-darkest transition-colors group-hover:text-primary sm:text-xl">
                        {post.title}
                    </h3>
                </Link>

                {/* Provider */}
                {scholarship?.provider && (
                    <div className="mt-1 flex items-center gap-1.5 text-sm text-second-darkest">
                        <Award className="h-4 w-4 text-primary" />
                        <span>{scholarship.provider}</span>
                    </div>
                )}

                {/* Key Info Grid */}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
                    {/* Amount Card */}
                    <div className="rounded-lg border bg-gradient-to-br from-emerald-50 to-teal-50 p-3 dark:from-emerald-500/10 dark:to-teal-500/10">
                        <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            <DollarSign className="h-3.5 w-3.5" />
                            Amount
                        </div>
                        <div className="mt-1 text-lg font-bold text-emerald-800 dark:text-emerald-200 sm:text-xl">
                            {formatAmount(scholarship?.amount ?? null)}
                        </div>
                    </div>

                    {/* Deadline Card */}
                    <div
                        className={cn(
                            'rounded-lg border p-3',
                            isExpired
                                ? 'bg-gray-50 dark:bg-gray-500/10'
                                : 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-500/10 dark:to-orange-500/10',
                        )}
                    >
                        <div
                            className={cn(
                                'flex items-center gap-2 text-xs font-medium',
                                isExpired
                                    ? 'text-gray-600 dark:text-gray-400'
                                    : 'text-amber-700 dark:text-amber-300',
                            )}
                        >
                            <Calendar className="h-3.5 w-3.5" />
                            Deadline
                        </div>
                        <div
                            className={cn(
                                'mt-1 text-base font-bold sm:text-lg',
                                scholarship && scholarship.deadline
                                    ? getDeadlineUrgency(scholarship.deadline)
                                    : '',
                            )}
                        >
                            {scholarship && scholarship.deadline
                                ? formatDeadline(scholarship.deadline)
                                : 'N/A'}
                        </div>
                    </div>
                </div>

                {/* Description Preview */}
                {post.body && (
                    <div className="mt-4">
                        <p className="line-clamp-3 text-sm text-second-darkest sm:text-base">
                            {post.body}
                        </p>
                    </div>
                )}

                {/* Quick Actions */}
                <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                        asChild
                        size="sm"
                        className="bg-primary text-white hover:bg-primary-dark"
                    >
                        <Link href={`/scholarships/${scholarship?.slug}`}>
                            <User className="mr-1.5 h-4 w-4" />
                            View Details
                        </Link>
                    </Button>
                    {scholarship?.applicationUrl && !isExpired && (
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
            </div>

            {/* Summary Bar */}
            <ScholarshipSummaryBar post={post} />

            {/* Actions */}
            <ScholarshipActions
                post={post}
                onReact={onReact}
                onCommentClick={onCommentClick}
                onShareClick={onShareClick}
            />
        </article>
    );
}

function ScholarshipSummaryBar({ post }: { post: NormalizedFeedItem }) {
    const hasStats =
        post.stats.reactions || post.stats.comments || post.stats.shares;

    if (!hasStats) {
        return null;
    }

    const topReactions = Object.entries(post.reactionCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .filter(([, count]) => count > 0)
        .map(([type]) => type as ReactionType);

    return (
        <div className="theme-transition px-3 py-2 sm:px-4">
            <div className="theme-transition flex items-center justify-between text-xs text-third-darkest sm:text-sm">
                {/* Left: Reactions */}
                <div className="flex items-center space-x-1 sm:space-x-2">
                    {post.stats.reactions > 0 && (
                        <div className="flex items-center gap-1">
                            <div className="flex -space-x-1">
                                {topReactions.map((type) => (
                                    <div
                                        key={type}
                                        className="flex !h-5 !w-5 items-center justify-center rounded-full ring-2 ring-white dark:ring-gray-800"
                                        style={{
                                            background:
                                                REACTION_META[type].gradient,
                                        }}
                                    >
                                        <ReactionIcon
                                            type={type}
                                            className="!h-4 !w-4"
                                        />
                                    </div>
                                ))}
                            </div>
                            <span className="ml-1 cursor-pointer font-medium hover:underline">
                                {post.stats.reactions}
                            </span>
                        </div>
                    )}
                </div>

                {/* Right: Comments and shares */}
                <div className="flex items-center space-x-2 sm:space-x-4">
                    {post.stats.comments > 0 && (
                        <span className="cursor-pointer hover:underline">
                            {post.stats.comments} comment
                            {post.stats.comments !== 1 ? 's' : ''}
                        </span>
                    )}
                    {post.stats.shares > 0 && (
                        <span>
                            {post.stats.shares} share
                            {post.stats.shares !== 1 ? 's' : ''}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}

function ScholarshipActions({
    post,
    onReact,
    onCommentClick,
    onShareClick,
}: {
    post: NormalizedFeedItem;
    onReact?: (type: ReactionType) => void;
    onCommentClick?: () => void;
    onShareClick?: () => void;
}) {
    return (
        <div className="theme-transition border-t bg-card py-1 sm:mx-3 sm:mx-4 sm:px-3 sm:px-4">
            <div className="flex items-center justify-between">
                <div className="flex w-full items-center justify-around gap-1 sm:gap-0">
                    <ReactionButton
                        currentReaction={
                            post.currentUserReaction as ReactionType | null
                        }
                        onReact={onReact}
                    />
                    <FeedActionButton
                        icon={MessageCircle}
                        label="Comment"
                        onClick={onCommentClick}
                    />
                    <FeedActionButton
                        icon={Share2}
                        label="Share"
                        onClick={onShareClick}
                    />
                </div>
            </div>
        </div>
    );
}

function FeedActionButton({
    icon: Icon,
    label,
    onClick,
}: {
    icon: typeof MessageCircle;
    label: string;
    onClick?: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="theme-transition flex cursor-pointer items-center space-x-1 rounded-lg px-2 py-1.5 text-second-darkest transition-colors hover:bg-secondary-hover sm:space-x-2 sm:px-4 sm:py-2"
        >
            <Icon className="!h-5 !w-5" />
            <span className="text-xs font-medium sm:text-sm">{label}</span>
        </button>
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
