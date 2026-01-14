import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useClipboard } from '@/hooks/use-clipboard';
import { personalizeSystemMessage } from '@/lib/system-message-utils';
import { cn } from '@/lib/utils';
import { type User } from '@/types';
import {
    type ChatAttachment,
    type ChatMessage,
    type TypingUser,
} from '@/types/chat';
import Microlink from '@microlink/react';
import { format, isSameDay, isToday, isYesterday } from 'date-fns';
import {
    AlertCircle,
    Check,
    Copy,
    Download,
    FileText,
    Loader2,
    MoreVertical,
    Pencil,
    Reply,
    Trash2,
} from 'lucide-react';
import * as React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ImageGifViewer } from './image-gif-viewer';
import { conversationMedia } from '@/routes/chat';
import { VoiceMessageBubble } from './voice-message-bubble';

const DEFAULT_AVATAR = '/default-avatar.svg';

// URL regex pattern to extract URLs from message content
const URL_REGEX = /https?:\/\/[^\s<]+[^<.,:;"')\]\s]/g;

// Emoji-only regex pattern - matches strings that contain only emojis (and whitespace)
const EMOJI_ONLY_REGEX =
    /^[\s]*(?:[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F000}-\u{1F02F}]|[\u{1F0A0}-\u{1F0FF}]|[\u{1F100}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{FE00}-\u{FE0F}]|[\u{1F900}-\u{1F9FF}]|[\u{1FA00}-\u{1FA6F}]|[\u{1FA70}-\u{1FAFF}]|[\u{200D}]|[\u{20E3}]|[\u{FE0F}])+[\s]*$/u;

// Extract URLs from message content
function extractUrls(content: string): string[] {
    const matches = content.match(URL_REGEX);
    return matches ? [...new Set(matches)] : [];
}

// Check if a message is only a URL (for link-only messages)
function isLinkOnlyMessage(content: string | null | undefined): boolean {
    if (!content) return false;
    const trimmed = content.trim();
    const urls = extractUrls(trimmed);
    // If the entire content is just one or more URLs with no other text
    if (urls.length === 0) return false;
    const contentWithoutUrls = urls.reduce(
        (acc, url) => acc.replace(url, '').trim(),
        trimmed,
    );
    return contentWithoutUrls.length === 0;
}

// Get friendly label for link-only messages
function getLinkLabel(content: string | null | undefined, senderName?: string): string {
    if (!content || !isLinkOnlyMessage(content)) return '';
    const urls = extractUrls(content);
    const label = urls.length === 1 ? 'a link' : `${urls.length} links`;
    return senderName ? `${senderName} sent ${label}` : `Sent ${label}`;
}

// Check if a message contains only emojis
function isEmojiOnlyMessage(content: string | null | undefined): boolean {
    if (!content) return false;
    return EMOJI_ONLY_REGEX.test(content);
}

// Check if a message contains only a Tenor GIF
function isGifOnlyMessage(content: string | null | undefined): boolean {
    if (!content) return false;
    const trimmed = content.trim();
    // Match any markdown format (with or without !) containing tenor.com URLs
    // Also check if the content just contains a tenor.com URL (could be in markdown)
    const gifMarkdownRegex = /^!?\[.*?\]\(https:\/\/media\.tenor\.com\/[^)]+\)$/;
    const containsTenorUrl = /https:\/\/media\.tenor\.com\//i.test(trimmed);
    
    // If it contains tenor URL and looks like markdown or is just the URL
    if (containsTenorUrl) {
        // Check if it's markdown format or just URL
        const isMarkdown = /^!?\[.*?\]\(https:\/\//i.test(trimmed);
        const isJustUrl = /^https:\/\/media\.tenor\.com\//.test(trimmed) && !trimmed.includes(' ');
        return isMarkdown || isJustUrl;
    }
    
    return gifMarkdownRegex.test(trimmed);
}

// Extract friendly label for GIF messages
function getGifLabel(content: string | null | undefined, senderName?: string): string {
    if (!content || !isGifOnlyMessage(content)) return '';
    return senderName ? `${senderName} sent a GIF` : 'Sent a GIF';
}

// Determine message type for styling purposes
type MessageDisplayType =
    | 'text'
    | 'link-only'
    | 'emoji-only'
    | 'attachment-only'
    | 'gif-only'
    | 'mixed';

function getMessageDisplayType(message: ChatMessage): MessageDisplayType {
    const hasContent = !!message.content?.trim();
    const hasAttachments =
        message.attachments && message.attachments.length > 0;

    if (!hasContent && hasAttachments) {
        return 'attachment-only';
    }

    if (hasContent && !hasAttachments) {
        if (isGifOnlyMessage(message.content)) {
            return 'gif-only';
        }
        if (isLinkOnlyMessage(message.content)) {
            return 'link-only';
        }
        if (isEmojiOnlyMessage(message.content)) {
            return 'emoji-only';
        }
    }

    if (hasContent && hasAttachments) {
        return 'mixed';
    }

    return 'text';
}

