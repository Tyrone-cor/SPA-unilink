import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Group } from '@/types/group';
import { Link, router } from '@inertiajs/react';
import { Clock, Lock, Unlock, Users } from 'lucide-react';

interface GroupCardProps {
    group: Group;
    showActions?: boolean;
}

export function GroupCard({ group, showActions = true }: GroupCardProps) {
    const handleJoin = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        router.post(
            `/groups/${group.slug}/join`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    return (
        <div className="group overflow-hidden rounded-xl bg-card border dark:border-none shadow-sm transition-shadow hover:shadow-md">
            {/* Cover Image */}
            <div className="relative h-32 bg-gradient-to-r from-primary/60 to-primary/40">
                {group.cover_image_url && (
                    <img
                        src={group.cover_image_url}
                        alt={group.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                    />
                )}

                {/* Logo */}
                <div className="absolute -bottom-6 left-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-border bg-card shadow-md">
                        {group.logo_url ? (
                            <img
                                src={group.logo_url}
                                alt={group.name}
                                className="h-12 w-12 rounded-lg object-cover"
                                loading="lazy"
                            />
                        ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                                <span className="text-lg font-semibold text-primary">
                                    {group.name.substring(0, 2).toUpperCase()}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Visibility Badge */}
                <Badge
                    variant="secondary"
                    className="absolute top-2 right-2 flex items-center gap-1"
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
            </div>

            {/* Content */}
            <div className="p-4 pt-10">
                <div className="mb-2 flex items-start justify-between">
                    <Link
                        href={`/groups/${group.slug}`}
                        className="truncate text-lg font-semibold text-foreground transition-colors hover:text-primary"
                    >
                        {group.name}
                    </Link>
                    <div className="ml-2 flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>{group.active_members_count ?? 0}</span>
                    </div>
                </div>

                <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">
                    {group.description || 'No description available'}
                </p>

                {/* Group Info */}
                <div className="mb-4 space-y-1.5">
                    {group.organization && (
                        <div className="flex items-center text-xs text-muted-foreground">
                            <Users className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                                Part of {group.organization.name}
                            </span>
                        </div>
                    )}
                    {group.creator && (
                        <div className="flex items-center text-xs text-muted-foreground">
                            <Users className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                                Created by {group.creator.name}
                            </span>
                        </div>
                    )}
                </div>

                {/* Actions */}
                {showActions && (
                    <div className="flex gap-2">
                        <Button
                            asChild
                            variant="default"
                            size="sm"
                            className="flex-1"
                        >
                            <Link href={`/groups/${group.slug}`}>View</Link>
                        </Button>

                        {group.is_member ? (
                            <Button
                                variant="secondary"
                                size="sm"
                                className="flex-1"
                                disabled
                            >
                                {group.user_role === 'admin'
                                    ? 'Admin'
                                    : group.user_role === 'moderator'
                                      ? 'Moderator'
                                      : 'Member'}
                            </Button>
                        ) : group.pending_membership ? (
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                disabled
                            >
                                <Clock className="mr-1 h-4 w-4" />
                                Pending
                            </Button>
                        ) : (
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onClick={handleJoin}
                            >
                                Join
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
