import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { type User } from '@/types';

const DEFAULT_AVATAR = '/default-avatar.svg';

export function UserInfo({
    user,
    showEmail = false,
}: {
    user: User;
    showEmail?: boolean;
}) {
    return (
        <>
            <Avatar className="!h-8 !w-8 overflow-hidden rounded-full">
                <AvatarImage
                    src={user.avatar || DEFAULT_AVATAR}
                    alt={user.name}
                />
                <AvatarFallback className="rounded-lg bg-neutral-200 text-black dark:bg-neutral-700 dark:text-white">
                    <img
                        src={DEFAULT_AVATAR}
                        alt={user.name}
                        className="h-full w-full object-cover"
                    />
                </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                {showEmail && (
                    <span className="truncate text-xs text-muted-foreground">
                        {user.email}
                    </span>
                )}
            </div>
        </>
    );
}
