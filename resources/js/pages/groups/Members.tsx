import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { Group, GroupMember } from '@/types/group';
import { Head, Link, router } from '@inertiajs/react';
import {
    Check,
    Clock,
    Settings,
    Shield,
    UserCircle,
    Users,
    X,
} from 'lucide-react';
import { useCallback, useState } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface GroupMembersProps {
    group: Group & {
        activeMembers: GroupMember[];
        pendingMembers: GroupMember[];
        moderators: GroupMember[];
    };
    stats: {
        total: number;
        active: number;
        pending: number;
        moderators: number;
    };
}

export default function GroupMembers({ group, stats }: GroupMembersProps) {
    const [processingMember, setProcessingMember] = useState<number | null>(
        null,
    );

    const handleApproveMember = useCallback(
        (memberId: number) => {
            setProcessingMember(memberId);
            router.post(
                `/groups/${group.slug}/members/${memberId}/approve`,
                {},
                {
                    preserveScroll: true,
                    onFinish: () => setProcessingMember(null),
                },
            );
        },
        [group.slug],
    );

    const handleRejectMember = useCallback(
        (memberId: number) => {
            if (
                !confirm('Are you sure you want to reject this member request?')
            )
                return;
            setProcessingMember(memberId);
            router.delete(`/groups/${group.slug}/members/${memberId}/reject`, {
                preserveScroll: true,
                onFinish: () => setProcessingMember(null),
            });
        },
        [group.slug],
    );

    const handleRemoveMember = useCallback(
        (memberId: number) => {
            if (!confirm('Are you sure you want to remove this member?'))
                return;
            setProcessingMember(memberId);
            router.delete(`/groups/${group.slug}/members/${memberId}/remove`, {
                preserveScroll: true,
                onFinish: () => setProcessingMember(null),
            });
        },
        [group.slug],
    );

    const handleRoleChange = useCallback(
        (memberId: number, role: string) => {
            setProcessingMember(memberId);
            router.patch(
                `/groups/${group.slug}/members/${memberId}/role`,
                { role },
                {
                    preserveScroll: true,
                    onFinish: () => setProcessingMember(null),
                },
            );
        },
        [group.slug],
    );

    const formatTimeAgo = (date: string) => {
        const diff = Date.now() - new Date(date).getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        if (days > 0) return `${days}d ago`;
        const hours = Math.floor(diff / (1000 * 60 * 60));
        if (hours > 0) return `${hours}h ago`;
        const minutes = Math.floor(diff / (1000 * 60));
        return minutes > 0 ? `${minutes}m ago` : 'just now';
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Groups', href: '/groups' },
                { title: group.name, href: `/groups/${group.slug}` },
                { title: 'Members', href: `/groups/${group.slug}/members` },
            ]}
        >
            <Head title={`${group.name} - Members`} />

            <div className="space-y-6 p-4 sm:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">
                            Manage Members
                        </h1>
                        <p className="mt-1 text-muted-foreground">
                            {group.name}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href={`/groups/${group.slug}`}>
                                Back to Group
                            </Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link href={`/groups/${group.slug}/edit`}>
                                <Settings className="mr-1 h-4 w-4" />
                                Edit Group
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    <Card>
                        <CardContent className="flex items-center gap-4 p-4">
                            <div className="rounded-lg bg-green-100 p-3 dark:bg-green-900/30">
                                <Users className="h-5 w-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Active Members
                                </p>
                                <p className="text-2xl font-bold">
                                    {stats.active}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center gap-4 p-4">
                            <div className="rounded-lg bg-yellow-100 p-3 dark:bg-yellow-900/30">
                                <Clock className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Pending
                                </p>
                                <p className="text-2xl font-bold">
                                    {stats.pending}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center gap-4 p-4">
                            <div className="rounded-lg bg-blue-100 p-3 dark:bg-blue-900/30">
                                <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Moderators
                                </p>
                                <p className="text-2xl font-bold">
                                    {stats.moderators}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="flex items-center gap-4 p-4">
                            <div className="rounded-lg bg-purple-100 p-3 dark:bg-purple-900/30">
                                <UserCircle className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Total Members
                                </p>
                                <p className="text-2xl font-bold">
                                    {stats.total}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Pending Members */}
                {group.pendingMembers.length > 0 && (
                    <Card>
                        <CardHeader className="border-b">
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <Clock className="h-5 w-5 text-yellow-500" />
                                Pending Approval ({group.pendingMembers.length})
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="divide-y p-0">
                            {group.pendingMembers.map((member) => (
                                <div
                                    key={member.id}
                                    className="flex items-center justify-between p-4"
                                >
                                    <div className="flex items-center gap-4">
                                        <Avatar>
                                            <AvatarImage
                                                src={
                                                    member.avatar ||
                                                    DEFAULT_AVATAR
                                                }
                                                alt={member.name}
                                            />
                                            <AvatarFallback>
                                                <img
                                                    src={DEFAULT_AVATAR}
                                                    alt={member.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            </AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <h3 className="text-sm font-medium">
                                                {member.name}
                                            </h3>
                                            <p className="text-sm text-muted-foreground">
                                                {member.email}
                                            </p>
                                            {member.pivot?.created_at && (
                                                <p className="text-xs text-muted-foreground">
                                                    Requested{' '}
                                                    {formatTimeAgo(
                                                        member.pivot.created_at,
                                                    )}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="default"
                                            size="sm"
                                            onClick={() =>
                                                handleApproveMember(member.id)
                                            }
                                            disabled={
                                                processingMember === member.id
                                            }
                                        >
                                            <Check className="mr-1 h-4 w-4" />
                                            Approve
                                        </Button>
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            onClick={() =>
                                                handleRejectMember(member.id)
                                            }
                                            disabled={
                                                processingMember === member.id
                                            }
                                        >
                                            <X className="mr-1 h-4 w-4" />
                                            Reject
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                )}

                {/* Active Members */}
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <Users className="h-5 w-5 text-green-500" />
                            Active Members ({group.activeMembers.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="divide-y p-0">
                        {group.activeMembers.map((member) => (
                            <div
                                key={member.id}
                                className="flex items-center justify-between p-4"
                            >
                                <div className="flex items-center gap-4">
                                    <Avatar>
                                        <AvatarImage
                                            src={
                                                member.avatar || DEFAULT_AVATAR
                                            }
                                            alt={member.name}
                                        />
                                        <AvatarFallback>
                                            <img
                                                src={DEFAULT_AVATAR}
                                                alt={member.name}
                                                className="h-full w-full object-cover"
                                            />
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-sm font-medium">
                                                {member.name}
                                            </h3>
                                            {member.id === group.created_by ? (
                                                <Badge
                                                    variant="secondary"
                                                    className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400"
                                                >
                                                    Creator
                                                </Badge>
                                            ) : member.role === 'admin' ? (
                                                <Badge
                                                    variant="secondary"
                                                    className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                                                >
                                                    Admin
                                                </Badge>
                                            ) : member.role === 'moderator' ? (
                                                <Badge
                                                    variant="secondary"
                                                    className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
                                                >
                                                    Moderator
                                                </Badge>
                                            ) : (
                                                <Badge variant="secondary">
                                                    Member
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            {member.email}
                                        </p>
                                        {member.pivot?.joined_at && (
                                            <p className="text-xs text-muted-foreground">
                                                Joined{' '}
                                                {formatTimeAgo(
                                                    member.pivot.joined_at,
                                                )}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {member.id !== group.created_by && (
                                    <div className="flex items-center gap-2">
                                        <Select
                                            value={member.role || 'member'}
                                            onValueChange={(value) =>
                                                handleRoleChange(
                                                    member.id,
                                                    value,
                                                )
                                            }
                                            disabled={
                                                processingMember === member.id
                                            }
                                        >
                                            <SelectTrigger className="w-32">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="member">
                                                    Member
                                                </SelectItem>
                                                <SelectItem value="moderator">
                                                    Moderator
                                                </SelectItem>
                                                <SelectItem value="admin">
                                                    Admin
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="text-destructive hover:text-destructive"
                                            onClick={() =>
                                                handleRemoveMember(member.id)
                                            }
                                            disabled={
                                                processingMember === member.id
                                            }
                                        >
                                            Remove
                                        </Button>
                                    </div>
                                )}

                                {member.id === group.created_by && (
                                    <span className="text-sm text-muted-foreground italic">
                                        Group Creator
                                    </span>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>

                {/* Group Settings Summary */}
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle className="text-lg">
                            Group Settings
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="grid grid-cols-1 gap-6 text-sm md:grid-cols-3">
                            <div>
                                <p className="font-medium text-foreground">
                                    Visibility
                                </p>
                                <p className="text-muted-foreground capitalize">
                                    {group.visibility}
                                </p>
                            </div>
                            <div>
                                <p className="font-medium text-foreground">
                                    Post Approval
                                </p>
                                <p className="text-muted-foreground">
                                    {group.post_approval === 'none'
                                        ? 'Not Required'
                                        : 'Required'}
                                </p>
                            </div>
                            <div>
                                <p className="font-medium text-foreground">
                                    File Sharing
                                </p>
                                <p className="text-muted-foreground">
                                    {group.allow_file_sharing
                                        ? 'Enabled'
                                        : 'Disabled'}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
