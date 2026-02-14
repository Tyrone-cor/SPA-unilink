import { cn } from '@/lib/utils';

interface StatusBadgeProps {
    status: string;
    className?: string;
}

const statusStyles: Record<string, string> = {
    active: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
    published: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
    approved: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
    verified: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
    inactive: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 ring-gray-500/20',
    draft: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 ring-gray-500/20',
    pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
    suspended: 'bg-red-500/10 text-red-600 dark:text-red-400 ring-red-500/20',
    rejected: 'bg-red-500/10 text-red-600 dark:text-red-400 ring-red-500/20',
    archived: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 ring-slate-500/20',
    expired: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 ring-orange-500/20',
    public: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20',
    private: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 ring-violet-500/20',
    admin: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 ring-purple-500/20',
    user: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 ring-sky-500/20',
    moderator: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 ring-indigo-500/20',
};

const defaultStyle = 'bg-gray-500/10 text-gray-600 dark:text-gray-400 ring-gray-500/20';

export function StatusBadge({ status, className }: StatusBadgeProps) {
    const style = statusStyles[status.toLowerCase()] ?? defaultStyle;

    return (
        <span
            className={cn(
                'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
                style,
                className,
            )}
        >
            {status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ')}
        </span>
    );
}
