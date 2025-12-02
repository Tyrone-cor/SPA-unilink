import { Link, router } from '@inertiajs/react';
import { Building2, Users } from 'lucide-react';
import { Organization } from '@/types/organization';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface OrgCardProps {
    organization: Organization;
    showActions?: boolean;
}

export function OrgCard({ organization, showActions = true }: OrgCardProps) {
    const handleJoin = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        router.post(`/organizations/${organization.slug}/join`, {}, {
            preserveScroll: true,
        });
    };

    const handleFollow = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        router.post(`/organizations/${organization.slug}/follow`, {}, {
            preserveScroll: true,
        });
    };

    return (
        <div className="group bg-card rounded-xl border border-border overflow-hidden shadow-sm hover:shadow-md transition-shadow">
            {/* Cover Image */}
            <div className="h-32 bg-gradient-to-r from-primary/60 to-primary/40 relative">
                {organization.cover_image_url && (
                    <img
                        src={organization.cover_image_url}
                        alt={organization.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                    />
                )}

                {/* Logo */}
                <div className="absolute -bottom-6 left-4">
                    <div className="w-14 h-14 bg-card rounded-xl shadow-md flex items-center justify-center border-2 border-border">
                        {organization.logo_url ? (
                            <img
                                src={organization.logo_url}
                                alt={organization.name}
                                className="w-12 h-12 rounded-lg object-cover"
                                loading="lazy"
                            />
                        ) : (
                            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                                <span className="text-primary font-semibold text-lg">
                                    {organization.name.substring(0, 2).toUpperCase()}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Page Mode Badge */}
                {organization.is_page_mode && (
                    <Badge variant="secondary" className="absolute top-2 right-2">
                        Page
                    </Badge>
                )}
            </div>

            {/* Content */}
            <div className="p-4 pt-10">
                <div className="flex justify-between items-start mb-2">
                    <Link 
                        href={`/organizations/${organization.slug}`}
                        className="text-lg font-semibold text-foreground truncate hover:text-primary transition-colors"
                    >
                        {organization.name}
                    </Link>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground shrink-0 ml-2">
                        <Users className="w-4 h-4" />
                        <span>{organization.active_members_count ?? 0}</span>
                    </div>
                </div>

                <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                    {organization.description || 'No description available'}
                </p>

                {/* Organization Info */}
                <div className="space-y-1.5 mb-4">
                    {(organization.school || organization.campus) && (
                        <div className="flex items-center text-xs text-muted-foreground">
                            <Building2 className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                            <span className="truncate">
                                {organization.school?.name}
                                {organization.campus && ` - ${organization.campus.name}`}
                            </span>
                        </div>
                    )}
                    {organization.creator && (
                        <div className="flex items-center text-xs text-muted-foreground">
                            <Users className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                            <span className="truncate">Created by {organization.creator.name}</span>
                        </div>
                    )}
                </div>

                {/* Actions */}
                {showActions && (
                    <div className="flex gap-2">
                        <Button asChild variant="default" size="sm" className="flex-1">
                            <Link href={`/organizations/${organization.slug}`}>
                                View
                            </Link>
                        </Button>

                        {organization.is_member ? (
                            <Button variant="secondary" size="sm" className="flex-1" disabled>
                                Member
                            </Button>
                        ) : organization.is_page_mode ? (
                            organization.is_following ? (
                                <Button variant="secondary" size="sm" className="flex-1" disabled>
                                    Following
                                </Button>
                            ) : (
                                <Button variant="outline" size="sm" className="flex-1" onClick={handleFollow}>
                                    Follow
                                </Button>
                            )
                        ) : (
                            <Button variant="outline" size="sm" className="flex-1" onClick={handleJoin}>
                                Join
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
