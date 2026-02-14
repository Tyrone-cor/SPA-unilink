import { AdminCard, StatusBadge, ConfirmDialog } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type {
    ReportedPostEntry,
    OrgRequestEntry,
    PaginatedData,
} from '@/types/admin';
import { Deferred, Link, router } from '@inertiajs/react';
import { format } from 'date-fns';
import {
    AlertTriangle,
    Building2,
    Check,
    FileText,
    Flag,
    X,
} from 'lucide-react';
import { useState } from 'react';

interface ModerationIndexProps {
    tab: 'reports' | 'requests';
    reportedPosts?: PaginatedData<ReportedPostEntry>;
    orgRequests?: PaginatedData<OrgRequestEntry>;
    stats: {
        pendingReports: number;
        pendingRequests: number;
    };
}

export default function ModerationIndex({
    tab,
    reportedPosts,
    orgRequests,
    stats,
}: ModerationIndexProps) {
    const [activeTab, setActiveTab] = useState<'reports' | 'requests'>(tab);
    const [rejectDialog, setRejectDialog] = useState<{
        id: number;
        open: boolean;
    }>({ id: 0, open: false });
    const [rejectNotes, setRejectNotes] = useState('');
    const [processing, setProcessing] = useState(false);

    const switchTab = (t: 'reports' | 'requests') => {
        setActiveTab(t);
        router.get(
            '/admin/moderation',
            { tab: t },
            { preserveState: false },
        );
    };

    const dismissReport = (id: number) => {
        if (!confirm('Dismiss this report?')) return;
        router.post(`/admin/moderation/reports/${id}/dismiss`, {}, {
            preserveScroll: true,
        });
    };

    const approveOrgRequest = (id: number) => {
        if (!confirm('Approve this organization request?')) return;
        router.post(`/admin/moderation/org-requests/${id}/approve`, {}, {
            preserveScroll: true,
        });
    };

    const rejectOrgRequest = () => {
        if (!rejectNotes.trim()) return;
        setProcessing(true);
        router.post(
            `/admin/moderation/org-requests/${rejectDialog.id}/reject`,
            { notes: rejectNotes },
            {
                preserveScroll: true,
                onFinish: () => {
                    setProcessing(false);
                    setRejectDialog({ id: 0, open: false });
                    setRejectNotes('');
                },
            },
        );
    };

    const tabs = [
        {
            key: 'reports' as const,
            label: 'Reported Posts',
            icon: Flag,
            count: stats.pendingReports,
        },
        {
            key: 'requests' as const,
            label: 'Organization Requests',
            icon: Building2,
            count: stats.pendingRequests,
        },
    ];

    return (
        <AdminLayout title="Moderation">
            <div className="space-y-6">
                {/* Tabs */}
                <div className="flex gap-1 rounded-xl border border-border bg-card p-1">
                    {tabs.map((t) => (
                        <button
                            key={t.key}
                            onClick={() => switchTab(t.key)}
                            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                                activeTab === t.key
                                    ? 'bg-primary text-white'
                                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                        >
                            <t.icon className="h-4 w-4" />
                            {t.label}
                            {t.count > 0 && (
                                <span
                                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                                        activeTab === t.key
                                            ? 'bg-white/20 text-white'
                                            : 'bg-destructive/10 text-destructive'
                                    }`}
                                >
                                    {t.count}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Reports Tab */}
                {activeTab === 'reports' && reportedPosts && (
                    <div className="space-y-4">
                        {reportedPosts.data.length === 0 ? (
                            <EmptyState
                                icon={Flag}
                                message="No pending reports"
                            />
                        ) : (
                            reportedPosts.data.map((report) => (
                                <div
                                    key={report.id}
                                    className="rounded-xl border border-border bg-card p-5"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 space-y-2">
                                            <div className="flex items-center gap-2">
                                                <AlertTriangle className="h-4 w-4 text-amber-500" />
                                                <span className="text-sm font-semibold text-foreground">
                                                    {report.reason}
                                                </span>
                                            </div>
                                            {report.description && (
                                                <p className="text-sm text-muted-foreground">
                                                    {report.description}
                                                </p>
                                            )}

                                            {/* Post Preview */}
                                            {report.post && (
                                                <div className="mt-3 rounded-lg border border-border bg-accent/30 p-3">
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <FileText className="h-3.5 w-3.5" />
                                                        {report.post.user && (
                                                            <span>
                                                                by{' '}
                                                                {
                                                                    report.post
                                                                        .user
                                                                        .name
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-1 line-clamp-2 text-sm text-foreground">
                                                        {report.post.title ??
                                                            report.post.content}
                                                    </p>
                                                </div>
                                            )}

                                            <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
                                                {report.user && (
                                                    <span>
                                                        Reported by{' '}
                                                        {report.user.name}
                                                    </span>
                                                )}
                                                <span>
                                                    {format(
                                                        new Date(
                                                            report.created_at,
                                                        ),
                                                        'MMM d, yyyy h:mm a',
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex gap-2 shrink-0">
                                            {report.post && (
                                                <Link
                                                    href={`/admin/posts/${report.post.uuid}`}
                                                    className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
                                                >
                                                    View Post
                                                </Link>
                                            )}
                                            <button
                                                onClick={() =>
                                                    dismissReport(report.id)
                                                }
                                                className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                                            >
                                                Dismiss
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {/* Org Requests Tab */}
                {activeTab === 'requests' && orgRequests && (
                    <div className="space-y-4">
                        {orgRequests.data.length === 0 ? (
                            <EmptyState
                                icon={Building2}
                                message="No pending organization requests"
                            />
                        ) : (
                            orgRequests.data.map((req) => (
                                <div
                                    key={req.id}
                                    className="rounded-xl border border-border bg-card p-5"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1 space-y-2">
                                            <div className="flex items-center gap-3">
                                                <h3 className="text-sm font-semibold text-foreground">
                                                    {req.organization_name}
                                                </h3>
                                                <StatusBadge
                                                    status={req.status}
                                                />
                                            </div>
                                            {req.description && (
                                                <p className="text-sm text-foreground/80">
                                                    {req.description}
                                                </p>
                                            )}
                                            {req.proof_document && (
                                                <a
                                                    href={req.proof_document}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex text-xs text-primary hover:underline"
                                                >
                                                    View proof document
                                                </a>
                                            )}
                                            <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
                                                {req.user && (
                                                    <span>
                                                        Requested by{' '}
                                                        {req.user.name}
                                                    </span>
                                                )}
                                                <span>
                                                    {format(
                                                        new Date(
                                                            req.created_at,
                                                        ),
                                                        'MMM d, yyyy h:mm a',
                                                    )}
                                                </span>
                                            </div>
                                            {req.admin_notes && (
                                                <div className="mt-2 rounded-lg bg-accent/50 px-3 py-2 text-xs text-muted-foreground">
                                                    <span className="font-medium">
                                                        Admin notes:
                                                    </span>{' '}
                                                    {req.admin_notes}
                                                </div>
                                            )}
                                        </div>

                                        {req.status === 'pending' && (
                                            <div className="flex gap-2 shrink-0">
                                                <button
                                                    onClick={() =>
                                                        approveOrgRequest(
                                                            req.id,
                                                        )
                                                    }
                                                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                                                >
                                                    <Check className="h-3.5 w-3.5" />
                                                    Approve
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        setRejectDialog({
                                                            id: req.id,
                                                            open: true,
                                                        })
                                                    }
                                                    className="flex items-center gap-1.5 rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10"
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                    Reject
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Reject Dialog */}
            {rejectDialog.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-foreground">
                            Reject Organization Request
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Please provide a reason for rejection. This will be
                            shared with the requester.
                        </p>
                        <textarea
                            value={rejectNotes}
                            onChange={(e) => setRejectNotes(e.target.value)}
                            placeholder="Reason for rejection…"
                            rows={3}
                            className="mt-4 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30"
                        />
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                onClick={() =>
                                    setRejectDialog({ id: 0, open: false })
                                }
                                className="rounded-lg border border-border px-4 py-2 text-sm text-foreground hover:bg-accent"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={rejectOrgRequest}
                                disabled={!rejectNotes.trim() || processing}
                                className="rounded-lg bg-destructive px-4 py-2 text-sm font-medium text-white hover:bg-destructive/90 disabled:opacity-50"
                            >
                                {processing ? 'Rejecting…' : 'Reject'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}

function EmptyState({
    icon: Icon,
    message,
}: {
    icon: React.ComponentType<{ className?: string }>;
    message: string;
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
            <Icon className="h-10 w-10 text-muted-foreground/40" />
            <p className="mt-3 text-sm text-muted-foreground">{message}</p>
        </div>
    );
}
