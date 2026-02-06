import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Organization, OrganizationMembership } from '@/types/organization';
import { Link, router } from '@inertiajs/react';
import {
    Building2,
    Calendar,
    Globe,
    Mail,
    Phone,
    Settings,
    Users,
} from 'lucide-react';

interface OrgHeaderProps {
    organization: Organization;
    userMembership?: OrganizationMembership | null;
    followersCount?: number;
    canManage?: boolean;
    showFollowButton?: boolean;
}

export function OrgHeader({
    organization,
    userMembership,
    followersCount,
    canManage = false,
    showFollowButton = false,
}: OrgHeaderProps) {
    const handleJoin = () => {
        router.post(
            `/organizations/${organization.slug}/join`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const handleLeave = () => {
        router.delete(`/organizations/${organization.slug}/leave`, {
            preserveScroll: true,
        });
    };

    const handleFollow = () => {
        router.post(
            `/organizations/${organization.slug}/follow`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const handleUnfollow = () => {
        router.delete(`/organizations/${organization.slug}/unfollow`, {
            preserveScroll: true,
        });
    };

    const getRoleDisplay = () => {
        if (!userMembership) return null;
        if (userMembership.custom_role_title)
            return userMembership.custom_role_title;

        const roleLabels: Record<string, string> = {
            president: 'President',
            vice_president: 'Vice President',
            secretary: 'Secretary',
            treasurer: 'Treasurer',
            officer: 'Officer',
            member: 'Member',
        };
        return roleLabels[userMembership.role] || userMembership.role;
    };

    return (
        <div className="overflow-hidden sm:rounded-xl bg-card border dark:border-none shadow-sm">
            {/* Cover Image */}
            <div className="relative h-48 bg-gradient-to-r from-primary/60 to-primary/40 sm:h-64">
                {organization.cover_image_url && (
                    <img
                        src={organization.cover_image_url}
                        alt={organization.name}
                        className="h-full w-full object-cover"
                    />
                )}

                {/* Manage Button */}
                {canManage && (
                    <div className="absolute top-4 right-4 flex gap-2">
                        <Button asChild variant="secondary" size="sm">
                            <Link
                                href={`/organizations/${organization.slug}/edit`}
                            >
                                <Settings className="mr-1 h-4 w-4" />
                                Edit
                            </Link>
                        </Button>
                    </div>
                )}
            </div>

            {/* Profile Section */}
            <div className="p-4 pt-2 sm:px-6">
                <div className="flex flex-col gap-4">
                    {/* Logo & Name */}
                    <div className="flex gap-4 flex-row sm:items-center sm:gap-4">
                        <div className="h-24 w-24 shrink-0 rounded-xl z-50 border-4 border border-card bg-card shadow-lg sm:h-32 sm:w-32">
                            {organization.logo_url ? (
                                <img
                                    src={organization.logo_url}
                                    alt={organization.name}
                                    className="h-full w-full rounded-lg object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center rounded-lg bg-primary/10">
                                    <span className="text-3xl font-bold text-primary">
                                        {organization.name
                                            .substring(0, 2)
                                            .toUpperCase()}
                                    </span>
                                </div>
                            )}
                        </div>
                        <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                                    {organization.name}
                                </h1>
                                {organization.is_page_mode && (
                                    <Badge variant="secondary" className="shrink-0">Page</Badge>
                                )}
                                {userMembership && (
                                    <Badge variant="outline" className="shrink-0">
                                        {getRoleDisplay()}
                                    </Badge>
                                )}
                            </div>
                            <div className="mt-1 flex items-center gap-4 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <Users className="h-4 w-4" />
                                    {organization.active_members_count ??
                                        0}{' '}
                                    members
                                </span>
                                {followersCount !== undefined &&
                                    organization.is_page_mode && (
                                        <span className="flex items-center gap-1">
                                            {followersCount} followers
                                        </span>
                                    )}
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 sm:justify-end sm:flex-row">
                        {userMembership ? (
                            <>
                                {userMembership.role !== 'president' && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleLeave}
                                    >
                                        Leave
                                    </Button>
                                )}
                                {canManage && (
                                    <Button asChild variant="default" size="sm">
                                        <Link
                                            href={`/organizations/${organization.slug}/dashboard`}
                                        >
                                            Dashboard
                                        </Link>
                                    </Button>
                                )}
                                {canManage && (
                                    <Button asChild variant="default" size="sm">
                                        <Link
                                            href={`/organizations/${organization.slug}/officers`}
                                        >
                                            Manage Officers
                                        </Link>
                                    </Button>
                                )}
                            </>
                        ) : showFollowButton && organization.is_page_mode ? (
                            organization.is_following ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleUnfollow}
                                >
                                    Unfollow
                                </Button>
                            ) : (
                                <Button
                                    variant="default"
                                    size="sm"
                                    onClick={handleFollow}
                                >
                                    Follow
                                </Button>
                            )
                        ) : (
                            <Button
                                variant="default"
                                size="sm"
                                onClick={handleJoin}
                            >
                                Join Organization
                            </Button>
                        )}
                    </div>
                </div>

                {/* Description */}
                {organization.description && (
                    <p className="mt-4 text-muted-foreground">
                        {organization.description}
                    </p>
                )}

                {/* Info Grid */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {(organization.school || organization.campus) && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Building2 className="h-4 w-4 shrink-0" />
                            <span className="truncate">
                                {organization.school?.name}
                                {organization.campus &&
                                    ` - ${organization.campus.name}`}
                            </span>
                        </div>
                    )}
                    {organization.email && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Mail className="h-4 w-4 shrink-0" />
                            <a
                                href={`mailto:${organization.email}`}
                                className="truncate hover:text-primary"
                            >
                                {organization.email}
                            </a>
                        </div>
                    )}
                    {organization.phone && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Phone className="h-4 w-4 shrink-0" />
                            <span>{organization.phone}</span>
                        </div>
                    )}
                    {organization.website && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Globe className="h-4 w-4 shrink-0" />
                            <a
                                href={organization.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="truncate hover:text-primary"
                            >
                                {organization.website.replace(
                                    /^https?:\/\//,
                                    '',
                                )}
                            </a>
                        </div>
                    )}
                    {organization.founded_date && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4 shrink-0" />
                            <span>
                                Founded{' '}
                                {new Date(
                                    organization.founded_date,
                                ).toLocaleDateString()}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