// Link preview component using Microlink
function LinkPreview({
    url,
    compact = false,
}: {
    url: string;
    compact?: boolean;
}) {
    const [hasError, setHasError] = React.useState(false);

    if (hasError) {
        return null;
    }

    return (
        <div className={cn('chat-link-preview max-w-sm', !compact && 'mt-2')}>
            <Microlink
                url={url}
                size="normal"
                style={{
                    borderRadius: '0.5rem',
                    overflow: 'hidden',
                }}
                onError={() => setHasError(true)}
            />
        </div>
    );
}

interface MessageAreaProps {
    messages: ChatMessage[];
    currentUser: User;
    hasMore: boolean;
    isLoading: boolean;
    onLoadMore: () => void;
    onReply: (message: ChatMessage) => void;
    onEdit: (message: ChatMessage) => void;
    onDelete: (messageId: number) => void;
    typingUsers: TypingUser[];
    conversationId?: number | null;
    conversationUuid?: string | null;
    isNavigatingToMessage?: boolean;
}

function TypingIndicator({ users }: { users: TypingUser[] }) {
    if (users.length === 0) return null;

    const names = users.map((u) => u.name.split(' ')[0]).join(', ');

    return (
        <div className="flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground">
            <div className="flex gap-1">
                <span className="animate-bounce delay-0">•</span>
                <span className="animate-bounce delay-100">•</span>
                <span className="animate-bounce delay-200">•</span>
            </div>
            <span>
                {names} {users.length === 1 ? 'is' : 'are'} typing...
            </span>
        </div>
    );
}

function DateSeparator({ date }: { date: Date }) {
    const formatDate = (date: Date) => {
        if (isToday(date)) return 'Today';
        if (isYesterday(date)) return 'Yesterday';
        return format(date, 'MMMM d, yyyy');
    };

    return (
        <div className="flex items-center gap-4 py-4">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs font-medium text-muted-foreground">
                {formatDate(date)}
            </span>
            <div className="h-px flex-1 bg-border" />
        </div>
    );
}

function AttachmentPreview({
    attachment,
    onClick,
    noBubble = false,
    isOwn = false,
}: {
    attachment: ChatAttachment;
    onClick?: () => void;
    noBubble?: boolean;
    isOwn?: boolean;
}) {
    // Determine if this is actually an audio file (including video/webm voice recordings)
    // Check by: 1) file_type is 'audio', OR 2) it's a webm file with audio_ prefix in filename
    const filename = attachment.original_filename || attachment.filename || '';
    const isVoiceRecording =
        filename.startsWith('audio_') && filename.endsWith('.webm');
    const isAudioFile = attachment.file_type === 'audio' || isVoiceRecording;

    if (attachment.file_type === 'image') {
        if (!attachment.url || typeof attachment.url !== 'string' || !attachment.url.trim()) {
            return (
                <div className="text-sm text-muted-foreground italic">
                    Image unavailable
                </div>
            );
        }
        return (
            <button
                onClick={onClick}
                className={cn(
                    'relative max-w-xs cursor-pointer overflow-hidden transition-opacity hover:opacity-90',
                    !noBubble && 'rounded-lg',
                )}
            >
                <img
                    src={attachment.url}
                    alt={attachment.original_filename}
                    className={cn(
                        'max-h-64 rounded-md object-cover',
                        !noBubble && 'rounded-lg',
                    )}
                    loading="lazy"
                />
            </button>
        );
    }

    // Handle audio files (including misclassified video/webm voice recordings)
    if (isAudioFile) {
        if (!attachment.url || typeof attachment.url !== 'string' || !attachment.url.trim()) {
            return (
                <div className="text-sm text-muted-foreground italic">
                    Audio file unavailable
                </div>
            );
        }
        return <VoiceMessageBubble src={attachment.url} isSent={isOwn} />;
    }

    if (attachment.file_type === 'video') {
        if (!attachment.url || typeof attachment.url !== 'string' || !attachment.url.trim()) {
            return (
                <div className="text-sm text-muted-foreground italic">
                    Video file unavailable
                </div>
            );
        }
        return (
            <div
                className={cn(
                    'relative max-w-xs cursor-pointer overflow-hidden',
                    !noBubble && 'rounded-lg',
                )}
            >
                <video
                    src={attachment.url}
                    controls
                    className={cn('max-h-64', !noBubble && 'rounded-lg')}
                    preload="metadata"
                />
            </div>
        );
    }

    // Document/file
    return (
        <a
            href={attachment.url}
            download={attachment.original_filename}
            className={cn(
                'flex items-center gap-3 transition-colors hover:bg-muted',
                !noBubble && 'rounded-lg bg-tertiary/50 p-3',
            )}
        >
            <div
                className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-lg',
                    !noBubble && 'bg-primary/10',
                )}
            >
                <FileText className="!h-5 !w-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                    {attachment.original_filename}
                </p>
                <p className="text-xs text-muted-foreground">
                    {(attachment.file_size / 1024 / 1024).toFixed(2)} MB
                </p>
            </div>
            <Download className="!h-4 !w-4 text-muted-foreground" />
        </a>
    );
}

