import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { type User } from '@/types';
import {
    type ChatConversation,
    type ChatMessage,
    type TypingUser,
} from '@/types/chat';
import * as React from 'react';
import { ChatHeader } from './chat-header';
import { ConversationList } from './conversation-list';
import { MessageArea } from './message-area';
import { MessageInput } from './message-input';

interface ChatLayoutProps {
    conversations: ChatConversation[];
    selectedConversation: ChatConversation | null;
    messages: ChatMessage[];
    currentUser: User;
    typingUsers: TypingUser[];
    hasMoreMessages: boolean;
    isLoadingMessages: boolean;
    isLoadingConversations: boolean;
    isNavigatingToMessage?: boolean;
    replyTo: ChatMessage | null;
    onSelectConversation: (conversation: ChatConversation) => void;
    onSendMessage: (
        content: string,
        attachments?: File[],
        replyToId?: number,
    ) => Promise<void>;
    onEditMessage: (message: ChatMessage) => void;
    onDeleteMessage: (messageId: number) => void;
    onReply: (message: ChatMessage) => void;
    onCancelReply: () => void;
    onLoadMoreMessages: () => void;
    onTyping: (isTyping: boolean) => void;
    onCreateGroup: () => void;
    onStartConversation: () => void;
    onUpdateGroup?: (data: {
        name?: string;
        description?: string;
        avatar?: File;
    }) => Promise<void>;
    onAddMembers?: (userIds: number[]) => Promise<void>;
    onRemoveMember?: (userId: number) => Promise<void>;
    onUpdateRole?: (userId: number, role: 'member' | 'admin') => Promise<void>;
    onLeaveGroup?: () => Promise<void>;
    onDeleteGroup?: () => Promise<void>;
    onBlockUser?: (userId: number) => Promise<void>;
    onToggleMute?: (muted: boolean) => Promise<void>;
    onSearchMessages?: (query: string) => Promise<ChatMessage[]>;
    onScrollToMessage?: (messageId: number) => Promise<void> | void;
    onBack?: () => void;
}

export function ChatLayout({
    conversations,
    selectedConversation,
    messages,
    currentUser,
    typingUsers,
    hasMoreMessages,
    isLoadingMessages,
    isLoadingConversations,
    replyTo,
    onSelectConversation,
    onSendMessage,
    onEditMessage,
    onDeleteMessage,
    onReply,
    onCancelReply,
    onLoadMoreMessages,
    onTyping,
    onCreateGroup,
    onStartConversation,
    onUpdateGroup,
    onAddMembers,
    onRemoveMember,
    onUpdateRole,
    onLeaveGroup,
    onDeleteGroup,
    onBlockUser,
    onToggleMute,
    onSearchMessages,
    onScrollToMessage,
    onBack,
    isNavigatingToMessage = false,
}: ChatLayoutProps) {
    const isMobile = useIsMobile();
    // On mobile, if a conversation is already selected (e.g., from URL), show chat panel
    const [showConversationList, setShowConversationList] =
        React.useState(!selectedConversation);

    // Update showConversationList when selectedConversation changes on mobile
    React.useEffect(() => {
        if (isMobile && selectedConversation) {
            setShowConversationList(false);
        }
    }, [isMobile, selectedConversation]);

    // On mobile, show conversation list or chat, not both
    const showList = isMobile ? showConversationList : true;
    const showChat = isMobile ? !showConversationList : true;

    // When conversation is selected on mobile, switch to chat view
    const handleSelectConversation = (conversation: ChatConversation) => {
        onSelectConversation(conversation);
        if (isMobile) {
            setShowConversationList(false);
        }
    };

    // Back to conversation list on mobile
    const handleBack = () => {
        setShowConversationList(true);
        // Also update URL if callback provided
        onBack?.();
    };

    return (
        <div className="flex h-full w-full min-w-0 overflow-hidden border bg-background sm:rounded-lg">
            {/* Conversation List Panel */}
            <div
                className={cn(
                    'flex shrink-0 flex-col overflow-hidden border-r bg-card/30',
                    isMobile ? 'w-full' : 'w-72 xl:w-80',
                    !showList && 'hidden',
                )}
            >
                <ConversationList
                    conversations={conversations}
                    selectedId={selectedConversation?.id}
                    currentUserId={currentUser.id}
                    onSelect={handleSelectConversation}
                    onCreateGroup={onCreateGroup}
                    onStartConversation={onStartConversation}
                    isLoading={isLoadingConversations}
                />
            </div>

            {/* Chat Panel */}
            <div
                className={cn(
                    'flex min-w-0 flex-1 flex-col overflow-hidden',
                    !showChat && 'hidden',
                )}
            >
                {selectedConversation ? (
                    <>
                        {/* Chat Header */}
                        <ChatHeader
                            conversation={selectedConversation}
                            currentUser={currentUser}
                            onBack={handleBack}
                            onUpdateGroup={onUpdateGroup}
                            onAddMembers={onAddMembers}
                            onRemoveMember={onRemoveMember}
                            onUpdateRole={onUpdateRole}
                            onLeave={onLeaveGroup}
                            onDelete={onDeleteGroup}
                            onBlock={onBlockUser}
                            onToggleMute={onToggleMute}
                            onSearchMessages={onSearchMessages}
                            onScrollToMessage={onScrollToMessage}
                            showBackButton={isMobile}
                        />

                        {/* Messages */}
                        <MessageArea
                            messages={messages}
                            currentUser={currentUser}
                            hasMore={hasMoreMessages}
                            isLoading={isLoadingMessages}
                            onLoadMore={onLoadMoreMessages}
                            onReply={onReply}
                            onEdit={onEditMessage}
                            onDelete={onDeleteMessage}
                            typingUsers={typingUsers}
                            conversationId={selectedConversation?.id}
                            conversationUuid={selectedConversation?.uuid}
                            isNavigatingToMessage={isNavigatingToMessage}
                        />

                        {/* Message Input */}
                        <MessageInput
                            onSendMessage={onSendMessage}
                            replyTo={replyTo}
                            onCancelReply={onCancelReply}
                            onTyping={onTyping}
                        />
                    </>
                ) : (
                    <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-muted-foreground">
                        <div className="mb-4 rounded-full bg-muted p-4">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="h-12 w-12"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z"
                                />
                            </svg>
                        </div>
                        <h3 className="mb-1 text-lg font-medium">
                            Select a conversation
                        </h3>
                        <p className="max-w-xs text-sm">
                            Choose a conversation from the list or start a new
                            one to begin messaging
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
