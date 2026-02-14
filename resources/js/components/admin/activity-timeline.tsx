import { cn } from '@/lib/utils';
import type { ActivityItem } from '@/types/admin';
import { formatDistanceToNow } from 'date-fns';
import {
    AlertTriangle,
    Building2,
    FileText,
    UserPlus,
} from 'lucide-react';

interface ActivityTimelineProps {
    items: ActivityItem[];
    className?: string;
}

const activityIcons: Record<ActivityItem['type'], React.ElementType> = {
    user_registered: UserPlus,
    post_created: FileText,
    organization_created: Building2,
    post_reported: AlertTriangle,
};

const activityColors: Record<ActivityItem['type'], string> = {
    user_registered: 'bg-blue-500/10 text-blue-500',
    post_created: 'bg-emerald-500/10 text-emerald-500',
    organization_created: 'bg-violet-500/10 text-violet-500',
    post_reported: 'bg-amber-500/10 text-amber-500',
};

export function ActivityTimeline({ items, className }: ActivityTimelineProps) {
    if (!items || items.length === 0) {
        return (
            <div className="py-8 text-center text-sm text-muted-foreground">
                No recent activity
            </div>
        );
    }

    return (
        <div className={cn('space-y-1', className)}>
            {items.map((item, idx) => {
                const Icon = activityIcons[item.type] ?? FileText;
                const colorClass =
                    activityColors[item.type] ?? 'bg-muted text-muted-foreground';

                return (
                    <div
                        key={`${item.type}-${idx}`}
                        className="group flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-accent/30"
                    >
                        <div
                            className={cn(
                                'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                                colorClass,
                            )}
                        >
                            <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm text-foreground">
                                {item.description}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                {formatDistanceToNow(
                                    new Date(item.created_at),
                                    { addSuffix: true },
                                )}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
