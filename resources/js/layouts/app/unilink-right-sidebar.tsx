import { showPage as showConversation } from '@/actions/App/Http/Controllers/ChatController';
import { follow } from '@/actions/App/Http/Controllers/ConnectionController';
import { following } from '@/actions/App/Http/Controllers/ConnectionManagementController';
import {
    recentConversations as fetchRecentConversations,
    suggestedConnections as fetchSuggestedConnections,
} from '@/actions/App/Http/Controllers/SidebarController';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { personalizeSystemMessage } from '@/lib/system-message-utils';
import { type SharedData } from '@/types';
import {
    type ChatConversation,
    type ConversationDeletedEvent,
    type ConversationUpdatedEvent,
    type MessageSentEvent,
} from '@/types/chat';
import { Link, router, usePage } from '@inertiajs/react';
import { useEcho } from '@laravel/echo-react';
import { formatDistanceToNow } from 'date-fns';
import { Loader2, MessageCircle, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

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

// Check if message contains URLs
function containsUrl(content: string | null | undefined): boolean {
    if (!content) return false;
    const urlRegex = /https?:\/\/[^\s<]+[^<.,:;"')\]\s]/g;
    return urlRegex.test(content);
}

// Extract URLs from content
function extractUrls(content: string): string[] {
    const urlRegex = /https?:\/\/[^\s<]+[^<.,:;"')\]\s]/g;
    const matches = content.match(urlRegex);
    return matches ? [...new Set(matches)] : [];
}

interface SuggestedUser {
    id: number;
    name: string;
    email: string;
    bio: string | null;
    avatar: string | null;
    avatar_url: string | null;
    profile_url: string;
    connections_count: number;
    posts_count: number;
    mutual_connections_count: number;
    recently_active: boolean;
}

function ConversationSkeleton() {
    return (
        <div className="space-y-3">
            {[1, 2, 3].map((i) => (
                <div
                    key={i}
                    className="flex items-start rounded-lg border px-3 py-2"
                >
                    <Skeleton className="mt-0.5 mr-3 h-4 w-4 rounded" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-full" />
                    </div>
                </div>
            ))}
        </div>
    );
}

function SuggestionSkeleton() {
    return (
        <div className="space-y-3">
            {[1, 2, 3].map((i) => (
                <div
                    key={i}
                    className="flex items-center justify-between rounded-lg border px-3 py-2"
                >
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <div className="space-y-1">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-32" />
                        </div>
                    </div>
                    <Skeleton className="h-7 w-16 rounded-full" />
                </div>
            ))}
        </div>
    );
}

export function UnilinkRightSidebar() {
    const page = usePage<SharedData>();
    const { auth } = page.props;
    const currentUserId = auth.user.id;

    // State for conversations
    const [conversations, setConversations] = useState<ChatConversation[]>([]);
    const [isLoadingConversations, setIsLoadingConversations] = useState(true);

    // State for suggested connections
    const [suggestions, setSuggestions] = useState<SuggestedUser[]>([]);
    const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(true);
    const [connectingUserId, setConnectingUserId] = useState<number | null>(
        null,
    );

    // Fetch recent conversations
    const loadConversations = useCallback(async () => {
        try {
            setIsLoadingConversations(true);
            const response = await fetch(fetchRecentConversations().url);
            const data = await response.json();
            const conversationsData = Array.isArray(data.conversations)
                ? data.conversations
                : [];
            setConversations(conversationsData);
        } catch (error) {
            console.error('Error fetching recent conversations:', error);
        } finally {
            setIsLoadingConversations(false);
        }
    }, []);

    // Fetch suggested connections
    const loadSuggestions = useCallback(async () => {
        try {
            setIsLoadingSuggestions(true);
            const response = await fetch(fetchSuggestedConnections().url);
            const data = await response.json();
            const suggestionsData = Array.isArray(data.suggestions)
                ? data.suggestions
                : [];
            setSuggestions(suggestionsData);
        } catch (error) {
            console.error('Error fetching suggested connections:', error);
        } finally {
            setIsLoadingSuggestions(false);
        }
    }, []);

    // Initial load
    useEffect(() => {
        loadConversations();
        loadSuggestions();
    }, [loadConversations, loadSuggestions]);

    // Real-time updates for conversations - listen to ConversationUpdated events
    useEcho<ConversationUpdatedEvent>(
        currentUserId ? `chat.user.${currentUserId}` : '',
        '.conversation.updated',
        (event) => {
            if (!currentUserId) return;

            const conversationData =
                event.participant_data[String(currentUserId)];
            if (!conversationData) return;

            setConversations((prev) => {
                const existingIndex = prev.findIndex(
                    (c) => c.id === event.conversation_id,
                );

                if (existingIndex >= 0) {
                    // Update existing and move to top
                    const existing = prev[existingIndex];

                    // Preserve existing latest_message if the incoming one is less complete
                    // (e.g., missing type or attachments for media messages)
                    let latestMessage = conversationData.latest_message;
                    if (existing.latest_message && latestMessage) {
                        // If same message ID, merge to preserve complete data
                        if (existing.latest_message.id === latestMessage.id) {
                            latestMessage = {
                                ...existing.latest_message,
                                ...latestMessage,
                                // Preserve attachments if not present in update
                                attachments:
                                    latestMessage.attachments?.length > 0
                                        ? latestMessage.attachments
                                        : existing.latest_message.attachments,
                                // Preserve type if not present in update
                                type:
                                    latestMessage.type ||
                                    existing.latest_message.type,
                            };
                        }
                    }

                    const merged = {
                        ...conversationData,
                        latest_message: latestMessage,
                        participants:
                            conversationData.participants?.length > 0
                                ? conversationData.participants
                                : existing.participants,
                    };
                    const updated = [...prev];
                    updated.splice(existingIndex, 1);
                    return [merged, ...updated].slice(0, 10);
                } else {
                    // New conversation - add to top
                    return [conversationData, ...prev].slice(0, 10);
                }
            });
        },
        [currentUserId],
    );

    // Listen for new messages
    useEcho<MessageSentEvent>(
        currentUserId ? `chat.user.${currentUserId}` : '',
        '.message.sent',
        (event) => {
            if (!currentUserId) return;

            const { message, conversation_id } = event;
            if (!message || !conversation_id) return;

            setConversations((prev) => {
                const existingIndex = prev.findIndex(
                    (c) => c.id === conversation_id,
                );

                if (existingIndex >= 0) {
                    const existing = prev[existingIndex];
                    const updated: ChatConversation = {
                        ...existing,
                        latest_message: message,
                        last_message_at: message.created_at,
                        unread_count:
                            message.user_id === currentUserId
                                ? existing.unread_count
                                : (existing.unread_count || 0) + 1,
                    };

                    const newList = [...prev];
                    newList.splice(existingIndex, 1);
                    return [updated, ...newList].slice(0, 10);
                }

                // New conversation - refetch
                loadConversations();
                return prev;
            });
        },
        [currentUserId, loadConversations],
    );

    // Listen for conversation deletions
    useEcho<ConversationDeletedEvent>(
        currentUserId ? `chat.user.${currentUserId}` : '',
        '.conversation.deleted',
        (event) => {
            if (!currentUserId) return;
            setConversations((prev) =>
                prev.filter((c) => c.id !== event.conversation_id),
            );
        },
        [currentUserId],
    );

    // Handle connect action
    const handleConnect = async (userId: number) => {
        setConnectingUserId(userId);
        try {
            router.post(
                follow.url(userId),
                {},
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        // Remove the user from suggestions after successful connection
                        setSuggestions((prev) =>
                            prev.filter((u) => u.id !== userId),
                        );
                    },
                    onFinish: () => {
                        setConnectingUserId(null);
                    },
                },
            );
        } catch (error) {
            console.error('Error connecting with user:', error);
            setConnectingUserId(null);
        }
    };

    // Get display info for a conversation
    const getConversationDisplay = (conversation: ChatConversation) => {
        const isGroup = conversation.type === 'group';
        const name = conversation.name || 'Unnamed';

        let preview = '';
        if (conversation.latest_message) {
            const msg = conversation.latest_message;

            // Get sender name
            const getSenderName = () => {
                if (!msg.user) return 'Someone';
                if (msg.user_id === currentUserId) return 'You';
                return msg.user.name?.split(' ')[0] || 'Someone';
            };

            if (msg.type === 'system') {
                preview =
                    personalizeSystemMessage(msg, currentUserId) ||
                    'System message';
            } else if (msg.type === 'image') {
                preview = `${getSenderName()} sent an image`;
            } else if (msg.type === 'file') {
                preview = `${getSenderName()} sent a file`;
            } else if (msg.type === 'audio') {
                preview = `${getSenderName()} sent an audio`;
            } else if (msg.type === 'video') {
                preview = `${getSenderName()} sent a video`;
            } else if (msg.attachments && msg.attachments.length > 0) {
                // Message has attachments - show attachment type
                const attachment = msg.attachments[0];
                const fileType = attachment.file_type || 'file';
                if (msg.content && msg.content.trim() !== '') {
                    // Has both text and attachment - show text
                    preview = msg.content;
                } else {
                    preview = `${getSenderName()} sent ${fileType === 'image' ? 'an image' : fileType === 'audio' ? 'an audio' : fileType === 'video' ? 'a video' : 'a file'}`;
                }
            } else if (msg.content && msg.content.trim() !== '') {
                // Check if it's a GIF message
                if (isGifOnlyMessage(msg.content)) {
                    preview = `${getSenderName()} sent a GIF`;
                } else {
                    // Check if message is only URLs (link-only)
                    const urls = extractUrls(msg.content);
                    const contentWithoutUrls = msg.content.replace(/https?:\/\/[^\s<]+[^<.,:;"')\]\s]/g, '').trim();
                    if (urls.length > 0 && !contentWithoutUrls) {
                        preview = `${getSenderName()} sent ${urls.length === 1 ? 'a link' : 'links'}`;
                    } else {
                        // Text message with content
                        preview = msg.content;
                    }
                }
            } else {
                // Fallback - treat as a message was sent
                preview = `${getSenderName()} sent a message`;
            }
            // Truncate preview
            if (preview.length > 40) {
                preview = preview.slice(0, 40) + '...';
            }
        }

        return { name, preview, isGroup };
    };

    return (
        <aside className="hidden md:flex">
            <div className="sidebar-stable sidebar-constrained fixed top-16 right-0 bottom-0 z-40 hidden w-80 flex-col md:flex">
                <div className="theme-transition flex h-full flex-col">
                    {/* Recent Conversations Section - Dynamic height, max 50% */}
                    <div className="flex max-h-[50%] shrink-0 flex-col px-4 pt-4 pb-2">
                        <div className="flex h-full max-h-full flex-col overflow-hidden rounded-lg">
                            <div className="mr-3 flex shrink-0 items-center justify-between px-0 py-4 pt-2">
                                <h3 className="text-lg font-bold text-darkest">
                                    Recent Conversations
                                </h3>
                                <MessageCircle className="!h-5 !w-5 text-primary" />
                            </div>
                            <div className="scrollbar-hide min-h-0 flex-1 space-y-3 overflow-y-auto pr-2 text-sm">
                                {isLoadingConversations ? (
                                    <ConversationSkeleton />
                                ) : conversations.length === 0 ? (
                                    <div className="py-4 text-center text-second-darkest">
                                        <MessageCircle className="mx-auto mb-2 !h-8 !w-8 opacity-50" />
                                        <p className="text-xs">
                                            No conversations yet
                                        </p>
                                    </div>
                                ) : (
                                    conversations
                                        .slice(0, 10)
                                        .map((conversation) => {
                                            const { name, preview, isGroup } =
                                                getConversationDisplay(
                                                    conversation,
                                                );
                                            return (
                                                <Link
                                                    key={conversation.id}
                                                    href={showConversation.url(
                                                        conversation.uuid,
                                                    )}
                                                    className="relative flex items-start rounded-lg border px-3 py-2 text-darkest transition hover:bg-secondary"
                                                >
                                                    <div className="relative mt-0.5 mr-3">
                                                        {isGroup ? (
                                                            conversation.avatar_url ? (
                                                                <Avatar className="!h-8 !w-8">
                                                                    <AvatarImage
                                                                        src={
                                                                            conversation.avatar_url
                                                                        }
                                                                        alt={
                                                                            name
                                                                        }
                                                                    />
                                                                    <AvatarFallback className="bg-primary/10 text-xs">
                                                                        <Users className="!h-4 !w-4 text-primary" />
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                            ) : (
                                                                <div className="flex !h-8 !w-8 items-center justify-center rounded-full bg-primary/10">
                                                                    <Users className="!h-4 !w-4 text-primary" />
                                                                </div>
                                                            )
                                                        ) : (
                                                            <Avatar className="!h-8 !w-8">
                                                                <AvatarImage
                                                                    src={
                                                                        conversation.avatar_url ||
                                                                        DEFAULT_AVATAR
                                                                    }
                                                                    alt={name}
                                                                />
                                                                <AvatarFallback className="text-xs">
                                                                    <img
                                                                        src={
                                                                            DEFAULT_AVATAR
                                                                        }
                                                                        alt={
                                                                            name
                                                                        }
                                                                        className="h-full w-full object-cover"
                                                                    />
                                                                </AvatarFallback>
                                                            </Avatar>
                                                        )}
                                                        {conversation.unread_count >
                                                            0 && (
                                                            <span className="absolute -top-1 -right-1 flex !h-4 !w-4 items-center justify-center rounded-full bg-primary text-[9px] font-medium text-primary-foreground">
                                                                {conversation.unread_count >
                                                                9
                                                                    ? '9+'
                                                                    : conversation.unread_count}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p
                                                            className={`truncate font-semibold ${conversation.unread_count > 0 ? 'text-foreground' : ''}`}
                                                        >
                                                            {name}
                                                        </p>
                                                        <p
                                                            className={`truncate text-xs ${conversation.unread_count > 0 ? 'font-medium text-foreground' : 'text-second-darkest'}`}
                                                        >
                                                            {preview ||
                                                                'No messages yet'}
                                                        </p>
                                                    </div>
                                                    {conversation.last_message_at && (
                                                        <span className="ml-2 shrink-0 text-[10px] text-muted-foreground">
                                                            {formatDistanceToNow(
                                                                new Date(
                                                                    conversation.last_message_at,
                                                                ),
                                                                {
                                                                    addSuffix: false,
                                                                },
                                                            )}
                                                        </span>
                                                    )}
                                                </Link>
                                            );
                                        })
                                )}
                            </div>
                            <div className="mt-2 flex shrink-0 justify-center border-t">
                                <Link
                                    href="/messages"
                                    className="inline-flex items-center text-xs font-medium text-primary hover:text-darkest"
                                >
                                    Open Chats
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Suggested Connections Section - Takes remaining space, min 50% */}
                    <div className="flex min-h-[50%] flex-1 flex-col px-4 pb-4">
                        <div className="theme-transition flex h-full max-h-full flex-col overflow-hidden rounded-lg">
                            <div className="mr-3 flex shrink-0 items-center justify-between px-0 py-4 pt-2">
                                <h3 className="text-lg font-bold text-darkest">
                                    Suggested Connections
                                </h3>
                                <Users className="!h-5 !w-5 text-primary" />
                            </div>
                            <div className="scrollbar-hide min-h-0 flex-1 space-y-3 overflow-y-auto pr-2">
                                {isLoadingSuggestions ? (
                                    <SuggestionSkeleton />
                                ) : suggestions.length === 0 ? (
                                    <div className="py-4 text-center text-second-darkest">
                                        <Users className="mx-auto mb-2 !h-8 !w-8 opacity-50" />
                                        <p className="text-xs">
                                            No suggestions available
                                        </p>
                                    </div>
                                ) : (
                                    suggestions
                                        .slice(0, 10)
                                        .map((suggestion) => (
                                            <div
                                                key={suggestion.id}
                                                className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm text-darkest transition hover:bg-secondary"
                                            >
                                                <Link
                                                    href={
                                                        suggestion.profile_url
                                                    }
                                                    className="flex min-w-0 flex-1 items-center gap-2"
                                                >
                                                    <Avatar className="!h-8 !w-8 shrink-0">
                                                        <AvatarImage
                                                            src={
                                                                suggestion.avatar_url ||
                                                                DEFAULT_AVATAR
                                                            }
                                                            alt={
                                                                suggestion.name
                                                            }
                                                        />
                                                        <AvatarFallback className="text-xs">
                                                            <img
                                                                src={
                                                                    DEFAULT_AVATAR
                                                                }
                                                                alt={
                                                                    suggestion.name
                                                                }
                                                                className="h-full w-full object-cover"
                                                            />
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-semibold">
                                                            {suggestion.name}
                                                        </p>
                                                        <p className="truncate text-xs text-second-darkest">
                                                            {suggestion.mutual_connections_count >
                                                            0
                                                                ? `${suggestion.mutual_connections_count} mutual connection${suggestion.mutual_connections_count > 1 ? 's' : ''}`
                                                                : suggestion.bio ||
                                                                  `${suggestion.connections_count} connections`}
                                                        </p>
                                                    </div>
                                                </Link>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="ml-2 shrink-0 rounded-full border-primary-lightest px-3 py-1 text-xs font-semibold text-primary hover:border-primary"
                                                    onClick={() =>
                                                        handleConnect(
                                                            suggestion.id,
                                                        )
                                                    }
                                                    disabled={
                                                        connectingUserId ===
                                                        suggestion.id
                                                    }
                                                >
                                                    {connectingUserId ===
                                                    suggestion.id ? (
                                                        <Loader2 className="!h-3 !w-3 animate-spin" />
                                                    ) : (
                                                        'Connect'
                                                    )}
                                                </Button>
                                            </div>
                                        ))
                                )}
                            </div>
                            <div className="mt-2 flex shrink-0 justify-center border-t">
                                <Link
                                    href={`${following.url()}?tab=discover`}
                                    className="inline-flex items-center text-xs font-medium text-primary hover:text-darkest"
                                >
                                    Explore More Users
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </aside>
    );
}
