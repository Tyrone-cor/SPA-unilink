import { type User } from '@/types';

// Chat Participant
export interface ChatParticipant {
    id: number;
    conversation_id: number;
    user_id: number;
    user: User;
    role: 'member' | 'admin' | 'owner';
    last_read_at: string | null;
    muted_until: string | null;
    notifications_enabled: boolean;
    joined_at: string;
    left_at: string | null;
}

// Chat Attachment
export interface ChatAttachment {
    id: number;
    message_id: number;
    filename: string;
    original_filename: string;
    file_path: string;
    file_size: number;
    mime_type: string;
    file_type: 'image' | 'video' | 'audio' | 'document';
    thumbnail_path: string | null;
    dimensions: { width: number; height: number } | null;
    duration: number | null;
    url: string;
    thumbnail_url: string | null;
    created_at: string;
}

// Message status for optimistic updates (client-only field)
export type MessageStatus = 'sending' | 'sent' | 'failed';

// Chat Message
export interface ChatMessage {
    id: number;
    conversation_id: number;
    user_id: number;
    user: User;
    content: string | null;
    type: 'text' | 'image' | 'file' | 'audio' | 'video' | 'system';
    reply_to_id: number | null;
    reply_to: ChatMessage | null;
    attachments: ChatAttachment[];
    metadata: Record<string, unknown> | null;
    is_edited: boolean;
    edited_at: string | null;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    // Client-only field for optimistic updates
    _status?: MessageStatus;
}

// Chat Conversation
export interface ChatConversation {
    id: number;
    uuid: string;
    type: 'private' | 'group';
    name: string | null;
    description: string | null;
    avatar: string | null;
    avatar_url: string | null;
    created_by: number;
    last_message_at: string | null;
    latest_message: ChatMessage | null;
    participants: ChatParticipant[];
    participants_count: number;
    unread_count: number;
    is_muted: boolean;
    current_user_role: 'member' | 'admin' | 'owner' | null;
    created_at: string;
    updated_at: string;
}

// Blocked User
export interface BlockedUser {
    id: number;
    user: Pick<User, 'id' | 'name' | 'avatar' | 'username'>;
    reason: string | null;
    blocked_at: string;
}

// Typing Indicator
export interface TypingUser {
    id: number;
    name: string;
    avatar?: string;
    isTyping: boolean;
}

// File Upload Response
export interface FileUploadResponse {
    path: string;
    filename: string;
    original_filename: string;
    file_size: number;
    mime_type: string;
    file_type: 'image' | 'video' | 'audio' | 'document';
    duration?: number;
    url: string;
}

// API Responses
export interface ConversationsResponse {
    conversations: ChatConversation[];
}

export interface ConversationResponse {
    conversation: ChatConversation;
    is_new?: boolean;
}

export interface MessagesResponse {
    messages: ChatMessage[];
    next_cursor: string | null;
    has_more: boolean;
}

export interface MessageResponse {
    message: ChatMessage;
}

export interface BlockedUsersResponse {
    blocked_users: BlockedUser[];
}

export interface SearchUsersResponse {
    users: Pick<User, 'id' | 'name' | 'username' | 'avatar' | 'email'>[];
}

export interface BulkMatchedUser {
    id: number;
    name: string;
    email: string;
    username: string;
    avatar?: string;
    avatar_url?: string;
    matched_by: string;
}

export interface BulkIncompleteUser {
    entry: string;
    user: {
        id: number;
        name: string;
        email: string;
        username: string;
        avatar?: string;
        avatar_url?: string;
    };
    missing_fields: string[];
}

export interface BulkMatchUsersResponse {
    matched: BulkMatchedUser[];
    not_found: string[];
    incomplete_profile: BulkIncompleteUser[];
}

// WebSocket Event Payloads
export interface MessageSentEvent {
    message: ChatMessage;
    conversation_id: number;
}

export interface MessageDeletedEvent {
    conversation_id: number;
    message_id: number;
}

export interface MessageUpdatedEvent {
    message: ChatMessage;
}

export interface ConversationUpdatedEvent {
    conversation_id: number;
    action: string;
    participant_data: Record<string, ChatConversation>;
}

export interface ConversationDeletedEvent {
    conversation_id: number;
    deleted_by_user_id: number | null;
    conversation_name: string | null;
}

export interface ParticipantsUpdatedEvent {
    conversation_id: number;
    action: string;
    participants: ChatParticipant[];
    participants_count: number;
}

export interface UserTypingEvent {
    conversation_id: number;
    user: Pick<User, 'id' | 'name' | 'avatar'>;
    is_typing: boolean;
}

// Component Props Types
export interface MessageInputProps {
    conversationId: number;
    onSendMessage: (
        content: string,
        attachments?: File[],
        replyToId?: number,
    ) => Promise<void>;
    replyTo?: ChatMessage | null;
    onCancelReply?: () => void;
    disabled?: boolean;
}

export interface ConversationListProps {
    conversations: ChatConversation[];
    selectedId?: number | null;
    onSelect: (conversation: ChatConversation) => void;
    onCreateGroup: () => void;
    onStartConversation: () => void;
}

export interface MessageAreaProps {
    conversation: ChatConversation;
    messages: ChatMessage[];
    hasMore: boolean;
    isLoading: boolean;
    onLoadMore: () => void;
    onReply: (message: ChatMessage) => void;
    onDelete: (messageId: number) => void;
    typingUsers: TypingUser[];
}

export interface GroupSettingsProps {
    conversation: ChatConversation;
    onUpdate: (data: {
        name?: string;
        description?: string;
        avatar?: File;
    }) => Promise<void>;
    onAddMembers: (userIds: number[]) => Promise<void>;
    onRemoveMember: (userId: number) => Promise<void>;
    onUpdateRole: (userId: number, role: 'member' | 'admin') => Promise<void>;
    onDelete: () => Promise<void>;
    onLeave: () => Promise<void>;
}

// Form Types
export interface SendMessageForm {
    content: string;
    type?: 'text' | 'image' | 'file' | 'audio' | 'video';
    reply_to_id?: number | null;
    attachments?: File[];
}

export interface CreateGroupForm {
    name: string;
    description?: string;
    avatar?: File;
    members: number[];
}

export interface UpdateGroupForm {
    name?: string;
    description?: string;
    avatar?: File;
}
