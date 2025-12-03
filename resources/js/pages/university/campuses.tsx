import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { Building2, GraduationCap, MapPin, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Campus, School } from '@/types/university';

interface CampusesIndexProps {
    school: School;
    campuses: Campus[];
}

export default function CampusesIndex({ school, campuses }: CampusesIndexProps) {
    // Calculate totals
    const totalStudents = campuses.reduce((sum, c) => sum + c.users_count, 0);
    const totalOrganizations = campuses.reduce((sum, c) => sum + c.organizations_count, 0);
    const totalGroups = campuses.reduce((sum, c) => sum + c.groups_count, 0);

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'University', href: '/university' },
                { title: 'Campuses', href: '/university/campuses' },
            ]}
        >
            <Head title={`Campuses - ${school.code}`} />

            <div className="space-y-6 mt-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground">{school.code} Campuses</h1>
                    <p className="text-muted-foreground mt-2">
                        Explore all {school.name} campuses across Sultan Kudarat
                    </p>
                </div>

                {/* Campus Grid */}
                {campuses.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {campuses.map((campus, index) => (
                            <CampusCard key={campus.id} campus={campus} priority={index < 3} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <div className="max-w-md mx-auto">
                            <div className="p-6 bg-card rounded-lg shadow-sm">
                                <GraduationCap className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                                <h3 className="text-lg font-medium text-foreground mb-2">No Campuses Found</h3>
                                <p className="text-muted-foreground">
                                    No active campuses are currently available for {school.name}.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Campus Overview Stats */}
                {campuses.length > 0 && (
                    <div className="bg-card rounded-lg shadow-sm p-4 sm:p-6">
                        <h2 className="text-xl font-bold text-foreground mb-6">Campus Overview</h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <OverviewStat
                                icon={<GraduationCap className="w-8 h-8 text-blue-600 dark:text-blue-400" />}
                                bgColor="bg-blue-100 dark:bg-blue-900/30"
                                value={campuses.length}
                                label="Total Campuses"
                            />
                            <OverviewStat
                                icon={<Users className="w-8 h-8 text-green-600 dark:text-green-400" />}
                                bgColor="bg-green-100 dark:bg-green-900/30"
                                value={totalStudents}
                                label="Total Students"
                            />
                            <OverviewStat
                                icon={<Building2 className="w-8 h-8 text-purple-600 dark:text-purple-400" />}
                                bgColor="bg-purple-100 dark:bg-purple-900/30"
                                value={totalOrganizations}
                                label="Total Organizations"
                            />
                            <OverviewStat
                                icon={<Users className="w-8 h-8 text-orange-600 dark:text-orange-400" />}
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
        <div className="bg-card rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow">
            {/* Campus Image */}
            <div className="relative h-48 bg-secondary">
                <img
                    src={campus.image_path}
                    alt={campus.name}
                    className="w-full h-full object-cover"
                    loading={priority ? 'eager' : 'lazy'}
                />
                {campus.is_main_campus && (
                    <div className="absolute top-3 left-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary text-primary-foreground">
                            Main Campus
                        </span>
                    </div>
                )}
            </div>

            {/* Campus Info */}
            <div className="p-4 sm:p-6">
                <h3 className="text-xl font-bold text-foreground mb-2">{campus.name}</h3>

                {campus.description && (
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-2">{campus.description}</p>
                )}

                {campus.address && (
                    <div className="flex items-start gap-2 mb-4">
                        <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                        <p className="text-muted-foreground text-sm">{campus.address}</p>
                    </div>
                )}

                {/* Campus Statistics */}
                <div className="grid grid-cols-3 gap-4 my-4">
                    <div className="text-center">
                        <p className="text-lg font-bold text-foreground">{campus.users_count.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">Students</p>
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-bold text-foreground">{campus.organizations_count.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">Organizations</p>
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-bold text-foreground">{campus.groups_count.toLocaleString()}</p>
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
            <div className={`p-4 ${bgColor} rounded-full w-16 h-16 mx-auto mb-3 flex items-center justify-center`}>
                {icon}
            </div>
            <p className="text-2xl font-bold text-foreground">{value.toLocaleString()}</p>
            <p className="text-muted-foreground">{label}</p>
        </div>
    );
}
