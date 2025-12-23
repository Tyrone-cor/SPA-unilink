import {
    createGroup,
    deleteMessage,
    show as getConversation,
    conversations as getConversations,
    messages as getMessages,
    leaveGroup as leaveGroupAction,
    markAsRead,
    messagesUntil as messagesUntilAction,
    searchMessages as searchMessagesAction,
    searchUsers,
    sendMessage,
    startPrivateConversation,
    toggleMute as toggleMuteAction,
    typing,
    updateMessage,
} from '@/actions/App/Http/Controllers/ChatController';
import { getSocketId } from '@/lib/echo';
import { getXsrfToken } from '@/lib/utils';
import {
    type ChatConversation,
    type ChatMessage,
    type ConversationDeletedEvent,
    type ConversationUpdatedEvent,
    type MessageDeletedEvent,
    type MessageSentEvent,
    type MessageUpdatedEvent,
    type ParticipantsUpdatedEvent,
    type TypingUser,
    type UserTypingEvent,
} from '@/types/chat';
import { useEcho } from '@laravel/echo-react';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Helper to get common headers including socket ID for toOthers() functionality
 * Uses X-XSRF-TOKEN from cookie (not meta tag) to handle Inertia SPA navigation properly
 */
function getRequestHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
        'X-XSRF-TOKEN': getXsrfToken(),
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    const socketId = getSocketId();
    if (socketId) {
        headers['X-Socket-ID'] = socketId;
    }

    return headers;
}

