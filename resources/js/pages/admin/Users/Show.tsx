import { AdminCard, StatusBadge } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { AdminUser } from '@/types/admin';
import { Link } from '@inertiajs/react';
import { format } from 'date-fns';
import {
    ArrowLeft,
    Building2,
    Calendar,
    Mail,
    MapPin,
    Pencil,
    Phone,
    School,
    Shield,
    Users,
} from 'lucide-react';

interface UserShowProps {
    user: AdminUser;
    stats: {
        totalPosts: number;
        totalConnections: number;
        totalOrganizations: number;
        totalGroups: number;
    };
}

export default function UserShow({ user, stats }: UserShowProps) {
    return (
        <AdminLayout title="User Details">
            <div className="space-y-6">
                {/* Back & Actions */}
                <div className="flex items-center justify-between">
                    <Link
                        href="/admin/users"
                        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Users
                    </Link>
                    <Link
                        href={`/admin/users/${user.id}/edit`}
                        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
                    >
                        <Pencil className="h-4 w-4" />
                        Edit User
                    </Link>
                </div>

                {/* Profile Header */}
                <div className="rounded-xl border border-border bg-card p-6">
                    <div className="flex flex-col items-start gap-6 sm:flex-row">
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-2xl font-bold text-primary">
                            {user.avatar ? (
                                <img
                                    src={user.avatar}
                                    alt={user.name}
                                    className="h-full w-full rounded-2xl object-cover"
                                />
                            ) : (
                                user.name.charAt(0).toUpperCase()
                            )}
                        </div>
                        <div className="flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-3">
                                <h2 className="text-xl font-bold text-foreground">
                                    {user.name}
                                </h2>
                                <StatusBadge status={user.role} />
                                {user.email_verified_at && (
                                    <StatusBadge status="verified" />
                                )}
                            </div>
                            {user.username && (
                                <p className="text-sm text-muted-foreground">
                                    @{user.username}
                                </p>
                            )}
                            {user.bio && (
                                <p className="text-sm text-foreground/80">
                                    {user.bio}
                                </p>
                            )}
                            <div className="flex flex-wrap gap-4 pt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Mail className="h-3.5 w-3.5" />
                                    {user.email}
                                </span>
                                {user.phone && (
                                    <span className="flex items-center gap-1">
                                        <Phone className="h-3.5 w-3.5" />
                                        {user.phone}
                                    </span>
                                )}
                                <span className="flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5" />
                                    Joined{' '}
                                    {format(
                                        new Date(user.created_at),
                                        'MMM d, yyyy',
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <MiniStat label="Posts" value={stats.totalPosts} />
                    <MiniStat
                        label="Connections"
                        value={stats.totalConnections}
                    />
                    <MiniStat
                        label="Organizations"
                        value={stats.totalOrganizations}
                    />
                    <MiniStat label="Groups" value={stats.totalGroups} />
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <AdminCard title="Account Details">
                        <div className="space-y-3">
                            <DetailRow label="ID" value={String(user.id)} />
                            <DetailRow
                                label="Student ID"
                                value={user.student_id ?? '—'}
                            />
                            <DetailRow
                                label="Department"
                                value={user.college_department ?? '—'}
                            />
                            <DetailRow
                                label="Course/Program"
                                value={user.course_program ?? '—'}
                            />
                            <DetailRow
                                label="Enrollment"
                                value={user.enrollment_status ?? '—'}
                            />
                            <DetailRow
                                label="School"
                                value={user.school?.name ?? '—'}
                            />
                            <DetailRow
                                label="2FA"
                                value={
                                    user.two_factor_confirmed_at
                                        ? 'Enabled'
                                        : 'Disabled'
                                }
                            />
                        </div>
                    </AdminCard>

                    <AdminCard title="Assigned Roles">
                        {user.roles && user.roles.length > 0 ? (
                            <div className="space-y-2">
                                {user.roles.map((role) => (
                                    <div
                                        key={role.id}
                                        className="flex items-center gap-3 rounded-lg border border-border px-3 py-2"
                                    >
                                        <div
                                            className="h-3 w-3 rounded-full"
                                            style={{
                                                backgroundColor: role.color,
                                            }}
                                        />
                                        <div>
                                            <p className="text-sm font-medium text-foreground">
                                                {role.name}
                                            </p>
                                            {role.description && (
                                                <p className="text-xs text-muted-foreground">
                                                    {role.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No RBAC roles assigned.
                            </p>
                        )}
                    </AdminCard>
                </div>
            </div>
        </AdminLayout>
    );
}

function MiniStat({ label, value }: { label: string; value: number }) {
    return (
        <div className="rounded-xl border border-border bg-card px-4 py-3 text-center">
            <p className="text-xl font-bold text-foreground">
                {value.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">{label}</p>
        </div>
    );
}

function DetailRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium text-foreground">{value}</span>
        </div>
    );
}
