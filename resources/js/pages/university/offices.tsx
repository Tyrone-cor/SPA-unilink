import AppLayout from '@/layouts/app-layout';
import { Head, Link } from '@inertiajs/react';
import { Building2, Clock, GraduationCap, Mail, Phone, Users } from 'lucide-react';
import { Office, School } from '@/types/university';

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

            <div className="space-y-6 mt-6">
                {/* Header */}
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Offices & Directory</h1>
                    <p className="text-muted-foreground mt-2">
                        Find contact information for university offices and departments
                    </p>
                </div>

                {/* Offices Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {offices.map((office, index) => (
                        <OfficeCard key={index} office={office} />
                    ))}
                </div>

                {/* Additional Information */}
                <div className="bg-card rounded-lg shadow-sm p-4 sm:p-6">
                    <h2 className="text-xl font-bold text-foreground mb-4">General Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                                <Clock className="w-5 h-5 text-primary" />
                                Office Hours
                            </h3>
                            <div className="space-y-2 text-sm text-muted-foreground">
                                <p>
                                    <span className="font-medium text-foreground">Monday - Friday:</span> 8:00 AM - 5:00 PM
                                </p>
                                <p>
                                    <span className="font-medium text-foreground">Saturday:</span> 8:00 AM - 12:00 PM
                                </p>
                                <p>
                                    <span className="font-medium text-foreground">Sunday:</span> Closed
                                </p>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                                <Phone className="w-5 h-5 text-primary" />
                                Emergency Contacts
                            </h3>
                            <div className="space-y-2 text-sm text-muted-foreground">
                                <p>
                                    <span className="font-medium text-foreground">Security Office:</span>{' '}
                                    <a href="tel:+63644778442" className="text-primary hover:underline">
                                        +63 64 477 8442
                                    </a>
                                </p>
                                <p>
                                    <span className="font-medium text-foreground">Medical Clinic:</span>{' '}
                                    <a href="tel:+63644778442" className="text-primary hover:underline">
                                        +63 64 477 8442
                                    </a>
                                </p>
                                <p>
                                    <span className="font-medium text-foreground">Main Office:</span>{' '}
                                    <a href="tel:+63644778442" className="text-primary hover:underline">
                                        +63 64 477 8442
                                    </a>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Links */}
                <div className="bg-card rounded-lg shadow-sm p-4 sm:p-6">
                    <h2 className="text-xl font-bold text-foreground mb-4">Quick Links</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <QuickLink href="/organizations" icon={<Building2 className="w-5 h-5" />} label="Organizations" />
                        <QuickLink href="/groups" icon={<Users className="w-5 h-5" />} label="Student Groups" />
                        <QuickLink href="/scholarships" icon={<GraduationCap className="w-5 h-5" />} label="Scholarships" />
                    </div>
                </div>

                {/* Need Help Section */}
                <div className="bg-card rounded-lg shadow-sm p-4 sm:p-6">
                    <h2 className="text-xl font-bold text-foreground mb-4">Need Help?</h2>
                    <p className="text-muted-foreground">
                        Can't find what you're looking for? Contact us directly and we'll help you get in touch with the
                        right office.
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
        <div className="bg-card rounded-lg shadow-sm p-4 sm:p-6 hover:shadow-md transition-shadow">
            {/* Office Icon */}
            <div className="flex items-center gap-4 mb-4">
                <div className="p-3 rounded-full bg-primary">
                    <Building2 className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground">{office.name}</h3>
            </div>

            {/* Office Description */}
            {office.description && <p className="text-muted-foreground text-sm mb-4">{office.description}</p>}

            {/* Contact Information */}
            <div className="space-y-3">
                {office.contact && (
                    <div className="flex items-center gap-3">
                        <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                        <div>
                            <p className="text-xs font-medium text-foreground">Email</p>
                            <a href={`mailto:${office.contact}`} className="text-primary hover:underline text-sm">
                                {office.contact}
                            </a>
                        </div>
                    </div>
                )}

                {office.phone && (
                    <div className="flex items-center gap-3">
                        <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                        <div>
                            <p className="text-xs font-medium text-foreground">Phone</p>
                            <a href={`tel:${office.phone}`} className="text-primary hover:underline text-sm">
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
        <Link href={href} className="flex items-center gap-3 p-3 bg-secondary rounded-lg hover:bg-secondary/80 transition-colors">
            <span className="text-primary">{icon}</span>
            <span className="font-medium text-foreground">{label}</span>
        </Link>
    );
}