// Custom hook for managing conversations list with real-time updates
export function useConversations(
    userId?: number,
    activeConversationId?: number | null,
) {
    const [conversations, setConversations] = useState<ChatConversation[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchConversations = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await fetch(getConversations().url);
            const data = await response.json();
            // Handle both direct array and wrapped response formats
            const conversationsData = Array.isArray(data)
                ? data
                : Array.isArray(data?.conversations)
                  ? data.conversations
                  : Array.isArray(data?.data)
                    ? data.data
                    : [];
            setConversations(conversationsData);
            setError(null);
        } catch (err) {
            setError('Failed to load conversations');
            console.error('Error fetching conversations:', err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const startPrivateChat = useCallback(async (userId: number) => {
        try {
            const response = await fetch(startPrivateConversation().url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...getRequestHeaders(),
                },
                body: JSON.stringify({ user_id: userId }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to start conversation');
            }

            if (data.is_new) {
                setConversations((prev) => [data.conversation, ...prev]);
            }

            return data.conversation;
        } catch (err) {
            console.error('Error starting private conversation:', err);
            throw err;
        }
    }, []);

    const createGroupChat = useCallback(
        async (
            name: string,
            members: number[],
            description?: string,
            avatar?: File,
        ) => {
            try {
                const formData = new FormData();
                formData.append('name', name);
                if (description) formData.append('description', description);
                if (avatar) formData.append('avatar', avatar);
                members.forEach((id) =>
                    formData.append('members[]', String(id)),
                );

                const response = await fetch(createGroup().url, {
                    method: 'POST',
                    headers: getRequestHeaders(),
                    body: formData,
                });
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || 'Failed to create group');
                }

                setConversations((prev) => [data.conversation, ...prev]);
                return data.conversation;
            } catch (err) {
                console.error('Error creating group:', err);
                throw err;
            }
        },
        [],
    );

    const updateConversation = useCallback(
        (updatedConversation: ChatConversation) => {
            setConversations((prev) =>
                prev.map((c) =>
                    c.id === updatedConversation.id ? updatedConversation : c,
                ),
            );
        },
        [],
    );

    // Update conversation with a new message (for sender-side optimistic updates)
    const updateConversationWithMessage = useCallback(
        (conversationId: number, message: ChatMessage) => {
            setConversations((prev) => {
                const existingIndex = prev.findIndex(
                    (c) => c.id === conversationId,
                );
                if (existingIndex < 0) return prev;

                const conversation = prev[existingIndex];
                const updated: ChatConversation = {
                    ...conversation,
                    latest_message: message,
                    last_message_at: message.created_at,
                    unread_count: 0, // Sender's own messages don't count as unread
                };

                // Move to top of list
                const newList = [...prev];
                newList.splice(existingIndex, 1);
                return [updated, ...newList];
            });
        },
        [],
    );

    const removeConversation = useCallback((conversationId: number) => {
        setConversations((prev) => prev.filter((c) => c.id !== conversationId));
    }, []);

    // Clear unread count for a conversation (when it's opened/viewed)
    const clearUnreadCount = useCallback((conversationId: number) => {
        setConversations((prev) =>
            prev.map((c) =>
                c.id === conversationId ? { ...c, unread_count: 0 } : c,
            ),
        );
    }, []);

    useEffect(() => {
        fetchConversations();
    }, [fetchConversations]);

    // Listen for conversation updates on user's personal channel (leading . required because event uses broadcastAs)
    useEcho<ConversationUpdatedEvent>(
        userId ? `chat.user.${userId}` : '',
        '.conversation.updated',
        (event) => {
            if (!userId) return;

            // Extract conversation data specific to this user
            const conversationData = event.participant_data[String(userId)];
            if (!conversationData) return;

            // If this is the active conversation, reset unread count to 0
            const isActiveConversation =
                activeConversationId === event.conversation_id;

            // Update or add conversation
            setConversations((prev) => {
                // Check if conversation already exists
                const existingIndex = prev.findIndex(
                    (c) => c.id === event.conversation_id,
                );

                if (existingIndex >= 0) {
                    // Merge with existing data to preserve participants list
                    // (ConversationUpdated sends empty participants for lightweight sidebar updates)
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

                    const mergedConversation = {
                        ...conversationData,
                        latest_message: latestMessage,
                        // Preserve existing participants if update has empty array
                        participants:
                            conversationData.participants?.length > 0
                                ? conversationData.participants
                                : existing.participants,
                        unread_count: isActiveConversation
                            ? 0
                            : conversationData.unread_count,
                    };

                    // Update existing conversation and move to top
                    const updated = [...prev];
                    updated.splice(existingIndex, 1);
                    return [mergedConversation, ...updated];
                } else {
                    // Add new conversation at the top
                    const newConversation = isActiveConversation
                        ? { ...conversationData, unread_count: 0 }
                        : conversationData;
                    return [newConversation, ...prev];
                }
            });
        },
        [userId, activeConversationId], // Re-subscribe when user or active conversation changes
    );

    // Listen for conversation deletions on user's personal channel
    useEcho<ConversationDeletedEvent>(
        userId ? `chat.user.${userId}` : '',
        '.conversation.deleted',
        (event) => {
            if (!userId) return;
            removeConversation(event.conversation_id);
        },
        [userId], // Re-subscribe when user changes
    );

    // Listen for new messages on user's personal channel (for sidebar updates)
    // This handles messages from OTHER users - the sender updates optimistically
    useEcho<MessageSentEvent>(
        userId ? `chat.user.${userId}` : '',
        '.message.sent',
        (event) => {
            if (!userId) return;

            const { message, conversation_id } = event;
            if (!message || !conversation_id) return;

            // Don't process our own messages (we already update optimistically)
            if (message.user_id === userId) return;

            // Update the sidebar with the new message
            setConversations((prev) => {
                const existingIndex = prev.findIndex(
                    (c) => c.id === conversation_id,
                );

                if (existingIndex >= 0) {
                    const existing = prev[existingIndex];
                    const isActiveConversation =
                        activeConversationId === conversation_id;

                    const updated: ChatConversation = {
                        ...existing,
                        latest_message: message,
                        last_message_at: message.created_at,
                        // Increment unread count only if not the active conversation
                        unread_count: isActiveConversation
                            ? 0
                            : (existing.unread_count || 0) + 1,
                    };

                    // Move to top of list
                    const newList = [...prev];
                    newList.splice(existingIndex, 1);
                    return [updated, ...newList];
                }

                // Conversation not in list - this might be a new conversation
                // Fetch fresh conversations list
                fetchConversations();
                return prev;
            });
        },
        [userId, activeConversationId, fetchConversations], // Re-subscribe when user or active conversation changes
    );

    return {
        conversations,
        isLoading,
        error,
        fetchConversations,
        startPrivateChat,
        createGroupChat,
        updateConversation,
        updateConversationWithMessage,
        removeConversation,
        clearUnreadCount,
    };
}

