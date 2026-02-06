import AppLayout from '@/layouts/app-layout';
import { Office, School } from '@/types/university';
import { Head, Link } from '@inertiajs/react';
import {
    Building2,
    Clock,
    GraduationCap,
    Mail,
    Phone,
    Users,
} from 'lucide-react';

interface OfficesIndexProps {
    school: School;
    offices: Office[];
}

export default function OfficesIndex({ school, offices }: OfficesIndexProps) {
    return (
        <AppLayout
            breadcrumbs={[
                { title: 'University', href: '/university' },
                { title: 'Offices & Directory', href: '/university/offices' },
            ]}
        >
            <Head title={`Offices & Directory - ${school.code}`} />

            <div className="mt-2 sm:mt-6 mx-2 sm:mx-0 space-y-3 sm:space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                        Offices & Directory
                    </h1>
                    <p className="mt-2 text-muted-foreground">
                        Find contact information for university offices and
                        departments
                    </p>
                </div>

                {/* Offices Grid */}
                <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {offices.map((office, index) => (
                        <OfficeCard key={index} office={office} />
                    ))}
                </div>

                {/* Additional Information */}
                <div className="rounded-lg bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                    <h2 className="mb-4 text-xl font-bold text-foreground">
                        General Information
                    </h2>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <div>
                            <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-foreground">
                                <Clock className="h-5 w-5 text-primary" />
                                Office Hours
                            </h3>
                            <div className="space-y-2 text-sm text-muted-foreground">
                                <p>
                                    <span className="font-medium text-foreground">
                                        Monday - Friday:
                                    </span>{' '}
                                    8:00 AM - 5:00 PM
                                </p>
                                <p>
                                    <span className="font-medium text-foreground">
                                        Saturday:
                                    </span>{' '}
                                    8:00 AM - 12:00 PM
                                </p>
                                <p>
                                    <span className="font-medium text-foreground">
                                        Sunday:
                                    </span>{' '}
                                    Closed
                                </p>
                            </div>
                        </div>

                        <div>
                            <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-foreground">
                                <Phone className="h-5 w-5 text-primary" />
                                Emergency Contacts
                            </h3>
                            <div className="space-y-2 text-sm text-muted-foreground">
                                <p>
                                    <span className="font-medium text-foreground">
                                        Security Office:
                                    </span>{' '}
                                    <a
                                        href="tel:+63644778442"
                                        className="text-primary hover:underline"
                                    >
                                        +63 64 477 8442
                                    </a>
                                </p>
                                <p>
                                    <span className="font-medium text-foreground">
                                        Medical Clinic:
                                    </span>{' '}
                                    <a
                                        href="tel:+63644778442"
                                        className="text-primary hover:underline"
                                    >
                                        +63 64 477 8442
                                    </a>
                                </p>
                                <p>
                                    <span className="font-medium text-foreground">
                                        Main Office:
                                    </span>{' '}
                                    <a
                                        href="tel:+63644778442"
                                        className="text-primary hover:underline"
                                    >
                                        +63 64 477 8442
                                    </a>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Links */}
                <div className="rounded-lg bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                    <h2 className="mb-4 text-xl font-bold text-foreground">
                        Quick Links
                    </h2>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                        <QuickLink
                            href="/organizations"
                            icon={<Building2 className="h-5 w-5" />}
                            label="Organizations"
                        />
                        <QuickLink
                            href="/groups"
                            icon={<Users className="h-5 w-5" />}
                            label="Student Groups"
                        />
                        <QuickLink
                            href="/scholarships"
                            icon={<GraduationCap className="h-5 w-5" />}
                            label="Scholarships"
                        />
                    </div>
                </div>

                {/* Need Help Section */}
                <div className="rounded-lg bg-card border dark:border-none p-4 shadow-sm sm:p-6">
                    <h2 className="mb-4 text-xl font-bold text-foreground">
                        Need Help?
                    </h2>
                    <p className="text-muted-foreground">
                        Can't find what you're looking for? Contact us directly
                        and we'll help you get in touch with the right office.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}

interface OfficeCardProps {
    office: Office;
}

function OfficeCard({ office }: OfficeCardProps) {
    return (
        <div className="rounded-lg bg-card border dark:border-none p-4 shadow-sm transition-shadow hover:shadow-md sm:p-6">
            {/* Office Icon */}
            <div className="mb-4 flex items-center gap-4">
                <div className="rounded-full bg-primary p-3">
                    <Building2 className="h-6 w-6 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground">
                    {office.name}
                </h3>
            </div>

            {/* Office Description */}
            {office.description && (
                <p className="mb-4 text-sm text-muted-foreground">
                    {office.description}
                </p>
            )}

            {/* Contact Information */}
            <div className="space-y-3">
                {office.contact && (
                    <div className="flex items-center gap-3">
                        <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div>
                            <p className="text-xs font-medium text-foreground">
                                Email
                            </p>
                            <a
                                href={`mailto:${office.contact}`}
                                className="text-sm text-primary hover:underline"
                            >
                                {office.contact}
                            </a>
                        </div>
                    </div>
                )}

                {office.phone && (
                    <div className="flex items-center gap-3">
                        <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div>
                            <p className="text-xs font-medium text-foreground">
                                Phone
                            </p>
                            <a
                                href={`tel:${office.phone}`}
                                className="text-sm text-primary hover:underline"
                            >
                                {office.phone}
                            </a>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

interface QuickLinkProps {
    href: string;
    icon: React.ReactNode;
    label: string;
}

function QuickLink({ href, icon, label }: QuickLinkProps) {
    return (
        <Link
            href={href}
            className="flex items-center gap-3 rounded-lg bg-secondary p-3 transition-colors hover:bg-secondary/80"
        >
            <span className="text-primary">{icon}</span>
            <span className="font-medium text-foreground">{label}</span>
        </Link>
    );
}
