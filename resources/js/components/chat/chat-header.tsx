import * as React from 'react';
import {
    Settings,
    UserPlus,
    LogOut,
    Trash2,
    Users,
    Crown,
    Shield,
    MoreVertical,
    Edit2,
    Phone,
    Video,
    Search,
    Bell,
    BellOff,
    ChevronLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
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
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { type ChatConversation, type ChatParticipant } from '@/types/chat';
import { type User } from '@/types';

interface ChatHeaderProps {
    conversation: ChatConversation;
    currentUser: User;
    onBack?: () => void;
    onAddMembers?: (userIds: number[]) => Promise<void>;
    onRemoveMember?: (userId: number) => Promise<void>;
    onUpdateRole?: (userId: number, role: 'member' | 'admin') => Promise<void>;
    onUpdateGroup?: (data: { name?: string; description?: string; avatar?: File }) => Promise<void>;
    onLeave?: () => Promise<void>;
    onDelete?: () => Promise<void>;
    onBlock?: (userId: number) => Promise<void>;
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
    const canManage = isOwner && !isCurrentUser && !participant.role.includes('owner');

    const initials = participant.user?.name
        ?.split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || '??';

    return (
        <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                    {(participant.user?.avatar_url || participant.user?.avatar) && (
                        <AvatarImage 
                            src={String(participant.user.avatar_url || `/storage/${participant.user.avatar}`)} 
                            alt={participant.user.name} 
                        />
                    )}
                    <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <div>
                    <div className="flex items-center gap-2">
                        <span className="font-medium">{participant.user?.name}</span>
                        {participant.role === 'owner' && (
                            <Badge variant="secondary" className="gap-1">
                                <Crown className="h-3 w-3" />
                                Owner
                            </Badge>
                        )}
                        {participant.role === 'admin' && (
                            <Badge variant="outline" className="gap-1">
                                <Shield className="h-3 w-3" />
                                Admin
                            </Badge>
                        )}
                        {isCurrentUser && (
                            <span className="text-xs text-muted-foreground">(You)</span>
                        )}
                    </div>
                    {(participant.user as { username?: string }).username && (
                        <p className="text-sm text-muted-foreground">@{(participant.user as { username?: string }).username}</p>
                    )}
                </div>
            </div>

            {canManage && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {participant.role === 'member' ? (
                            <DropdownMenuItem onClick={() => onUpdateRole?.('admin')}>
                                <Shield className="mr-2 h-4 w-4" />
                                Make Admin
                            </DropdownMenuItem>
                        ) : participant.role === 'admin' ? (
                            <DropdownMenuItem onClick={() => onUpdateRole?.('member')}>
                                <Shield className="mr-2 h-4 w-4" />
                                Remove Admin
                            </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={onRemove} className="text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Remove from Group
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </div>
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
    onUpdateGroup?: (data: { name?: string; description?: string; avatar?: File }) => Promise<void>;
    onAddMembers?: (userIds: number[]) => Promise<void>;
    onRemoveMember?: (userId: number) => Promise<void>;
    onUpdateRole?: (userId: number, role: 'member' | 'admin') => Promise<void>;
    onLeave?: () => Promise<void>;
    onDelete?: () => Promise<void>;
}) {
    const [isEditing, setIsEditing] = React.useState(false);
    const [name, setName] = React.useState(conversation.name || '');
    const [description, setDescription] = React.useState(conversation.description || '');
    const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
    const [showLeaveConfirm, setShowLeaveConfirm] = React.useState(false);

    const isAdmin = conversation.current_user_role === 'admin' || conversation.current_user_role === 'owner';
    const isOwner = conversation.current_user_role === 'owner';

    const handleSave = async () => {
        if (onUpdateGroup) {
            await onUpdateGroup({ name, description });
            setIsEditing(false);
        }
    };

    return (
        <>
            <SheetContent className="w-full sm:max-w-md overflow-y-auto">
                <SheetHeader>
                    <SheetTitle>Group Settings</SheetTitle>
                    <SheetDescription>
                        Manage group details and members
                    </SheetDescription>
                </SheetHeader>

                <div className="mt-6 mx-4 space-y-6">
                    {/* Group Info */}
                    <div className="flex flex-col items-center">
                        <Avatar className="h-20 w-20">
                            {conversation.avatar_url && (
                                <AvatarImage src={conversation.avatar_url} alt={conversation.name || ''} />
                            )}
                            <AvatarFallback className="text-2xl">
                                <Users className="h-8 w-8" />
                            </AvatarFallback>
                        </Avatar>

                        {isEditing ? (
                            <div className="mt-4 w-full space-y-3">
                                <div>
                                    <Label htmlFor="name">Group Name</Label>
                                    <Input
                                        id="name"
                                        value={name}
                                        onChange={e => setName(e.target.value)}
                                        placeholder="Enter group name"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="description">Description</Label>
                                    <Textarea
                                        id="description"
                                        value={description}
                                        onChange={e => setDescription(e.target.value)}
                                        placeholder="Enter group description"
                                        rows={3}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <Button onClick={handleSave} className="flex-1">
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
                                <h3 className="mt-3 text-lg font-semibold">{conversation.name}</h3>
                                {conversation.description && (
                                    <p className="text-sm text-muted-foreground text-center">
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
                                        <Edit2 className="h-4 w-4 mr-1" />
                                        Edit
                                    </Button>
                                )}
                            </>
                        )}
                    </div>

                    <Separator />

                    {/* Members */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="font-medium">
                                Members ({conversation.participants_count ?? conversation.participants?.length ?? 0})
                            </h4>
                            {isAdmin && onAddMembers && (
                                <Button variant="outline" size="sm">
                                    <UserPlus className="h-4 w-4 mr-1" />
                                    Add
                                </Button>
                            )}
                        </div>
                        <div className="space-y-1">
                            {conversation.participants?.map(participant => (
                                <ParticipantItem
                                    key={participant.id}
                                    participant={participant}
                                    currentUser={currentUser}
                                    isAdmin={isAdmin}
                                    isOwner={isOwner}
                                    onRemove={
                                        onRemoveMember
                                            ? () => onRemoveMember(participant.user_id)
                                            : undefined
                                    }
                                    onUpdateRole={
                                        onUpdateRole
                                            ? (role) => onUpdateRole(participant.user_id, role)
                                            : undefined
                                    }
                                />
                            ))}
                        </div>
                    </div>

                    <Separator />

                    {/* Actions */}
                    <div className="space-y-2">
                        <Button
                            variant="outline"
                            className="w-full justify-start text-destructive"
                            onClick={() => setShowLeaveConfirm(true)}
                        >
                            <LogOut className="h-4 w-4 mr-2" />
                            Leave Group
                        </Button>
                        {isOwner && onDelete && (
                            <Button
                                variant="destructive"
                                className="w-full justify-start"
                                onClick={() => setShowDeleteConfirm(true)}
                            >
                                <Trash2 className="h-4 w-4 mr-2" />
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
                            Are you sure you want to leave "{conversation.name}"? You will no longer
                            receive messages from this group.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowLeaveConfirm(false)}>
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
            <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Group?</DialogTitle>
                        <DialogDescription>
                            This action cannot be undone. All messages and files in this group will
                            be permanently deleted.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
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
    showBackButton,
}: ChatHeaderProps) {
    const isGroup = conversation.type === 'group';
    const displayName = conversation.name || 'Unknown';
    const initials = displayName
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    const otherParticipant = !isGroup
        ? conversation.participants?.find(p => p.user_id !== currentUser.id)
        : null;

    // Use participants_count from server (always accurate) or fallback to array length
    const participantCount = conversation.participants_count ?? conversation.participants?.length ?? 0;

    return (
        <div className="flex items-center gap-3 border-b px-4 py-3">
            {/* Back button (mobile) */}
            {showBackButton && onBack && (
                <Button variant="ghost" size="icon" onClick={onBack} className="shrink-0">
                    <ChevronLeft className="h-5 w-5" />
                </Button>
            )}

            {/* Avatar */}
            <Avatar className="h-10 w-10">
                {/* Group avatar - use avatar_url or construct from avatar path */}
                {isGroup && (conversation.avatar_url || conversation.avatar) ? (
                    <AvatarImage 
                        src={conversation.avatar_url || `/storage/${conversation.avatar}`} 
                        alt={displayName} 
                    />
                ) : !isGroup && (otherParticipant?.user?.avatar_url || otherParticipant?.user?.avatar) ? (
                    <AvatarImage 
                        src={String(otherParticipant.user.avatar_url || `/storage/${otherParticipant.user.avatar}`)} 
                        alt={displayName} 
                    />
                ) : null}
                <AvatarFallback>
                    {isGroup ? <Users className="h-5 w-5" /> : initials}
                </AvatarFallback>
            </Avatar>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{displayName}</h3>
                <p className="text-xs text-muted-foreground">
                    {isGroup
                        ? `${participantCount} members`
                        : otherParticipant?.user?.email || 'Private conversation'}
                </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1">
                {isGroup ? (
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <Settings className="h-5 w-5" />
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
                ) : (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <MoreVertical className="h-5 w-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                                <Search className="mr-2 h-4 w-4" />
                                Search in conversation
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                                {conversation.is_muted ? (
                                    <>
                                        <Bell className="mr-2 h-4 w-4" />
                                        Unmute
                                    </>
                                ) : (
                                    <>
                                        <BellOff className="mr-2 h-4 w-4" />
                                        Mute
                                    </>
                                )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {otherParticipant && onBlock && (
                                <DropdownMenuItem
                                    onClick={() => onBlock(otherParticipant.user_id)}
                                    className="text-destructive"
                                >
                                    <Trash2 className="mr-2 h-4 w-4" />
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