interface UseChatOptions {
    onMessageSent?: (conversationId: number, message: ChatMessage) => void;
    currentUser?: { id: number; name: string; avatar?: string; email: string };
}

// Custom hook for managing a single conversation with messages
export function useChat(
    conversationUuid: string | null,
    conversationId: number | null,
    userId?: number,
    options?: UseChatOptions,
) {
    const [conversation, setConversation] = useState<ChatConversation | null>(
        null,
    );
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
    const typingTimeoutRef = useRef<Map<number, NodeJS.Timeout>>(new Map());
    const optimisticIdCounter = useRef(-1); // Negative IDs for optimistic messages

    // Fetch conversation details
    const fetchConversation = useCallback(async () => {
        if (!conversationUuid) return;

        try {
            setIsLoading(true);
            const response = await fetch(getConversation(conversationUuid).url);
            const data = await response.json();
            setConversation(data.conversation);
        } catch (err) {
            console.error('Error fetching conversation:', err);
        } finally {
            setIsLoading(false);
        }
    }, [conversationUuid]);

    // Fetch messages with pagination
    const fetchMessages = useCallback(
        async (cursor?: string) => {
            if (!conversationUuid) return;

            try {
                setIsLoading(true);
                const url = new URL(
                    getMessages(conversationUuid).url,
                    window.location.origin,
                );
                if (cursor) url.searchParams.set('cursor', cursor);

                const response = await fetch(url.toString());
                const data = await response.json();

                setMessages((prev) =>
                    cursor ? [...prev, ...data.messages] : data.messages,
                );
                setHasMore(data.has_more);
                setNextCursor(data.next_cursor);
            } catch (err) {
                console.error('Error fetching messages:', err);
            } finally {
                setIsLoading(false);
            }
        },
        [conversationUuid],
    );

    // Load more messages (infinite scroll)
    const loadMore = useCallback(() => {
        if (nextCursor && !isLoading) {
            fetchMessages(nextCursor);
        }
    }, [nextCursor, isLoading, fetchMessages]);

    // Send a message with optimistic updates
    const send = useCallback(
        async (content: string, attachments?: File[], replyToId?: number) => {
            if (!conversationUuid || !conversationId) return;

            const currentUser = options?.currentUser;

            // Create optimistic message for immediate display (all message types)
            let optimisticMessage: ChatMessage | null = null;
            let optimisticId: number | null = null;
            const hasContent =
                content || (attachments && attachments.length > 0);

            if (currentUser && hasContent) {
                optimisticId = optimisticIdCounter.current--;

                // Create optimistic attachments for preview
                const optimisticAttachments =
                    attachments?.map((file, index) => {
                        // Detect file type from MIME type, with special handling for audio recordings
                        // MediaRecorder may create files with video/webm MIME type even for audio-only
                        // Also check filename as a fallback since the MIME type might not be preserved
                        let fileType: 'image' | 'video' | 'audio' | 'document';

                        // Check if it's a voice recording by filename (most reliable)
                        const isVoiceRecording =
                            file.name.startsWith('audio_') &&
                            file.name.endsWith('.webm');

                        if (file.type.startsWith('image/')) {
                            fileType = 'image';
                        } else if (
                            file.type.startsWith('audio/') ||
                            isVoiceRecording
                        ) {
                            // Audio MIME type OR filename indicates voice recording
                            fileType = 'audio';
                        } else if (file.type.startsWith('video/')) {
                            fileType = 'video';
                        } else {
                            fileType = 'document';
                        }
                        const blobUrl = URL.createObjectURL(file);
                        return {
                            id: -(index + 1), // Negative ID for optimistic attachments
                            message_id: optimisticId!,
                            filename: file.name,
                            original_filename: file.name,
                            file_path: blobUrl, // Use blob URL as temporary path
                            file_size: file.size,
                            mime_type: file.type,
                            file_type: fileType as
                                | 'image'
                                | 'video'
                                | 'audio'
                                | 'document',
                            thumbnail_path:
                                fileType === 'image' ? blobUrl : null,
                            dimensions: null,
                            duration: null,
                            url: blobUrl,
                            thumbnail_url:
                                fileType === 'image' ? blobUrl : null,
                            created_at: new Date().toISOString(),
                        };
                    }) || [];

                // Determine message type based on attachments
                let messageType:
                    | 'text'
                    | 'image'
                    | 'file'
                    | 'audio'
                    | 'video'
                    | 'system' = 'text';
                if (attachments && attachments.length > 0) {
                    const firstFile = attachments[0];
                    // Check if it's a voice recording by filename (most reliable)
                    const isVoiceRecording =
                        firstFile.name.startsWith('audio_') &&
                        firstFile.name.endsWith('.webm');

                    if (firstFile.type.startsWith('image/')) {
                        messageType = 'image';
                    } else if (
                        firstFile.type.startsWith('audio/') ||
                        isVoiceRecording
                    ) {
                        // Audio MIME type OR filename indicates voice recording
                        messageType = 'audio';
                    } else if (firstFile.type.startsWith('video/')) {
                        messageType = 'video';
                    } else {
                        messageType = 'file';
                    }
                }

                optimisticMessage = {
                    id: optimisticId,
                    conversation_id: conversationId,
                    user_id: currentUser.id,
                    user: {
                        id: currentUser.id,
                        name: currentUser.name,
                        email: currentUser.email,
                        avatar: currentUser.avatar,
                        email_verified_at: null,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                    },
                    content: content || null,
                    type: messageType,
                    reply_to_id: replyToId || null,
                    reply_to: null,
                    attachments: optimisticAttachments,
                    metadata: null,
                    is_edited: false,
                    edited_at: null,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                    deleted_at: null,
                    _status: 'sending',
                };

                // Immediately add the optimistic message
                setMessages((prev) => [optimisticMessage!, ...prev]);

                // Update sidebar optimistically
                if (options?.onMessageSent && optimisticMessage) {
                    options.onMessageSent(conversationId, optimisticMessage);
                }
            }

            try {
                // Show sending state in UI
                if (attachments && attachments.length > 0) {
                    setIsSending(true);
                }

                const formData = new FormData();
                if (content) formData.append('content', content);
                if (replyToId)
                    formData.append('reply_to_id', String(replyToId));
                if (attachments) {
                    attachments.forEach((file) =>
                        formData.append('attachments[]', file),
                    );
                }

                // Include X-Socket-ID header so toOthers() works correctly
                const response = await fetch(
                    sendMessage(conversationUuid).url,
                    {
                        method: 'POST',
                        headers: getRequestHeaders(),
                        body: formData,
                    },
                );

                const data = await response.json();

                if (!response.ok) {
                    // Mark optimistic message as failed instead of removing
                    if (optimisticId !== null) {
                        setMessages((prev) =>
                            prev.map((m) =>
                                m.id === optimisticId
                                    ? { ...m, _status: 'failed' as const }
                                    : m,
                            ),
                        );
                    }
                    throw new Error(data.error || 'Failed to send message');
                }

                // Replace optimistic message with real message (with 'sent' status briefly)
                if (optimisticId !== null) {
                    // Revoke blob URLs from optimistic attachments to free memory
                    if (optimisticMessage?.attachments) {
                        optimisticMessage.attachments.forEach((att) => {
                            if (att.url.startsWith('blob:')) {
                                URL.revokeObjectURL(att.url);
                            }
                            if (att.thumbnail_url?.startsWith('blob:')) {
                                URL.revokeObjectURL(att.thumbnail_url);
                            }
                        });
                    }

                    // First update to 'sent' status
                    setMessages((prev) =>
                        prev.map((m) =>
                            m.id === optimisticId
                                ? { ...data.message, _status: 'sent' as const }
                                : m,
                        ),
                    );

                    // After a short delay, remove the status indicator
                    setTimeout(() => {
                        setMessages((prev) =>
                            prev.map((m) =>
                                m.id === data.message.id
                                    ? { ...m, _status: undefined }
                                    : m,
                            ),
                        );
                    }, 2000);
                    // Update sidebar with real message
                    if (options?.onMessageSent) {
                        options.onMessageSent(conversationId, data.message);
                    }
                }

                return data.message;
            } catch (err) {
                console.error('Error sending message:', err);
                throw err;
            } finally {
                setIsSending(false);
            }
        },
        [conversationUuid, conversationId, options],
    );

    // Edit a message
    const edit = useCallback(async (messageId: number, newContent: string) => {
        try {
            const response = await fetch(updateMessage(messageId).url, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...getRequestHeaders(),
                },
                body: JSON.stringify({ content: newContent }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to edit message');
            }

            // Update the message in state optimistically
            setMessages((prev) =>
                prev.map((m) => (m.id === messageId ? data.message : m)),
            );

            return data.message;
        } catch (err) {
            console.error('Error editing message:', err);
            throw err;
        }
    }, []);

    // Delete a message (soft delete - keeps placeholder visible)
    const remove = useCallback(async (messageId: number) => {
        try {
            const response = await fetch(deleteMessage(messageId).url, {
                method: 'DELETE',
                headers: getRequestHeaders(),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to delete message');
            }

            // Update the message with deleted_at timestamp instead of removing
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === messageId
                        ? { ...m, deleted_at: new Date().toISOString() }
                        : m,
                ),
            );
        } catch (err) {
            console.error('Error deleting message:', err);
            throw err;
        }
    }, []);

    // Send typing indicator
    const sendTyping = useCallback(
        async (isTyping: boolean) => {
            if (!conversationUuid) return;

            try {
                await fetch(typing(conversationUuid).url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...getRequestHeaders(),
                    },
                    body: JSON.stringify({ is_typing: isTyping }),
                });
            } catch (err) {
                console.error('Error sending typing indicator:', err);
            }
        },
        [conversationUuid],
    );

    // Mark conversation as read
    const markRead = useCallback(async () => {
        if (!conversationUuid) return;

        try {
            await fetch(markAsRead(conversationUuid).url, {
                method: 'POST',
                credentials: 'include',
                headers: getRequestHeaders(),
            });
        } catch (err) {
            console.error('Error marking as read:', err);
        }
    }, [conversationUuid]);

    // Leave a group conversation
    const leaveGroup = useCallback(async () => {
        if (!conversationUuid) return;

        try {
            const response = await fetch(
                leaveGroupAction(conversationUuid).url,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        ...getRequestHeaders(),
                    },
                },
            );

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to leave group');
            }

            return true;
        } catch (err) {
            console.error('Error leaving group:', err);
            throw err;
        }
    }, [conversationUuid]);

    // Toggle mute for conversation
    const toggleMute = useCallback(
        async (muted: boolean, duration?: number) => {
            if (!conversationUuid) return;

            try {
                const response = await fetch(
                    toggleMuteAction(conversationUuid).url,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            ...getRequestHeaders(),
                        },
                        body: JSON.stringify({ muted, duration }),
                    },
                );

                if (!response.ok) {
                    const data = await response.json();
                    throw new Error(data.error || 'Failed to toggle mute');
                }

                const data = await response.json();
                setConversation(data.conversation);
                return data.is_muted;
            } catch (err) {
                console.error('Error toggling mute:', err);
                throw err;
            }
        },
        [conversationUuid],
    );

    // Search messages in conversation
    const searchInConversation = useCallback(
        async (query: string): Promise<ChatMessage[]> => {
            if (!conversationUuid || query.length < 1) return [];

            try {
                const url = new URL(
                    searchMessagesAction(conversationUuid).url,
                    window.location.origin,
                );
                url.searchParams.set('q', query);

                const response = await fetch(url.toString(), {
                    headers: getRequestHeaders(),
                });

                if (!response.ok) {
                    const data = await response.json();
                    throw new Error(data.error || 'Failed to search messages');
                }

                const data = await response.json();
                return data.messages;
            } catch (err) {
                console.error('Error searching messages:', err);
                return [];
            }
        },
        [conversationUuid],
    );

    // Load messages until a specific message ID is included (for navigating to search results)
    const loadMessagesUntil = useCallback(
        async (
            messageId: number,
        ): Promise<{ success: boolean; hasMore: boolean }> => {
            if (!conversationUuid) return { success: false, hasMore: false };

            try {
                const url = new URL(
                    messagesUntilAction(conversationUuid).url,
                    window.location.origin,
                );
                url.searchParams.set('message_id', messageId.toString());

                const response = await fetch(url.toString(), {
                    headers: getRequestHeaders(),
                });

                if (!response.ok) {
                    const data = await response.json();
                    throw new Error(data.error || 'Failed to load messages');
                }

                const data = await response.json();

                // Replace messages with the loaded ones (which include all messages from newest to target)
                setMessages(data.messages);
                setHasMore(data.has_more);
                setNextCursor(null); // Reset cursor since we loaded a custom range

                return { success: true, hasMore: data.has_more };
            } catch (err) {
                console.error('Error loading messages until target:', err);
                return { success: false, hasMore: false };
            }
        },
        [conversationUuid],
    );

    // Set up WebSocket listeners using useEcho hooks
    // Listen for new messages (leading . required because event uses broadcastAs)
    const channelName = conversationId
        ? `chat.conversation.${conversationId}`
        : '';

    // IMPORTANT: Pass [conversationId] as dependencies so the subscription re-creates when conversation changes
    useEcho<MessageSentEvent>(
        channelName,
        '.message.sent',
        (event) => {
            if (!conversationId) return;
            setMessages((prev) => {
                // Avoid duplicates
                if (prev.some((m) => m.id === event.message.id)) return prev;
                return [event.message, ...prev];
            });
        },
        [conversationId], // Re-subscribe when conversation changes
    );

    // Listen for message updates
    useEcho<MessageUpdatedEvent>(
        channelName,
        '.message.updated',
        (event) => {
            if (!conversationId) return;
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === event.message.id ? event.message : m,
                ),
            );
        },
        [conversationId], // Re-subscribe when conversation changes
    );

    // Listen for message deletions
    useEcho<MessageDeletedEvent>(
        channelName,
        '.message.deleted',
        (event) => {
            if (!conversationId) return;
            setMessages((prev) =>
                prev.filter((m) => m.id !== event.message_id),
            );
        },
        [conversationId], // Re-subscribe when conversation changes
    );

    // Listen for typing indicators
    useEcho<UserTypingEvent>(
        channelName,
        '.user.typing',
        (event) => {
            if (!conversationId) return;
            const { user, is_typing } = event;

            // Clear existing timeout for this user
            const existingTimeout = typingTimeoutRef.current.get(user.id);
            if (existingTimeout) {
                clearTimeout(existingTimeout);
            }

            if (is_typing) {
                setTypingUsers((prev) => {
                    if (prev.some((u) => u.id === user.id)) return prev;
                    return [...prev, { ...user, isTyping: true }];
                });

                // Auto-remove after 3 seconds
                const timeout = setTimeout(() => {
                    setTypingUsers((prev) =>
                        prev.filter((u) => u.id !== user.id),
                    );
                    typingTimeoutRef.current.delete(user.id);
                }, 3000);

                typingTimeoutRef.current.set(user.id, timeout);
            } else {
                setTypingUsers((prev) => prev.filter((u) => u.id !== user.id));
            }
        },
        [conversationId], // Re-subscribe when conversation changes
    );

    // Listen for participants updates (on conversation channel) - handles member add/remove/role changes
    useEcho<ParticipantsUpdatedEvent>(
        channelName,
        '.participants.updated',
        (event) => {
            if (!conversationId || event.conversation_id !== conversationId)
                return;

            // Update the conversation's participants list in real-time
            // Also recalculate current_user_role from the updated participants
            setConversation((prev) => {
                if (!prev) return prev;

                // Find current user's role from updated participants
                const currentUserParticipant = userId
                    ? event.participants.find((p) => p.user_id === userId)
                    : null;
                const newRole = currentUserParticipant?.role ?? null;

                return {
                    ...prev,
                    participants: event.participants,
                    participants_count: event.participants_count,
                    current_user_role: newRole,
                };
            });
        },
        [conversationId, userId], // Re-subscribe when conversation or user changes
    );

    // Listen for conversation updates (on user channel) - also handles incoming messages
    useEcho<ConversationUpdatedEvent>(
        userId ? `chat.user.${userId}` : '',
        '.conversation.updated',
        (event) => {
            // Only process if this is the currently active conversation
            if (
                !conversationId ||
                !userId ||
                event.conversation_id !== conversationId
            )
                return;

            const conversationData = event.participant_data[String(userId)];
            if (!conversationData) return;

            // Merge with existing conversation to preserve participants list
            // (ConversationUpdated sends empty participants for lightweight sidebar updates)
            setConversation((prev) => {
                if (!prev) return conversationData;
                return {
                    ...conversationData,
                    // Preserve existing participants if update has empty array
                    participants:
                        conversationData.participants?.length > 0
                            ? conversationData.participants
                            : prev.participants,
                };
            });

            // If this is a new message event and we have the latest message, add it to messages
            if (
                event.action === 'new_message' &&
                conversationData.latest_message
            ) {
                setMessages((prev) => {
                    // Avoid duplicates
                    if (
                        prev.some(
                            (m) => m.id === conversationData.latest_message!.id,
                        )
                    )
                        return prev;
                    return [conversationData.latest_message!, ...prev];
                });
            }
        },
        [userId, conversationId], // Re-subscribe when user or conversation changes
    );

    // Cleanup typing timeouts on unmount
    useEffect(() => {
        return () => {
            typingTimeoutRef.current.forEach((timeout) =>
                clearTimeout(timeout),
            );
            typingTimeoutRef.current.clear();
        };
    }, []);

    // Initial fetch
    useEffect(() => {
        if (conversationUuid && conversationId) {
            fetchConversation();
            fetchMessages();
            markRead();
        } else {
            setConversation(null);
            setMessages([]);
        }
    }, [
        conversationUuid,
        conversationId,
        fetchConversation,
        fetchMessages,
        markRead,
    ]);

    // Add a message to the list (for system messages returned from API)
    const addMessage = useCallback((message: ChatMessage) => {
        setMessages((prev) => {
            // Avoid duplicates
            if (prev.some((m) => m.id === message.id)) return prev;
            return [message, ...prev];
        });
    }, []);

    return {
        conversation,
        messages,
        isLoading,
        isSending,
        hasMore,
        typingUsers,
        send,
        edit,
        remove,
        loadMore,
        loadMessagesUntil,
        sendTyping,
        markRead,
        leaveGroup,
        toggleMute,
        searchInConversation,
        refresh: fetchConversation,
        addMessage,
    };
}

