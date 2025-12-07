import AppLayout from '@/layouts/app-layout';
import { Head, useForm, Link } from '@inertiajs/react';
import { FormEvent, useState, useEffect } from 'react';
import { ArrowLeft, Upload, X, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Organization, School, Campus } from '@/types/organization';

interface EditOrganizationProps {
    organization: Organization & {
        logo_url?: string | null;
        cover_image_url?: string | null;
    };
    schools: (School & { campuses: Campus[] })[];
}

export default function EditOrganization({ organization, schools }: EditOrganizationProps) {
    const [logoPreview, setLogoPreview] = useState<string | null>(organization.logo_url || null);
    const [coverPreview, setCoverPreview] = useState<string | null>(organization.cover_image_url || null);
    const [campuses, setCampuses] = useState<Campus[]>([]);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);

    const { data, setData, post, processing, errors, delete: destroy } = useForm({
        _method: 'PUT',
        name: organization.name,
        description: organization.description || '',
        about: organization.about || '',
        logo: null as File | null,
        cover_image: null as File | null,
        school_id: organization.school_id?.toString() || '',
        campus_id: organization.campus_id?.toString() || '',
        contact_info: organization.contact_info || '',
        founded_date: organization.founded_date || '',
        is_page_mode: organization.is_page_mode || false,
    });

    useEffect(() => {
        if (organization.school_id) {
            const selectedSchool = schools.find(s => s.id === organization.school_id);
            setCampuses(selectedSchool?.campuses || []);
        }
    }, [organization.school_id, schools]);

    const handleSchoolChange = (value: string) => {
        const selectedSchool = schools.find(s => s.id.toString() === value);
        setData(prev => ({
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
        post(`/organizations/${organization.slug}`, {
            forceFormData: true,
        });
    };

    const handleDelete = () => {
        destroy(`/organizations/${organization.slug}`);
    };

    return (
        <AppLayout breadcrumbs={[
            { title: 'Organizations', href: '/organizations' },
            { title: organization.name, href: `/organizations/${organization.slug}` },
            { title: 'Edit', href: `/organizations/${organization.slug}/edit` },
        ]}>
            <Head title={`Edit ${organization.name}`} />

            <div className="p-4 sm:p-6 max-w-4xl mx-auto">
                <div className="mb-6">
                    <Button asChild variant="ghost" size="sm" className="mb-4">
                        <Link href={`/organizations/${organization.slug}`}>
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Back to Organization
                        </Link>
                    </Button>
                    <h1 className="text-2xl font-bold text-foreground">Edit Organization</h1>
                    <p className="text-muted-foreground mt-1">
                        Update your organization's information
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        {/* Basic Information */}
                        <Card className='bg-background border'>
                            <CardHeader>
                                <CardTitle>Basic Information</CardTitle>
                                <CardDescription>
                                    Update the basic details for your organization
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Organization Name *</Label>
                                    <Input
                                        id="name"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                    />
                                    {errors.name && (
                                        <p className="text-sm text-destructive">{errors.name}</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="description">Short Description *</Label>
                                    <Textarea
                                        id="description"
                                        value={data.description}
                                        onChange={(e) => setData('description', e.target.value)}
                                        placeholder="Brief description of your organization..."
                                        rows={3}
                                    />
                                    {errors.description && (
                                        <p className="text-sm text-destructive">{errors.description}</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="about">About (Detailed)</Label>
                                    <Textarea
                                        id="about"
                                        value={data.about}
                                        onChange={(e) => setData('about', e.target.value)}
                                        placeholder="Detailed information about your organization..."
                                        rows={5}
                                    />
                                    {errors.about && (
                                        <p className="text-sm text-destructive">{errors.about}</p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* School & Campus */}
                        <Card className='bg-background border'>
                            <CardHeader>
                                <CardTitle>School & Campus</CardTitle>
                                <CardDescription>
                                    Update the school and campus this organization belongs to
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>School</Label>
                                        <Select value={data.school_id} onValueChange={handleSchoolChange}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select school" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {schools.map((school) => (
                                                    <SelectItem key={school.id} value={school.id.toString()}>
                                                        {school.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.school_id && (
                                            <p className="text-sm text-destructive">{errors.school_id}</p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Campus</Label>
                                        <Select 
                                            value={data.campus_id} 
                                            onValueChange={(value) => setData('campus_id', value)}
                                            disabled={!campuses.length}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder={campuses.length ? "Select campus" : "Select school first"} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {campuses.map((campus) => (
                                                    <SelectItem key={campus.id} value={campus.id.toString()}>
                                                        {campus.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.campus_id && (
                                            <p className="text-sm text-destructive">{errors.campus_id}</p>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Additional Details */}
                        <Card className='bg-background border'>
                            <CardHeader>
                                <CardTitle>Additional Details</CardTitle>
                                <CardDescription>
                                    Optional information about your organization
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="founded_date">Founded Date</Label>
                                        <Input
                                            id="founded_date"
                                            type="date"
                                            value={data.founded_date}
                                            onChange={(e) => setData('founded_date', e.target.value)}
                                        />
                                        {errors.founded_date && (
                                            <p className="text-sm text-destructive">{errors.founded_date}</p>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="contact_info">Contact Information</Label>
                                        <Input
                                            id="contact_info"
                                            value={data.contact_info}
                                            onChange={(e) => setData('contact_info', e.target.value)}
                                            placeholder="Email, phone, or other contact info"
                                        />
                                        {errors.contact_info && (
                                            <p className="text-sm text-destructive">{errors.contact_info}</p>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Images */}
                        <Card className='bg-background border'>
                            <CardHeader>
                                <CardTitle>Images</CardTitle>
                                <CardDescription>
                                    Update the logo and cover image for your organization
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
                                                    className="w-24 h-24 object-cover rounded-lg border"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="destructive"
                                                    size="icon"
                                                    className="absolute -top-2 -right-2 !h-6 !w-6"
                                                    onClick={clearLogo}
                                                >
                                                    <X className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        ) : (
                                            <label className="flex flex-col items-center justify-center w-24 h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                                                <Upload className="w-6 h-6 text-muted-foreground" />
                                                <span className="text-xs text-muted-foreground mt-1">Upload</span>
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
                                        <p className="text-sm text-destructive">{errors.logo}</p>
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
                                                className="w-full h-48 object-cover rounded-lg border"
                                            />
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="icon"
                                                className="absolute top-2 right-2"
                                                onClick={clearCover}
                                            >
                                                <X className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                                            <Upload className="w-8 h-8 text-muted-foreground" />
                                            <span className="text-sm text-muted-foreground mt-2">
                                                Click to upload cover image
                                            </span>
                                            <span className="text-xs text-muted-foreground mt-1">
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
                                        <p className="text-sm text-destructive">{errors.cover_image}</p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Danger Zone */}
                        <Card className="bg-background border-destructive/50">
                            <CardHeader>
                                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                                <CardDescription>
                                    Irreversible actions for your organization
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                                    <DialogTrigger asChild>
                                        <Button variant="destructive">
                                            <Trash2 className="w-4 h-4 mr-2" />
                                            Delete Organization
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Are you absolutely sure?</DialogTitle>
                                            <DialogDescription>
                                                This action cannot be undone. This will permanently delete the
                                                organization <strong>"{organization.name}"</strong> and remove all
                                                associated data including posts, members, and other content.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <DialogFooter>
                                            <Button
                                                variant="outline"
                                                onClick={() => setShowDeleteDialog(false)}
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                variant="destructive"
                                                onClick={handleDelete}
                                            >
                                                Yes, delete organization
                                            </Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </CardContent>
                        </Card>

                        {/* Submit Button */}
                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" asChild>
                                <Link href={`/organizations/${organization.slug}`}>Cancel</Link>
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {processing ? 'Saving...' : 'Save Changes'}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
