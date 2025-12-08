import { GroupMember } from '@/types/group';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Crown, Shield, User } from 'lucide-react';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface GroupMemberListProps {
    members: GroupMember[];
    showRole?: boolean;
    maxDisplay?: number;
    isModeratorList?: boolean;
    onViewAll?: () => void;
}

export function GroupMemberList({ members, showRole = true, maxDisplay, isModeratorList = false, onViewAll }: GroupMemberListProps) {
    const displayMembers = maxDisplay ? members.slice(0, maxDisplay) : members;
    const remainingCount = maxDisplay && members.length > maxDisplay ? members.length - maxDisplay : 0;

    const getRoleLabel = (role?: string) => {
        const roleLabels: Record<string, string> = {
            admin: 'Admin',
            moderator: 'Moderator',
            member: 'Member',
        };
        return role ? (roleLabels[role] || role) : 'Member';
    };

    const getRoleIcon = (role?: string) => {
        switch (role) {
            case 'admin':
                return <Crown className="!h-5 !w-5 text-purple-500 dark:text-purple-400" />;
            case 'moderator':
                return <Shield className="!h-5 !w-5 text-blue-500 dark:text-blue-400" />;
            default:
                return <User className="!h-5 !w-5 text-gray-400 dark:text-gray-500" />;
        }
    };

    if (members.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                <p>No {isModeratorList ? 'moderators' : 'members'} yet</p>
            </div>
        );
    }

    // For moderator/admin list - larger avatars with role icons
    if (isModeratorList) {
        return (
            <div className="space-y-3">
                {displayMembers.map((member) => (
                    <div key={member.id} className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                            <AvatarImage src={member.avatar || DEFAULT_AVATAR} alt={member.name} />
                            <AvatarFallback className="text-sm">
                                <img src={DEFAULT_AVATAR} alt={member.name} className="h-full w-full object-cover" />
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{member.name}</p>
                            <p className="text-xs text-muted-foreground">
                                {getRoleLabel(member.role)}
                            </p>
                        </div>
                        {getRoleIcon(member.role)}
                    </div>
                ))}
            </div>
        );
    }

    // For regular members list - smaller avatars with inline role badges
    return (
        <div className="space-y-3">
            {displayMembers.map((member) => (
                <div key={member.id} className="flex items-center space-x-3">
                    <Avatar className="!h-8 !w-8">
                        <AvatarImage src={member.avatar || DEFAULT_AVATAR} alt={member.name} />
                        <AvatarFallback className="text-xs">
                            <img src={DEFAULT_AVATAR} alt={member.name} className="h-full w-full object-cover" />
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{member.name}</p>
                        {showRole && (
                            <p className="text-xs text-muted-foreground">
                                {getRoleLabel(member.role)}
                            </p>
                        )}
                    </div>
                    {member.role === 'admin' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-300">
                            Admin
                        </span>
                    )}
                    {member.role === 'moderator' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300">
                            Moderator
                        </span>
                    )}
                </div>
            ))}

            {remainingCount > 0 && (
                <div className="text-center pt-2">
                    {onViewAll ? (
                        <button
                            onClick={onViewAll}
                            className="text-sm text-primary hover:text-primary/80"
                        >
                            View all {members.length} members
                        </button>
                    ) : (
                        <span className="text-sm text-muted-foreground">
                            +{remainingCount} more member{remainingCount > 1 ? 's' : ''}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}