function MessageBubble({
    message,
    isOwn,
    showAvatar,
    currentUserId,
    onReply,
    onEdit,
    onDelete,
    onImageClick,
}: {
    message: ChatMessage;
    isOwn: boolean;
    showAvatar: boolean;
    currentUserId: number;
    onReply: () => void;
    onEdit: () => void;
    onDelete: () => void;
    onImageClick: (attachment: ChatAttachment, gifUrl?: string) => void;
}) {
    const [, copy] = useClipboard();

    // Handle deleted messages - show placeholder bubble
    if (message.deleted_at) {
        const deletedByName = message.user?.name || 'Someone';
        const displayText = isOwn
            ? 'You deleted this message'
            : `${deletedByName} deleted this message`;
        const deletedTime = format(new Date(message.deleted_at), 'h:mm a');

        return (
            <div
                className={cn(
                    'group flex gap-2',
                    isOwn ? 'flex-row-reverse' : 'flex-row',
                )}
            >
                {/* Avatar placeholder for alignment */}
                {!isOwn && <div className="w-8 shrink-0" />}

                <div
                    className={cn(
                        'max-w-[75%] rounded-2xl border border-dashed px-4 py-2',
                        'border-muted-foreground/20 bg-muted/30',
                    )}
                >
                    <p className="text-sm text-muted-foreground italic">
                        {displayText}
                    </p>
                    <span className="text-[10px] text-muted-foreground/70">
                        {deletedTime}
                    </span>
                </div>
            </div>
        );
    }

    if (message.type === 'system') {
        // Personalize system messages based on current user's perspective
        const displayContent = personalizeSystemMessage(message, currentUserId);

        return (
            <div className="flex justify-center py-2">
                <span className="rounded-full bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
                    {displayContent}
                </span>
            </div>
        );
    }

    const initials =
        message.user?.name
            ?.split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) || '??';

    // Determine display type for conditional styling
    const displayType = getMessageDisplayType(message);
    const shouldShowBackground =
        displayType === 'text' || displayType === 'mixed';
    const isLinkOnly = displayType === 'link-only';
    const isEmojiOnly = displayType === 'emoji-only';
    const isAttachmentOnly = displayType === 'attachment-only';
    const isGifOnly = displayType === 'gif-only';

    // Prepare image-only attachments for multi-image layout
    const imageAttachments = (message.attachments || []).filter(
        (a) => a.file_type === 'image',
    );

    return (
        <div
            className={cn(
                'group flex gap-2',
                isOwn ? 'flex-row-reverse' : 'flex-row',
            )}
        >
            {/* Avatar - only show for received messages */}
            {!isOwn && (
                <div className="w-8 shrink-0">
                    {showAvatar && (
                        <Avatar className="!h-8 !w-8">
                            <AvatarImage
                                src={String(
                                    message.user?.avatar_url ||
                                        (message.user?.avatar && message.user.avatar.trim()
                                            ? `/storage/${message.user.avatar}`
                                            : DEFAULT_AVATAR),
                                )}
                                alt={message.user?.name || ''}
                            />
                            <AvatarFallback className="text-xs">
                                <img
                                    src={DEFAULT_AVATAR}
                                    alt={message.user?.name || ''}
                                    className="h-full w-full object-cover"
                                />
                            </AvatarFallback>
                        </Avatar>
                    )}
                </div>
            )}

            <div
                className={cn(
                    'flex max-w-[75%] min-w-0 flex-col gap-1',
                    isOwn && 'items-end',
                )}
            >
                {/* Reply preview */}
                {message.reply_to && (
                    <div
                        className={cn(
                            'max-w-full rounded-lg border-l-2 px-3 py-1.5 text-xs',
                            isOwn
                                ? 'border-primary/50 bg-primary/5'
                                : 'border-muted-foreground/50 bg-muted/50',
                        )}
                    >
                        <span className="font-medium">
                            {message.reply_to.user?.name}
                        </span>
                        <p className="truncate text-muted-foreground">
                            {isGifOnlyMessage(message.reply_to.content)
                                ? getGifLabel(message.reply_to.content, message.reply_to.user?.name)
                                : isLinkOnlyMessage(message.reply_to.content)
                                  ? getLinkLabel(message.reply_to.content, message.reply_to.user?.name)
                                  : message.reply_to.content?.slice(0, 50) || 'Attachment'}
                        </p>
                    </div>
                )}

                {/* Message content */}
                <div
                    className={cn(
                        'max-w-full min-w-0 break-words',
                        // Only apply background and padding for text or mixed messages
                        shouldShowBackground && 'rounded-2xl px-4 py-2',
                        shouldShowBackground &&
                            (isOwn
                                ? 'rounded-br-xs bg-primary text-primary-foreground'
                                : 'rounded-bl-xs bg-tertiary/50'),
                        // Emoji-only messages should have no top padding when compact
                        isEmojiOnly && 'mt-[-6px]',
                    )}
                >
                    {/* Sender name for group chats */}
                    {!isOwn && showAvatar && shouldShowBackground && (
                        <p className="mb-1 text-xs font-medium opacity-70">
                            {message.user?.name}
                        </p>
                    )}

                    {/* Text content with markdown - hide for link-only and gif-only messages */}
                    {message.content && !isLinkOnly && !isGifOnly && (
                        <div
                            className={cn(
                                'prose prose-sm max-w-full overflow-hidden break-words [&_pre]:max-w-full [&_pre]:overflow-x-auto [&>*]:break-words',
                                isOwn && shouldShowBackground
                                    ? 'prose-invert'
                                    : 'dark:prose-invert',
                                // Larger emoji size for emoji-only messages, remove margins/padding
                                isEmojiOnly &&
                                    'text-4xl leading-tight [&>p]:m-0 [&>p]:p-0',
                            )}
                        >
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {message.content}
                            </ReactMarkdown>
                        </div>
                    )}

                    {/* GIF preview for gif-only messages */}
                    {isGifOnly && message.content && (() => {
                        const gifMatch = message.content.match(/!?\[.*?\]\((https:\/\/media\.tenor\.com\/[^)]+)\)/);
                        if (gifMatch && gifMatch[1]) {
                            const gifUrl = gifMatch[1];
                            // Validate the GIF URL
                            if (!gifUrl || typeof gifUrl !== 'string' || !gifUrl.trim()) {
                                return null;
                            }
                            return (
                                <button
                                    onClick={() => onImageClick(
                                        { id: message.id, url: gifUrl, file_type: 'image' } as ChatAttachment,
                                        gifUrl
                                    )}
                                    className="cursor-pointer transition-opacity hover:opacity-90"
                                >
                                    <img
                                        src={gifUrl}
                                        alt="GIF"
                                        className="w-full max-w-xs sm:max-w-sm md:max-w-md rounded-lg object-contain"
                                        style={{ maxHeight: 'min(280px, 50vh)' }}
                                        loading="lazy"
                                    />
                                </button>
                            );
                        }
                        return null;
                    })()}

                    {/* Link previews for URLs in the message */}
                    {message.content && !isGifOnly &&
                        (() => {
                            const urls = extractUrls(message.content);
                            // Only show first link preview to avoid cluttering the chat
                            const firstUrl = urls[0];
                            return firstUrl ? (
                                <LinkPreview
                                    key={firstUrl}
                                    url={firstUrl}
                                    compact={!shouldShowBackground}
                                />
                            ) : null;
                        })()}

                    {/* Attachments */}
                    {message.attachments &&
                        message.attachments.length > 0 &&
                        (() => {
                            const allImages =
                                imageAttachments.length > 0 &&
                                imageAttachments.length ===
                                    (message.attachments || []).length;

                            if (allImages && imageAttachments.length > 1) {
                                const cols =
                                    imageAttachments.length === 2
                                        ? 'grid-cols-2'
                                        : imageAttachments.length === 3
                                          ? 'grid-cols-3'
                                          : 'grid-cols-2 md:grid-cols-3';

                                return (
                                    <div
                                        className={cn(
                                            shouldShowBackground && 'mt-2',
                                            'grid gap-2',
                                            cols,
                                        )}
                                    >
                                        {imageAttachments
                                            .filter(att => att.url && typeof att.url === 'string' && att.url.trim())
                                            .map((attachment) => (
                                            <button
                                                key={attachment.id}
                                                onClick={() =>
                                                    onImageClick(attachment)
                                                }
                                                className={cn(
                                                    'relative w-full overflow-hidden',
                                                    !shouldShowBackground
                                                        ? ''
                                                        : 'rounded-lg',
                                                )}
                                            >
                                                <img
                                                    src={attachment.url}
                                                    alt={
                                                        attachment.original_filename
                                                    }
                                                    className="h-36 w-full rounded-md object-cover"
                                                    loading="lazy"
                                                />
                                            </button>
                                        ))}
                                    </div>
                                );
                            }

                            return (
                                <div
                                    className={cn(
                                        shouldShowBackground && 'mt-2',
                                        shouldShowBackground
                                            ? 'space-y-2'
                                            : 'space-y-0',
                                    )}
                                >
                                    {message.attachments.map((attachment) => (
                                        <AttachmentPreview
                                            key={attachment.id}
                                            attachment={attachment}
                                            onClick={
                                                attachment.file_type === 'image'
                                                    ? () =>
                                                          onImageClick(
                                                              attachment,
                                                          )
                                                    : undefined
                                            }
                                            noBubble={
                                                !shouldShowBackground &&
                                                attachment.file_type !==
                                                    'document'
                                            }
                                            isOwn={isOwn}
                                        />
                                    ))}
                                </div>
                            );
                        })()}

                    {/* Timestamp and edited indicator */}
                    <div
                        className={cn(
                            (shouldShowBackground ? 'mt-1' : 'mt-0') +
                                ' flex items-center gap-1 text-[10px]',
                            isOwn && shouldShowBackground
                                ? 'text-primary-foreground/70'
                                : 'text-muted-foreground',
                        )}
                    >
                        <span>
                            {format(new Date(message.created_at), 'h:mm a')}
                        </span>
                        {message.is_edited && <span>(edited)</span>}
                    </div>
                </div>

                {/* Message status indicator - only visible to sender */}
                {isOwn && message._status && (
                    <div
                        className={cn(
                            'mt-0.5 flex items-center gap-1 text-[10px]',
                            message._status === 'sending' &&
                                'text-muted-foreground',
                            message._status === 'sent' &&
                                'text-green-600 dark:text-green-400',
                            message._status === 'failed' && 'text-destructive',
                        )}
                    >
                        {message._status === 'sending' && (
                            <>
                                <Loader2 className="!h-3 !w-3 animate-spin" />
                                <span>Sending…</span>
                            </>
                        )}
                        {message._status === 'sent' && (
                            <>
                                <Check className="!h-3 !w-3" />
                                <span>Sent</span>
                            </>
                        )}
                        {message._status === 'failed' && (
                            <>
                                <AlertCircle className="!h-3 !w-3" />
                                <span>Failed to send</span>
                            </>
                        )}
                    </div>
                )}
            </div>

            <div
                className={cn(
                    // Always visible on mobile
                    'opacity-100',

                    // On large screens: hidden by default, show on hover
                    'lg:group-hover:opacity-100 xl:opacity-0',

                    // Transitions + layout rules
                    'shrink-0 self-center transition-opacity',
                )}
            >
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="!h-6 !w-6"
                        >
                            <MoreVertical className="!h-4 !w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align={isOwn ? 'start' : 'end'}>
                        <DropdownMenuItem onClick={onReply}>
                            <Reply className="mr-2 !h-4 !w-4" />
                            Reply
                        </DropdownMenuItem>
                        {message.content && !isGifOnlyMessage(message.content) && (
                            <DropdownMenuItem
                                onClick={() => copy(message.content || '')}
                            >
                                <Copy className="mr-2 !h-4 !w-4" />
                                Copy
                            </DropdownMenuItem>
                        )}
                        {isOwn && message.content && !isGifOnlyMessage(message.content) && (
                            <DropdownMenuItem onClick={onEdit}>
                                <Pencil className="mr-2 !h-4 !w-4" />
                                Edit
                            </DropdownMenuItem>
                        )}
                        {isOwn && (
                            <DropdownMenuItem
                                onClick={onDelete}
                                className="text-destructive"
                            >
                                <Trash2 className="mr-2 !h-4 !w-4" />
                                Delete
                            </DropdownMenuItem>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    );
}

