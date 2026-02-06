import { SharedPostCard } from '@/components/feed/shared-post-card';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { UserAvatar } from '@/components/ui/user-avatar';
import { cn } from '@/lib/utils';
import { Check, Loader2, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface Conversation {
    id: number;
    uuid?: string;
    is_group: boolean;
    group_name?: string;
    group_avatar?: string;
    receiver_name?: string;
    receiver_avatar?: string;
    last_message?: string;
}

interface PostAuthor {
    name: string;
    avatar?: string;
}

interface Attachment {
    id: string;
    type: 'image' | 'file' | 'link';
    url: string;
    previewUrl?: string;
    name?: string;
}

interface PostData {
    id: number;
    uuid?: string;
    title?: string;
    content?: string;
    user?: PostAuthor & { id: number };
    organization?: { id: number; name: string; logo?: string };
    group?: { id: number; name: string; logo?: string };
    attachments?: Attachment[];
    images?: string[];
}

interface ShareToChatModalProps {
    isOpen: boolean;
    onClose: () => void;
    post: PostData;
    onShareSuccess?: () => void;
}

export function ShareToChatModal({
    isOpen,
    onClose,
    post,
    onShareSuccess,
}: ShareToChatModalProps) {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedConversations, setSelectedConversations] = useState<
        Set<string>
    >(new Set());
    const [sending, setSending] = useState(false);

    useEffect(() => {
        if (isOpen) {
            loadConversations();
        } else {
            // Reset state when modal closes
            setSelectedConversations(new Set());
            setError(null);
        }
    }, [isOpen]);

    const loadConversations = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch('/messages/conversations', {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            const data = await response.json();
            if (data.conversations) {
                // Transform the data to match our Conversation interface
                const transformedConversations = data.conversations.map(
                    (conv: any) => {
                        // For private conversations, conv.name is already set to the OTHER user's name
                        // We need to find the other participant (not the current user) for the avatar
                        let receiverName = conv.name;
                        let receiverAvatar = conv.avatar_url || conv.avatar;

                        // If it's a private conversation and we have participants, find the OTHER user
                        if (
                            !conv.is_group &&
                            conv.participants &&
                            conv.participants.length > 1
                        ) {
                            // The API sets conv.name to the other user's name
                            // Find the participant whose name matches conv.name to get their avatar
                            const otherParticipant = conv.participants.find(
                                (p: any) => p.user?.name === conv.name,
                            );
                            if (otherParticipant?.user) {
                                receiverAvatar =
                                    otherParticipant.user.avatar_url ||
                                    otherParticipant.user.avatar;
                            }
                        }

                        return {
                            id: conv.id,
                            uuid: conv.uuid,
                            is_group: conv.is_group || false,
                            group_name: conv.is_group ? conv.name : undefined,
                            group_avatar: conv.is_group
                                ? conv.avatar_url || conv.avatar
                                : undefined,
                            receiver_name: !conv.is_group
                                ? receiverName
                                : undefined,
                            receiver_avatar: !conv.is_group
                                ? receiverAvatar
                                : undefined,
                            last_message:
                                conv.latest_message?.content ||
                                conv.last_message,
                        };
                    },
                );
                setConversations(transformedConversations);
            }
        } catch (err) {
            console.error('Failed to load conversations:', err);
            setError('Failed to load conversations. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const toggleConversation = (conversationUuid: string) => {
        setSelectedConversations((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(conversationUuid)) {
                newSet.delete(conversationUuid);
            } else {
                newSet.add(conversationUuid);
            }
            return newSet;
        });
    };

    const handleShare = async () => {
        if (selectedConversations.size === 0) return;

        setSending(true);
        try {
            const conversationUuids = Array.from(selectedConversations);

            // Send the post to each selected conversation
            const promises = conversationUuids.map(async (conversationUuid) => {
                const response = await fetch(
                    `/messages/conversations/${conversationUuid}/messages`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Accept: 'application/json',
                            'X-CSRF-TOKEN':
                                document
                                    .querySelector('meta[name="csrf-token"]')
                                    ?.getAttribute('content') || '',
                        },
                        body: JSON.stringify({
                            content: `Shared a post: ${post.title || 'Check this out!'}\n\n${window.location.origin}/posts/${post.uuid}`,
                            type: 'text', // Use 'text' type, metadata will contain the shared post info
                            shared_post_id: post.id,
                        }),
                    },
                );
                return response.json();
            });

            await Promise.all(promises);
            onShareSuccess?.();
            onClose();
        } catch (err) {
            console.error('Failed to share post:', err);
            setError('Failed to share post. Please try again.');
        } finally {
            setSending(false);
        }
    };

    // Prepare attachments for SharedPostCard
    const postAttachments: Attachment[] = [];
    if (post.images && post.images.length > 0) {
        post.images.forEach((img, index) => {
            postAttachments.push({
                id: `img-${index}`,
                type: 'image',
                url: img,
            });
        });
    }
    if (post.attachments) {
        post.attachments.forEach((att) => {
            postAttachments.push(att);
        });
    }

    // Determine origin and prepare author data
    const origin: 'user' | 'organization' | 'group' = post.group
        ? 'group'
        : post.organization
          ? 'organization'
          : 'user';

    const primaryAuthor = post.group
        ? {
              name: post.group.name,
              avatar: post.group.logo,
          }
        : post.organization
          ? {
                name: post.organization.name,
                avatar: post.organization.logo,
            }
          : post.user
            ? {
                  name: post.user.name,
                  avatar: post.user.avatar,
              }
            : undefined;

    const secondaryAuthor =
        origin === 'group' && post.user
            ? {
                  name: post.user.name,
                  avatar: post.user.avatar,
              }
            : undefined;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex max-h-[90vh] flex-col p-2 sm:p-4 sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Share to Chat</DialogTitle>
                </DialogHeader>

                {/* Post Preview */}
                <div className="rounded-lg overflow-hidden border bg-muted/50 p-3">
                    <SharedPostCard
                        cardId={`chat-modal-${post.id}`}
                        author={primaryAuthor}
                        secondaryAuthor={secondaryAuthor}
                        origin={origin}
                        body={post.content || post.title}
                        attachments={postAttachments}
                        className="border-0 bg-transparent p-0"
                    />
                </div>

                {/* Conversation List */}
                <div className="max-h-[300px] min-h-[200px] flex-1 space-y-2 overflow-y-auto py-2">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            <p className="mt-2 text-sm text-muted-foreground">
                                Loading conversations...
                            </p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center py-8">
                            <X className="h-12 w-12 text-destructive/50" />
                            <p className="mt-2 text-sm text-muted-foreground">
                                {error}
                            </p>
                            <Button
                                variant="link"
                                onClick={loadConversations}
                                className="mt-2"
                            >
                                Try Again
                            </Button>
                        </div>
                    ) : conversations.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-8">
                            <Users className="h-12 w-12 text-muted-foreground/50" />
                            <p className="mt-2 text-sm text-muted-foreground">
                                No conversations yet
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Start a chat to share posts!
                            </p>
                        </div>
                    ) : (
                        conversations.map((conversation) => {
                            const isSelected = selectedConversations.has(
                                conversation.uuid || '',
                            );
                            const displayName = conversation.is_group
                                ? conversation.group_name
                                : conversation.receiver_name;
                            const avatar = conversation.is_group
                                ? conversation.group_avatar
                                : conversation.receiver_avatar;

                            return (
                                <div
                                    key={`conversation-${conversation.uuid}`}
                                    onClick={() =>
                                        toggleConversation(
                                            conversation.uuid || '',
                                        )
                                    }
                                    className={cn(
                                        'flex cursor-pointer items-center rounded-lg border p-3 transition-colors',
                                        isSelected
                                            ? 'border-primary bg-primary/10'
                                            : 'border-border hover:bg-muted',
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'mr-3 flex h-5 w-5 items-center justify-center rounded border transition-colors',
                                            isSelected
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'border-muted-foreground',
                                        )}
                                    >
                                        {isSelected && (
                                            <Check className="h-3 w-3" />
                                        )}
                                    </div>
                                    <UserAvatar
                                        avatar={avatar}
                                        name={displayName || 'Unknown'}
                                        size="sm"
                                    />
                                    <div className="ml-3 flex-1 overflow-hidden">
                                        <p className="truncate text-sm font-medium">
                                            {displayName || 'Unknown'}
                                        </p>
                                        {conversation.last_message && (
                                            <p className="truncate text-xs text-muted-foreground">
                                                {conversation.last_message}
                                            </p>
                                        )}
                                    </div>
                                    {conversation.is_group && (
                                        <Users className="ml-2 h-4 w-4 flex-shrink-0 text-muted-foreground" />
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer */}
                <DialogFooter className="flex-col gap-2 border-t pt-4 sm:flex-row">
                    <div className="flex-1 text-sm text-muted-foreground">
                        {selectedConversations.size > 0
                            ? `${selectedConversations.size} chat${selectedConversations.size > 1 ? 's' : ''} selected`
                            : 'No chats selected'}
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleShare}
                            disabled={
                                selectedConversations.size === 0 || sending
                            }
                        >
                            {sending ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Sharing...
                                </>
                            ) : (
                                'Share'
                            )}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
