import { cn } from '@/lib/utils';

interface AdminCardProps {
    title: string;
    description?: string;
    children: React.ReactNode;
    className?: string;
    headerActions?: React.ReactNode;
}

export function AdminCard({
    title,
    description,
    children,
    className,
    headerActions,
}: AdminCardProps) {
    return (
        <div
            className={cn(
                'rounded-xl border border-border bg-card',
                className,
            )}
        >
            <div className="flex items-start justify-between border-b border-border px-5 py-4">
                <div>
                    <h3 className="text-sm font-semibold text-foreground">
                        {title}
                    </h3>
                    {description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {headerActions && (
                    <div className="flex items-center gap-2">
                        {headerActions}
                    </div>
                )}
            </div>
            <div className="p-5">{children}</div>
        </div>
    );
}
