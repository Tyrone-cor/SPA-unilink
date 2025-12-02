import { Link, router } from '@inertiajs/react';
import { Clock, Lock, Users, Unlock } from 'lucide-react';
import { Group } from '@/types/group';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface GroupCardProps {
    group: Group;
    showActions?: boolean;
}

export function GroupCard({ group, showActions = true }: GroupCardProps) {
    const handleJoin = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        router.post(`/groups/${group.slug}/join`, {}, {
            preserveScroll: true,
        });
    };

    return (
        <div className="group bg-card rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
            {/* Cover Image */}
            <div className="h-32 bg-gradient-to-r from-primary/60 to-primary/40 relative">
                {group.cover_image_url && (
                    <img
                        src={group.cover_image_url}
                        alt={group.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                    />
                )}

                {/* Logo */}
                <div className="absolute -bottom-6 left-4">
                    <div className="w-14 h-14 bg-card rounded-xl shadow-md flex items-center justify-center border-2 border-border">
                        {group.logo_url ? (
                            <img
                                src={group.logo_url}
                                alt={group.name}
                                className="w-12 h-12 rounded-lg object-cover"
                                loading="lazy"
                            />
                        ) : (
                            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                                <span className="text-primary font-semibold text-lg">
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
            </div>

            {/* Content */}
            <div className="p-4 pt-10">
                <div className="flex justify-between items-start mb-2">
                    <Link 
                        href={`/groups/${group.slug}`}
                        className="text-lg font-semibold text-foreground truncate hover:text-primary transition-colors"
                    >
                        {group.name}
                    </Link>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground shrink-0 ml-2">
                        <Users className="w-4 h-4" />
                        <span>{group.active_members_count ?? 0}</span>
                    </div>
                </div>

                <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                    {group.description || 'No description available'}
                </p>

                {/* Group Info */}
                <div className="space-y-1.5 mb-4">
                    {group.organization && (
                        <div className="flex items-center text-xs text-muted-foreground">
                            <Users className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                            <span className="truncate">Part of {group.organization.name}</span>
                        </div>
                    )}
                    {group.creator && (
                        <div className="flex items-center text-xs text-muted-foreground">
                            <Users className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                            <span className="truncate">Created by {group.creator.name}</span>
                        </div>
                    )}
                </div>

                {/* Actions */}
                {showActions && (
                    <div className="flex gap-2">
                        <Button asChild variant="default" size="sm" className="flex-1">
                            <Link href={`/groups/${group.slug}`}>
                                View
                            </Link>
                        </Button>

                        {group.is_member ? (
                            <Button variant="secondary" size="sm" className="flex-1" disabled>
                                {group.user_role === 'admin' ? 'Admin' : group.user_role === 'moderator' ? 'Moderator' : 'Member'}
                            </Button>
                        ) : group.pending_membership ? (
                            <Button variant="outline" size="sm" className="flex-1" disabled>
                                <Clock className="w-4 h-4 mr-1" />
                                Pending
                            </Button>
                        ) : (
                            <Button variant="outline" size="sm" className="flex-1" onClick={handleJoin}>
                                Join
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
