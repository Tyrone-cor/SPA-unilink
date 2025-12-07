import * as React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Search, Plus, Users, MessageSquare, MessageSquarePlus, UserPlus, MessageCirclePlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { personalizeSystemMessage } from '@/lib/system-message-utils';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { type ChatConversation } from '@/types/chat';

interface ConversationListProps {
    conversations: ChatConversation[];
    selectedId?: number | null;
    currentUserId?: number;
    onSelect: (conversation: ChatConversation) => void;
    onCreateGroup: () => void;
    onStartConversation: () => void;
    isLoading?: boolean;
}

function ConversationListSkeleton() {
    return (
        <div className="space-y-2 p-2">
            {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-lg">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                    </div>
                </div>
            ))}
        </div>
    );
}

function ConversationItem({
    conversation,
    isSelected,
    currentUserId,
    onClick,
}: {
    conversation: ChatConversation;
    isSelected: boolean;
    currentUserId?: number;
    onClick: () => void;
}) {
    const displayName = conversation.name || 'Unknown';
    const initials = displayName
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    const lastMessageTime = conversation.last_message_at
        ? formatDistanceToNow(new Date(conversation.last_message_at), { addSuffix: true })
        : null;

    // Personalize system messages based on current user's perspective
    const getPersonalizedContent = () => {
        const message = conversation.latest_message;
        if (!message?.content) return null;
        
        // Use the centralized personalization utility for system messages
        if (message.type === 'system' && currentUserId) {
            return personalizeSystemMessage(message, currentUserId);
        }
        
        return message.content;
    };

    const personalizedContent = getPersonalizedContent();
    const lastMessagePreview = personalizedContent
        ? personalizedContent.length > 40
            ? `${personalizedContent.slice(0, 40)}...`
            : personalizedContent
        : conversation.latest_message?.type === 'image'
            ? '📷 Image'
            : conversation.latest_message?.type === 'file'
                ? '📎 File'
                : conversation.latest_message?.type === 'audio'
                    ? '🎵 Audio'
                    : null;

    return (
        <button
            onClick={onClick}
            className={cn(
                'flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors',
                'hover:bg-accent cursor-pointer focus:bg-accent focus:outline-none',
                isSelected && 'bg-accent',
            )}
        >
            <div className="relative">
                <Avatar className="h-12 w-12">
                    {conversation.avatar_url ? (
                        <AvatarImage src={conversation.avatar_url} alt={displayName} />
                    ) : null}
                    <AvatarFallback className="text-sm">
                        {conversation.type === 'group' ? (
                            <Users className="!h-5 !w-5" />
                        ) : (
                            initials
                        )}
                    </AvatarFallback>
                </Avatar>
                {conversation.unread_count > 0 && (
                    <span className="absolute -right-1 -top-1 flex !h-5 !w-5 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
                        {conversation.unread_count > 99 ? '99+' : conversation.unread_count}
                    </span>
                )}
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <span className={cn(
                        'truncate font-medium',
                        conversation.unread_count > 0 && 'font-semibold'
                    )}>
                        {displayName}
                    </span>
                    {lastMessageTime && (
                        <span className="shrink-0 text-xs text-muted-foreground">
                            {lastMessageTime}
                        </span>
                    )}
                </div>
                {lastMessagePreview && (
                    <p className={cn(
                        'truncate text-sm',
                        conversation.unread_count > 0
                            ? 'font-medium text-foreground'
                            : 'text-muted-foreground'
                    )}>
                        {conversation.latest_message?.user?.name && conversation.type === 'group' && (
                            <span className="font-medium">
                                {conversation.latest_message.user.name.split(' ')[0]}:{' '}
                            </span>
                        )}
                        {lastMessagePreview}
                    </p>
                )}
            </div>
        </button>
    );
}

export function ConversationList({
    conversations,
    selectedId,
    currentUserId,
    onSelect,
    onCreateGroup,
    onStartConversation,
    isLoading,
}: ConversationListProps) {
    const [searchQuery, setSearchQuery] = React.useState('');

    // Ensure conversations is always an array
    const safeConversations = Array.isArray(conversations) ? conversations : [];

    const filteredConversations = React.useMemo(() => {
        if (!searchQuery.trim()) return safeConversations;

        const query = searchQuery.toLowerCase();
        return safeConversations.filter(c =>
            c.name?.toLowerCase().includes(query) ||
            c.participants?.some(p =>
                p.user?.name?.toLowerCase().includes(query)
            )
        );
    }, [safeConversations, searchQuery]);

    if (isLoading) {
        return (
            <div className="flex h-full flex-col">
                <div className="border-b p-4">
                    <Skeleton className="h-10 w-full" />
                </div>
                <ConversationListSkeleton />
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col">
            {/* Header */}
            <div className="border-b p-4">
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold">Messages</h2>
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onStartConversation}
                            title="New message"
                        >
                            <UserPlus className="!h-5 !w-5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onCreateGroup}
                            title="Create group"
                        >
                            <MessageCirclePlus className="!h-5 !w-5" />
                        </Button>
                    </div>
                </div>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 !h-4 !w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search conversations..."
                        className="pl-9"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto">
                {filteredConversations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
                        <MessageSquare className="mb-3 h-12 w-12 opacity-50" />
                        <p className="font-medium">No conversations yet</p>
                        <p className="text-sm">Start a new conversation to begin messaging</p>
                    </div>
                ) : (
                    <div className="space-y-1 p-2">
                        {filteredConversations.map(conversation => (
                            <ConversationItem
                                key={conversation.id}
                                conversation={conversation}
                                isSelected={selectedId === conversation.id}
                                currentUserId={currentUserId}
                                onClick={() => onSelect(conversation)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
