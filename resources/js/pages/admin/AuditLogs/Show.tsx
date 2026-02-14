import { AdminCard } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AuditLogEntry } from '@/types/admin';
import { Link } from '@inertiajs/react';
import { format } from 'date-fns';
import { ArrowLeft, Clock, Globe, Monitor, User } from 'lucide-react';

interface AuditLogShowProps {
    log: AuditLogEntry;
}

export default function AuditLogShow({ log }: AuditLogShowProps) {
    return (
        <AdminLayout title="Audit Log Details">
            <div className="space-y-6">
                <Link
                    href="/admin/audit-logs"
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Audit Logs
                </Link>

                {/* Summary */}
                <div className="rounded-xl border border-border bg-card p-6">
                    <h2 className="text-lg font-bold text-foreground">
                        {log.description}
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                            <User className="h-4 w-4" />
                            {log.user?.name ?? 'System'}
                        </span>
                        <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {format(
                                new Date(log.created_at),
                                'MMM d, yyyy h:mm:ss a',
                            )}
                        </span>
                        {log.ip_address && (
                            <span className="flex items-center gap-1">
                                <Globe className="h-4 w-4" />
                                {log.ip_address}
                            </span>
                        )}
                    </div>
                </div>

                {/* Details */}
                <AdminCard title="Details">
                    <div className="space-y-3">
                        <Row label="ID" value={String(log.id)} />
                        <Row label="Action" value={log.action} />
                        <Row
                            label="Model"
                            value={
                                log.model_type
                                    ? `${log.model_type.split('\\').pop()} #${log.model_id}`
                                    : '—'
                            }
                        />
                        <Row
                            label="IP Address"
                            value={log.ip_address ?? '—'}
                        />
                    </div>
                </AdminCard>

                {/* User Agent */}
                {log.user_agent && (
                    <AdminCard title="User Agent">
                        <p className="break-all rounded-lg bg-accent/40 px-3 py-2 font-mono text-xs text-muted-foreground">
                            {log.user_agent}
                        </p>
                    </AdminCard>
                )}

                {/* Old / New Values */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <AdminCard title="Old Values">
                        {log.old_values &&
                        Object.keys(log.old_values).length > 0 ? (
                            <pre className="max-h-80 overflow-auto rounded-lg bg-accent/40 p-3 font-mono text-xs text-foreground">
                                {JSON.stringify(log.old_values, null, 2)}
                            </pre>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No old values recorded.
                            </p>
                        )}
                    </AdminCard>

                    <AdminCard title="New Values">
                        {log.new_values &&
                        Object.keys(log.new_values).length > 0 ? (
                            <pre className="max-h-80 overflow-auto rounded-lg bg-accent/40 p-3 font-mono text-xs text-foreground">
                                {JSON.stringify(log.new_values, null, 2)}
                            </pre>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No new values recorded.
                            </p>
                        )}
                    </AdminCard>
                </div>
            </div>
        </AdminLayout>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium capitalize text-foreground">
                {value}
            </span>
        </div>
    );
}
