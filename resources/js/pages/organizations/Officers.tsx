import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { Organization } from '@/types/organization';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Crown, Plus, User, UserMinus, Users } from 'lucide-react';
import { FormEvent, useState } from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface Member {
    id: number;
    name: string;
    avatar: string | null;
}

interface Officer extends Member {
    role: string;
    custom_role_title: string | null;
}

interface AvailableRoles {
    [key: string]: string;
}

interface OrganizationOfficersProps {
    organization: Organization & {
        logo_url?: string | null;
    };
    availableRoles: AvailableRoles;
    members: Member[];
    currentOfficers: Officer[];
}

export default function OrganizationOfficers({
    organization,
    availableRoles,
    members,
    currentOfficers,
}: OrganizationOfficersProps) {
    const [showAddDialog, setShowAddDialog] = useState(false);
    const [showRemoveDialog, setShowRemoveDialog] = useState(false);
    const [officerToRemove, setOfficerToRemove] = useState<Officer | null>(
        null,
    );

    const { data, setData, post, processing, errors, reset } = useForm({
        user_id: '',
        role: '',
        custom_role_title: '',
    });

    const handleAddOfficer = (e: FormEvent) => {
        e.preventDefault();
        post(`/organizations/${organization.slug}/officers`, {
            preserveScroll: true,
            onSuccess: () => {
                setShowAddDialog(false);
                reset();
            },
        });
    };

    const handleRemoveOfficer = () => {
        if (!officerToRemove) return;

        router.delete(`/organizations/${organization.slug}/officers`, {
            data: { user_id: officerToRemove.id },
            preserveScroll: true,
            onSuccess: () => {
                setShowRemoveDialog(false);
                setOfficerToRemove(null);
            },
        });
    };

    const openRemoveDialog = (officer: Officer) => {
        setOfficerToRemove(officer);
        setShowRemoveDialog(true);
    };

    const getRoleIcon = (role: string) => {
        switch (role) {
            case 'president':
                return <Crown className="h-4 w-4 text-amber-500" />;
            default:
                return <User className="h-4 w-4 text-primary" />;
        }
    };

    const getRoleBadgeColor = (role: string) => {
        switch (role) {
            case 'president':
                return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
            case 'vice_president':
                return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
            case 'secretary':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
            case 'treasurer':
                return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300';
            case 'officer':
                return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300';
            default:
                return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300';
        }
    };

    const formatRoleName = (role: string) => {
        return role.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    };

    const getDisplayRole = (officer: Officer) => {
        if (officer.custom_role_title) {
            return officer.custom_role_title;
        }
        return formatRoleName(officer.role);
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Organizations', href: '/organizations' },
                {
                    title: organization.name,
                    href: `/organizations/${organization.slug}`,
                },
                {
                    title: 'Officers',
                    href: `/organizations/${organization.slug}/officers`,
                },
            ]}
        >
            <Head title={`${organization.name} - Manage Officers`} />

            <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
                {/* Header */}
                <div>
                    <Button asChild variant="ghost" size="sm" className="mb-4">
                        <Link href={`/organizations/${organization.slug}`}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Organization
                        </Link>
                    </Button>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            {organization.logo_url && (
                                <img
                                    src={organization.logo_url}
                                    alt={organization.name}
                                    className="h-12 w-12 rounded-lg object-cover"
                                />
                            )}
                            <div>
                                <h1 className="text-2xl font-bold text-foreground">
                                    Manage Officers
                                </h1>
                                <p className="text-muted-foreground">
                                    {organization.name}
                                </p>
                            </div>
                        </div>

                        {/* Add Officer Button */}
                        <Dialog
                            open={showAddDialog}
                            onOpenChange={setShowAddDialog}
                        >
                            <DialogTrigger asChild>
                                <Button disabled={members.length === 0}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Officer
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <form onSubmit={handleAddOfficer}>
                                    <DialogHeader>
                                        <DialogTitle>
                                            Add New Officer
                                        </DialogTitle>
                                        <DialogDescription>
                                            Select a member to appoint as an
                                            officer
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                        <div className="space-y-2">
                                            <Label>Select Member</Label>
                                            <Select
                                                value={data.user_id}
                                                onValueChange={(value) =>
                                                    setData('user_id', value)
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Choose a member" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {members.map((member) => (
                                                        <SelectItem
                                                            key={member.id}
                                                            value={member.id.toString()}
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <Avatar className="!h-6 !w-6">
                                                                    <AvatarImage
                                                                        src={
                                                                            member.avatar ||
                                                                            DEFAULT_AVATAR
                                                                        }
                                                                    />
                                                                    <AvatarFallback className="text-xs">
                                                                        <img
                                                                            src={
                                                                                DEFAULT_AVATAR
                                                                            }
                                                                            alt={
                                                                                member.name
                                                                            }
                                                                            className="h-full w-full object-cover"
                                                                        />
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                                {member.name}
                                                            </div>
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            {errors.user_id && (
                                                <p className="text-sm text-destructive">
                                                    {errors.user_id}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label>Role</Label>
                                            <Select
                                                value={data.role}
                                                onValueChange={(value) =>
                                                    setData('role', value)
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select role" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {Object.entries(
                                                        availableRoles,
                                                    ).map(([key, label]) => (
                                                        <SelectItem
                                                            key={key}
                                                            value={key}
                                                        >
                                                            {label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            {errors.role && (
                                                <p className="text-sm text-destructive">
                                                    {errors.role}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="custom_role_title">
                                                Custom Role Title (Optional)
                                            </Label>
                                            <Input
                                                id="custom_role_title"
                                                value={data.custom_role_title}
                                                onChange={(e) =>
                                                    setData(
                                                        'custom_role_title',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="e.g., Public Relations Officer"
                                            />
                                            <p className="text-xs text-muted-foreground">
                                                If provided, this will be
                                                displayed instead of the
                                                standard role name
                                            </p>
                                            {errors.custom_role_title && (
                                                <p className="text-sm text-destructive">
                                                    {errors.custom_role_title}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() =>
                                                setShowAddDialog(false)
                                            }
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={processing}
                                        >
                                            {processing
                                                ? 'Adding...'
                                                : 'Add Officer'}
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                {/* Current Officers */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Current Officers
                        </CardTitle>
                        <CardDescription>
                            Officers with special roles and permissions in this
                            organization
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {currentOfficers.length > 0 ? (
                            <div className="space-y-3">
                                {currentOfficers.map((officer) => (
                                    <div
                                        key={officer.id}
                                        className="flex items-center justify-between rounded-lg border bg-card p-3 transition-colors hover:bg-muted/50"
                                    >
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-10 w-10">
                                                <AvatarImage
                                                    src={
                                                        officer.avatar ||
                                                        DEFAULT_AVATAR
                                                    }
                                                />
                                                <AvatarFallback>
                                                    <img
                                                        src={DEFAULT_AVATAR}
                                                        alt={officer.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="font-medium">
                                                    {officer.name}
                                                </p>
                                                <div className="flex items-center gap-2">
                                                    {getRoleIcon(officer.role)}
                                                    <Badge
                                                        variant="secondary"
                                                        className={getRoleBadgeColor(
                                                            officer.role,
                                                        )}
                                                    >
                                                        {getDisplayRole(
                                                            officer,
                                                        )}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                        {officer.role !== 'president' && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                onClick={() =>
                                                    openRemoveDialog(officer)
                                                }
                                            >
                                                <UserMinus className="mr-1 h-4 w-4" />
                                                Remove
                                            </Button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="py-8 text-center text-muted-foreground">
                                No officers have been appointed yet
                            </p>
                        )}
                    </CardContent>
                </Card>

                {/* Available Members */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <User className="h-5 w-5" />
                            Regular Members
                        </CardTitle>
                        <CardDescription>
                            Members who can be appointed as officers
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {members.length > 0 ? (
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                {members.map((member) => (
                                    <div
                                        key={member.id}
                                        className="flex items-center gap-3 rounded-lg border p-3"
                                    >
                                        <Avatar className="!h-8 !w-8">
                                            <AvatarImage
                                                src={
                                                    member.avatar ||
                                                    DEFAULT_AVATAR
                                                }
                                            />
                                            <AvatarFallback className="text-xs">
                                                <img
                                                    src={DEFAULT_AVATAR}
                                                    alt={member.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="text-sm font-medium">
                                            {member.name}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="py-8 text-center text-muted-foreground">
                                All members have officer roles
                            </p>
                        )}
                    </CardContent>
                </Card>

                {/* Remove Officer Confirmation Dialog */}
                <Dialog
                    open={showRemoveDialog}
                    onOpenChange={setShowRemoveDialog}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Remove Officer</DialogTitle>
                            <DialogDescription>
                                Are you sure you want to remove{' '}
                                <strong>{officerToRemove?.name}</strong> from
                                their position as{' '}
                                <strong>
                                    {officerToRemove &&
                                        getDisplayRole(officerToRemove)}
                                </strong>
                                ? They will become a regular member.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button
                                variant="outline"
                                onClick={() => setShowRemoveDialog(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={handleRemoveOfficer}
                            >
                                Remove Officer
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </AppLayout>
    );
}