// Custom hook for searching users
export function useUserSearch() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<
        Array<{
            id: number;
            name: string;
            username: string;
            avatar?: string;
            email: string;
        }>
    >([]);
    const [isSearching, setIsSearching] = useState(false);

    const search = useCallback(async (searchQuery: string) => {
        if (searchQuery.length < 2) {
            setResults([]);
            return;
        }

        try {
            setIsSearching(true);
            const url = new URL(searchUsers().url, window.location.origin);
            url.searchParams.set('q', searchQuery);

            const response = await fetch(url.toString());
            const data = await response.json();
            setResults(data.users);
        } catch (err) {
            console.error('Error searching users:', err);
            setResults([]);
        } finally {
            setIsSearching(false);
        }
    }, []);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (query) search(query);
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [query, search]);

    return {
        query,
        setQuery,
        results,
        isSearching,
    };
}

// Custom hook for global chat notifications (listening on user channel)
export function useChatNotifications(
    userId: number | undefined,
    onConversationDeleted?: (conversationId: number) => void,
) {
    // Listen for conversation deletions on the user's personal channel
    useEcho<ConversationDeletedEvent>(
        userId ? `chat.user.${userId}` : '',
        '.conversation.deleted',
        (event) => {
            if (userId) {
                onConversationDeleted?.(event.conversation_id);
            }
        },
        [userId], // Re-subscribe when user changes
    );
}
