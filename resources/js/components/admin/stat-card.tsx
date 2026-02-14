import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';

interface StatCardProps {
    title: string;
    value: string | number;
    change?: number;
    changeLabel?: string;
    icon: LucideIcon;
    iconColor?: string;
    className?: string;
}

export function StatCard({
    title,
    value,
    change,
    changeLabel,
    icon: Icon,
    iconColor = 'text-primary',
    className,
}: StatCardProps) {
    const isPositive = change !== undefined && change > 0;
    const isNegative = change !== undefined && change < 0;
    const isNeutral = change !== undefined && change === 0;

    return (
        <div
            className={cn(
                'rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md',
                className,
            )}
        >
            <div className="flex items-start justify-between">
                <div className="space-y-2">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {title}
                    </p>
                    <p className="text-2xl font-bold tracking-tight text-foreground">
                        {typeof value === 'number'
                            ? value.toLocaleString()
                            : value}
                    </p>
                    {change !== undefined && (
                        <div className="flex items-center gap-1">
                            {isPositive && (
                                <ArrowUp className="h-3.5 w-3.5 text-emerald-500" />
                            )}
                            {isNegative && (
                                <ArrowDown className="h-3.5 w-3.5 text-red-500" />
                            )}
                            {isNeutral && (
                                <Minus className="h-3.5 w-3.5 text-muted-foreground" />
                            )}
                            <span
                                className={cn(
                                    'text-xs font-medium',
                                    isPositive && 'text-emerald-500',
                                    isNegative && 'text-red-500',
                                    isNeutral && 'text-muted-foreground',
                                )}
                            >
                                {isPositive && '+'}
                                {change}%
                            </span>
                            {changeLabel && (
                                <span className="text-xs text-muted-foreground">
                                    {changeLabel}
                                </span>
                            )}
                        </div>
                    )}
                </div>
                <div
                    className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10',
                        iconColor,
                    )}
                >
                    <Icon className="h-5 w-5" />
                </div>
            </div>
        </div>
    );
}
