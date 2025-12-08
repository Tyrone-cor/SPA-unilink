import { OrganizationMember } from '@/types/organization';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Crown, User } from 'lucide-react';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface MemberListProps {
    members: OrganizationMember[];
    showRole?: boolean;
    maxDisplay?: number;
    isOfficerList?: boolean;
    onViewAll?: () => void;
}

export function MemberList({ members, showRole = true, maxDisplay, isOfficerList = false, onViewAll }: MemberListProps) {
    const displayMembers = maxDisplay ? members.slice(0, maxDisplay) : members;
    const remainingCount = maxDisplay && members.length > maxDisplay ? members.length - maxDisplay : 0;

    const getRoleLabel = (role?: string) => {
        const roleLabels: Record<string, string> = {
            president: 'President',
            vice_president: 'Vice President',
            secretary: 'Secretary',
            treasurer: 'Treasurer',
            officer: 'Officer',
            member: 'Member',
        };
        return role ? (roleLabels[role] || role) : 'Member';
    };

    if (members.length === 0) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                <p>No {isOfficerList ? 'officers' : 'members'} yet</p>
            </div>
        );
    }

    // For officers list - larger avatars with role icons
    if (isOfficerList) {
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
                                {member.custom_role_title || getRoleLabel(member.role)}
                            </p>
                        </div>
                        {member.role === 'president' ? (
                            <Crown className="!h-5 !w-5 text-purple-500 dark:text-purple-400 flex-shrink-0" />
                        ) : (
                            <User className="!h-5 !w-5 text-blue-500 dark:text-blue-400 flex-shrink-0" />
                        )}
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
                                {member.custom_role_title || getRoleLabel(member.role)}
                            </p>
                        )}
                    </div>
                    {member.role === 'president' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-300">
                            President
                        </span>
                    )}
                    {member.role && ['vice_president', 'secretary', 'treasurer', 'officer'].includes(member.role) && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300">
                            {member.custom_role_title || getRoleLabel(member.role)}
                        </span>
                    )}
                </div>
            ))}

            {remainingCount > 0 && (
                <div className="text-center pt-2">
                    {onViewAll ? (
                        <button
                            onClick={onViewAll}
                            className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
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
