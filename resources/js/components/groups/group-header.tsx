import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Group, GroupMembership } from '@/types/group';
import { Link, router } from '@inertiajs/react';
import { Building2, Lock, Settings, Unlock, Users } from 'lucide-react';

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
        router.post(
            `/groups/${group.slug}/join`,
            {},
            {
                preserveScroll: true,
            },
        );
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
            return (
                <Badge
                    variant="outline"
                    className="border-yellow-200 bg-yellow-50 text-yellow-700"
                >
                    Pending Approval
                </Badge>
            );
        }
        return <Badge variant="outline">{getRoleDisplay()}</Badge>;
    };

    return (
        <div className="overflow-hidden sm:rounded-xl bg-card shadow-sm">
            {/* Cover Image */}
            <div className="relative h-48 bg-gradient-to-r from-primary/60 to-primary/40 sm:h-64">
                {group.cover_image_url && (
                    <img
                        src={group.cover_image_url}
                        alt={group.name}
                        className="h-full w-full object-cover"
                    />
                )}

                {/* Manage Button */}
                {canManage && (
                    <div className="absolute top-4 right-4 flex gap-2">
                        <Button asChild variant="secondary" size="sm">
                            <Link href={`/groups/${group.slug}/edit`}>
                                <Settings className="mr-1 h-4 w-4" />
                                Edit
                            </Link>
                        </Button>
                    </div>
                )}
            </div>

            {/* Profile Section */}
            <div className="px-4 pt-6 pb-6 sm:px-6">
                <div className="-mt-12 flex flex-col sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
                    {/* Logo & Name */}
                    <div className="relative flex items-end gap-4">
                        <div className="flex h-24 w-24 items-center justify-center rounded-xl border-4 border-card bg-card shadow-lg sm:h-32 sm:w-32">
                            {group.logo_url ? (
                                <img
                                    src={group.logo_url}
                                    alt={group.name}
                                    className="h-full w-full rounded-lg object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center rounded-lg bg-primary/10">
                                    <span className="text-3xl font-bold text-primary">
                                        {group.name
                                            .substring(0, 2)
                                            .toUpperCase()}
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="pb-2 sm:pb-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                                    {group.name}
                                </h1>
                                <Badge
                                    variant="secondary"
                                    className="flex items-center gap-1"
                                >
                                    {group.visibility === 'private' ? (
                                        <>
                                            <Lock className="h-3 w-3" />
                                            Private
                                        </>
                                    ) : (
                                        <>
                                            <Unlock className="h-3 w-3" />
                                            Public
                                        </>
                                    )}
                                </Badge>
                                {getMembershipStatusDisplay()}
                            </div>
                            <div className="mt-1 flex items-center gap-4 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Users className="h-4 w-4" />
                                    {group.active_members_count ?? 0} members
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-4 flex gap-2 sm:mt-0 sm:flex-col">
                        {isPrivateGroupNonMember ? (
                            userMembership?.status === 'pending' ? (
                                <Button variant="outline" size="sm" disabled>
                                    Request Pending
                                </Button>
                            ) : (
                                <Button
                                    variant="default"
                                    size="sm"
                                    onClick={handleJoin}
                                >
                                    Request to Join
                                </Button>
                            )
                        ) : userMembership ? (
                            <>
                                {/* Allow leave button unless user is the group creator */}
                                {!(
                                    userMembership.role === 'admin' &&
                                    currentUserId === group.created_by
                                ) && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleLeave}
                                    >
                                        Leave
                                    </Button>
                                )}
                                {canManage && (
                                    <>
                                        <Button
                                            asChild
                                            variant="default"
                                            size="sm"
                                        >
                                            <Link
                                                href={`/groups/${group.slug}/members`}
                                            >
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
                            <Button
                                variant="default"
                                size="sm"
                                onClick={handleJoin}
                            >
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
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {group.organization && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Building2 className="h-4 w-4 shrink-0" />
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
                            <Building2 className="h-4 w-4 shrink-0" />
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
