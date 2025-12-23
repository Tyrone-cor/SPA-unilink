import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { Organization } from '@/types/organization';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

interface School {
    id: number;
    name: string;
    abbreviation?: string;
    campuses: Campus[];
}

interface Campus {
    id: number;
    name: string;
    school_id: number;
}

interface CreateGroupProps {
    schools: School[];
    organizations: Organization[];
}

const FILE_TYPES = [
    { value: 'pdf', label: 'PDF Documents' },
    { value: 'doc', label: 'Word Documents' },
    { value: 'docx', label: 'Word Documents (New)' },
    { value: 'txt', label: 'Text Files' },
    { value: 'jpg', label: 'JPEG Images' },
    { value: 'png', label: 'PNG Images' },
    { value: 'gif', label: 'GIF Images' },
    { value: 'zip', label: 'ZIP Archives' },
    { value: 'rar', label: 'RAR Archives' },
    { value: '7z', label: '7-Zip Archives' },
    { value: 'xls', label: 'Excel Spreadsheets' },
    { value: 'xlsx', label: 'Excel Spreadsheets (New)' },
    { value: 'csv', label: 'CSV Files' },
    { value: 'ppt', label: 'PowerPoint Presentations' },
    { value: 'pptx', label: 'PowerPoint Presentations (New)' },
];

const DEFAULT_FILE_TYPES = ['pdf', 'doc', 'docx', 'jpg', 'png', 'zip', 'pptx'];

