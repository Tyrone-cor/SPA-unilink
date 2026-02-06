import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Organization } from '@/types/organization';
import { Link, router } from '@inertiajs/react';
import { Building2, Users } from 'lucide-react';

interface OrgCardProps {
    organization: Organization;
    showActions?: boolean;
}

export function OrgCard({ organization, showActions = true }: OrgCardProps) {
    const handleJoin = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        router.post(
            `/organizations/${organization.slug}/join`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const handleFollow = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        router.post(
            `/organizations/${organization.slug}/follow`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    return (
        <div className="group overflow-hidden rounded-xl bg-card border dark:border-none shadow-sm transition-shadow hover:shadow-md">
            {/* Cover Image */}
            <div className="relative h-32 bg-gradient-to-r from-primary/60 to-primary/40">
                {organization.cover_image_url && (
                    <img
                        src={organization.cover_image_url}
                        alt={organization.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                    />
                )}

                {/* Logo */}
                <div className="absolute -bottom-6 left-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-border bg-card shadow-md">
                        {organization.logo_url ? (
                            <img
                                src={organization.logo_url}
                                alt={organization.name}
                                className="h-12 w-12 rounded-lg object-cover"
                                loading="lazy"
                            />
                        ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                                <span className="text-lg font-semibold text-primary">
                                    {organization.name
                                        .substring(0, 2)
                                        .toUpperCase()}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Page Mode Badge */}
                {organization.is_page_mode && (
                    <Badge
                        variant="secondary"
                        className="absolute top-2 right-2"
                    >
                        Page
                    </Badge>
                )}
            </div>

            {/* Content */}
            <div className="p-4 pt-10">
                <div className="mb-2 flex items-start justify-between">
                    <Link
                        href={`/organizations/${organization.slug}`}
                        className="truncate text-lg font-semibold text-foreground transition-colors hover:text-primary"
                    >
                        {organization.name}
                    </Link>
                    <div className="ml-2 flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>{organization.active_members_count ?? 0}</span>
                    </div>
                </div>

                <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">
                    {organization.description || 'No description available'}
                </p>

                {/* Organization Info */}
                <div className="mb-4 space-y-1.5">
                    {(organization.school || organization.campus) && (
                        <div className="flex items-center text-xs text-muted-foreground">
                            <Building2 className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                                {organization.school?.name}
                                {organization.campus &&
                                    ` - ${organization.campus.name}`}
                            </span>
                        </div>
                    )}
                    {organization.creator && (
                        <div className="flex items-center text-xs text-muted-foreground">
                            <Users className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                                Created by {organization.creator.name}
                            </span>
                        </div>
                    )}
                </div>

                {/* Actions */}
                {showActions && (
                    <div className="flex gap-2">
                        <Button
                            asChild
                            variant="default"
                            size="sm"
                            className="flex-1"
                        >
                            <Link href={`/organizations/${organization.slug}`}>
                                View
                            </Link>
                        </Button>

                        {organization.is_member ? (
                            <Button
                                variant="secondary"
                                size="sm"
                                className="flex-1"
                                disabled
                            >
                                Member
                            </Button>
                        ) : organization.is_page_mode ? (
                            organization.is_following ? (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    className="flex-1"
                                    disabled
                                >
                                    Following
                                </Button>
                            ) : (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="flex-1"
                                    onClick={handleFollow}
                                >
                                    Follow
                                </Button>
                            )
                        ) : (
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onClick={handleJoin}
                            >
                                Join
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
