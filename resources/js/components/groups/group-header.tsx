import { Link, router } from '@inertiajs/react';
import { Building2, Lock, Settings, Unlock, Users } from 'lucide-react';
import { Group, GroupMembership } from '@/types/group';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface GroupHeaderProps {
    group: Group;
    userMembership?: GroupMembership | null;
    canManage?: boolean;
    isPrivateGroupNonMember?: boolean;
    currentUserId?: number;
}

export function GroupHeader({ 
    group, 
    userMembership, 
    canManage = false,
    isPrivateGroupNonMember = false,
    currentUserId,
}: GroupHeaderProps) {
    const handleJoin = () => {
        router.post(`/groups/${group.slug}/join`, {}, {
            preserveScroll: true,
        });
    };

    const handleLeave = () => {
        router.delete(`/groups/${group.slug}/leave`, {
            preserveScroll: true,
        });
    };

    const getRoleDisplay = () => {
        if (!userMembership) return null;
        
        const roleLabels: Record<string, string> = {
            admin: 'Admin',
            moderator: 'Moderator',
            member: 'Member',
        };
        return roleLabels[userMembership.role] || userMembership.role;
    };

    const getMembershipStatusDisplay = () => {
        if (!userMembership) return null;
        if (userMembership.status === 'pending') {
            return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending Approval</Badge>;
        }
        return <Badge variant="outline">{getRoleDisplay()}</Badge>;
    };

    return (
        <div className="bg-card rounded-xl overflow-hidden shadow-sm">
            {/* Cover Image */}
            <div className="h-48 sm:h-64 bg-gradient-to-r from-primary/60 to-primary/40 relative">
                {group.cover_image_url && (
                    <img
                        src={group.cover_image_url}
                        alt={group.name}
                        className="w-full h-full object-cover"
                    />
                )}

                {/* Manage Button */}
                {canManage && (
                    <div className="absolute top-4 right-4 flex gap-2">
                        <Button asChild variant="secondary" size="sm">
                            <Link href={`/groups/${group.slug}/edit`}>
                                <Settings className="w-4 h-4 mr-1" />
                                Edit
                            </Link>
                        </Button>
                    </div>
                )}
            </div>

            {/* Profile Section */}
            <div className="px-4 pt-6 sm:px-6 pb-6">
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between -mt-12 sm:-mt-16">
                    {/* Logo & Name */}
                    <div className="flex items-end gap-4 relative">
                        <div className="w-24 h-24 sm:w-32 sm:h-32 bg-card rounded-xl shadow-lg flex items-center justify-center border-4 border-card">
                            {group.logo_url ? (
                                <img
                                    src={group.logo_url}
                                    alt={group.name}
                                    className="w-full h-full rounded-lg object-cover"
                                />
                            ) : (
                                <div className="w-full h-full bg-primary/10 rounded-lg flex items-center justify-center">
                                    <span className="text-primary font-bold text-3xl">
                                        {group.name.substring(0, 2).toUpperCase()}
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="pb-2 sm:pb-4">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                                    {group.name}
                                </h1>
                                <Badge variant="secondary" className="flex items-center gap-1">
                                    {group.visibility === 'private' ? (
                                        <>
                                            <Lock className="w-3 h-3" />
                                            Private
                                        </>
                                    ) : (
                                        <>
                                            <Unlock className="w-3 h-3" />
                                            Public
                                        </>
                                    )}
                                </Badge>
                                {getMembershipStatusDisplay()}
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Users className="w-4 h-4" />
                                    {group.active_members_count ?? 0} members
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex sm:flex-col gap-2 mt-4 sm:mt-0">
                        {isPrivateGroupNonMember ? (
                            userMembership?.status === 'pending' ? (
                                <Button variant="outline" size="sm" disabled>
                                    Request Pending
                                </Button>
                            ) : (
                                <Button variant="default" size="sm" onClick={handleJoin}>
                                    Request to Join
                                </Button>
                            )
                        ) : userMembership ? (
                            <>
                                {/* Allow leave button unless user is the group creator */}
                                {!(userMembership.role === 'admin' && currentUserId === group.created_by) && (
                                    <Button variant="outline" size="sm" onClick={handleLeave}>
                                        Leave
                                    </Button>
                                )}
                                {canManage && (
                                    <>
                                        <Button asChild variant="default" size="sm">
                                            <Link href={`/groups/${group.slug}/members`}>
                                                Manage Members
                                            </Link>
                                        </Button>
                                        {/* {group.post_approval === 'required' && (
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/groups/${group.slug}/pending-posts`}>
                                                    Pending Posts
                                                </Link>
                                            </Button>
                                        )} */}
                                    </>
                                )}
                            </>
                        ) : (
                            <Button variant="default" size="sm" onClick={handleJoin}>
                                Join Group
                            </Button>
                        )}
                    </div>
                </div>

                {/* Description */}
                {group.description && (
                    <p className="mt-4 text-muted-foreground">
                        {group.description}
                    </p>
                )}

                {/* Info Grid */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {group.organization && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Building2 className="w-4 h-4 shrink-0" />
                            <Link 
                                href={`/organizations/${group.organization.slug}`}
                                className="truncate hover:text-primary"
                            >
                                Part of {group.organization.name}
                            </Link>
                        </div>
                    )}
                    {(group.school || group.campus) && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Building2 className="w-4 h-4 shrink-0" />
                            <span className="truncate">
                                {group.school?.name}
                                {group.campus && ` - ${group.campus.name}`}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
