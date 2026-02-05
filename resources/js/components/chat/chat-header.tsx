import { searchUsers } from '@/actions/App/Http/Controllers/ChatController';
import { BulkMatchUsersModal } from '@/components/chat/bulk-match-users-modal';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { type User } from '@/types';
import {
    type BulkMatchedUser,
    type ChatConversation,
    type ChatMessage,
    type ChatParticipant,
    type SearchUsersResponse,
} from '@/types/chat';
import {
    Bell,
    BellOff,
    Camera,
    Check,
    ChevronLeft,
    ClipboardPaste,
    Crown,
    Edit2,
    Loader2,
    LogOut,
    MoreVertical,
    Search,
    Settings,
    Shield,
    Trash2,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import * as React from 'react';

// Search result user type (simplified from full User)
type SearchUser = Pick<
    User,
    'id' | 'name' | 'avatar' | 'username' | 'email'
> & { avatar_url?: string };

interface ChatHeaderProps {
    conversation: ChatConversation;
    currentUser: User;
    onBack?: () => void;
    onAddMembers?: (userIds: number[]) => Promise<void>;
    onRemoveMember?: (userId: number) => Promise<void>;
    onUpdateRole?: (userId: number, role: 'member' | 'admin') => Promise<void>;
    onUpdateGroup?: (data: {
        name?: string;
        description?: string;
        avatar?: File;
    }) => Promise<void>;
    onLeave?: () => Promise<void>;
    onDelete?: () => Promise<void>;
    onBlock?: (userId: number) => Promise<void>;
    onToggleMute?: (muted: boolean) => Promise<void>;
    onSearchMessages?: (query: string) => Promise<ChatMessage[]>;
    onScrollToMessage?: (messageId: number) => Promise<void> | void;
    showBackButton?: boolean;
}

function ParticipantItem({
    participant,
    currentUser,
    isAdmin,
    isOwner,
    onRemove,
    onUpdateRole,
}: {
    participant: ChatParticipant;
    currentUser: User;
    isAdmin: boolean;
    isOwner: boolean;
    onRemove?: () => void;
    onUpdateRole?: (role: 'member' | 'admin') => void;
}) {
    const isCurrentUser = participant.user_id === currentUser.id;
    const canManage =
        isOwner && !isCurrentUser && !participant.role.includes('owner');

    const initials =
        participant.user?.name
            ?.split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) || '??';

    return (
        <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                    {(participant.user?.avatar_url ||
                        (participant.user?.avatar && participant.user.avatar.trim())) && (
                        <AvatarImage
                            src={String(
                                participant.user.avatar_url ||
                                    `/storage/${participant.user.avatar}`,
                            )}
                            alt={participant.user.name}
                        />
                    )}
                    <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <div>
                    <div className="flex items-center gap-2">
                        <span className="font-medium">
                            {participant.user?.name}
                        </span>
                        {participant.role === 'owner' && (
                            <Badge variant="secondary" className="gap-1">
                                <Crown className="!h-3 !w-3" />
                                Owner
                            </Badge>
                        )}
                        {participant.role === 'admin' && (
                            <Badge variant="outline" className="gap-1">
                                <Shield className="!h-3 !w-3" />
                                Admin
                            </Badge>
                        )}
                        {isCurrentUser && (
                            <span className="text-xs text-muted-foreground">
                                (You)
                            </span>
                        )}
                    </div>
                    {(participant.user as { username?: string }).username && (
                        <p className="text-sm text-muted-foreground">
                            @
                            {
                                (participant.user as { username?: string })
                                    .username
                            }
                        </p>
                    )}
                </div>
            </div>

            {canManage && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="!h-8 !w-8"
                        >
                            <MoreVertical className="!h-4 !w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {participant.role === 'member' ? (
                            <DropdownMenuItem
                                onClick={() => onUpdateRole?.('admin')}
                            >
                                <Shield className="mr-2 !h-4 !w-4" />
                                Make Admin
                            </DropdownMenuItem>
                        ) : participant.role === 'admin' ? (
                            <DropdownMenuItem
                                onClick={() => onUpdateRole?.('member')}
                            >
                                <Shield className="mr-2 !h-4 !w-4" />
                                Remove Admin
                            </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onClick={onRemove}
                            className="text-destructive"
                        >
                            <Trash2 className="mr-2 !h-4 !w-4" />
                            Remove from Group
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </div>
    );
}

// Add Members Dialog Component
function AddMembersDialog({
    open,
    onOpenChange,
    onAddMembers,
    existingParticipantIds,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onAddMembers: (userIds: number[]) => Promise<void>;
    existingParticipantIds: number[];
}) {
    const [searchQuery, setSearchQuery] = React.useState('');
    const [searchResults, setSearchResults] = React.useState<SearchUser[]>([]);
    const [selectedUsers, setSelectedUsers] = React.useState<number[]>([]);
    const [selectedUserDetails, setSelectedUserDetails] = React.useState<
        Map<number, { name: string; avatar_url?: string }>
    >(new Map());
    const [isSearching, setIsSearching] = React.useState(false);
    const [isAdding, setIsAdding] = React.useState(false);
    const [showBulkMatchModal, setShowBulkMatchModal] = React.useState(false);

    // Debounced search
    React.useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults([]);
            return;
        }

        const timer = setTimeout(async () => {
            setIsSearching(true);
            try {
                const url = new URL(searchUsers().url, window.location.origin);
                url.searchParams.set('q', searchQuery);
                const response = await fetch(url.toString());
                const data: SearchUsersResponse = await response.json();
                // Filter out existing participants
                const filteredUsers = data.users.filter(
                    (user) => !existingParticipantIds.includes(user.id),
                );
                setSearchResults(filteredUsers);
            } catch (err) {
                console.error('Error searching users:', err);
            } finally {
                setIsSearching(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [searchQuery, existingParticipantIds]);

    const toggleUser = (userId: number, userDetails?: { name: string; avatar_url?: string }) => {
        setSelectedUsers((prev) => {
            if (prev.includes(userId)) {
                setSelectedUserDetails((prevDetails) => {
                    const newDetails = new Map(prevDetails);
                    newDetails.delete(userId);
                    return newDetails;
                });
                return prev.filter((id) => id !== userId);
            } else {
                if (userDetails) {
                    setSelectedUserDetails((prevDetails) => {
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
        users.forEach((user) => {
            if (!selectedUsers.includes(user.id) && !existingParticipantIds.includes(user.id)) {
                setSelectedUsers((prev) => [...prev, user.id]);
                setSelectedUserDetails((prevDetails) => {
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

    const removeUser = (userId: number) => {
        setSelectedUsers((prev) => prev.filter((id) => id !== userId));
        setSelectedUserDetails((prevDetails) => {
            const newDetails = new Map(prevDetails);
            newDetails.delete(userId);
            return newDetails;
        });
    };

    const handleAdd = async () => {
        if (selectedUsers.length === 0) return;
        setIsAdding(true);
        try {
            await onAddMembers(selectedUsers);
            onOpenChange(false);
            setSelectedUsers([]);
            setSelectedUserDetails(new Map());
            setSearchQuery('');
            setSearchResults([]);
        } catch (err) {
            console.error('Error adding members:', err);
        } finally {
            setIsAdding(false);
        }
    };

    const handleClose = () => {
        onOpenChange(false);
        setSelectedUsers([]);
        setSelectedUserDetails(new Map());
        setSearchQuery('');
        setSearchResults([]);
    };

    return (
        <>
            <Dialog open={open} onOpenChange={handleClose}>
                <DialogContent className="bg-background sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add Members</DialogTitle>
                        <DialogDescription>
                            Search for users to add to the group
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        {/* Search input with bulk option */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label className="text-sm font-medium">
                                    Search Users
                                </Label>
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
                            <div className="relative">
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
                        </div>

                        {/* Selected users chips */}
                        {selectedUsers.length > 0 && (
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground">
                                    Selected ({selectedUsers.length})
                                </p>
                                <div className="flex max-h-20 flex-wrap gap-2 overflow-y-auto">
                                    {selectedUsers.map((userId) => {
                                        const details =
                                            selectedUserDetails.get(userId);
                                        return (
                                            <div
                                                key={userId}
                                                className="flex items-center gap-1.5 rounded-full bg-primary/10 py-1 pr-1.5 pl-1.5 text-xs font-medium text-primary"
                                            >
                                                <Avatar className="!h-5 !w-5">
                                                    <AvatarImage
                                                        src={
                                                            details?.avatar_url ||
                                                            '/default-avatar.svg'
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
                                                        `User ${userId}`}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeUser(userId)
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

                        {/* Search results */}
                        <div className="h-[200px] overflow-y-auto">
                            {isSearching ? (
                                <div className="flex items-center justify-center py-8">
                                    <Loader2 className="!h-6 !w-6 animate-spin text-muted-foreground" />
                                </div>
                            ) : searchResults.length > 0 ? (
                                <div className="space-y-1">
                                    {searchResults.map((user) => (
                                        <div
                                            key={user.id}
                                            className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-muted"
                                            onClick={() =>
                                                toggleUser(user.id, {
                                                    name: user.name,
                                                    avatar_url:
                                                        user.avatar_url ||
                                                        (user.avatar &&
                                                        user.avatar.trim()
                                                            ? `/storage/${user.avatar}`
                                                            : undefined),
                                                })
                                            }
                                        >
                                            <Checkbox
                                                checked={selectedUsers.includes(
                                                    user.id,
                                                )}
                                                onCheckedChange={() =>
                                                    toggleUser(user.id, {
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
                                                {(user.avatar_url ||
                                                    (user.avatar &&
                                                        user.avatar.trim())) && (
                                                    <AvatarImage
                                                        src={String(
                                                            user.avatar_url ||
                                                                `/storage/${user.avatar}`,
                                                        )}
                                                        alt={user.name}
                                                    />
                                                )}
                                                <AvatarFallback>
                                                    {user.name
                                                        .split(' ')
                                                        .map((n) => n[0])
                                                        .join('')
                                                        .toUpperCase()
                                                        .slice(0, 2)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate font-medium">
                                                    {user.name}
                                                </p>
                                                <p className="truncate text-sm text-muted-foreground">
                                                    {user.email}
                                                </p>
                                            </div>
                                            {selectedUsers.includes(
                                                user.id,
                                            ) && (
                                                <Check className="!h-4 !w-4 text-primary" />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : searchQuery ? (
                                <div className="py-8 text-center text-muted-foreground">
                                    No users found
                                </div>
                            ) : (
                                <div className="py-8 text-center text-muted-foreground">
                                    Type to search for users
                                </div>
                            )}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={handleClose}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleAdd}
                            disabled={selectedUsers.length === 0 || isAdding}
                        >
                            {isAdding ? (
                                <>
                                    <Loader2 className="mr-2 !h-4 !w-4 animate-spin" />
                                    Adding...
                                </>
                            ) : (
                                <>
                                    <UserPlus className="mr-2 !h-4 !w-4" />
                                    Add{' '}
                                    {selectedUsers.length > 0
                                        ? `(${selectedUsers.length})`
                                        : ''}
                                </>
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
                existingMemberIds={[...existingParticipantIds, ...selectedUsers]}
            />
        </>
    );
}

function GroupSettingsSheet({
    conversation,
    currentUser,
    onUpdateGroup,
    onAddMembers,
    onRemoveMember,
    onUpdateRole,
    onLeave,
    onDelete,
}: {
    conversation: ChatConversation;
    currentUser: User;
    onUpdateGroup?: (data: {
        name?: string;
        description?: string;
        avatar?: File;
    }) => Promise<void>;
    onAddMembers?: (userIds: number[]) => Promise<void>;
    onRemoveMember?: (userId: number) => Promise<void>;
    onUpdateRole?: (userId: number, role: 'member' | 'admin') => Promise<void>;
    onLeave?: () => Promise<void>;
    onDelete?: () => Promise<void>;
}) {
    const [isEditing, setIsEditing] = React.useState(false);
    const [name, setName] = React.useState(conversation.name || '');
    const [description, setDescription] = React.useState(
        conversation.description || '',
    );
    const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
    const [showLeaveConfirm, setShowLeaveConfirm] = React.useState(false);
    const [showAddMembers, setShowAddMembers] = React.useState(false);
    const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = React.useState<string | null>(
        null,
    );
    const [isUploadingAvatar, setIsUploadingAvatar] = React.useState(false);
    const avatarInputRef = React.useRef<HTMLInputElement>(null);

    const isAdmin =
        conversation.current_user_role === 'admin' ||
        conversation.current_user_role === 'owner';
    const isOwner = conversation.current_user_role === 'owner';

    // Get existing participant IDs for Add Members dialog
    const existingParticipantIds = React.useMemo(
        () => conversation.participants?.map((p) => p.user_id) || [],
        [conversation.participants],
    );

    const handleSave = async () => {
        if (onUpdateGroup) {
            await onUpdateGroup({ name, description });
            setIsEditing(false);
        }
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setAvatarFile(file);
            // Create preview
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleAvatarUpload = async () => {
        if (!avatarFile || !onUpdateGroup) return;
        setIsUploadingAvatar(true);
        try {
            await onUpdateGroup({ avatar: avatarFile });
            setAvatarFile(null);
            setAvatarPreview(null);
        } catch (err) {
            console.error('Error uploading avatar:', err);
        } finally {
            setIsUploadingAvatar(false);
        }
    };

    const handleCancelAvatarUpload = () => {
        setAvatarFile(null);
        setAvatarPreview(null);
        if (avatarInputRef.current) {
            avatarInputRef.current.value = '';
        }
    };

    return (
        <>
            <SheetContent className="w-full overflow-y-auto sm:max-w-md">
                <SheetHeader>
                    <SheetTitle>Group Settings</SheetTitle>
                    <SheetDescription>
                        Manage group details and members
                    </SheetDescription>
                </SheetHeader>

                <div className="mx-4 mt-6 space-y-6">
                    {/* Group Info */}
                    <div className="flex flex-col items-center">
                        {/* Avatar with upload capability */}
                        <div className="relative">
                            <Avatar className="h-20 w-20">
                                {avatarPreview ? (
                                    <AvatarImage
                                        src={avatarPreview}
                                        alt="Preview"
                                    />
                                ) : conversation.avatar_url ? (
                                    <AvatarImage
                                        src={conversation.avatar_url}
                                        alt={conversation.name || ''}
                                    />
                                ) : null}
                                <AvatarFallback className="text-2xl">
                                    <Users className="!h-8 !w-8" />
                                </AvatarFallback>
                            </Avatar>
                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        avatarInputRef.current?.click()
                                    }
                                    className="absolute right-0 bottom-0 rounded-full bg-primary p-1.5 text-primary-foreground shadow-md transition-colors hover:bg-primary/90"
                                >
                                    <Camera className="h-3.5 w-3.5" />
                                </button>
                            )}
                            <input
                                ref={avatarInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleAvatarChange}
                                className="hidden"
                            />
                        </div>

                        {/* Avatar upload actions */}
                        {avatarPreview && (
                            <div className="mt-3 flex gap-2">
                                <Button
                                    size="sm"
                                    onClick={handleAvatarUpload}
                                    disabled={isUploadingAvatar}
                                >
                                    {isUploadingAvatar ? (
                                        <>
                                            <Loader2 className="mr-1 !h-3 !w-3 animate-spin" />
                                            Uploading...
                                        </>
                                    ) : (
                                        <>
                                            <Check className="mr-1 !h-3 !w-3" />
                                            Save
                                        </>
                                    )}
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={handleCancelAvatarUpload}
                                    disabled={isUploadingAvatar}
                                >
                                    <X className="mr-1 !h-3 !w-3" />
                                    Cancel
                                </Button>
                            </div>
                        )}

                        {isEditing ? (
                            <div className="mt-4 w-full space-y-3">
                                <div>
                                    <Label htmlFor="name">Group Name</Label>
                                    <Input
                                        id="name"
                                        value={name}
                                        onChange={(e) =>
                                            setName(e.target.value)
                                        }
                                        placeholder="Enter group name"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="description">
                                        Description
                                    </Label>
                                    <Textarea
                                        id="description"
                                        value={description}
                                        onChange={(e) =>
                                            setDescription(e.target.value)
                                        }
                                        placeholder="Enter group description"
                                        rows={3}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        onClick={handleSave}
                                        className="flex-1"
                                    >
                                        Save
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => setIsEditing(false)}
                                        className="flex-1"
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <h3 className="mt-3 text-lg font-semibold">
                                    {conversation.name}
                                </h3>
                                {conversation.description && (
                                    <p className="text-center text-sm text-muted-foreground">
                                        {conversation.description}
                                    </p>
                                )}
                                {isAdmin && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="mt-2"
                                        onClick={() => setIsEditing(true)}
                                    >
                                        <Edit2 className="mr-1 !h-4 !w-4" />
                                        Edit
                                    </Button>
                                )}
                            </>
                        )}
                    </div>

                    <Separator />

                    {/* Members */}
                    <div>
                        <div className="mb-3 flex items-center justify-between">
                            <h4 className="font-medium">
                                Members (
                                {conversation.participants_count ??
                                    conversation.participants?.length ??
                                    0}
                                )
                            </h4>
                            {isAdmin && onAddMembers && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setShowAddMembers(true)}
                                >
                                    <UserPlus className="mr-1 !h-4 !w-4" />
                                    Add
                                </Button>
                            )}
                        </div>
                        <div className="space-y-1">
                            {conversation.participants?.map((participant) => (
                                <ParticipantItem
                                    key={participant.id}
                                    participant={participant}
                                    currentUser={currentUser}
                                    isAdmin={isAdmin}
                                    isOwner={isOwner}
                                    onRemove={
                                        onRemoveMember
                                            ? () =>
                                                  onRemoveMember(
                                                      participant.user_id,
                                                  )
                                            : undefined
                                    }
                                    onUpdateRole={
                                        onUpdateRole
                                            ? (role) =>
                                                  onUpdateRole(
                                                      participant.user_id,
                                                      role,
                                                  )
                                            : undefined
                                    }
                                />
                            ))}
                        </div>
                    </div>

                    <Separator />

                    {/* Actions */}
                    <div className="flex flex-row gap-2">
                        <Button
                            variant="outline"
                            className="w-full justify-start text-destructive"
                            onClick={() => setShowLeaveConfirm(true)}
                        >
                            <LogOut className="mr-2 !h-4 !w-4" />
                            Leave Group
                        </Button>
                        {isOwner && onDelete && (
                            <Button
                                variant="destructive"
                                className="w-full justify-start"
                                onClick={() => setShowDeleteConfirm(true)}
                            >
                                <Trash2 className="mr-2 !h-4 !w-4" />
                                Delete Group
                            </Button>
                        )}
                    </div>
                </div>
            </SheetContent>

            {/* Leave confirmation */}
            <Dialog open={showLeaveConfirm} onOpenChange={setShowLeaveConfirm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Leave Group?</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to leave "{conversation.name}
                            "? You will no longer receive messages from this
                            group.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowLeaveConfirm(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={async () => {
                                await onLeave?.();
                                setShowLeaveConfirm(false);
                            }}
                        >
                            Leave Group
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <Dialog
                open={showDeleteConfirm}
                onOpenChange={setShowDeleteConfirm}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Group?</DialogTitle>
                        <DialogDescription>
                            This action cannot be undone. All messages and files
                            in this group will be permanently deleted.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowDeleteConfirm(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={async () => {
                                await onDelete?.();
                                setShowDeleteConfirm(false);
                            }}
                        >
                            Delete Group
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Add Members Dialog */}
            {onAddMembers && (
                <AddMembersDialog
                    open={showAddMembers}
                    onOpenChange={setShowAddMembers}
                    onAddMembers={onAddMembers}
                    existingParticipantIds={existingParticipantIds}
                />
            )}
        </>
    );
}

export function ChatHeader({
    conversation,
    currentUser,
    onBack,
    onAddMembers,
    onRemoveMember,
    onUpdateRole,
    onUpdateGroup,
    onLeave,
    onDelete,
    onBlock,
    onToggleMute,
    onSearchMessages,
    onScrollToMessage,
    showBackButton,
}: ChatHeaderProps) {
    const isGroup = conversation.type === 'group';
    const displayName = conversation.name || 'Unknown';
    const initials = displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    // Search state
    const [isSearching, setIsSearching] = React.useState(false);
    const [searchQuery, setSearchQuery] = React.useState('');
    const [searchResults, setSearchResults] = React.useState<ChatMessage[]>([]);
    const [isSearchLoading, setIsSearchLoading] = React.useState(false);
    const [isNavigatingToMessage, setIsNavigatingToMessage] =
        React.useState(false);

    const otherParticipant = !isGroup
        ? conversation.participants?.find((p) => p.user_id !== currentUser.id)
        : null;

    // Use participants_count from server (always accurate) or fallback to array length
    const participantCount =
        conversation.participants_count ??
        conversation.participants?.length ??
        0;

    // Handle search
    const handleSearch = React.useCallback(
        async (query: string) => {
            setSearchQuery(query);
            if (!query || query.length < 1 || !onSearchMessages) {
                setSearchResults([]);
                return;
            }
            setIsSearchLoading(true);
            try {
                const results = await onSearchMessages(query);
                setSearchResults(results);
            } catch (err) {
                console.error('Search error:', err);
                setSearchResults([]);
            } finally {
                setIsSearchLoading(false);
            }
        },
        [onSearchMessages],
    );

    // Handle mute toggle
    const handleMuteToggle = React.useCallback(async () => {
        if (!onToggleMute) return;
        try {
            await onToggleMute(!conversation.is_muted);
        } catch (err) {
            console.error('Mute toggle error:', err);
        }
    }, [onToggleMute, conversation.is_muted]);

    // When searching, show search bar instead of normal header
    if (isSearching) {
        return (
            <div className="flex flex-col border-b">
                <div className="flex items-center gap-2 px-4 py-3">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                            setIsSearching(false);
                            setSearchQuery('');
                            setSearchResults([]);
                        }}
                        className="shrink-0"
                    >
                        <X className="!h-5 !w-5" />
                    </Button>
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 !h-4 !w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="text"
                            placeholder="Search messages..."
                            value={searchQuery}
                            onChange={(e) => handleSearch(e.target.value)}
                            className="pl-9"
                            autoFocus
                        />
                    </div>
                </div>
                {/* Search results */}
                {searchQuery && (
                    <div className="relative max-h-[300px] overflow-y-auto border-t">
                        {isSearchLoading ? (
                            <div className="flex items-center justify-center py-4">
                                <div className="!h-5 !w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                            </div>
                        ) : searchResults.length > 0 ? (
                            <div className="divide-y">
                                {isNavigatingToMessage && (
                                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 backdrop-blur-sm">
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="!h-8 !w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                                            <span className="text-sm text-muted-foreground">
                                                Loading messages...
                                            </span>
                                        </div>
                                    </div>
                                )}
                                {searchResults.map((message) => (
                                    <div
                                        key={message.id}
                                        className="cursor-pointer px-4 py-2 hover:bg-muted"
                                        onClick={async () => {
                                            setIsNavigatingToMessage(true);
                                            try {
                                                await onScrollToMessage?.(
                                                    message.id,
                                                );
                                            } finally {
                                                setIsNavigatingToMessage(false);
                                                setIsSearching(false);
                                                setSearchQuery('');
                                                setSearchResults([]);
                                            }
                                        }}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium">
                                                {message.user?.name ||
                                                    'Unknown'}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {new Date(
                                                    message.created_at,
                                                ).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <p className="line-clamp-2 text-sm text-muted-foreground">
                                            {message.content}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-4 text-center text-sm text-muted-foreground">
                                No messages found
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="flex items-center gap-3 border-b bg-card/30 sm:px-4 py-3">
            {/* Back button (mobile) */}
            {showBackButton && onBack && (
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={onBack}
                    className="shrink-0"
                >
                    <ChevronLeft className="!h-5 !w-5" />
                </Button>
            )}

            {/* Avatar */}

            <Avatar className="h-10 w-10">
                {/* Group avatar - use avatar_url or construct from avatar path */}
                {isGroup && (conversation.avatar_url || (conversation.avatar && conversation.avatar.trim())) ? (
                    <AvatarImage
                        src={
                            conversation.avatar_url ||
                            `/storage/${conversation.avatar}`
                        }
                        alt={displayName}
                    />
                ) : !isGroup &&
                  (otherParticipant?.user?.avatar_url ||
                      (otherParticipant?.user?.avatar && otherParticipant.user.avatar.trim())) ? (
                    <AvatarImage
                        src={String(
                            otherParticipant.user.avatar_url ||
                                `/storage/${otherParticipant.user.avatar}`,
                        )}
                        alt={displayName}
                    />
                ) : null}
                <AvatarFallback>
                    {isGroup ? (
                        <Users className="!h-10 !w-10" />
                    ) : (
                        <img
                            src="/default-avatar.svg"
                            alt={displayName}
                            className="h-10 w-10 rounded-full object-cover"
                        />
                    )}
                </AvatarFallback>
            </Avatar>

            {/* Info */}
            <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold">{displayName}</h3>
                <p className="text-xs text-muted-foreground">
                    {isGroup
                        ? `${participantCount} members`
                        : otherParticipant?.user?.email ||
                          'Private conversation'}
                </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1">
                {/* Search button - for both group and private chats */}
                {onSearchMessages && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsSearching(true)}
                        title="Search in conversation"
                    >
                        <Search className="!h-5 !w-5" />
                    </Button>
                )}

                {isGroup ? (
                    <>
                        {/* Mute button for groups */}
                        {onToggleMute && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={handleMuteToggle}
                                title={
                                    conversation.is_muted ? 'Unmute' : 'Mute'
                                }
                            >
                                {conversation.is_muted ? (
                                    <BellOff className="!h-5 !w-5" />
                                ) : (
                                    <Bell className="!h-5 !w-5" />
                                )}
                            </Button>
                        )}
                        {/* Settings sheet for groups */}
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button variant="ghost" size="icon">
                                    <Settings className="!h-5 !w-5" />
                                </Button>
                            </SheetTrigger>
                            <GroupSettingsSheet
                                conversation={conversation}
                                currentUser={currentUser}
                                onUpdateGroup={onUpdateGroup}
                                onAddMembers={onAddMembers}
                                onRemoveMember={onRemoveMember}
                                onUpdateRole={onUpdateRole}
                                onLeave={onLeave}
                                onDelete={onDelete}
                            />
                        </Sheet>
                    </>
                ) : (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <MoreVertical className="!h-5 !w-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                onClick={() => setIsSearching(true)}
                            >
                                <Search className="mr-2 !h-4 !w-4" />
                                Search in conversation
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() =>
                                    onToggleMute?.(!conversation.is_muted)
                                }
                            >
                                {conversation.is_muted ? (
                                    <>
                                        <Bell className="mr-2 !h-4 !w-4" />
                                        Unmute
                                    </>
                                ) : (
                                    <>
                                        <BellOff className="mr-2 !h-4 !w-4" />
                                        Mute
                                    </>
                                )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {otherParticipant && onBlock && (
                                <DropdownMenuItem
                                    onClick={() =>
                                        onBlock(otherParticipant.user_id)
                                    }
                                    className="text-destructive"
                                >
                                    <Trash2 className="mr-2 !h-4 !w-4" />
                                    Block User
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
        </div>
    );
}
