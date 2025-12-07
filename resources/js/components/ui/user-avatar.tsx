import { cn } from '@/lib/utils';

export function UserAvatar({
    avatar,
    initials,
    name,
    size = 'md',
}: {
    avatar?: string;
    initials?: string;
    name: string;
    size?: 'sm' | 'md' | 'lg';
}) {
    const dimension = size === 'lg' ? 'h-12 w-12' : size === 'sm' ? '!h-8 !w-8' : 'h-10 w-10';
    const fontSize = size === 'lg' ? 'text-lg' : 'text-base';
    const fallback = initials ?? name.charAt(0).toUpperCase();

    if (avatar) {
        return (
            <img
                src={avatar}
                alt={name}
                className={cn('rounded-full object-cover', dimension)}
                loading="lazy"
            />
        );
    }

    return (
        <span
            className={cn(
                'flex items-center justify-center rounded-full bg-emerald-100 font-semibold text-emerald-700',
                dimension,
                fontSize,
            )}
        >
            {fallback}
        </span>
    );
}
