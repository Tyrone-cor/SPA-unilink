import { Link, router, usePage } from '@inertiajs/react';
import { useEcho } from '@laravel/echo-react';
import { formatDistanceToNow } from 'date-fns';
import { MessageCircle, Users, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { personalizeSystemMessage } from '@/lib/system-message-utils';
import { getXsrfToken } from '@/lib/utils';
import { recentConversations as fetchRecentConversations, suggestedConnections as fetchSuggestedConnections } from '@/actions/App/Http/Controllers/SidebarController';
import { showPage as showConversation } from '@/actions/App/Http/Controllers/ChatController';
import { follow } from '@/actions/App/Http/Controllers/ConnectionController';
import { following } from '@/actions/App/Http/Controllers/ConnectionManagementController';
import { type ChatConversation, type ConversationUpdatedEvent, type MessageSentEvent, type ConversationDeletedEvent } from '@/types/chat';
import { type SharedData } from '@/types';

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
                <div key={i} className="flex items-start rounded-lg border px-3 py-2">
                    <Skeleton className="mr-3 mt-0.5 h-4 w-4 rounded" />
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
                <div key={i} className="flex items-center justify-between rounded-lg border px-3 py-2">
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

function getInitials(name: string): string {
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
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
    const [connectingUserId, setConnectingUserId] = useState<number | null>(null);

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
            
            const conversationData = event.participant_data[String(currentUserId)];
            if (!conversationData) return;
            
            setConversations(prev => {
                const existingIndex = prev.findIndex(c => c.id === event.conversation_id);
                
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
                                attachments: latestMessage.attachments?.length > 0 
                                    ? latestMessage.attachments 
                                    : existing.latest_message.attachments,
                                // Preserve type if not present in update
                                type: latestMessage.type || existing.latest_message.type,
                            };
                        }
                    }
                    
                    const merged = {
                        ...conversationData,
                        latest_message: latestMessage,
                        participants: conversationData.participants?.length > 0 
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
        [currentUserId]
    );

    // Listen for new messages
    useEcho<MessageSentEvent>(
        currentUserId ? `chat.user.${currentUserId}` : '',
        '.message.sent',
        (event) => {
            if (!currentUserId) return;
            
            const { message, conversation_id } = event;
            if (!message || !conversation_id) return;
            
            setConversations(prev => {
                const existingIndex = prev.findIndex(c => c.id === conversation_id);
                
                if (existingIndex >= 0) {
                    const existing = prev[existingIndex];
                    const updated: ChatConversation = {
                        ...existing,
                        latest_message: message,
                        last_message_at: message.created_at,
                        unread_count: message.user_id === currentUserId 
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
        [currentUserId, loadConversations]
    );

    // Listen for conversation deletions
    useEcho<ConversationDeletedEvent>(
        currentUserId ? `chat.user.${currentUserId}` : '',
        '.conversation.deleted',
        (event) => {
            if (!currentUserId) return;
            setConversations(prev => prev.filter(c => c.id !== event.conversation_id));
        },
        [currentUserId]
    );

    // Handle connect action
    const handleConnect = async (userId: number) => {
        setConnectingUserId(userId);
        try {
            router.post(follow.url(userId), {}, {
                preserveScroll: true,
                onSuccess: () => {
                    // Remove the user from suggestions after successful connection
                    setSuggestions(prev => prev.filter(u => u.id !== userId));
                },
                onFinish: () => {
                    setConnectingUserId(null);
                },
            });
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
                preview = personalizeSystemMessage(msg, currentUserId) || 'System message';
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
                // Text message with content
                preview = msg.content;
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
            <div className="sidebar-stable sidebar-constrained fixed right-0 top-16 bottom-0 z-40 hidden w-80 flex-col md:flex">
                <div className="flex h-full flex-col theme-transition">
                    {/* Recent Conversations Section - Dynamic height, max 50% */}
                    <div className="flex max-h-[50%] shrink-0 flex-col px-4 pt-4 pb-2">
                        <div className="flex h-full max-h-full flex-col overflow-hidden rounded-lg">
                            <div className="flex shrink-0 items-center justify-between mr-3 px-0 pt-2 py-4">
                                <h3 className="text-lg font-bold text-darkest">
                                    Recent Conversations
                                </h3>
                                <MessageCircle className="!h-5 !w-5 text-primary" />
                            </div>
                            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-2 text-sm scrollbar-hide">
                                {isLoadingConversations ? (
                                    <ConversationSkeleton />
                                ) : conversations.length === 0 ? (
                                    <div className="text-center py-4 text-second-darkest">
                                        <MessageCircle className="!h-8 !w-8 mx-auto mb-2 opacity-50" />
                                        <p className="text-xs">No conversations yet</p>
                                    </div>
                                ) : (
                                    conversations.slice(0, 10).map((conversation) => {
                                        const { name, preview, isGroup } = getConversationDisplay(conversation);
                                        return (
                                            <Link
                                                key={conversation.id}
                                                href={showConversation.url(conversation.uuid)}
                                                className="flex items-start rounded-lg border px-3 py-2 text-darkest transition hover:bg-secondary relative"
                                            >
                                                <div className="relative mr-3 mt-0.5">
                                                    {isGroup ? (
                                                        conversation.avatar_url ? (
                                                            <Avatar className="!h-8 !w-8">
                                                                <AvatarImage src={conversation.avatar_url} alt={name} />
                                                                <AvatarFallback className="text-xs bg-primary/10">
                                                                    <Users className="!h-4 !w-4 text-primary" />
                                                                </AvatarFallback>
                                                            </Avatar>
                                                        ) : (
                                                            <div className="flex !h-8 !w-8 items-center justify-center rounded-full bg-primary/10">
                                                                <Users className="!h-4 !w-4 text-primary" />
                                                            </div>
                                                        )
                                                    ) : conversation.avatar_url ? (
                                                        <Avatar className="!h-8 !w-8">
                                                            <AvatarImage src={conversation.avatar_url} alt={name} />
                                                            <AvatarFallback className="text-xs">
                                                                {getInitials(name)}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    ) : (
                                                        <Avatar className="!h-8 !w-8">
                                                            <AvatarFallback className="text-xs">
                                                                {getInitials(name)}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                    )}
                                                    {conversation.unread_count > 0 && (
                                                        <span className="absolute -right-1 -top-1 flex !h-4 !w-4 items-center justify-center rounded-full bg-primary text-[9px] font-medium text-primary-foreground">
                                                            {conversation.unread_count > 9 ? '9+' : conversation.unread_count}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`font-semibold truncate ${conversation.unread_count > 0 ? 'text-foreground' : ''}`}>
                                                        {name}
                                                    </p>
                                                    <p className={`text-xs truncate ${conversation.unread_count > 0 ? 'text-foreground font-medium' : 'text-second-darkest'}`}>
                                                        {preview || 'No messages yet'}
                                                    </p>
                                                </div>
                                                {conversation.last_message_at && (
                                                    <span className="text-[10px] text-muted-foreground ml-2 shrink-0">
                                                        {formatDistanceToNow(new Date(conversation.last_message_at), { addSuffix: false })}
                                                    </span>
                                                )}
                                            </Link>
                                        );
                                    })
                                )}
                            </div>
                            <div className="flex shrink-0 border-t justify-center mt-2">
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
                        <div className="flex h-full max-h-full flex-col overflow-hidden rounded-lg theme-transition">
                            <div className="flex shrink-0 items-center justify-between mr-3 pt-2 px-0 py-4">
                                <h3 className="text-lg font-bold text-darkest">
                                    Suggested Connections
                                </h3>
                                <Users className="!h-5 !w-5 text-primary" />
                            </div>
                            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-2 scrollbar-hide">
                                {isLoadingSuggestions ? (
                                    <SuggestionSkeleton />
                                ) : suggestions.length === 0 ? (
                                    <div className="text-center py-4 text-second-darkest">
                                        <Users className="!h-8 !w-8 mx-auto mb-2 opacity-50" />
                                        <p className="text-xs">No suggestions available</p>
                                    </div>
                                ) : (
                                    suggestions.slice(0, 10).map((suggestion) => (
                                        <div
                                            key={suggestion.id}
                                            className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm text-darkest transition hover:bg-secondary"
                                        >
                                            <Link
                                                href={suggestion.profile_url}
                                                className="flex items-center gap-2 min-w-0 flex-1"
                                            >
                                                <Avatar className="!h-8 !w-8 shrink-0">
                                                    {suggestion.avatar_url && (
                                                        <AvatarImage src={suggestion.avatar_url} alt={suggestion.name} />
                                                    )}
                                                    <AvatarFallback className="text-xs">
                                                        {getInitials(suggestion.name)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0">
                                                    <p className="font-semibold truncate">{suggestion.name}</p>
                                                    <p className="text-xs text-second-darkest truncate">
                                                        {suggestion.mutual_connections_count > 0 
                                                            ? `${suggestion.mutual_connections_count} mutual connection${suggestion.mutual_connections_count > 1 ? 's' : ''}`
                                                            : suggestion.bio || `${suggestion.connections_count} connections`
                                                        }
                                                    </p>
                                                </div>
                                            </Link>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="rounded-full border-primary-lightest px-3 py-1 text-xs font-semibold text-primary hover:border-primary ml-2 shrink-0"
                                                onClick={() => handleConnect(suggestion.id)}
                                                disabled={connectingUserId === suggestion.id}
                                            >
                                                {connectingUserId === suggestion.id ? (
                                                    <Loader2 className="!h-3 !w-3 animate-spin" />
                                                ) : (
                                                    'Connect'
                                                )}
                                            </Button>
                                        </div>
                                    ))
                                )}
                            </div>
                            <div className="flex shrink-0 border-t justify-center mt-2">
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