export default function CreateGroup({
    schools,
    organizations,
}: CreateGroupProps) {
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [coverPreview, setCoverPreview] = useState<string | null>(null);
    const [campuses, setCampuses] = useState<Campus[]>([]);

    const { data, setData, post, processing, errors } = useForm({
        name: '',
        description: '',
        organization_id: '',
        school_id: '',
        campus_id: '',
        visibility: 'public',
        post_approval: 'none',
        allow_file_sharing: true,
        max_file_size_mb: 10,
        allowed_file_types: DEFAULT_FILE_TYPES,
        logo: null as File | null,
        cover_image: null as File | null,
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

    // Initialize campuses if school_id is already set
    useEffect(() => {
        if (data.school_id) {
            const selectedSchool = schools.find(
                (s) => s.id.toString() === data.school_id,
            );
            setCampuses(selectedSchool?.campuses || []);
        }
    }, []);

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

    const handleFileTypeToggle = (type: string, checked: boolean) => {
        if (checked) {
            setData('allowed_file_types', [...data.allowed_file_types, type]);
        } else {
            setData(
                'allowed_file_types',
                data.allowed_file_types.filter((t) => t !== type),
            );
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/groups', {
            forceFormData: true,
        });
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Groups', href: '/groups' },
                { title: 'Create', href: '/groups/create' },
            ]}
        >
            <Head title="Create Group" />

            <div className="mx-auto max-w-4xl p-4 sm:p-6">
                <div className="mb-6">
                    <Button asChild variant="ghost" size="sm" className="mb-4">
                        <Link href="/groups">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back to Groups
                        </Link>
                    </Button>
                    <h1 className="text-2xl font-bold text-foreground">
                        Create Group
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        Start a new student group on campus
                    </p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="space-y-6">
                        {/* Basic Information */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>Basic Information</CardTitle>
                                <CardDescription>
                                    Enter the basic details for your group
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Group Name *</Label>
                                    <Input
                                        id="name"
                                        value={data.name}
                                        onChange={(e) =>
                                            setData('name', e.target.value)
                                        }
                                        placeholder="Enter group name"
                                        required
                                    />
                                    {errors.name && (
                                        <p className="text-sm text-destructive">
                                            {errors.name}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="description">
                                        Description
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
                                        placeholder="Describe what this group is about..."
                                        rows={3}
                                    />
                                    {errors.description && (
                                        <p className="text-sm text-destructive">
                                            {errors.description}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="organization_id">
                                        Associated Organization (Optional)
                                    </Label>
                                    <Select
                                        value={data.organization_id || 'none'}
                                        onValueChange={(value) =>
                                            setData(
                                                'organization_id',
                                                value === 'none' ? '' : value,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="No organization" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">
                                                No organization
                                            </SelectItem>
                                            {organizations.map((org) => (
                                                <SelectItem
                                                    key={org.id}
                                                    value={org.id.toString()}
                                                >
                                                    {org.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.organization_id && (
                                        <p className="text-sm text-destructive">
                                            {errors.organization_id}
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
                                    Select the school and campus this group
                                    belongs to
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label>School *</Label>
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
                                        <Label>Campus *</Label>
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

                        {/* Privacy Settings */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>Privacy & Access</CardTitle>
                                <CardDescription>
                                    Configure who can see and join your group
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-3">
                                    <Label>Group Visibility *</Label>
                                    <RadioGroup
                                        value={data.visibility}
                                        onValueChange={(value: string) =>
                                            setData('visibility', value)
                                        }
                                        className="space-y-3"
                                    >
                                        <div className="flex items-start space-x-3">
                                            <RadioGroupItem
                                                value="public"
                                                id="visibility-public"
                                                className="mt-1"
                                            />
                                            <div className="space-y-1">
                                                <Label
                                                    htmlFor="visibility-public"
                                                    className="cursor-pointer font-medium"
                                                >
                                                    Public
                                                </Label>
                                                <p className="text-sm text-muted-foreground">
                                                    Anyone can see the group and
                                                    join immediately
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-start space-x-3">
                                            <RadioGroupItem
                                                value="private"
                                                id="visibility-private"
                                                className="mt-1"
                                            />
                                            <div className="space-y-1">
                                                <Label
                                                    htmlFor="visibility-private"
                                                    className="cursor-pointer font-medium"
                                                >
                                                    Private
                                                </Label>
                                                <p className="text-sm text-muted-foreground">
                                                    Only members can see the
                                                    group, join requests need
                                                    approval
                                                </p>
                                            </div>
                                        </div>
                                    </RadioGroup>
                                    {errors.visibility && (
                                        <p className="text-sm text-destructive">
                                            {errors.visibility}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-3">
                                    <Label>Post Approval *</Label>
                                    <RadioGroup
                                        value={data.post_approval}
                                        onValueChange={(value: string) =>
                                            setData('post_approval', value)
                                        }
                                        className="space-y-3"
                                    >
                                        <div className="flex items-start space-x-3">
                                            <RadioGroupItem
                                                value="none"
                                                id="approval-none"
                                                className="mt-1"
                                            />
                                            <div className="space-y-1">
                                                <Label
                                                    htmlFor="approval-none"
                                                    className="cursor-pointer font-medium"
                                                >
                                                    No Approval Required
                                                </Label>
                                                <p className="text-sm text-muted-foreground">
                                                    Members can post immediately
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-start space-x-3">
                                            <RadioGroupItem
                                                value="required"
                                                id="approval-required"
                                                className="mt-1"
                                            />
                                            <div className="space-y-1">
                                                <Label
                                                    htmlFor="approval-required"
                                                    className="cursor-pointer font-medium"
                                                >
                                                    Approval Required
                                                </Label>
                                                <p className="text-sm text-muted-foreground">
                                                    Posts need moderator
                                                    approval before being
                                                    visible
                                                </p>
                                            </div>
                                        </div>
                                    </RadioGroup>
                                    {errors.post_approval && (
                                        <p className="text-sm text-destructive">
                                            {errors.post_approval}
                                        </p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* File Sharing Settings */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>File Sharing</CardTitle>
                                <CardDescription>
                                    Configure file sharing options for your
                                    group
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="allow_file_sharing"
                                        checked={data.allow_file_sharing}
                                        onCheckedChange={(checked) =>
                                            setData(
                                                'allow_file_sharing',
                                                checked as boolean,
                                            )
                                        }
                                    />
                                    <Label
                                        htmlFor="allow_file_sharing"
                                        className="cursor-pointer"
                                    >
                                        Allow members to share files
                                    </Label>
                                </div>

                                {data.allow_file_sharing && (
                                    <div className="mt-4 space-y-4 border-l-2 border-muted pl-6">
                                        <div className="space-y-2">
                                            <Label htmlFor="max_file_size_mb">
                                                Maximum File Size (MB)
                                            </Label>
                                            <Input
                                                id="max_file_size_mb"
                                                type="number"
                                                min={1}
                                                max={100}
                                                value={data.max_file_size_mb}
                                                onChange={(e) =>
                                                    setData(
                                                        'max_file_size_mb',
                                                        parseInt(
                                                            e.target.value,
                                                        ) || 10,
                                                    )
                                                }
                                                className="w-32"
                                            />
                                            {errors.max_file_size_mb && (
                                                <p className="text-sm text-destructive">
                                                    {errors.max_file_size_mb}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-2">
                                            <Label>Allowed File Types</Label>
                                            <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                                                {FILE_TYPES.map((fileType) => (
                                                    <div
                                                        key={fileType.value}
                                                        className="flex items-center space-x-2"
                                                    >
                                                        <Checkbox
                                                            id={`file-type-${fileType.value}`}
                                                            checked={data.allowed_file_types.includes(
                                                                fileType.value,
                                                            )}
                                                            onCheckedChange={(
                                                                checked,
                                                            ) =>
                                                                handleFileTypeToggle(
                                                                    fileType.value,
                                                                    checked as boolean,
                                                                )
                                                            }
                                                        />
                                                        <Label
                                                            htmlFor={`file-type-${fileType.value}`}
                                                            className="cursor-pointer text-sm"
                                                        >
                                                            {fileType.label}
                                                        </Label>
                                                    </div>
                                                ))}
                                            </div>
                                            {errors.allowed_file_types && (
                                                <p className="text-sm text-destructive">
                                                    {errors.allowed_file_types}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Images */}
                        <Card className="border bg-background">
                            <CardHeader>
                                <CardTitle>Group Images</CardTitle>
                                <CardDescription>
                                    Upload a logo and cover image for your group
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {/* Logo Upload */}
                                <div className="space-y-2">
                                    <Label>Group Logo *</Label>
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
                                    <Label>Cover Image *</Label>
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
                                                Recommended: 1200x400px, Max:
                                                5MB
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
                                <Link href="/groups">Cancel</Link>
                            </Button>
                            <Button type="submit" disabled={processing}>
                                {processing ? 'Creating...' : 'Create Group'}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
