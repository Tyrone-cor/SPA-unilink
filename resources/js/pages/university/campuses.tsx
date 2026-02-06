import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Campus, School } from '@/types/university';
import { Head, Link } from '@inertiajs/react';
import { Building2, GraduationCap, MapPin, Users } from 'lucide-react';

interface CampusesIndexProps {
    school: School;
    campuses: Campus[];
}

export default function CampusesIndex({
    school,
    campuses,
}: CampusesIndexProps) {
    // Calculate totals
    const totalStudents = campuses.reduce((sum, c) => sum + c.users_count, 0);
    const totalOrganizations = campuses.reduce(
        (sum, c) => sum + c.organizations_count,
        0,
    );
    const totalGroups = campuses.reduce((sum, c) => sum + c.groups_count, 0);

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'University', href: '/university' },
                { title: 'Campuses', href: '/university/campuses' },
            ]}
        >
            <Head title={`Campuses - ${school.code}`} />

            <div className="mt-2 sm:mt-6 mx-2 sm:mx-0 space-y-3 sm:space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                        {school.code} Campuses
                    </h1>
                    <p className="mt-2 text-muted-foreground">
                        Explore all {school.name} campuses across Sultan Kudarat
                    </p>
                </div>

                {/* Campus Grid */}
                {campuses.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {campuses.map((campus, index) => (
                            <CampusCard
                                key={campus.id}
                                campus={campus}
                                priority={index < 3}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="py-12 text-center">
                        <div className="mx-auto max-w-md">
                            <div className="rounded-lg bg-card p-6 shadow-sm">
                                <GraduationCap className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                                <h3 className="mb-2 text-lg font-medium text-foreground">
                                    No Campuses Found
                                </h3>
                                <p className="text-muted-foreground">
                                    No active campuses are currently available
                                    for {school.name}.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Campus Overview Stats */}
                {campuses.length > 0 && (
                    <div className="rounded-lg bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                        <h2 className="mb-6 text-xl font-bold text-foreground">
                            Campus Overview
                        </h2>
                        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
                            <OverviewStat
                                icon={
                                    <GraduationCap className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                                }
                                bgColor="bg-blue-100 dark:bg-blue-900/30"
                                value={campuses.length}
                                label="Total Campuses"
                            />
                            <OverviewStat
                                icon={
                                    <Users className="h-8 w-8 text-green-600 dark:text-green-400" />
                                }
                                bgColor="bg-green-100 dark:bg-green-900/30"
                                value={totalStudents}
                                label="Total Students"
                            />
                            <OverviewStat
                                icon={
                                    <Building2 className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                                }
                                bgColor="bg-purple-100 dark:bg-purple-900/30"
                                value={totalOrganizations}
                                label="Total Organizations"
                            />
                            <OverviewStat
                                icon={
                                    <Users className="h-8 w-8 text-orange-600 dark:text-orange-400" />
                                }
                                bgColor="bg-orange-100 dark:bg-orange-900/30"
                                value={totalGroups}
                                label="Total Groups"
                            />
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

interface CampusCardProps {
    campus: Campus;
    priority?: boolean;
}

function CampusCard({ campus, priority = false }: CampusCardProps) {
    return (
        <div className="overflow-hidden rounded-lg bg-card border dark:border-none shadow-sm transition-shadow hover:shadow-md">
            {/* Campus Image */}
            <div className="relative h-48 bg-secondary">
                <img
                    src={campus.image_path}
                    alt={campus.name}
                    className="h-full w-full object-cover"
                    loading={priority ? 'eager' : 'lazy'}
                />
                {campus.is_main_campus && (
                    <div className="absolute top-3 left-3">
                        <span className="inline-flex items-center rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                            Main Campus
                        </span>
                    </div>
                )}
            </div>

            {/* Campus Info */}
            <div className="p-4 sm:p-6">
                <h3 className="mb-2 text-xl font-bold text-foreground">
                    {campus.name}
                </h3>

                {campus.description && (
                    <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">
                        {campus.description}
                    </p>
                )}

                {campus.address && (
                    <div className="mb-4 flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
                            {campus.address}
                        </p>
                    </div>
                )}

                {/* Campus Statistics */}
                <div className="my-4 grid grid-cols-3 gap-4">
                    <div className="text-center">
                        <p className="text-lg font-bold text-foreground">
                            {campus.users_count.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Students
                        </p>
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-bold text-foreground">
                            {campus.organizations_count.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Organizations
                        </p>
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-bold text-foreground">
                            {campus.groups_count.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">Groups</p>
                    </div>
                </div>

                {/* View Campus Button */}
                <Button asChild className="w-full">
                    <Link href={`/university/campuses/${campus.id}`}>
                        View Campus
                    </Link>
                </Button>
            </div>
        </div>
    );
}

interface OverviewStatProps {
    icon: React.ReactNode;
    bgColor: string;
    value: number;
    label: string;
}

function OverviewStat({ icon, bgColor, value, label }: OverviewStatProps) {
    return (
        <div className="text-center">
            <div
                className={`p-4 ${bgColor} mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full`}
            >
                {icon}
            </div>
            <p className="text-2xl font-bold text-foreground">
                {value.toLocaleString()}
            </p>
            <p className="text-muted-foreground">{label}</p>
        </div>
    );
}
