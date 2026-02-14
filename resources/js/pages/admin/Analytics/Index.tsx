import { AdminCard, StatCard, SkeletonChart } from '@/components/admin';
import { ExportModal } from '@/components/admin/export-modal';
import AdminLayout from '@/layouts/admin/admin-layout';
import type {
    OverviewStats,
    GrowthRates,
    EngagementMetrics,
    RegistrationTrend,
    ContentActivityTrend,
    DepartmentStat,
} from '@/types/admin';
import { Deferred, router } from '@inertiajs/react';
import {
    BarChart3,
    Download,
    FileText,
    MessageSquare,
    TrendingUp,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

interface AnalyticsIndexProps {
    stats: OverviewStats;
    growthRates: GrowthRates;
    engagement: EngagementMetrics;
    registrationTrends?: RegistrationTrend[];
    contentActivity?: ContentActivityTrend[];
    topDepartments?: DepartmentStat[];
    days: number;
}

export default function AnalyticsIndex({
    stats,
    growthRates,
    engagement,
    registrationTrends,
    contentActivity,
    topDepartments,
    days,
}: AnalyticsIndexProps) {
    const [selectedDays, setSelectedDays] = useState(days);
    const [exportOpen, setExportOpen] = useState(false);

    const changeDays = (d: number) => {
        setSelectedDays(d);
        router.get(
            '/admin/analytics',
            { days: d },
            { preserveState: false },
        );
    };

    const dayOptions = [7, 14, 30, 60, 90];

    return (
        <AdminLayout title="Analytics">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-lg font-bold text-foreground">
                            Analytics & Insights
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Detailed platform metrics for the last{' '}
                            {selectedDays} days.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex rounded-lg border border-border">
                            {dayOptions.map((d) => (
                                <button
                                    key={d}
                                    onClick={() => changeDays(d)}
                                    className={`px-3 py-1.5 text-xs font-medium transition-colors first:rounded-l-lg last:rounded-r-lg ${
                                        selectedDays === d
                                            ? 'bg-primary text-white'
                                            : 'text-muted-foreground hover:bg-accent'
                                    }`}
                                >
                                    {d}d
                                </button>
                            ))}
                        </div>
                        <button
                            onClick={() => setExportOpen(true)}
                            className="flex items-center gap-2 rounded-lg border border-border px-4 py-1.5 text-sm font-medium text-foreground hover:bg-accent"
                        >
                            <Download className="h-4 w-4" />
                            Export
                        </button>
                    </div>
                </div>

                {/* Growth Stats */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatCard
                        title="User Growth"
                        value={`${growthRates.users > 0 ? '+' : ''}${growthRates.users.toFixed(1)}%`}
                        icon={Users}
                        change={growthRates.users}
                    />
                    <StatCard
                        title="Post Growth"
                        value={`${growthRates.posts > 0 ? '+' : ''}${growthRates.posts.toFixed(1)}%`}
                        icon={FileText}
                        change={growthRates.posts}
                    />
                    <StatCard
                        title="Org Growth"
                        value={`${growthRates.organizations > 0 ? '+' : ''}${growthRates.organizations.toFixed(1)}%`}
                        icon={TrendingUp}
                        change={growthRates.organizations}
                    />
                </div>

                {/* Engagement */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <MiniStat
                        label="Engagement Rate"
                        value={`${engagement.engagementRate.toFixed(1)}%`}
                    />
                    <MiniStat
                        label="Avg Posts/User"
                        value={engagement.avgPostsPerUser.toFixed(2)}
                    />
                    <MiniStat
                        label="Avg Comments/Post"
                        value={engagement.avgCommentsPerPost.toFixed(2)}
                    />
                    <MiniStat
                        label="Avg Reactions/Post"
                        value={engagement.avgReactionsPerPost.toFixed(2)}
                    />
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Registration Trends */}
                    <AdminCard title="User Registrations">
                        <Deferred
                            data="registrationTrends"
                            fallback={<SkeletonChart />}
                        >
                            <div className="h-64">
                                {registrationTrends && (
                                    <ResponsiveContainer
                                        width="100%"
                                        height="100%"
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
                                                stroke="var(--color-border)"
                                            />
                                            <XAxis
                                                dataKey="date"
                                                tick={{
                                                    fill: 'var(--color-muted-foreground)',
                                                    fontSize: 11,
                                                }}
                                                tickLine={false}
                                                axisLine={false}
                                            />
                                            <YAxis
                                                tick={{
                                                    fill: 'var(--color-muted-foreground)',
                                                    fontSize: 11,
                                                }}
                                                tickLine={false}
                                                axisLine={false}
                                                allowDecimals={false}
                                            />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor:
                                                        'var(--color-card)',
                                                    border: '1px solid var(--color-border)',
                                                    borderRadius: '8px',
                                                    fontSize: 12,
                                                }}
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="count"
                                                stroke="oklch(0.7545 0.1737 135.49)"
                                                fill="url(#regGradient)"
                                                strokeWidth={2}
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </Deferred>
                    </AdminCard>

                    {/* Content Activity */}
                    <AdminCard title="Content Activity">
                        <Deferred
                            data="contentActivity"
                            fallback={<SkeletonChart />}
                        >
                            <div className="h-64">
                                {contentActivity && (
                                    <ResponsiveContainer
                                        width="100%"
                                        height="100%"
                                    >
                                        <LineChart data={contentActivity}>
                                            <CartesianGrid
                                                strokeDasharray="3 3"
                                                stroke="var(--color-border)"
                                            />
                                            <XAxis
                                                dataKey="date"
                                                tick={{
                                                    fill: 'var(--color-muted-foreground)',
                                                    fontSize: 11,
                                                }}
                                                tickLine={false}
                                                axisLine={false}
                                            />
                                            <YAxis
                                                tick={{
                                                    fill: 'var(--color-muted-foreground)',
                                                    fontSize: 11,
                                                }}
                                                tickLine={false}
                                                axisLine={false}
                                                allowDecimals={false}
                                            />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor:
                                                        'var(--color-card)',
                                                    border: '1px solid var(--color-border)',
                                                    borderRadius: '8px',
                                                    fontSize: 12,
                                                }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="posts"
                                                stroke="oklch(0.7545 0.1737 135.49)"
                                                strokeWidth={2}
                                                dot={false}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="comments"
                                                stroke="oklch(0.65 0.15 250)"
                                                strokeWidth={2}
                                                dot={false}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="reactions"
                                                stroke="oklch(0.7 0.15 50)"
                                                strokeWidth={2}
                                                dot={false}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </Deferred>
                    </AdminCard>
                </div>

                {/* Top Departments */}
                <AdminCard title="Top Departments">
                    <Deferred
                        data="topDepartments"
                        fallback={<SkeletonChart />}
                    >
                        <div className="h-64">
                            {topDepartments && topDepartments.length > 0 && (
                                <ResponsiveContainer
                                    width="100%"
                                    height="100%"
                                >
                                    <BarChart
                                        data={topDepartments}
                                        layout="vertical"
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="var(--color-border)"
                                            horizontal={false}
                                        />
                                        <XAxis
                                            type="number"
                                            tick={{
                                                fill: 'var(--color-muted-foreground)',
                                                fontSize: 11,
                                            }}
                                            tickLine={false}
                                            axisLine={false}
                                        />
                                        <YAxis
                                            type="category"
                                            dataKey="department"
                                            width={120}
                                            tick={{
                                                fill: 'var(--color-muted-foreground)',
                                                fontSize: 11,
                                            }}
                                            tickLine={false}
                                            axisLine={false}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor:
                                                    'var(--color-card)',
                                                border: '1px solid var(--color-border)',
                                                borderRadius: '8px',
                                                fontSize: 12,
                                            }}
                                        />
                                        <Bar
                                            dataKey="users"
                                            fill="oklch(0.7545 0.1737 135.49)"
                                            radius={[0, 4, 4, 0]}
                                            name="Users"
                                        />
                                        <Bar
                                            dataKey="posts"
                                            fill="oklch(0.65 0.15 250)"
                                            radius={[0, 4, 4, 0]}
                                            name="Posts"
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </Deferred>
                </AdminCard>

                {/* Raw Numbers */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <MiniStat
                        label="Total Users"
                        value={stats.totalUsers.toLocaleString()}
                    />
                    <MiniStat
                        label="Total Posts"
                        value={stats.totalPosts.toLocaleString()}
                    />
                    <MiniStat
                        label="Total Comments"
                        value={stats.totalComments.toLocaleString()}
                    />
                    <MiniStat
                        label="Total Reactions"
                        value={stats.totalReactions.toLocaleString()}
                    />
                    <MiniStat
                        label="Organizations"
                        value={stats.totalOrganizations.toLocaleString()}
                    />
                    <MiniStat
                        label="Groups"
                        value={stats.totalGroups.toLocaleString()}
                    />
                    <MiniStat
                        label="Scholarships"
                        value={stats.totalScholarships.toLocaleString()}
                    />
                    <MiniStat
                        label="Active Today"
                        value={stats.activeUsersToday.toLocaleString()}
                    />
                </div>
            </div>

            <ExportModal
                open={exportOpen}
                onClose={() => setExportOpen(false)}
                days={selectedDays}
            />
        </AdminLayout>
    );
}

function MiniStat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-xl border border-border bg-card px-4 py-3 text-center">
            <p className="text-xl font-bold text-foreground">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
        </div>
    );
}
