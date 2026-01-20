import { show } from '@/actions/App/Http/Controllers/ProfileController';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConnectionUser } from '@/types/connection';
import { Link } from '@inertiajs/react';
import { Check, Clock, FileText, Plus, Users } from 'lucide-react';
import { ConnectButton } from './connect-button';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface UserCardProps {
    user: ConnectionUser;
    showConnectedAt?: boolean;
    showMutualConnections?: boolean;
    currentUserId?: number;
}

export function UserCard({
    user,
    showConnectedAt = false,
    showMutualConnections = false,
    currentUserId,
}: UserCardProps) {
    const formatTimeAgo = (dateString: string | null) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor(
            (now.getTime() - date.getTime()) / 1000,
        );

        if (diffInSeconds < 60) return 'just now';
        if (diffInSeconds < 3600)
            return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400)
            return `${Math.floor(diffInSeconds / 3600)}h ago`;
        if (diffInSeconds < 604800)
            return `${Math.floor(diffInSeconds / 86400)}d ago`;
        if (diffInSeconds < 2592000)
            return `${Math.floor(diffInSeconds / 604800)}w ago`;
        return date.toLocaleDateString();
    };

    return (
        <div className="flex flex-col border-b p-4 transition-colors last:border-b-0 hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            {/* Profile Info */}
            <div className="flex items-start gap-4 sm:items-center">
                <Link href={show.url(user.id)}>
                    <Avatar className="h-14 w-14 shrink-0 sm:h-16 sm:w-16">
                        <AvatarImage
                            src={user.avatar_url || DEFAULT_AVATAR}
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
                </Link>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-semibold text-foreground sm:text-lg">
                            <Link
                                href={show.url(user.id)}
                                className="transition-colors hover:text-primary"
                            >
                                {user.name}
                            </Link>
                        </h3>

                        {/* Connection Status Badge (for discover tab) */}
                        {user.is_connected_by_current_user !== undefined &&
                            (user.is_connected_by_current_user ? (
                                <Badge variant="secondary" className="gap-1">
                                    <Check className="!h-3 !w-3" />
                                    Connected
                                </Badge>
                            ) : (
                                <Badge
                                    variant="outline"
                                    className="gap-1 text-muted-foreground"
                                >
                                    <Plus className="!h-3 !w-3" />
                                    Not Connected
                                </Badge>
                            ))}
                    </div>

                    {user.has_complete_profile ? (
                        <>
                            <p className="truncate text-sm text-muted-foreground">
                                {user.email}
                            </p>
                            {user.bio && (
                                <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                                    {user.bio.length > 45
                                        ? `${user.bio.substring(0, 45)}...`
                                        : user.bio}
                                </p>
                            )}

                            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Users className="!h-3 !w-3" />
                                    {user.connections_count} connections
                                </span>
                                <span className="flex items-center gap-1">
                                    <Users className="!h-3 !w-3" />
                                    {user.connected_count} connected
                                </span>
                                <span className="flex items-center gap-1">
                                    <FileText className="!h-3 !w-3" />
                                    {user.posts_count} posts
                                </span>
                                {showConnectedAt && user.connected_at && (
                                    <span className="flex items-center gap-1">
                                        <Clock className="!h-3 !w-3" />
                                        Connected{' '}
                                        {formatTimeAgo(user.connected_at)}
                                    </span>
                                )}
                                {user.recently_active && (
                                    <span className="font-medium text-green-600 dark:text-green-400">
                                        Recently Active
                                    </span>
                                )}
                            </div>

                            {/* Mutual Connections */}
                            {showMutualConnections &&
                                user.mutual_connections &&
                                user.mutual_connections.length > 0 && (
                                    <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                                        <Users className="!h-3 !w-3" />
                                        <span>
                                            Connected by{' '}
                                            {user.mutual_connections
                                                .map((c) => c.name)
                                                .join(', ')}
                                            {user.mutual_connections_count &&
                                                user.mutual_connections_count >
                                                    user.mutual_connections
                                                        .length && (
                                                    <>
                                                        {' '}
                                                        and{' '}
                                                        {user.mutual_connections_count -
                                                            user
                                                                .mutual_connections
                                                                .length}{' '}
                                                        others
                                                    </>
                                                )}
                                        </span>
                                    </div>
                                )}
                        </>
                    ) : (
                        <p className="mt-1 text-sm text-muted-foreground">
                            Basic profile
                        </p>
                    )}
                </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex justify-end gap-2 sm:mt-0 sm:ml-4 sm:justify-start">
                {currentUserId !== user.id && (
                    <ConnectButton
                        userId={user.id}
                        isConnected={user.is_connected}
                        variant="compact"
                    />
                )}
                <Button className='bg-secondary hover:bg-secondary-hover' variant="outline" size="sm" asChild>
                    <Link href={show.url(user.id)}>View</Link>
                </Button>
            </div>
        </div>
    );
}
