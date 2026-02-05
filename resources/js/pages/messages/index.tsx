import {
    addParticipants,
    index as chatIndex,
    showPage as chatShowPage,
    deleteGroup,
    removeParticipant,
    updateGroup,
    updateParticipantRole,
} from '@/actions/App/Http/Controllers/ChatController';
import { BulkMatchUsersModal, ChatLayout } from '@/components/chat';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { useAppearance } from '@/hooks/use-appearance';
import {
    useChat,
    useChatNotifications,
    useConversations,
} from '@/hooks/use-chat';
import AppLayout from '@/layouts/app-layout';
import { getXsrfToken } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';
import {
    type BulkMatchedUser,
    type ChatConversation,
    type ChatMessage,
} from '@/types/chat';
import { Head, router, usePage } from '@inertiajs/react';
import EmojiPicker, {
    EmojiClickData,
    EmojiStyle,
    Theme,
} from 'emoji-picker-react';
import { ClipboardPaste, Loader2, Search, Smile, X } from 'lucide-react';
import * as React from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Messages',
        href: chatIndex().url,
    },
];

interface MessagesPageProps {
    conversations: ChatConversation[];
    selectedConversationId?: number | null;
    selectedConversationUuid?: string | null;
}

function NewConversationDialog({
    open,
    onOpenChange,
    onStartConversation,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onStartConversation: (userId: number) => Promise<void>;
}) {
    const [searchQuery, setSearchQuery] = React.useState('');
    const [searchResults, setSearchResults] = React.useState<
        Array<{
            id: number;
            name: string;
            username: string;
            avatar?: string;
            avatar_url?: string;
            email: string;
        }>
    >([]);
    const [isSearching, setIsSearching] = React.useState(false);
    const [selectedUserId, setSelectedUserId] = React.useState<number | null>(
        null,
    );
    const [isStarting, setIsStarting] = React.useState(false);

    // Search users
    React.useEffect(() => {
        if (searchQuery.length < 2) {
            setSearchResults([]);
            return;
        }

        const timeoutId = setTimeout(async () => {
            setIsSearching(true);
            try {
                const response = await fetch(
                    `/messages/users/search?q=${encodeURIComponent(searchQuery)}`,
                );
                const data = await response.json();
                setSearchResults(data.users);
            } catch (err) {
                console.error('Error searching users:', err);
            } finally {
                setIsSearching(false);
            }
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    const handleStart = async () => {
        if (!selectedUserId) return;

        setIsStarting(true);
        try {
            await onStartConversation(selectedUserId);
            onOpenChange(false);
            setSearchQuery('');
            setSelectedUserId(null);
        } catch (err) {
            console.error('Error starting conversation:', err);
        } finally {
            setIsStarting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>New Message</DialogTitle>
                    <DialogDescription>
                        Search for a user to start a conversation
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 !h-4 !w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search by name, username, or email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9"
                        />
                    </div>

                    <div className="max-h-64 space-y-1 overflow-y-auto">
                        {isSearching ? (
                            <div className="flex justify-center py-4">
                                <Loader2 className="!h-6 !w-6 animate-spin" />
                            </div>
                        ) : searchResults.length > 0 ? (
                            searchResults.map((user) => (
                                <button
                                    key={user.id}
                                    onClick={() => setSelectedUserId(user.id)}
                                    className={`flex w-full items-center gap-3 rounded-lg p-2 transition-colors ${
                                        selectedUserId === user.id
                                            ? 'bg-accent'
                                            : 'hover:bg-muted'
                                    }`}
                                >
                                    <Avatar className="h-10 w-10">
                                        <AvatarImage
                                            src={
                                                user.avatar_url ||
                                                (user.avatar && user.avatar.trim())
                                                    ? user.avatar_url ||
                                                      `/storage/${user.avatar}`
                                                    : DEFAULT_AVATAR
                                            }
                                            alt={user.name}
                                        />
                                        <AvatarFallback>
                                            <img
                                                src={DEFAULT_AVATAR}
                                                alt={user.name}
                                                className="h-full w-full object-cover"
                                            />
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="text-left">
                                        <p className="font-medium">
                                            {user.name}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            @{user.username}
                                        </p>
                                    </div>
                                </button>
                            ))
                        ) : searchQuery.length >= 2 ? (
                            <p className="py-4 text-center text-sm text-muted-foreground">
                                No users found
                            </p>
                        ) : null}
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleStart}
                        disabled={!selectedUserId || isStarting}
                    >
                        {isStarting ? (
                            <>
                                <Loader2 className="mr-2 !h-4 !w-4 animate-spin" />
                                Starting...
                            </>
                        ) : (
                            'Start Conversation'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function CreateGroupDialog({
    open,
    onOpenChange,
    onCreateGroup,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreateGroup: (
        name: string,
        members: number[],
        description?: string,
    ) => Promise<void>;
}) {
    const [name, setName] = React.useState('');
    const [description, setDescription] = React.useState('');
    const [searchQuery, setSearchQuery] = React.useState('');
    const [searchResults, setSearchResults] = React.useState<
        Array<{
            id: number;
            name: string;
            username: string;
            avatar?: string;
            avatar_url?: string;
            email: string;
        }>
    >([]);
    const [selectedMembers, setSelectedMembers] = React.useState<number[]>([]);
    const [selectedMemberDetails, setSelectedMemberDetails] = React.useState<
        Map<number, { name: string; avatar_url?: string }>
    >(new Map());
    const [isSearching, setIsSearching] = React.useState(false);
    const [isCreating, setIsCreating] = React.useState(false);
    const [showBulkMatchModal, setShowBulkMatchModal] = React.useState(false);

    // Search users
    React.useEffect(() => {
        if (searchQuery.length < 2) {
            setSearchResults([]);
            return;
        }

        const timeoutId = setTimeout(async () => {
            setIsSearching(true);
            try {
                const response = await fetch(
                    `/messages/users/search?q=${encodeURIComponent(searchQuery)}`,
                );
                const data = await response.json();
                setSearchResults(data.users);
            } catch (err) {
                console.error('Error searching users:', err);
            } finally {
                setIsSearching(false);
            }
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    const toggleMember = (userId: number, userDetails?: { name: string; avatar_url?: string }) => {
        setSelectedMembers((prev) => {
            if (prev.includes(userId)) {
                // Remove member details when deselecting
                setSelectedMemberDetails((prevDetails) => {
                    const newDetails = new Map(prevDetails);
                    newDetails.delete(userId);
                    return newDetails;
                });
                return prev.filter((id) => id !== userId);
            } else {
                // Add member details when selecting
                if (userDetails) {
                    setSelectedMemberDetails((prevDetails) => {
                        const newDetails = new Map(prevDetails);
                        newDetails.set(userId, userDetails);
                        return newDetails;
                    });
                }
                return [...prev, userId];
            }
        });
    };

    const handleBulkUsersSelected = (users: BulkMatchedUser[]) => {
        // Add all matched users to selected members
        users.forEach((user) => {
            if (!selectedMembers.includes(user.id)) {
                setSelectedMembers((prev) => [...prev, user.id]);
                setSelectedMemberDetails((prevDetails) => {
                    const newDetails = new Map(prevDetails);
                    newDetails.set(user.id, {
                        name: user.name,
                        avatar_url: user.avatar_url,
                    });
                    return newDetails;
                });
            }
        });
    };

    const removeMember = (userId: number) => {
        setSelectedMembers((prev) => prev.filter((id) => id !== userId));
        setSelectedMemberDetails((prevDetails) => {
            const newDetails = new Map(prevDetails);
            newDetails.delete(userId);
            return newDetails;
        });
    };

    const handleCreate = async () => {
        if (!name.trim() || selectedMembers.length === 0) return;

        setIsCreating(true);
        try {
            await onCreateGroup(
                name.trim(),
                selectedMembers,
                description.trim() || undefined,
            );
            onOpenChange(false);
            setName('');
            setDescription('');
            setSelectedMembers([]);
            setSelectedMemberDetails(new Map());
            setSearchQuery('');
            setSearchResults([]);
        } catch (err) {
            console.error('Error creating group:', err);
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="bg-background sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Create Group</DialogTitle>
                        <DialogDescription>
                            Create a new group chat with multiple members
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="group-name">Group Name</Label>
                            <Input
                                id="group-name"
                                placeholder="Enter group name..."
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>

                        <div>
                            <Label htmlFor="group-description">
                                Description (optional)
                            </Label>
                            <Textarea
                                id="group-description"
                                placeholder="Enter group description..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={2}
                            />
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <Label>Add Members</Label>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-auto gap-1 px-2 py-1 text-xs text-primary hover:text-primary"
                                    onClick={() => setShowBulkMatchModal(true)}
                                >
                                    <ClipboardPaste className="!h-3.5 !w-3.5" />
                                    Paste Names or Emails
                                </Button>
                            </div>
                            <div className="relative mt-1">
                                <Search className="absolute top-1/2 left-3 !h-4 !w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search users..."
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    className="pl-9"
                                />
                            </div>

                            <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                                {isSearching ? (
                                    <div className="flex justify-center py-4">
                                        <Loader2 className="!h-6 !w-6 animate-spin" />
                                    </div>
                                ) : searchResults.length > 0 ? (
                                    searchResults.map((user) => (
                                        <label
                                            key={user.id}
                                            className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-muted"
                                        >
                                            <Checkbox
                                                checked={selectedMembers.includes(
                                                    user.id,
                                                )}
                                                onCheckedChange={() =>
                                                    toggleMember(user.id, {
                                                        name: user.name,
                                                        avatar_url:
                                                            user.avatar_url ||
                                                            (user.avatar &&
                                                            user.avatar.trim()
                                                                ? `/storage/${user.avatar}`
                                                                : undefined),
                                                    })
                                                }
                                            />
                                            <Avatar className="!h-8 !w-8">
                                                <AvatarImage
                                                    src={
                                                        user.avatar_url ||
                                                        (user.avatar &&
                                                        user.avatar.trim())
                                                            ? user.avatar_url ||
                                                              `/storage/${user.avatar}`
                                                            : DEFAULT_AVATAR
                                                    }
                                                    alt={user.name}
                                                />
                                                <AvatarFallback>
                                                    <img
                                                        src={DEFAULT_AVATAR}
                                                        alt={user.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </AvatarFallback>
                                            </Avatar>
                                            <span className="text-sm">
                                                {user.name}
                                            </span>
                                        </label>
                                    ))
                                ) : null}
                            </div>

                            {/* Selected members chips */}
                            {selectedMembers.length > 0 && (
                                <div className="mt-3 space-y-2">
                                    <p className="text-sm font-medium text-muted-foreground">
                                        Selected ({selectedMembers.length})
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedMembers.map((memberId) => {
                                            const details =
                                                selectedMemberDetails.get(
                                                    memberId,
                                                );
                                            return (
                                                <div
                                                    key={memberId}
                                                    className="flex items-center gap-1.5 rounded-full bg-primary/10 py-1 pr-1.5 pl-1.5 text-xs font-medium text-primary"
                                                >
                                                    <Avatar className="!h-5 !w-5">
                                                        <AvatarImage
                                                            src={
                                                                details?.avatar_url ||
                                                                DEFAULT_AVATAR
                                                            }
                                                            alt={
                                                                details?.name ||
                                                                'User'
                                                            }
                                                        />
                                                        <AvatarFallback className="text-[10px]">
                                                            {details?.name?.[0] ||
                                                                '?'}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <span className="max-w-[100px] truncate">
                                                        {details?.name ||
                                                            `User ${memberId}`}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeMember(
                                                                memberId,
                                                            )
                                                        }
                                                        className="ml-0.5 rounded-full p-0.5 hover:bg-primary/20"
                                                    >
                                                        <X className="!h-3 !w-3" />
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleCreate}
                            disabled={
                                !name.trim() ||
                                selectedMembers.length === 0 ||
                                isCreating
                            }
                        >
                            {isCreating ? (
                                <>
                                    <Loader2 className="mr-2 !h-4 !w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                'Create Group'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Bulk Match Users Modal */}
            <BulkMatchUsersModal
                open={showBulkMatchModal}
                onOpenChange={setShowBulkMatchModal}
                onUsersSelected={handleBulkUsersSelected}
                existingMemberIds={selectedMembers}
            />
        </>
    );
}

export default function MessagesPage({
    conversations: initialConversations,
    selectedConversationId,
    selectedConversationUuid,
}: MessagesPageProps) {
    const { auth } = usePage<SharedData>().props;
    const currentUser = auth.user;

    // Ensure initialConversations is always an array
    const safeInitialConversations = React.useMemo(() => {
        if (Array.isArray(initialConversations)) return initialConversations;
        if (initialConversations && typeof initialConversations === 'object') {
            // Handle Laravel resource collection that may be wrapped in 'data'
            const data = (initialConversations as { data?: ChatConversation[] })
                .data;
            if (Array.isArray(data)) return data;
        }
        return [];
    }, [initialConversations]);

    // State
    const [selectedConversation, setSelectedConversation] =
        React.useState<ChatConversation | null>(null);
    const [replyTo, setReplyTo] = React.useState<ChatMessage | null>(null);
    const [showNewConversation, setShowNewConversation] = React.useState(false);
    const [showCreateGroup, setShowCreateGroup] = React.useState(false);
    const [editingMessage, setEditingMessage] =
        React.useState<ChatMessage | null>(null);
    const [editContent, setEditContent] = React.useState('');
    const [isEditing, setIsEditing] = React.useState(false);
    const [editEmojiOpen, setEditEmojiOpen] = React.useState(false);

    // Hooks
    const { appearance } = useAppearance();
    const {
        conversations,
        isLoading: isLoadingConversations,
        startPrivateChat,
        createGroupChat,
        updateConversation,
        updateConversationWithMessage,
        removeConversation,
        clearUnreadCount,
    } = useConversations(currentUser?.id, selectedConversation?.id);

    const {
        conversation: fullConversation, // Full conversation with participants from API
        messages,
        isLoading: isLoadingMessages,
        isSending,
        hasMore,
        typingUsers,
        send,
        edit,
        remove,
        loadMore,
        loadMessagesUntil,
        sendTyping,
        leaveGroup,
        toggleMute,
        searchInConversation,
        addMessage,
    } = useChat(
        selectedConversation?.uuid || null,
        selectedConversation?.id || null,
        currentUser?.id,
        {
            // Update sidebar when user sends a message
            onMessageSent: updateConversationWithMessage,
            // Pass current user for optimistic updates
            currentUser: currentUser
                ? {
                      id: currentUser.id,
                      name: currentUser.name,
                      email: currentUser.email,
                      avatar: currentUser.avatar,
                  }
                : undefined,
        },
    );

    // Merge the full conversation details (with participants) into the selected conversation
    // This ensures group members are available even if the list didn't include them
    const enrichedSelectedConversation = React.useMemo(() => {
        if (!selectedConversation) return null;
        if (!fullConversation) return selectedConversation;

        // Merge the full conversation data (especially participants) with selected conversation
        return {
            ...selectedConversation,
            ...fullConversation,
        };
    }, [selectedConversation, fullConversation]);

    // Handle conversation deletion notifications
    useChatNotifications(currentUser?.id, (conversationId) => {
        removeConversation(conversationId);
        if (selectedConversation?.id === conversationId) {
            setSelectedConversation(null);
            // Navigate back to messages index
            router.visit(chatIndex().url, {
                preserveState: true,
                preserveScroll: true,
            });
        }
    });

    // Set initial selected conversation
    React.useEffect(() => {
        if (selectedConversationId) {
            // First try from hook conversations, then from initial server-provided conversations
            const allConversations =
                conversations.length > 0
                    ? conversations
                    : safeInitialConversations;
            const conversation = allConversations.find(
                (c) => c.id === selectedConversationId,
            );
            if (conversation) {
                setSelectedConversation(conversation);
            }
        }
    }, [selectedConversationId, conversations, safeInitialConversations]);

    // Clear unread count when conversation changes (separate effect to avoid infinite loop)
    React.useEffect(() => {
        if (selectedConversationId) {
            clearUnreadCount(selectedConversationId);
        }
    }, [selectedConversationId]); // Only depend on selectedConversationId, not clearUnreadCount

    // Handlers
    const handleSelectConversation = (conversation: ChatConversation) => {
        // Navigate to the conversation URL (only if uuid exists)
        if (conversation.uuid) {
            router.visit(chatShowPage(conversation.uuid).url, {
                preserveState: true,
                preserveScroll: true,
                only: ['selectedConversationId', 'selectedConversationUuid'],
            });
        }
        setSelectedConversation(conversation);
        setReplyTo(null);
        // Note: unread count is cleared via the useEffect that watches selectedConversationId
    };

    const handleSendMessage = async (
        content: string,
        attachments?: File[],
        replyToId?: number,
    ) => {
        await send(content, attachments, replyToId);
    };

    // Handle opening the edit message dialog
    const handleEditMessage = (message: ChatMessage) => {
        setEditingMessage(message);
        setEditContent(message.content || '');
    };

    // Handle saving the edited message
    const handleSaveEdit = async () => {
        if (!editingMessage || !editContent.trim()) return;

        setIsEditing(true);
        try {
            await edit(editingMessage.id, editContent.trim());
            setEditingMessage(null);
            setEditContent('');
        } catch (err) {
            console.error('Failed to edit message:', err);
        } finally {
            setIsEditing(false);
        }
    };

    // Get the appropriate emoji picker theme based on the current appearance
    const getEmojiPickerTheme = (): Theme => {
        if (appearance === 'system') {
            return window.matchMedia('(prefers-color-scheme: dark)').matches
                ? Theme.DARK
                : Theme.LIGHT;
        }
        return appearance === 'dark' ? Theme.DARK : Theme.LIGHT;
    };

    // Handle emoji selection in edit modal
    const handleEditEmojiClick = (emojiData: EmojiClickData) => {
        const textarea = document.getElementById(
            'edit-message-textarea',
        ) as HTMLTextAreaElement;
        if (textarea) {
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const currentValue = textarea.value;
            const emoji = emojiData.emoji;
            const newValue =
                currentValue.substring(0, start) +
                emoji +
                currentValue.substring(end);
            setEditContent(newValue);

            // Move cursor after emoji
            setTimeout(() => {
                textarea.setSelectionRange(
                    start + emoji.length,
                    start + emoji.length,
                );
                textarea.focus();
            }, 0);
        }
        setEditEmojiOpen(false);
    };

    const handleStartConversation = async (userId: number) => {
        const conversation = await startPrivateChat(userId);
        setSelectedConversation(conversation);
        // Navigate to the new conversation URL
        if (conversation.uuid) {
            router.visit(chatShowPage(conversation.uuid).url, {
                preserveState: true,
                preserveScroll: true,
            });
        }
    };

    const handleCreateGroup = async (
        name: string,
        members: number[],
        description?: string,
    ) => {
        const conversation = await createGroupChat(name, members, description);
        setSelectedConversation(conversation);
        // Navigate to the new conversation URL
        if (conversation.uuid) {
            router.visit(chatShowPage(conversation.uuid).url, {
                preserveState: true,
                preserveScroll: true,
            });
        }
    };

    const handleLeaveGroup = async () => {
        try {
            await leaveGroup();
            setSelectedConversation(null);
            removeConversation(selectedConversation?.id || 0);
            // Use replace to avoid back button issues, and don't preserve state
            // so mobile view properly resets to show conversation list
            router.visit(chatIndex().url, { replace: true });
        } catch (err) {
            console.error('Failed to leave group:', err);
        }
    };

    const handleToggleMute = async (muted: boolean) => {
        try {
            await toggleMute(muted);
        } catch (err) {
            console.error('Failed to toggle mute:', err);
        }
    };

    // Track when navigating to a specific message to prevent auto-scroll interference
    const [isNavigatingToMessage, setIsNavigatingToMessage] =
        React.useState(false);

    // Handle scroll to a specific message (for search results)
    const handleScrollToMessage = React.useCallback(
        async (messageId: number): Promise<void> => {
            // Helper function to scroll to element and highlight it
            const scrollToAndHighlight = (element: Element) => {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                element.classList.add(
                    'ring-2',
                    'ring-primary',
                    'ring-offset-2',
                    'rounded-lg',
                );
                setTimeout(() => {
                    element.classList.remove(
                        'ring-2',
                        'ring-primary',
                        'ring-offset-2',
                        'rounded-lg',
                    );
                }, 2000);
            };

            // Helper function to wait for element to appear in DOM with retries
            const waitForElement = (
                selector: string,
                maxAttempts: number = 30,
                interval: number = 100,
            ): Promise<Element | null> => {
                return new Promise((resolve) => {
                    let attempts = 0;
                    const check = () => {
                        const element = document.querySelector(selector);
                        if (element) {
                            resolve(element);
                            return;
                        }
                        attempts++;
                        if (attempts >= maxAttempts) {
                            resolve(null);
                            return;
                        }
                        setTimeout(check, interval);
                    };
                    check();
                });
            };

            // First, check if the message is already in the DOM
            const messageElement = document.querySelector(
                `[data-message-id="${messageId}"]`,
            );
            if (messageElement) {
                scrollToAndHighlight(messageElement);
                return;
            }

            // Set flag BEFORE loading to prevent auto-scroll from firing
            setIsNavigatingToMessage(true);

            try {
                // Message not in DOM - need to load messages until we have it
                const result = await loadMessagesUntil(messageId);

                if (result.success) {
                    // Wait for React to render the new messages with retry mechanism
                    const element = await waitForElement(
                        `[data-message-id="${messageId}"]`,
                    );
                    if (element) {
                        // Small delay to let React finish rendering, then scroll
                        await new Promise((resolve) => setTimeout(resolve, 50));
                        scrollToAndHighlight(element);
                        // Final scroll after a short delay to ensure correct position
                        await new Promise((resolve) =>
                            setTimeout(resolve, 500),
                        );
                        element.scrollIntoView({
                            behavior: 'instant',
                            block: 'center',
                        });
                    }
                }
            } finally {
                // Clear the flag after navigation completes
                // Use timeout to ensure React has finished all re-renders
                setTimeout(() => {
                    setIsNavigatingToMessage(false);
                }, 1000);
            }
        },
        [loadMessagesUntil],
    );

    // Handle adding members to group
    const handleAddMembers = async (userIds: number[]) => {
        if (!selectedConversation?.uuid) return;

        const response = await fetch(
            addParticipants(selectedConversation.uuid).url,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                    Accept: 'application/json',
                },
                body: JSON.stringify({ user_ids: userIds }),
            },
        );

        if (!response.ok) {
            throw new Error('Failed to add members');
        }

        const data = await response.json();
        // Update the selected conversation with new data
        if (data.conversation) {
            setSelectedConversation(data.conversation);
            updateConversation(data.conversation);
        }
        // Add the system message to the chat (for sender's view)
        // Note: The broadcast will handle this for other participants
        if (data.system_message) {
            addMessage(data.system_message);
        }
    };

    // Handle removing a member from group
    const handleRemoveMember = async (userId: number) => {
        if (!selectedConversation?.uuid) return;

        const response = await fetch(
            removeParticipant({
                conversation: selectedConversation.uuid,
                userToRemove: userId,
            }).url,
            {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                    Accept: 'application/json',
                },
            },
        );

        if (!response.ok) {
            throw new Error('Failed to remove member');
        }

        const data = await response.json();
        // Update the selected conversation with new data
        if (data.conversation) {
            setSelectedConversation(data.conversation);
            updateConversation(data.conversation);
        }
    };

    // Handle updating participant role
    const handleUpdateRole = async (
        userId: number,
        role: 'member' | 'admin',
    ) => {
        if (!selectedConversation?.uuid) return;

        const response = await fetch(
            updateParticipantRole({
                conversation: selectedConversation.uuid,
                targetUser: userId,
            }).url,
            {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': getXsrfToken(),
                    Accept: 'application/json',
                },
                body: JSON.stringify({ role }),
            },
        );

        if (!response.ok) {
            throw new Error('Failed to update role');
        }

        const data = await response.json();
        // Update the selected conversation with new data
        if (data.conversation) {
            setSelectedConversation(data.conversation);
            updateConversation(data.conversation);
        }
        // Add the system message to the chat (for sender's view)
        if (data.system_message) {
            addMessage(data.system_message);
        }
    };

    // Handle updating group info (name, description, avatar)
    const handleUpdateGroup = async (data: {
        name?: string;
        description?: string;
        avatar?: File;
    }) => {
        if (!selectedConversation?.uuid) return;

        const formData = new FormData();
        if (data.name) formData.append('name', data.name);
        if (data.description !== undefined)
            formData.append('description', data.description || '');
        if (data.avatar) formData.append('avatar', data.avatar);
        // Laravel needs PUT method for this route - use POST with _method for file uploads
        formData.append('_method', 'PUT');

        const response = await fetch(
            updateGroup(selectedConversation.uuid).url,
            {
                method: 'POST', // Use POST with _method for file uploads (Laravel handles this)
                headers: {
                    'X-XSRF-TOKEN': getXsrfToken(),
                    Accept: 'application/json',
                },
                body: formData,
            },
        );

        if (!response.ok) {
            throw new Error('Failed to update group');
        }

        const result = await response.json();
        // Update the selected conversation with new data in real-time
        if (result.conversation) {
            setSelectedConversation(result.conversation);
            updateConversation(result.conversation);
        }
        // Add the system message to the chat (for sender's view)
        // Note: The broadcast will handle this for other participants
        if (result.system_message) {
            addMessage(result.system_message);
        }
    };

    // Handle deleting a group (owner only)
    const handleDeleteGroup = async () => {
        if (!selectedConversation?.uuid) return;

        const response = await fetch(
            deleteGroup(selectedConversation.uuid).url,
            {
                method: 'DELETE',
                headers: {
                    'X-XSRF-TOKEN': getXsrfToken(),
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
            },
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to delete group');
        }

        // Navigate back to conversations list after deletion
        setSelectedConversation(null);
        router.visit(chatIndex().url, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} hideRightSidebar>
            <Head title="Messages" />

            <div className="h-full w-full overflow-hidden">
                <ChatLayout
                    conversations={
                        conversations.length > 0
                            ? conversations
                            : safeInitialConversations
                    }
                    selectedConversation={enrichedSelectedConversation}
                    messages={messages}
                    currentUser={currentUser}
                    typingUsers={typingUsers}
                    hasMoreMessages={hasMore}
                    isLoadingMessages={isLoadingMessages}
                    isLoadingConversations={isLoadingConversations}
                    replyTo={replyTo}
                    onSelectConversation={handleSelectConversation}
                    onSendMessage={handleSendMessage}
                    onEditMessage={handleEditMessage}
                    onDeleteMessage={remove}
                    onReply={setReplyTo}
                    onCancelReply={() => setReplyTo(null)}
                    onLoadMoreMessages={loadMore}
                    onTyping={sendTyping}
                    isNavigatingToMessage={isNavigatingToMessage}
                    onCreateGroup={() => setShowCreateGroup(true)}
                    onStartConversation={() => setShowNewConversation(true)}
                    onLeaveGroup={handleLeaveGroup}
                    onToggleMute={handleToggleMute}
                    onSearchMessages={searchInConversation}
                    onScrollToMessage={handleScrollToMessage}
                    onAddMembers={handleAddMembers}
                    onRemoveMember={handleRemoveMember}
                    onUpdateRole={handleUpdateRole}
                    onUpdateGroup={handleUpdateGroup}
                    onDeleteGroup={handleDeleteGroup}
                    onBack={() => {
                        setSelectedConversation(null);
                        router.visit(chatIndex().url, {
                            preserveState: true,
                            preserveScroll: true,
                        });
                    }}
                />
            </div>

            {/* New Conversation Dialog */}
            <NewConversationDialog
                open={showNewConversation}
                onOpenChange={setShowNewConversation}
                onStartConversation={handleStartConversation}
            />

            {/* Create Group Dialog */}
            <CreateGroupDialog
                open={showCreateGroup}
                onOpenChange={setShowCreateGroup}
                onCreateGroup={handleCreateGroup}
            />

            {/* Edit Message Dialog */}
            <Dialog
                open={!!editingMessage}
                onOpenChange={(open) => !open && setEditingMessage(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit Message</DialogTitle>
                        <DialogDescription>
                            Make changes to your message below.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="relative">
                            <Textarea
                                id="edit-message-textarea"
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                placeholder="Enter your message..."
                                className="min-h-[100px]"
                            />
                            <Popover
                                open={editEmojiOpen}
                                onOpenChange={setEditEmojiOpen}
                            >
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="absolute right-1 bottom-1 !h-8 !w-8"
                                    >
                                        <Smile className="!h-5 !w-5" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                    side="top"
                                    align="end"
                                    className="w-auto border-0 p-0 [&_.epr-body]:touch-pan-y"
                                >
                                    <EmojiPicker
                                        onEmojiClick={handleEditEmojiClick}
                                        theme={getEmojiPickerTheme()}
                                        emojiStyle={EmojiStyle.APPLE}
                                        height={400}
                                        width={350}
                                        searchPlaceHolder="Search emoji..."
                                        previewConfig={{
                                            showPreview: false,
                                        }}
                                        lazyLoadEmojis={true}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setEditingMessage(null)}
                            disabled={isEditing}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSaveEdit}
                            disabled={isEditing || !editContent.trim()}
                        >
                            {isEditing ? (
                                <>
                                    <Loader2 className="mr-2 !h-4 !w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                'Save Changes'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
