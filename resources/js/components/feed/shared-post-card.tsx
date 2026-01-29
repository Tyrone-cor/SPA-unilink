import { UserAvatar } from '@/components/ui/user-avatar';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Clock,
    ExternalLink,
    FileText,
    Link2,
} from 'lucide-react';

interface SharedPostAuthor {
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
    actor: SharedPostAuthor,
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

interface SharedPostAttachment {
    id: string;
    type: 'image' | 'file' | 'link';
    url: string;
    previewUrl?: string;
    name?: string;
}

interface SharedPostCardProps {
    /** Unique identifier for this card instance, used for React keys */
    cardId?: string;
    author?: SharedPostAuthor;
    /** Secondary author for group posts (the user who posted) */
    secondaryAuthor?: SharedPostAuthor;
    /** Origin type to determine display logic */
    origin?: 'user' | 'organization' | 'group';
    title?: string;
    body?: string;
    attachments?: SharedPostAttachment[];
    publishedAt?: string;
    postUrl?: string;
    className?: string;
    compact?: boolean;
    isDeleted?: boolean;
}

export function SharedPostCard({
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
}: SharedPostCardProps) {
    // Create a unique prefix for keys to avoid collisions across different instances
    const keyPrefix = cardId || Math.random().toString(36).substring(7);
    // If the original post was deleted, show a fallback state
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
                            This post has been deleted
                        </p>
                        <p className="text-xs">
                            The original post is no longer available.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    const imageAttachments = attachments.filter((a) => a.type === 'image');
    const fileAttachments = attachments.filter((a) => a.type === 'file');
    const linkAttachments = attachments.filter((a) => a.type === 'link');

    // Generate URLs for clickable names
    const primaryActorUrl = author ? getActorUrl(origin, author) : undefined;
    const secondaryActorUrl = secondaryAuthor
        ? getActorUrl(origin === 'group' ? 'user' : 'organization', secondaryAuthor)
        : undefined;

    return (
        <div
            className={cn(
                'overflow-hidden rounded-lg border border-border bg-secondary/30',
                'hover:border-border-hover transition-colors',
                className,
            )}
        >
            {/* Original Post Header */}
            <div className="border-b border-border bg-muted/50 px-3 py-2">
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
                                    {primaryActorUrl ? (
                                        <Link
                                            href={primaryActorUrl}
                                            className="block truncate text-sm font-medium text-foreground transition-colors hover:text-primary hover:cursor-pointer"
                                        >
                                            {author.name}
                                        </Link>
                                    ) : (
                                        <span className="block truncate text-sm font-medium text-foreground">
                                            {author.name}
                                        </span>
                                    )}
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
                            className="flex-shrink-0 text-muted-foreground transition-colors hover:text-foreground"
                            title="View original post"
                        >
                            <ExternalLink className="h-4 w-4" />
                        </a>
                    )}
                </div>
            </div>

            {/* Post Content */}
            <div className="p-3">
                {/* Title */}
                {title && (
                    <h4 className="mb-2 line-clamp-2 text-sm font-semibold text-foreground">
                        {title}
                    </h4>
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
                                    alt="Shared post"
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
                    <div className="mt-2 space-y-1 rounded bg-muted/30 p-2">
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
                    <div className="mt-2 flex items-center gap-2 rounded bg-muted/30 p-2 text-xs text-muted-foreground">
                        <Link2 className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">
                            {linkAttachments[0].name || 'Link attachment'}
                        </span>
                    </div>
                )}

                {/* Empty State - only show when truly empty */}
                {!title && !body && attachments.length === 0 && (
                    <p className="py-2 text-xs text-muted-foreground italic">
                        Original post content unavailable
                    </p>
                )}
            </div>
        </div>
    );
}
