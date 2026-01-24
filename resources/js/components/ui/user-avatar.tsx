import { cn } from '@/lib/utils';

const DEFAULT_AVATAR = '/default-avatar.svg';

export function UserAvatar({
    avatar,
    name,
    size = 'md',
}: {
    avatar?: string;
    name: string;
    size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
    const dimension = 
        size === 'lg' ? 'h-12 w-12' : 
        size === 'sm' ? '!h-8 !w-8' : 
        size === 'xs' ? '!h-6 !w-6' :
        'h-10 w-10';

    return (
        <img
            src={avatar || DEFAULT_AVATAR}
            alt={name}
            className={cn('rounded-full object-cover', dimension)}
            loading="lazy"
        />
    );
}
