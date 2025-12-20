import { UserAvatar } from '@/components/ui/user-avatar';
import { FileText, Image as ImageIcon, Link2, ExternalLink, Clock, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SharedPostAuthor {
    name: string;
    avatar?: string;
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
    title,
    body, 
    attachments = [], 
    publishedAt,
    postUrl,
    className,
    compact = false,
    isDeleted = false
}: SharedPostCardProps) {
    // Create a unique prefix for keys to avoid collisions across different instances
    const keyPrefix = cardId || Math.random().toString(36).substring(7);
    // If the original post was deleted, show a fallback state
    if (isDeleted) {
        return (
            <div className={cn(
                'border border-border rounded-lg overflow-hidden bg-secondary/30',
                className
            )}>
                <div className="p-4 flex items-center gap-3 text-muted-foreground">
                    <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                    <div className="text-sm">
                        <p className="font-medium">This post has been deleted</p>
                        <p className="text-xs">The original post is no longer available.</p>
                    </div>
                </div>
            </div>
        );
    }

    const imageAttachments = attachments.filter(a => a.type === 'image');
    const fileAttachments = attachments.filter(a => a.type === 'file');
    const linkAttachments = attachments.filter(a => a.type === 'link');

    return (
        <div className={cn(
            'border border-border rounded-lg overflow-hidden bg-secondary/30',
            'hover:border-border-hover transition-colors',
            className
        )}>
            {/* Original Post Header */}
            <div className="px-3 py-2 bg-muted/50 border-b border-border">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        {author && (
                            <>
                                <div className="flex-shrink-0">
                                    <UserAvatar
                                        avatar={author.avatar}
                                        name={author.name}
                                        size="sm"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-sm font-medium text-foreground truncate block">
                                        {author.name}
                                    </span>
                                    {publishedAt && (
                                        <span className="text-xs text-muted-foreground flex items-center gap-1">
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
                            className="text-muted-foreground hover:text-foreground transition-colors flex-shrink-0"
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
                    <h4 className="font-semibold text-sm text-foreground mb-2 line-clamp-2">
                        {title}
                    </h4>
                )}

                {/* Body Content */}
                {body && (
                    <p className={cn(
                        'text-sm text-muted-foreground',
                        compact ? 'line-clamp-2' : 'line-clamp-3',
                        'mb-2'
                    )}>
                        {body}
                    </p>
                )}

                {/* Image Preview */}
                {imageAttachments.length > 0 && (
                    <div className={cn(
                        'mt-2 rounded overflow-hidden',
                        imageAttachments.length === 1 ? '' : 'grid grid-cols-2 gap-1'
                    )}>
                        {imageAttachments.slice(0, 4).map((img, index) => (
                            <div key={`${keyPrefix}-img-${img.id}`} className="relative">
                                <img
                                    src={img.url}
                                    alt="Shared post"
                                    className={cn(
                                        'w-full object-cover',
                                        imageAttachments.length === 1 
                                            ? (compact ? 'max-h-32' : 'max-h-48')
                                            : (compact ? 'h-20' : 'h-24')
                                    )}
                                    loading="lazy"
                                />
                                {index === 3 && imageAttachments.length > 4 && (
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                        <span className="text-white text-sm font-semibold">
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
                    <div className="mt-2 space-y-1 bg-muted/30 rounded p-2">
                        {fileAttachments.slice(0, 2).map(file => (
                            <div key={`${keyPrefix}-file-${file.id}`} className="flex items-center gap-2 text-xs text-muted-foreground">
                                <FileText className="h-4 w-4 flex-shrink-0" />
                                <span className="truncate">{file.name || 'File attachment'}</span>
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
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 rounded p-2">
                        <Link2 className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{linkAttachments[0].name || 'Link attachment'}</span>
                    </div>
                )}

                {/* Empty State - only show when truly empty */}
                {!title && !body && attachments.length === 0 && (
                    <p className="text-xs text-muted-foreground italic py-2">
                        Original post content unavailable
                    </p>
                )}
            </div>
        </div>
    );
}
