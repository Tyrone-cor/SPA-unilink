import {
    ActivityTimeline,
    AdminCard,
    SkeletonCard,
    SkeletonChart,
    StatCard,
} from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type {
    ActivityItem,
    ContentActivityTrend,
    DepartmentStat,
    EngagementMetrics,
    GrowthRates,
    OverviewStats,
    RegistrationTrend,
} from '@/types/admin';
import { Deferred } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Building2,
    FileText,
    GraduationCap,
    MessageCircle,
    ShieldAlert,
    ThumbsUp,
    TrendingUp,
    Users,
} from 'lucide-react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

interface DashboardProps {
    stats: OverviewStats;
    growthRates: GrowthRates;
    engagement: EngagementMetrics;
    registrationTrends?: RegistrationTrend[];
    contentActivity?: ContentActivityTrend[];
    topDepartments?: DepartmentStat[];
    recentActivity?: ActivityItem[];
}

export default function Dashboard({
    stats,
    growthRates,
    engagement,
    registrationTrends,
    contentActivity,
    topDepartments,
    recentActivity,
}: DashboardProps) {
    return (
        <AdminLayout
            title="Dashboard"
            description="System overview and analytics"
        >
            <div className="space-y-6">
                {/* Stat Cards Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        title="Total Users"
                        value={stats.totalUsers}
                        change={growthRates.users}
                        changeLabel="vs last month"
                        icon={Users}
                    />
                    <StatCard
                        title="Total Posts"
                        value={stats.totalPosts}
                        change={growthRates.posts}
                        changeLabel="vs last month"
                        icon={FileText}
                    />
                    <StatCard
                        title="Organizations"
                        value={stats.totalOrganizations}
                        change={growthRates.organizations}
                        changeLabel="vs last month"
                        icon={Building2}
                    />
                    <StatCard
                        title="Scholarships"
                        value={stats.totalScholarships}
                        icon={GraduationCap}
                    />
                </div>

                {/* Secondary Stats */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <StatCard
                        title="Active Today"
                        value={stats.activeUsersToday}
                        icon={Activity}
                        iconColor="text-emerald-500"
                    />
                    <StatCard
                        title="New This Week"
                        value={stats.newUsersThisWeek}
                        icon={TrendingUp}
                        iconColor="text-blue-500"
                    />
                    <StatCard
                        title="Pending Reports"
                        value={stats.pendingReports}
                        icon={ShieldAlert}
                        iconColor="text-amber-500"
                    />
                    <StatCard
                        title="Engagement Rate"
                        value={`${engagement.engagementRate}%`}
                        icon={ThumbsUp}
                        iconColor="text-violet-500"
                    />
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Registration Trends */}
                    <Deferred
                        data="registrationTrends"
                        fallback={<SkeletonChart />}
                    >
                        <AdminCard
                            title="User Registrations"
                            description="New user signups over the last 30 days"
                        >
                            {registrationTrends &&
                            registrationTrends.length > 0 ? (
                                <ResponsiveContainer
                                    width="100%"
                                    height={280}
                                >
                                    <AreaChart data={registrationTrends}>
                                        <defs>
                                            <linearGradient
                                                id="regGradient"
                                                x1="0"
                                                y1="0"
                                                x2="0"
                                                y2="1"
                                            >
                                                <stop
                                                    offset="5%"
                                                    stopColor="oklch(0.7545 0.1737 135.49)"
                                                    stopOpacity={0.3}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor="oklch(0.7545 0.1737 135.49)"
                                                    stopOpacity={0}
                                                />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="var(--border)"
                                            vertical={false}
                                        />
                                        <XAxis
                                            dataKey="date"
                                            tick={{
                                                fontSize: 11,
                                                fill: 'var(--muted-foreground)',
                                            }}
                                            tickFormatter={(v: string) =>
                                                new Date(v).toLocaleDateString(
                                                    'en',
                                                    {
                                                        month: 'short',
                                                        day: 'numeric',
                                                    },
                                                )
                                            }
                                            interval="preserveStartEnd"
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tick={{
                                                fontSize: 11,
                                                fill: 'var(--muted-foreground)',
                                            }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor:
                                                    'var(--popover)',
                                                border: '1px solid var(--border)',
                                                borderRadius: '8px',
                                                fontSize: '12px',
                                            }}
                                            labelFormatter={(v) =>
                                                new Date(
                                                    String(v),
                                                ).toLocaleDateString(
                                                    'en',
                                                    {
                                                        month: 'long',
                                                        day: 'numeric',
                                                        year: 'numeric',
                                                    },
                                                )
                                            }
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="count"
                                            stroke="oklch(0.7545 0.1737 135.49)"
                                            strokeWidth={2}
                                            fill="url(#regGradient)"
                                            name="Registrations"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                                    No data available
                                </div>
                            )}
                        </AdminCard>
                    </Deferred>

                    {/* Content Activity */}
                    <Deferred
                        data="contentActivity"
                        fallback={<SkeletonChart />}
                    >
                        <AdminCard
                            title="Content Activity"
                            description="Posts, comments, and reactions over time"
                        >
                            {contentActivity &&
                            contentActivity.length > 0 ? (
                                <ResponsiveContainer
                                    width="100%"
                                    height={280}
                                >
                                    <BarChart data={contentActivity}>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="var(--border)"
                                            vertical={false}
                                        />
                                        <XAxis
                                            dataKey="date"
                                            tick={{
                                                fontSize: 11,
                                                fill: 'var(--muted-foreground)',
                                            }}
                                            tickFormatter={(v: string) =>
                                                new Date(v).toLocaleDateString(
                                                    'en',
                                                    {
                                                        month: 'short',
                                                        day: 'numeric',
                                                    },
                                                )
                                            }
                                            interval="preserveStartEnd"
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tick={{
                                                fontSize: 11,
                                                fill: 'var(--muted-foreground)',
                                            }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor:
                                                    'var(--popover)',
                                                border: '1px solid var(--border)',
                                                borderRadius: '8px',
                                                fontSize: '12px',
                                            }}
                                            labelFormatter={(v) =>
                                                new Date(
                                                    String(v),
                                                ).toLocaleDateString(
                                                    'en',
                                                    {
                                                        month: 'long',
                                                        day: 'numeric',
                                                    },
                                                )
                                            }
                                        />
                                        <Legend
                                            wrapperStyle={{
                                                fontSize: '11px',
                                            }}
                                        />
                                        <Bar
                                            dataKey="posts"
                                            fill="oklch(0.7545 0.1737 135.49)"
                                            radius={[4, 4, 0, 0]}
                                            name="Posts"
                                        />
                                        <Bar
                                            dataKey="comments"
                                            fill="oklch(0.646 0.222 41.116)"
                                            radius={[4, 4, 0, 0]}
                                            name="Comments"
                                        />
                                        <Bar
                                            dataKey="reactions"
                                            fill="oklch(0.6 0.118 184.704)"
                                            radius={[4, 4, 0, 0]}
                                            name="Reactions"
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                                    No data available
                                </div>
                            )}
                        </AdminCard>
                    </Deferred>
                </div>

                {/* Bottom Row */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Engagement Metrics */}
                    <AdminCard
                        title="Engagement Metrics"
                        description="Platform interaction averages"
                    >
                        <div className="space-y-4">
                            <MetricRow
                                label="Avg Posts / User"
                                value={engagement.avgPostsPerUser}
                            />
                            <MetricRow
                                label="Avg Comments / Post"
                                value={engagement.avgCommentsPerPost}
                            />
                            <MetricRow
                                label="Avg Reactions / Post"
                                value={engagement.avgReactionsPerPost}
                            />
                            <MetricRow
                                label="Total Comments"
                                value={stats.totalComments}
                            />
                            <MetricRow
                                label="Total Reactions"
                                value={stats.totalReactions}
                            />
                            <MetricRow
                                label="Total Shares"
                                value={stats.totalShares}
                            />
                        </div>
                    </AdminCard>

                    {/* Top Departments */}
                    <Deferred
                        data="topDepartments"
                        fallback={<SkeletonChart />}
                    >
                        <AdminCard
                            title="Top Departments"
                            description="Most active departments by users"
                        >
                            {topDepartments && topDepartments.length > 0 ? (
                                <div className="space-y-3">
                                    {topDepartments
                                        .slice(0, 6)
                                        .map((dept, idx) => (
                                            <div
                                                key={dept.department}
                                                className="flex items-center justify-between"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold text-muted-foreground">
                                                        {idx + 1}
                                                    </span>
                                                    <span className="text-sm text-foreground truncate max-w-[150px]">
                                                        {dept.department}
                                                    </span>
                                                </div>
                                                <span className="text-xs font-medium text-muted-foreground">
                                                    {dept.users} users
                                                </span>
                                            </div>
                                        ))}
                                </div>
                            ) : (
                                <div className="py-8 text-center text-sm text-muted-foreground">
                                    No department data
                                </div>
                            )}
                        </AdminCard>
                    </Deferred>

                    {/* Recent Activity */}
                    <Deferred
                        data="recentActivity"
                        fallback={<SkeletonChart />}
                    >
                        <AdminCard
                            title="Recent Activity"
                            description="Latest platform events"
                        >
                            <ActivityTimeline
                                items={recentActivity ?? []}
                            />
                        </AdminCard>
                    </Deferred>
                </div>
            </div>
        </AdminLayout>
    );
}

function MetricRow({
    label,
    value,
}: {
    label: string;
    value: number;
}) {
    return (
        <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{label}</span>
            <span className="text-sm font-semibold text-foreground">
                {typeof value === 'number' ? value.toLocaleString() : value}
            </span>
        </div>
    );
}