export function MessageArea({
    messages,
    currentUser,
    hasMore,
    isLoading,
    onLoadMore,
    onReply,
    onEdit,
    onDelete,
    typingUsers,
    conversationId,
    conversationUuid,
    isNavigatingToMessage = false,
}: MessageAreaProps) {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const bottomRef = React.useRef<HTMLDivElement>(null);
    const topAnchorRef = React.useRef<HTMLDivElement>(null);
    const [currentMediaItem, setCurrentMediaItem] = React.useState<{
        id: number;
        url: string;
        type: 'image' | 'gif';
        originalFilename?: string;
        attachment?: ChatAttachment;
    } | null>(null);
    const [allMediaItems, setAllMediaItems] = React.useState<
        Array<{
            id: number;
            url: string;
            type: 'image' | 'gif';
            originalFilename?: string;
            attachment?: ChatAttachment;
        }>
    >([]);
    const [isLoadingMedia, setIsLoadingMedia] = React.useState(false);
    const prevMessageCountRef = React.useRef(0);
    const hasScrolledRef = React.useRef(false);
    const prevConversationIdRef = React.useRef<number | null | undefined>(null);
    const isLoadingOlderRef = React.useRef(false);
    const prevScrollHeightRef = React.useRef<number>(0);
    const prevScrollTopRef = React.useRef<number>(0);

    // Fetch all media items for the conversation when it changes
    React.useEffect(() => {
        const convId = conversationUuid ?? (conversationId ? String(conversationId) : null);
        if (!convId) {
            setAllMediaItems([]);
            return;
        }

        let cancelled = false;
        setIsLoadingMedia(true);

        (async () => {
            try {
                const url = conversationMedia({ conversation: convId }).url;
                const res = await fetch(url);
                if (!res.ok) throw new Error('Failed to fetch media');
                const data = await res.json();
                if (!cancelled) {
                    if (Array.isArray(data.media)) {
                        setAllMediaItems(
                            data.media
                                .filter((item: any) => item.url && typeof item.url === 'string')
                                .map((item: any) => ({
                                    id: item.id,
                                    url: item.url,
                                    type: item.type,
                                    originalFilename: item.original_filename,
                                    attachment: item.attachment,
                                })),
                        );
                    } else {
                        setAllMediaItems([]);
                    }
                }
            } catch (err) {
                if (!cancelled) setAllMediaItems([]);
            } finally {
                if (!cancelled) setIsLoadingMedia(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [conversationId, conversationUuid]);

    // Reset scroll state when conversation changes
    React.useEffect(() => {
        if (prevConversationIdRef.current !== conversationId) {
            hasScrolledRef.current = false;
            prevMessageCountRef.current = 0;
            prevConversationIdRef.current = conversationId;
            isLoadingOlderRef.current = false;
            prevScrollHeightRef.current = 0;
            prevScrollTopRef.current = 0;
        }
    }, [conversationId]);

    // Track if we just finished loading older messages to prevent auto-scroll interference
    const justLoadedOlderRef = React.useRef(false);

    // Preserve scroll position when loading older messages using scrollHeight difference
    React.useLayoutEffect(() => {
        if (
            isLoadingOlderRef.current &&
            containerRef.current &&
            prevScrollHeightRef.current > 0
        ) {
            const newScrollHeight = containerRef.current.scrollHeight;
            const heightDifference =
                newScrollHeight - prevScrollHeightRef.current;
            const newScrollTop = prevScrollTopRef.current + heightDifference;

            // Set new scroll position to maintain the same content in view
            containerRef.current.scrollTop = newScrollTop;

            // Mark that we just loaded older messages to prevent other effects from scrolling
            // This will be reset after a delay to allow async operations to complete
            justLoadedOlderRef.current = true;

            // Reset the flag after a delay to allow image loading callbacks to also be blocked
            setTimeout(() => {
                justLoadedOlderRef.current = false;
            }, 1500);

            // Reset other flags
            isLoadingOlderRef.current = false;
            prevScrollHeightRef.current = 0;
            prevScrollTopRef.current = 0;
            // Update message count to prevent auto-scroll effect from firing
            prevMessageCountRef.current = messages.length;
        }
    }, [messages]);

    // Helper function to scroll to bottom - respects the justLoadedOlderRef flag
    const scrollToBottom = React.useCallback(
        (behavior: ScrollBehavior = 'instant') => {
            // Don't scroll to bottom if we just loaded older messages
            if (justLoadedOlderRef.current) return;

            if (containerRef.current) {
                containerRef.current.scrollTop =
                    containerRef.current.scrollHeight;
            }
        },
        [],
    );

    // Helper function to wait for all images in an element and then scroll
    const waitForImagesAndScroll = React.useCallback(
        (container: HTMLElement, immediate: boolean = false) => {
            const images = container.querySelectorAll('img');

            // Immediate scroll first for instant feedback
            if (immediate) {
                requestAnimationFrame(() => scrollToBottom());
            }

            if (images.length === 0) {
                if (!immediate) {
                    requestAnimationFrame(() => scrollToBottom());
                }
                return;
            }

            let loadedCount = 0;
            const totalImages = images.length;
            let hasScrolled = false;

            const doScroll = () => {
                if (hasScrolled) return;
                hasScrolled = true;
                requestAnimationFrame(() => scrollToBottom());
            };

            images.forEach((img) => {
                const imgElement = img as HTMLImageElement;
                if (imgElement.complete && imgElement.naturalHeight > 0) {
                    loadedCount++;
                    if (loadedCount === totalImages) {
                        doScroll();
                    }
                } else {
                    imgElement.addEventListener(
                        'load',
                        () => {
                            loadedCount++;
                            if (loadedCount === totalImages) {
                                doScroll();
                            }
                        },
                        { once: true },
                    );
                    imgElement.addEventListener(
                        'error',
                        () => {
                            loadedCount++;
                            if (loadedCount === totalImages) {
                                doScroll();
                            }
                        },
                        { once: true },
                    );
                }
            });

            // Fallback: scroll after timeout in case images don't load
            setTimeout(doScroll, 1000);
        },
        [scrollToBottom],
    );

    // Use MutationObserver to detect when new images are added to the DOM
    // This handles optimistic updates with blob URLs
    React.useEffect(() => {
        if (!containerRef.current) return;

        const observer = new MutationObserver((mutations) => {
            // Don't scroll to bottom if we're loading older messages or navigating to a specific message
            if (
                isLoadingOlderRef.current ||
                justLoadedOlderRef.current ||
                isNavigatingToMessage
            )
                return;

            for (const mutation of mutations) {
                if (
                    mutation.type === 'childList' &&
                    mutation.addedNodes.length > 0
                ) {
                    // Check if any added nodes contain images
                    mutation.addedNodes.forEach((node) => {
                        if (node instanceof HTMLElement) {
                            const images = node.querySelectorAll('img');
                            if (images.length > 0) {
                                // New images added - wait for them to load and scroll
                                waitForImagesAndScroll(node, true);
                            }
                        }
                    });
                }
            }
        });

        observer.observe(containerRef.current, {
            childList: true,
            subtree: true,
        });

        return () => observer.disconnect();
    }, [waitForImagesAndScroll, isNavigatingToMessage]);

    // Initial scroll - use layoutEffect to run synchronously after DOM mutations
    // This ensures we scroll after messages are actually rendered
    React.useLayoutEffect(() => {
        if (messages.length === 0) return;
        if (hasScrolledRef.current) return;
        if (isLoadingOlderRef.current) return;
        if (isNavigatingToMessage) return; // Skip auto-scroll when navigating to a specific message
        if (!containerRef.current) return;

        // Mark as scrolled immediately to prevent duplicate scrolls
        hasScrolledRef.current = true;
        prevMessageCountRef.current = messages.length;

        // Use double requestAnimationFrame to ensure DOM is fully painted
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (containerRef.current) {
                    waitForImagesAndScroll(containerRef.current);
                }
            });
        });
    }, [messages, waitForImagesAndScroll, isNavigatingToMessage]);

    // Auto-scroll when new messages arrive (not on initial load - handled above)
    React.useEffect(() => {
        if (messages.length === 0) return;

        // Skip if we're loading older messages - the layoutEffect handles scroll preservation
        if (isLoadingOlderRef.current) {
            return;
        }

        // Skip if we just finished loading older messages - don't scroll or do anything
        // The justLoadedOlderRef flag is managed by the layoutEffect with a timeout
        if (justLoadedOlderRef.current) {
            prevMessageCountRef.current = messages.length;
            return;
        }

        // Skip auto-scroll when navigating to a specific message
        if (isNavigatingToMessage) {
            prevMessageCountRef.current = messages.length;
            return;
        }

        const prevCount = prevMessageCountRef.current;
        const currentCount = messages.length;

        // Skip if this is the first load (handled by layoutEffect above)
        if (!hasScrolledRef.current) return;

        // Check if this is a new message (not older messages loaded at top)
        // A new message is when count increases by a small amount (1-3 usually)
        // Loading older messages typically adds many more messages at once
        const wasNewMessage =
            prevCount > 0 &&
            currentCount > prevCount &&
            currentCount - prevCount <= 5;

        // Scroll when new messages arrive (not older messages)
        if (wasNewMessage && containerRef.current) {
            // Scroll immediately for instant feedback
            requestAnimationFrame(() => scrollToBottom());

            // The MutationObserver will handle scrolling again after images load
            // Also add a fallback scroll after a short delay
            setTimeout(() => scrollToBottom(), 300);
            setTimeout(() => scrollToBottom(), 600);
        }

        prevMessageCountRef.current = currentCount;
    }, [messages, scrollToBottom, isNavigatingToMessage]);

    // Scroll to bottom when typing indicator appears
    React.useEffect(() => {
        if (typingUsers.length > 0 && bottomRef.current) {
            bottomRef.current.scrollIntoView({
                behavior: 'smooth',
                block: 'end',
            });
        }
    }, [typingUsers]);

    // Infinite scroll handler
    const handleScroll = React.useCallback(
        (e: React.UIEvent<HTMLDivElement>) => {
            const target = e.currentTarget;
            // Since messages are reversed (newest first displayed at bottom),
            // we load more when scrolling up (near top)
            if (
                target.scrollTop < 100 &&
                hasMore &&
                !isLoading &&
                !isLoadingOlderRef.current
            ) {
                // Save scroll state for position preservation
                isLoadingOlderRef.current = true;
                prevScrollHeightRef.current = target.scrollHeight;
                prevScrollTopRef.current = target.scrollTop;
                onLoadMore();
            }
        },
        [hasMore, isLoading, onLoadMore],
    );

    // Handler for the "Load earlier messages" button
    const handleLoadMoreClick = React.useCallback(() => {
        if (
            hasMore &&
            !isLoading &&
            !isLoadingOlderRef.current &&
            containerRef.current
        ) {
            // Save scroll state for position preservation
            isLoadingOlderRef.current = true;
            prevScrollHeightRef.current = containerRef.current.scrollHeight;
            prevScrollTopRef.current = containerRef.current.scrollTop;

            onLoadMore();
        }
    }, [hasMore, isLoading, onLoadMore]);

    // Media items come from the `allMediaItems` state which may be
    // populated by a separate API call when the viewer opens.

    // Handler for opening media viewer
    const handleMediaClick = React.useCallback(
        (attachment: ChatAttachment, gifUrl?: string) => {
            if (gifUrl) {
                // Handle GIF click
                setCurrentMediaItem({
                    id: attachment.id,
                    url: gifUrl,
                    type: 'gif',
                });
            } else {
                // Handle image attachment click
                setCurrentMediaItem({
                    id: attachment.id,
                    url: attachment.url,
                    type: 'image',
                    originalFilename: attachment.original_filename,
                    attachment,
                });
            }
        },
        [],
    );

    // Handler for navigating between media items
    const handleMediaNavigate = React.useCallback(
        (item: {
            id: number;
            url: string;
            type: 'image' | 'gif';
            originalFilename?: string;
            attachment?: ChatAttachment;
        }) => {
            setCurrentMediaItem(item);
        },
        [],
    );

    // Group messages by date
    const groupedMessages = React.useMemo(() => {
        const groups: { date: Date; messages: ChatMessage[] }[] = [];
        let currentGroup: ChatMessage[] = [];
        let currentDate: Date | null = null;

        // Messages come in reverse chronological order (newest first)
        // We need to reverse for display but keep date grouping
        const sortedMessages = [...messages].reverse();

        sortedMessages.forEach((message) => {
            const messageDate = new Date(message.created_at);

            if (!currentDate || !isSameDay(currentDate, messageDate)) {
                if (currentGroup.length > 0 && currentDate) {
                    groups.push({ date: currentDate, messages: currentGroup });
                }
                currentDate = messageDate;
                currentGroup = [message];
            } else {
                currentGroup.push(message);
            }
        });

        if (currentGroup.length > 0 && currentDate) {
            groups.push({ date: currentDate, messages: currentGroup });
        }

        return groups;
    }, [messages]);

    // Check if we should show avatar (different sender than previous message)
    const shouldShowAvatar = (messages: ChatMessage[], index: number) => {
        if (index === 0) return true;
        return messages[index].user_id !== messages[index - 1].user_id;
    };

    if (isLoading && messages.length === 0) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <Loader2 className="!h-8 !w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    return (
        <>
            <div
                ref={containerRef}
                className="flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-2 sm:px-4 p-4"
                onScroll={handleScroll}
            >
                <div className="space-y-4">
                    {/* Load more indicator */}
                    {hasMore && (
                        <div className="flex justify-center py-2">
                            {isLoading ? (
                                <Loader2 className="!h-5 !w-5 animate-spin text-muted-foreground" />
                            ) : (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleLoadMoreClick}
                                >
                                    Load earlier messages
                                </Button>
                            )}
                        </div>
                    )}

                    {/* Messages grouped by date */}
                    {groupedMessages.map(
                        ({ date, messages: groupMessages }) => (
                            <div key={date.toISOString()}>
                                <DateSeparator date={date} />
                                <div className="space-y-1">
                                    {groupMessages.map((message, index) => {
                                        const authorChanged =
                                            index > 0 &&
                                            groupMessages[index].user_id !==
                                                groupMessages[index - 1].user_id;

                                        return (
                                            <div
                                                key={message.id}
                                                data-message-container
                                                data-message-id={message.id}
                                                className={cn(
                                                    // Add a small extra gap when the author changes
                                                    authorChanged && 'mt-6',
                                                )}
                                            >
                                                <MessageBubble
                                                    message={message}
                                                    isOwn={
                                                        message.user_id ===
                                                        currentUser.id
                                                    }
                                                    showAvatar={shouldShowAvatar(
                                                        groupMessages,
                                                        index,
                                                    )}
                                                    currentUserId={currentUser.id}
                                                    onReply={() => onReply(message)}
                                                    onEdit={() => onEdit(message)}
                                                    onDelete={() =>
                                                        onDelete(message.id)
                                                    }
                                                    onImageClick={handleMediaClick}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ),
                    )}

                    {/* Empty state */}
                    {messages.length === 0 && !isLoading && (
                        <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground">
                            <p>No messages yet</p>
                            <p className="text-sm">Start the conversation!</p>
                        </div>
                    )}

                    {/* Typing indicator */}
                    <TypingIndicator users={typingUsers} />

                    {/* Scroll anchor for auto-scrolling to bottom */}
                    <div ref={bottomRef} />
                </div>
            </div>

            {/* Image and GIF viewer */}
            <ImageGifViewer
                currentMedia={currentMediaItem}
                mediaItems={allMediaItems}
                onClose={() => setCurrentMediaItem(null)}
                onNavigate={handleMediaNavigate}
            />
        </>
    );
}
