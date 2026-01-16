/**
 * Notification type identifiers
 */
export type NotificationType =
    | 'post_reacted'
    | 'post_commented'
    | 'post_shared'
    | 'comment_reacted'
    | 'comment_replied'
    | 'share_reacted'
    | 'share_commented'
    | 'user_connected'
    | 'group_member_joined'
    | 'organization_member_joined'
    | 'new_chat_message';

/**
 * Reaction types
 */
export type ReactionType = 'like' | 'heart' | 'haha' | 'wow' | 'sad' | 'angry';

/**
 * Actor information in notifications
 */
export interface NotificationActor {
    id: number;
    name: string;
    username: string;
    avatar: string;
}

/**
 * Base notification data structure
 */
export interface NotificationData {
    type: NotificationType;
    message: string;
    url: string;
    actor: NotificationActor;
    [key: string]: unknown;
}

/**
 * Post reaction notification data
 */
export interface PostReactedData extends NotificationData {
    type: 'post_reacted';
    post_id: number;
    post_title: string | null;
    reaction_type: ReactionType;
}

/**
 * Post comment notification data
 */
export interface PostCommentedData extends NotificationData {
    type: 'post_commented';
    post_id: number;
    post_title: string | null;
    comment_id: number;
    comment_preview: string;
}

/**
 * Post shared notification data
 */
export interface PostSharedData extends NotificationData {
    type: 'post_shared';
    post_id: number;
    post_title: string | null;
    share_id: number;
    share_comment: string | null;
}

/**
 * Comment reaction notification data
 */
export interface CommentReactedData extends NotificationData {
    type: 'comment_reacted';
    comment_id: number;
    comment_preview: string;
    reaction_type: ReactionType;
    commentable_type: string;
    commentable_id: number;
}

/**
 * Comment reply notification data
 */
export interface CommentRepliedData extends NotificationData {
    type: 'comment_replied';
    parent_comment_id: number;
    parent_comment_preview: string;
    reply_id: number;
    reply_preview: string;
    commentable_type: string;
    commentable_id: number;
}

/**
 * Share reaction notification data
 */
export interface ShareReactedData extends NotificationData {
    type: 'share_reacted';
    share_id: number;
    post_id: number;
    reaction_type: ReactionType;
}

/**
 * Share comment notification data
 */
export interface ShareCommentedData extends NotificationData {
    type: 'share_commented';
    share_id: number;
    post_id: number;
    comment_id: number;
    comment_preview: string;
}

/**
 * User connected notification data
 */
export interface UserConnectedData extends NotificationData {
    type: 'user_connected';
    user_id: number;
    bio_preview: string | null;
}

/**
 * Group member joined notification data
 */
export interface GroupMemberJoinedData extends NotificationData {
    type: 'group_member_joined';
    group_id: number;
    group_name: string;
}

/**
 * Organization member joined notification data
 */
export interface OrganizationMemberJoinedData extends NotificationData {
    type: 'organization_member_joined';
    organization_id: number;
    organization_name: string;
}

/**
 * New chat message notification data
 */
export interface NewChatMessageData extends NotificationData {
    type: 'new_chat_message';
    conversation_id: number;
    conversation_uuid: string;
    conversation_name: string;
    is_group: boolean;
    message_id: number;
    message_preview: string;
    message_type: string;
}

/**
 * Union of all notification data types
 */
export type AnyNotificationData =
    | PostReactedData
    | PostCommentedData
    | PostSharedData
    | CommentReactedData
    | CommentRepliedData
    | ShareReactedData
    | ShareCommentedData
    | UserConnectedData
    | GroupMemberJoinedData
    | OrganizationMemberJoinedData
    | NewChatMessageData;

/**
 * Notification object from the API
 */
export interface Notification {
    id: string;
    type: NotificationType;
    message: string;
    url: string;
    actor: NotificationActor | null;
    data: AnyNotificationData;
    read_at: string | null;
    created_at: string;
    time_ago: string;
}

/**
 * Notification list response from API
 */
export interface NotificationListResponse {
    notifications: Notification[];
    unread_count: number;
}

/**
 * Notification preferences
 */
export interface NotificationPreferences {
    // Post interactions
    post_reactions: boolean;
    post_comments: boolean;
    post_shares: boolean;

    // Comment interactions
    comment_reactions: boolean;
    comment_replies: boolean;

    // Share interactions
    share_reactions: boolean;
    share_comments: boolean;

    // Social
    user_connections: boolean;

    // Groups
    group_posts: boolean;
    group_membership: boolean;
    group_mentions: boolean;

    // Organizations
    organization_posts: boolean;
    organization_membership: boolean;
    organization_mentions: boolean;

    // Messages
    chat_messages: boolean;

    // System
    system_announcements: boolean;
}

/**
 * Notification preferences response from API
 */
export interface NotificationPreferencesResponse {
    preferences: NotificationPreferences;
    notifications_enabled: boolean;
    browser_notifications_enabled: boolean;
}

/**
 * Real-time broadcast notification event
 */
export interface BroadcastNotificationEvent {
    id: string;
    type: string;
    data: AnyNotificationData;
    read_at: string | null;
    created_at: string;
}
