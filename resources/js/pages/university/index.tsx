import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { Building2, GraduationCap, MapPin, Users } from 'lucide-react';
import { School, UniversityStats } from '@/types/university';

interface UniversityIndexProps {
    school: School;
    stats: UniversityStats;
}

export default function UniversityIndex({ school, stats }: UniversityIndexProps) {
    return (
        <AppLayout breadcrumbs={[{ title: 'University', href: '/university' }]}>
            <Head title={`University - ${school.name}`} />

            <div className="space-y-6 mt-6">
                {/* University Header */}
                <div className="bg-card rounded-lg shadow-sm p-4 sm:p-6">
                    <div className="flex items-center gap-4">
                        {school.logo ? (
                            <img
                                src={school.logo}
                                alt={school.name}
                                className="w-16 h-16 rounded-lg object-cover"
                            />
                        ) : (
                            <div className="w-16 h-16 rounded-lg bg-primary/10 flex items-center justify-center">
                                <GraduationCap className="w-8 h-8 text-primary" />
                            </div>
                        )}
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{school.name}</h1>
                            <p className="text-muted-foreground mt-1">{school.code}</p>
                            {school.description && (
                                <p className="text-muted-foreground mt-2">{school.description}</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Statistics Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        icon={<Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />}
                        label="Total Students"
                        value={stats.total_students}
                        bgColor="bg-blue-100 dark:bg-blue-900/30"
                    />
                    <StatCard
                        icon={<Building2 className="w-6 h-6 text-green-600 dark:text-green-400" />}
                        label="Organizations"
                        value={stats.total_organizations}
                        bgColor="bg-green-100 dark:bg-green-900/30"
                    />
                    <StatCard
                        icon={<Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />}
                        label="Groups"
                        value={stats.total_groups}
                        bgColor="bg-purple-100 dark:bg-purple-900/30"
                    />
                    <StatCard
                        icon={<GraduationCap className="w-6 h-6 text-orange-600 dark:text-orange-400" />}
                        label="Campuses"
                        value={stats.total_campuses}
                        bgColor="bg-orange-100 dark:bg-orange-900/30"
                    />
                </div>

                {/* Quick Links */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <QuickLinkCard
                        href="/university/campuses"
                        icon={<Users className="w-6 h-6 text-white" />}
                        title="Explore Campuses"
                        description="View all campuses and their information"
                    />
                    <QuickLinkCard
                        href="/university/offices"
                        icon={<Building2 className="w-6 h-6 text-white" />}
                        title="Offices & Directory"
                        description="Find contact information for university offices"
                    />
                    <QuickLinkCard
                        href="/organizations"
                        icon={<Building2 className="w-6 h-6 text-white" />}
                        title="Organizations"
                        description="Browse all student organizations"
                    />
                </div>

                {/* University Information */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* About Section */}
                    <div className="bg-card rounded-lg shadow-sm p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-foreground mb-4">About</h2>
                        {school.description && (
                            <p className="text-muted-foreground mb-4">{school.description}</p>
                        )}

                        <div className="space-y-3">
                            {school.address && (
                                <div className="flex items-start gap-3">
                                    <MapPin className="w-5 h-5 text-muted-foreground mt-0.5 shrink-0" />
                                    <div>
                                        <p className="text-sm font-medium text-foreground">Address</p>
                                        <p className="text-muted-foreground">{school.address}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* University Highlights */}
                    <div className="bg-card rounded-lg shadow-sm p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-foreground mb-4">University Highlights</h2>
                        <div className="space-y-3">
                            <HighlightItem
                                icon={<GraduationCap className="w-4 h-4 text-white" />}
                                bgColor="bg-primary"
                                title={`${stats.total_campuses} Active Campuses`}
                                subtitle="Serving students across Sultan Kudarat"
                            />
                            <HighlightItem
                                icon={<Users className="w-4 h-4 text-white" />}
                                bgColor="bg-blue-500"
                                title={`${stats.total_students.toLocaleString()} Students Enrolled`}
                                subtitle="Active student community"
                            />
                            <HighlightItem
                                icon={<Building2 className="w-4 h-4 text-white" />}
                                bgColor="bg-green-500"
                                title={`${stats.total_organizations.toLocaleString()} Organizations`}
                                subtitle="Student organizations and clubs"
                            />
                            <HighlightItem
                                icon={<Users className="w-4 h-4 text-white" />}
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
        <div className="bg-card rounded-lg shadow-sm p-4 sm:p-6">
            <div className="flex items-center gap-4">
                <div className={`p-3 rounded-full ${bgColor}`}>
                    {icon}
                </div>
                <div>
                    <p className="text-sm font-medium text-muted-foreground">{label}</p>
                    <p className="text-2xl font-bold text-foreground">{value.toLocaleString()}</p>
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
            className="bg-card rounded-lg shadow-sm p-4 sm:p-6 hover:shadow-md transition-shadow"
        >
            <div className="flex items-center gap-4">
                <div className="p-3 rounded-full bg-primary">
                    {icon}
                </div>
                <div>
                    <h3 className="text-lg font-semibold text-foreground">{title}</h3>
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
        <div className="flex items-center gap-3 p-3 bg-secondary rounded-lg">
            <div className={`p-2 rounded-full ${bgColor}`}>
                {icon}
            </div>
            <div>
                <p className="text-sm font-medium text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground">{subtitle}</p>
            </div>
        </div>
    );
}
