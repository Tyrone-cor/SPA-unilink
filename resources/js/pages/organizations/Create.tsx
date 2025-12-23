import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { Campus, OrganizationRequest, School } from '@/types/organization';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle, Info, Upload, X } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface CreateOrganizationProps {
    schools: (School & { campuses: Campus[] })[];
    approvedRequest: OrganizationRequest;
}

export default function CreateOrganization({
    schools,
    approvedRequest,
}: CreateOrganizationProps) {
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [campuses, setCampuses] = useState<Campus[]>([]);

    const { data, setData, post, processing, errors } = useForm({
        name: approvedRequest.organization_name,
        description: approvedRequest.description || '',
        about: '',
        logo: null as File | null,
        cover_image: null as File | null,
        school_id: approvedRequest.school_id?.toString() || '',
        campus_id: approvedRequest.campus_id?.toString() || '',
        email: '',
        phone: '',
        website: '',
        contact_info: '',
        founded_date: '',
        social_links: {
            facebook: '',
            twitter: '',
            instagram: '',
            linkedin: '',
        } as Record<string, string>,
        is_page_mode: false,
        organization_request_id: approvedRequest.id,
    });

    const handleSchoolChange = (value: string) => {
        const selectedSchool = schools.find((s) => s.id.toString() === value);
        setData((prev) => ({
            ...prev,
            school_id: value,
            campus_id: '',
        }));
        setCampuses(selectedSchool?.campuses || []);
    };

    const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setData('logo', file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setLogoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setData('cover_image', file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setCoverPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const clearLogo = () => {
        setData('logo', null);
        setLogoPreview(null);
    };

    const clearCover = () => {
        setData('cover_image', null);
        setCoverPreview(null);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/organizations', {
            forceFormData: true,
        });
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Organizations', href: '/organizations' },
                { title: 'Create', href: '/organizations/create' },
            ]}
        >
            <Head title="Create Organization" />

            <div className="mx-auto max-w-4xl p-4 sm:p-6">
                <div className="mb-6">
                    <Button asChild variant="ghost" size="sm" className="mb-4">
                        <Link href="/organizations">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Organizations
                        </Link>
                    </Button>
                    <h1 className="text-2xl font-bold text-foreground">
                        Create Organization
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        Set up your new organization based on your approved
                        request
                    </p>
                </div>

                {/* Approved Request Info */}
                <Alert className="mb-6 border-primary/50 bg-primary/5">
                    <CheckCircle className="!h-4 !w-4 text-primary" />
                    <AlertTitle className="text-primary">
                        Approved Request
                    </AlertTitle>
                    <AlertDescription>
                        <p className="text-sm text-muted-foreground">
                            Your request for{' '}
                            <strong>
                                "{approvedRequest.organization_name}"
                            </strong>{' '}
                            was approved
                            {approvedRequest.reviewed_at &&
                                ` on ${new Date(approvedRequest.reviewed_at).toLocaleDateString()}`}
                            . The organization name must match your approved
                            request.
                        </p>
                    </AlertDescription>
                </Alert>

                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        {/* Basic Information */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>Basic Information</CardTitle>
                                <CardDescription>
                                    Enter the basic details for your
                                    organization
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">
                                        Organization Name *
                                    </Label>
                                    <Input
                                        id="name"
                                        value={data.name}
                                        disabled
                                        className="bg-muted"
                                    />
                                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Info className="h-3 w-3" />
                                        Name is locked to match your approved
                                        request
                                    </p>
                                    {errors.name && (
                                        <p className="text-sm text-destructive">
                                            {errors.name}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="description">
                                        Short Description *
                                    </Label>
                                    <Textarea
                                        id="description"
                                        value={data.description}
                                        onChange={(e) =>
                                            setData(
                                                'description',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Brief description of your organization..."
                                        rows={3}
                                    />
                                    {errors.description && (
                                        <p className="text-sm text-destructive">
                                            {errors.description}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="about">
                                        About (Detailed)
                                    </Label>
                                    <Textarea
                                        id="about"
                                        value={data.about}
                                        onChange={(e) =>
                                            setData('about', e.target.value)
                                        }
                                        placeholder="Detailed information about your organization, its history, mission, and activities..."
                                        rows={5}
                                    />
                                    {errors.about && (
                                        <p className="text-sm text-destructive">
                                            {errors.about}
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* School & Campus */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>School & Campus</CardTitle>
                                <CardDescription>
                                    Select the school and campus this
                                    organization belongs to
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label>School</Label>
                                        <Select
                                            value={data.school_id}
                                            onValueChange={handleSchoolChange}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select school" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {schools.map((school) => (
                                                    <SelectItem
                                                        key={school.id}
                                                        value={school.id.toString()}
                                                    >
                                                        {school.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.school_id && (
                                            <p className="text-sm text-destructive">
                                                {errors.school_id}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Campus</Label>
                                        <Select
                                            value={data.campus_id}
                                            onValueChange={(value) =>
                                                setData('campus_id', value)
                                            }
                                            disabled={!campuses.length}
                                        >
                                            <SelectTrigger>
                                                <SelectValue
                                                    placeholder={
                                                        campuses.length
                                                            ? 'Select campus'
                                                            : 'Select school first'
                                                    }
                                                />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {campuses.map((campus) => (
                                                    <SelectItem
                                                        key={campus.id}
                                                        value={campus.id.toString()}
                                                    >
                                                        {campus.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.campus_id && (
                                            <p className="text-sm text-destructive">
                                                {errors.campus_id}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Additional Details */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>Additional Details</CardTitle>
                                <CardDescription>
                                    Optional information about your organization
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="founded_date">
                                            Founded Date
                                        </Label>
                                        <Input
                                            id="founded_date"
                                            type="date"
                                            value={data.founded_date}
                                            onChange={(e) =>
                                                setData(
                                                    'founded_date',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {errors.founded_date && (
                                            <p className="text-sm text-destructive">
                                                {errors.founded_date}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="email">
                                            Email Address
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            value={data.email}
                                            onChange={(e) =>
                                                setData('email', e.target.value)
                                            }
                                            placeholder="organization@example.com"
                                        />
                                        {errors.email && (
                                            <p className="text-sm text-destructive">
                                                {errors.email}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="phone">
                                            Phone Number
                                        </Label>
                                        <Input
                                            id="phone"
                                            type="tel"
                                            value={data.phone}
                                            onChange={(e) =>
                                                setData('phone', e.target.value)
                                            }
                                            placeholder="+63 912 345 6789"
                                        />
                                        {errors.phone && (
                                            <p className="text-sm text-destructive">
                                                {errors.phone}
                                            </p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="website">Website</Label>
                                        <Input
                                            id="website"
                                            type="url"
                                            value={data.website}
                                            onChange={(e) =>
                                                setData(
                                                    'website',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="https://example.com"
                                        />
                                        {errors.website && (
                                            <p className="text-sm text-destructive">
                                                {errors.website}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="contact_info">
                                        Additional Contact Information
                                    </Label>
                                    <Input
                                        id="contact_info"
                                        value={data.contact_info}
                                        onChange={(e) =>
                                            setData(
                                                'contact_info',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Office hours, location, or other contact details"
                                    />
                                    {errors.contact_info && (
                                        <p className="text-sm text-destructive">
                                            {errors.contact_info}
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Social Links */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>Social Media Links</CardTitle>
                                <CardDescription>
                                    Add links to your organization's social
                                    media profiles
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="facebook">
                                            Facebook
                                        </Label>
                                        <Input
                                            id="facebook"
                                            type="url"
                                            value={data.social_links.facebook}
                                            onChange={(e) =>
                                                setData('social_links', {
                                                    ...data.social_links,
                                                    facebook: e.target.value,
                                                })
                                            }
                                            placeholder="https://facebook.com/yourorg"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="twitter">
                                            Twitter / X
                                        </Label>
                                        <Input
                                            id="twitter"
                                            type="url"
                                            value={data.social_links.twitter}
                                            onChange={(e) =>
                                                setData('social_links', {
                                                    ...data.social_links,
                                                    twitter: e.target.value,
                                                })
                                            }
                                            placeholder="https://twitter.com/yourorg"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="instagram">
                                            Instagram
                                        </Label>
                                        <Input
                                            id="instagram"
                                            type="url"
                                            value={data.social_links.instagram}
                                            onChange={(e) =>
                                                setData('social_links', {
                                                    ...data.social_links,
                                                    instagram: e.target.value,
                                                })
                                            }
                                            placeholder="https://instagram.com/yourorg"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="linkedin">
                                            LinkedIn
                                        </Label>
                                        <Input
                                            id="linkedin"
                                            type="url"
                                            value={data.social_links.linkedin}
                                            onChange={(e) =>
                                                setData('social_links', {
                                                    ...data.social_links,
                                                    linkedin: e.target.value,
                                                })
                                            }
                                            placeholder="https://linkedin.com/company/yourorg"
                                        />
                                    </div>
                                </div>
                                {errors['social_links.facebook'] && (
                                    <p className="text-sm text-destructive">
                                        {errors['social_links.facebook']}
                                    </p>
                                )}
                                {errors['social_links.twitter'] && (
                                    <p className="text-sm text-destructive">
                                        {errors['social_links.twitter']}
                                    </p>
                                )}
                                {errors['social_links.instagram'] && (
                                    <p className="text-sm text-destructive">
                                        {errors['social_links.instagram']}
                                    </p>
                                )}
                                {errors['social_links.linkedin'] && (
                                    <p className="text-sm text-destructive">
                                        {errors['social_links.linkedin']}
                                    </p>
                                )}
                            </CardContent>
                        </Card>

                        {/* Images */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>Images</CardTitle>
                                <CardDescription>
                                    Upload a logo and cover image for your
                                    organization
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {/* Logo Upload */}
                                <div className="space-y-2">
                                    <Label>Logo</Label>
                                    <div className="flex items-start gap-4">
                                        {logoPreview ? (
                                            <div className="relative">
                                                <img
                                                    src={logoPreview}
                                                    alt="Logo preview"
                                                    className="h-24 w-24 rounded-lg border object-cover"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="destructive"
                                                    size="icon"
                                                    className="absolute -top-2 -right-2 !h-6 !w-6"
                                                    onClick={clearLogo}
                                                >
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ) : (
                                            <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors hover:bg-muted/50">
                                                <Upload className="h-6 w-6 text-muted-foreground" />
                                                <span className="mt-1 text-xs text-muted-foreground">
                                                    Upload
                                                </span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={handleLogoChange}
                                                />
                                            </label>
                                        )}
                                        <div className="text-sm text-muted-foreground">
                                            <p>Recommended: 200x200px</p>
                                            <p>Max size: 2MB</p>
                                            <p>Formats: JPG, PNG, GIF</p>
                                        </div>
                                    </div>
                                    {errors.logo && (
                                        <p className="text-sm text-destructive">
                                            {errors.logo}
                                        </p>
                                    )}
                                </div>

                                {/* Cover Image Upload */}
                                <div className="space-y-2">
                                    <Label>Cover Image</Label>
                                    {coverPreview ? (
                                        <div className="relative">
                                            <img
                                                src={coverPreview}
                                                alt="Cover preview"
                                                className="h-48 w-full rounded-lg border object-cover"
                                            />
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="icon"
                                                className="absolute top-2 right-2"
                                                onClick={clearCover}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <label className="flex h-48 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors hover:bg-muted/50">
                                            <Upload className="h-8 w-8 text-muted-foreground" />
                                            <span className="mt-2 text-sm text-muted-foreground">
                                                Click to upload cover image
                                            </span>
                                            <span className="mt-1 text-xs text-muted-foreground">
                                                Recommended: 1200x400px
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={handleCoverChange}
                                            />
                                        </label>
                                    )}
                                    {errors.cover_image && (
                                        <p className="text-sm text-destructive">
                                            {errors.cover_image}
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Submit Button */}
                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" asChild>
                                <Link href="/organizations">Cancel</Link>
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {processing
                                    ? 'Creating...'
                                    : 'Create Organization'}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
