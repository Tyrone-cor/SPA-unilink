import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConnectButton } from './connect-button';
import { ConnectionUser } from '@/types/connection';
import { Link } from '@inertiajs/react';
import { show } from '@/actions/App/Http/Controllers/ProfileController';
import { Users, FileText, Clock, Check, Plus } from 'lucide-react';

interface UserCardProps {
    user: ConnectionUser;
    showConnectedAt?: boolean;
    showMutualConnections?: boolean;
    currentUserId?: number;
}

export function UserCard({ user, showConnectedAt = false, showMutualConnections = false, currentUserId }: UserCardProps) {
    const formatTimeAgo = (dateString: string | null) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
        
        if (diffInSeconds < 60) return 'just now';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
        if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w ago`;
        return date.toLocaleDateString();
    };

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    return (
        <div className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between hover:bg-muted/50 transition-colors border-b last:border-b-0">
            {/* Profile Info */}
            <div className="flex items-start sm:items-center gap-4">
                <Link href={show.url(user.id)}>
                    <Avatar className="h-14 w-14 sm:h-16 sm:w-16 shrink-0">
                        <AvatarImage src={user.avatar_url} alt={user.name} />
                        <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                    </Avatar>
                </Link>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base sm:text-lg font-semibold text-foreground truncate">
                            <Link
                                href={show.url(user.id)}
                                className="hover:text-primary transition-colors"
                            >
                                {user.name}
                            </Link>
                        </h3>

                        {/* Connection Status Badge (for discover tab) */}
                        {user.is_connected_by_current_user !== undefined && (
                            user.is_connected_by_current_user ? (
                                <Badge variant="secondary" className="gap-1">
                                    <Check className="!h-3 !w-3" />
                                    Connected
                                </Badge>
                            ) : (
                                <Badge variant="outline" className="gap-1 text-muted-foreground">
                                    <Plus className="!h-3 !w-3" />
                                    Not Connected
                                </Badge>
                            )
                        )}
                    </div>

                    {user.has_complete_profile ? (
                        <>
                            <p className="text-muted-foreground text-sm truncate">{user.email}</p>
                            {user.bio && (
                                <p className="text-sm text-muted-foreground mt-1 line-clamp-1">
                                    {user.bio.length > 45 ? `${user.bio.substring(0, 45)}...` : user.bio}
                                </p>
                            )}

                            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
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
                                        Connected {formatTimeAgo(user.connected_at)}
                                    </span>
                                )}
                                {user.recently_active && (
                                    <span className="text-green-600 dark:text-green-400 font-medium">
                                        Recently Active
                                    </span>
                                )}
                            </div>

                            {/* Mutual Connections */}
                            {showMutualConnections && user.mutual_connections && user.mutual_connections.length > 0 && (
                                <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                                    <Users className="!h-3 !w-3" />
                                    <span>
                                        Connected by {user.mutual_connections.map(c => c.name).join(', ')}
                                        {user.mutual_connections_count && user.mutual_connections_count > user.mutual_connections.length && (
                                            <> and {user.mutual_connections_count - user.mutual_connections.length} others</>
                                        )}
                                    </span>
                                </div>
                            )}
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground mt-1">Basic profile</p>
                    )}
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end sm:justify-start gap-2 mt-4 sm:mt-0 sm:ml-4">
                {currentUserId !== user.id && (
                    <ConnectButton
                        userId={user.id}
                        isConnected={user.is_connected}
                        variant="compact"
                    />
                )}
                <Button variant="outline" size="sm" asChild>
                    <Link href={show.url(user.id)}>View</Link>
                </Button>
            </div>
        </div>
    );
}
