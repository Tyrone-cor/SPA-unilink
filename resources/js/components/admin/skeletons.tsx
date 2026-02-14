import { cn } from '@/lib/utils';

interface SkeletonCardProps {
    className?: string;
}

export function SkeletonCard({ className }: SkeletonCardProps) {
    return (
        <div
            className={cn(
                'animate-pulse rounded-xl border border-border bg-card p-5',
                className,
            )}
        >
            <div className="flex items-start justify-between">
                <div className="space-y-3">
                    <div className="h-3 w-20 rounded bg-muted" />
                    <div className="h-7 w-16 rounded bg-muted" />
                    <div className="h-3 w-24 rounded bg-muted" />
                </div>
                <div className="h-10 w-10 rounded-lg bg-muted" />
            </div>
        </div>
    );
}

export function SkeletonChart({ className }: SkeletonCardProps) {
    return (
        <div
            className={cn(
                'animate-pulse rounded-xl border border-border bg-card',
                className,
            )}
        >
            <div className="border-b border-border px-5 py-4">
                <div className="h-4 w-32 rounded bg-muted" />
                <div className="mt-1.5 h-3 w-48 rounded bg-muted" />
            </div>
            <div className="flex items-end gap-2 p-5">
                {Array.from({ length: 12 }).map((_, i) => (
                    <div
                        key={i}
                        className="flex-1 rounded-t bg-muted"
                        style={{
                            height: `${Math.random() * 120 + 30}px`,
                        }}
                    />
                ))}
            </div>
        </div>
    );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
    return (
        <div className="animate-pulse space-y-4">
            <div className="flex items-center justify-between">
                <div className="h-9 w-64 rounded-lg bg-muted" />
                <div className="h-9 w-28 rounded-lg bg-muted" />
            </div>
            <div className="overflow-hidden rounded-xl border border-border">
                <div className="border-b border-border bg-accent/30 px-4 py-3">
                    <div className="flex gap-4">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div
                                key={i}
                                className="h-3 flex-1 rounded bg-muted"
                            />
                        ))}
                    </div>
                </div>
                {Array.from({ length: rows }).map((_, i) => (
                    <div
                        key={i}
                        className="flex gap-4 border-b border-border px-4 py-3 last:border-0"
                    >
                        {Array.from({ length: 5 }).map((_, j) => (
                            <div
                                key={j}
                                className="h-4 flex-1 rounded bg-muted"
                            />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
