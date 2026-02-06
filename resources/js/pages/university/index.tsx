import AppLayout from '@/layouts/app-layout';
import { School, UniversityStats } from '@/types/university';
import { Head, Link } from '@inertiajs/react';
import { Building2, GraduationCap, MapPin, Users } from 'lucide-react';

interface UniversityIndexProps {
    school: School;
    stats: UniversityStats;
}

export default function UniversityIndex({
    school,
    stats,
}: UniversityIndexProps) {
    return (
        <AppLayout breadcrumbs={[{ title: 'University', href: '/university' }]}>
            <Head title={`University - ${school.name}`} />

            <div className="mt-2 sm:mt-6 mx-2 sm:mx-0 space-y-3 sm:space-y-6">
                {/* University Header */}
                <div className="rounded-lg bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                    <div className="flex items-center gap-4">
                        <div>
                            <div className="flex items-center gap-4">   
                                {school.logo ? (
                                    <img
                                        src={school.logo}
                                        alt={school.name}
                                        className="h-16 w-16 rounded-lg object-cover"
                                    />
                                ) : (
                                    <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-primary/10">
                                        <GraduationCap className="h-8 w-8 text-primary" />
                                    </div>
                                )}
                                <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                                    {school.name}
                                </h1>
                            </div>
                            <p className="mt-1 text-muted-foreground">
                                {school.code}
                            </p>
                            {school.description && (
                                <p className="mt-2 text-muted-foreground">
                                    {school.description}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Statistics Cards */}
                <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
                    <StatCard
                        icon={
                            <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                        }
                        label="Total Students"
                        value={stats.total_students}
                        bgColor="bg-blue-100 dark:bg-blue-900/30"
                    />
                    <StatCard
                        icon={
                            <Building2 className="h-6 w-6 text-green-600 dark:text-green-400" />
                        }
                        label="Organizations"
                        value={stats.total_organizations}
                        bgColor="bg-green-100 dark:bg-green-900/30"
                    />
                    <StatCard
                        icon={
                            <Users className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                        }
                        label="Groups"
                        value={stats.total_groups}
                        bgColor="bg-purple-100 dark:bg-purple-900/30"
                    />
                    <StatCard
                        icon={
                            <GraduationCap className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                        }
                        label="Campuses"
                        value={stats.total_campuses}
                        bgColor="bg-orange-100 dark:bg-orange-900/30"
                    />
                </div>

                {/* Quick Links */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <QuickLinkCard
                        href="/university/campuses"
                        icon={<Users className="h-6 w-6 text-white" />}
                        title="Explore Campuses"
                        description="View all campuses and their information"
                    />
                    <QuickLinkCard
                        href="/university/offices"
                        icon={<Building2 className="h-6 w-6 text-white" />}
                        title="Offices & Directory"
                        description="Find contact information for university offices"
                    />
                    <QuickLinkCard
                        href="/organizations"
                        icon={<Building2 className="h-6 w-6 text-white" />}
                        title="Organizations"
                        description="Browse all student organizations"
                    />
                </div>

                {/* University Information */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* About Section */}
                    <div className="rounded-lg bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                        <h2 className="mb-4 text-xl font-bold text-foreground">
                            About
                        </h2>
                        {school.description && (
                            <p className="mb-4 text-muted-foreground">
                                {school.description}
                            </p>
                        )}

                        <div className="space-y-3">
                            {school.address && (
                                <div className="flex items-start gap-3">
                                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                                    <div>
                                        <p className="text-sm font-medium text-foreground">
                                            Address
                                        </p>
                                        <p className="text-muted-foreground">
                                            {school.address}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* University Highlights */}
                    <div className="rounded-lg bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                        <h2 className="mb-4 text-xl font-bold text-foreground">
                            University Highlights
                        </h2>
                        <div className="space-y-3">
                            <HighlightItem
                                icon={
                                    <GraduationCap className="h-4 w-4 text-white" />
                                }
                                bgColor="bg-primary"
                                title={`${stats.total_campuses} Active Campuses`}
                                subtitle="Serving students across Sultan Kudarat"
                            />
                            <HighlightItem
                                icon={<Users className="h-4 w-4 text-white" />}
                                bgColor="bg-blue-500"
                                title={`${stats.total_students.toLocaleString()} Students Enrolled`}
                                subtitle="Active student community"
                            />
                            <HighlightItem
                                icon={
                                    <Building2 className="h-4 w-4 text-white" />
                                }
                                bgColor="bg-green-500"
                                title={`${stats.total_organizations.toLocaleString()} Organizations`}
                                subtitle="Student organizations and clubs"
                            />
                            <HighlightItem
                                icon={<Users className="h-4 w-4 text-white" />}
                                bgColor="bg-purple-500"
                                title={`${stats.total_groups.toLocaleString()} Student Groups`}
                                subtitle="Active student communities"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

interface StatCardProps {
    icon: React.ReactNode;
    label: string;
    value: number;
    bgColor: string;
}

function StatCard({ icon, label, value, bgColor }: StatCardProps) {
    return (
        <div className="rounded-lg bg-card border dark:border-none p-2 shadow-sm sm:p-6">
            <div className="flex items-center gap-4">
                <div className={`rounded-full p-3 ${bgColor}`}>{icon}</div>
                <div>
                    <p className="text-sm font-medium text-muted-foreground">
                        {label}
                    </p>
                    <p className="text-2xl font-bold text-foreground">
                        {value.toLocaleString()}
                    </p>
                </div>
            </div>
        </div>
    );
}

interface QuickLinkCardProps {
    href: string;
    icon: React.ReactNode;
    title: string;
    description: string;
}

function QuickLinkCard({ href, icon, title, description }: QuickLinkCardProps) {
    return (
        <Link
            href={href}
            className="rounded-lg bg-card border dark:border-none p-4 shadow-sm transition-shadow hover:shadow-md sm:p-6"
        >
            <div className="flex items-center gap-4">
                <div className="rounded-full bg-primary p-3">{icon}</div>
                <div>
                    <h3 className="text-lg font-semibold text-foreground">
                        {title}
                    </h3>
                    <p className="text-muted-foreground">{description}</p>
                </div>
            </div>
        </Link>
    );
}

interface HighlightItemProps {
    icon: React.ReactNode;
    bgColor: string;
    title: string;
    subtitle: string;
}

function HighlightItem({ icon, bgColor, title, subtitle }: HighlightItemProps) {
    return (
        <div className="flex items-center gap-3 rounded-lg bg-secondary p-3">
            <div className={`rounded-full p-2 ${bgColor}`}>{icon}</div>
            <div>
                <p className="text-sm font-medium text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground">{subtitle}</p>
            </div>
        </div>
    );
}
