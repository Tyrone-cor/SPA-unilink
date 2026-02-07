import { Button } from '@/components/ui/button';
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
import { Scholarship } from '@/types/scholarship';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Globe, Plus, School, Trash2 } from 'lucide-react';

interface ScholarshipEditProps {
    scholarship: Scholarship;
}

interface FormData {
    title: string;
    provider: string;
    description: string;
    amount: string;
    deadline: string;
    requirements: string;
    eligibility_criteria: string[];
    required_documents: string[];
    application_process: string;
    application_url: string;
    visibility: 'public' | 'same_school_only';
}

const VISIBILITY_OPTIONS = [
    {
        value: 'public',
        label: 'Public',
        description: 'Visible to all users',
        icon: Globe,
    },
    {
        value: 'same_school_only',
        label: 'Same School Only',
        description: 'Visible only to users from the same school',
        icon: School,
    },
] as const;

export default function ScholarshipEdit({ scholarship }: ScholarshipEditProps) {
    const { data, setData, put, processing, errors } = useForm<FormData>({
        title: scholarship.title,
        provider: scholarship.provider,
        description: scholarship.description,
        amount: scholarship.amount ? String(scholarship.amount) : '',
        deadline: scholarship.deadline.split('T')[0],
        requirements: scholarship.requirements,
        eligibility_criteria:
            scholarship.eligibility_criteria &&
            scholarship.eligibility_criteria.length > 0
                ? scholarship.eligibility_criteria
                : [''],
        required_documents:
            scholarship.required_documents &&
            scholarship.required_documents.length > 0
                ? scholarship.required_documents
                : [''],
        application_process: scholarship.application_process,
        application_url: scholarship.application_url || '',
        visibility: scholarship.visibility || 'public',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put(`/scholarships/${scholarship.slug}`);
    };

    const addEligibilityCriteria = () => {
        setData('eligibility_criteria', [...data.eligibility_criteria, '']);
    };

    const removeEligibilityCriteria = (index: number) => {
        setData(
            'eligibility_criteria',
            data.eligibility_criteria.filter((_, i) => i !== index),
        );
    };

    const updateEligibilityCriteria = (index: number, value: string) => {
        const updated = [...data.eligibility_criteria];
        updated[index] = value;
        setData('eligibility_criteria', updated);
    };

    const addRequiredDocument = () => {
        setData('required_documents', [...data.required_documents, '']);
    };

    const removeRequiredDocument = (index: number) => {
        setData(
            'required_documents',
            data.required_documents.filter((_, i) => i !== index),
        );
    };

    const updateRequiredDocument = (index: number, value: string) => {
        const updated = [...data.required_documents];
        updated[index] = value;
        setData('required_documents', updated);
    };

    // Get tomorrow's date for min deadline
    const getTomorrowDate = () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow.toISOString().split('T')[0];
    };

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Scholarships', href: '/scholarships' },
                {
                    title: scholarship.title,
                    href: `/scholarships/${scholarship.slug}`,
                },
                { title: 'Edit', href: `/scholarships/${scholarship.slug}/edit` },
            ]}
        >
            <Head title={`Edit ${scholarship.title}`} />

            <div className="mx-auto max-w-4xl px-4 py-3 sm:px-6 lg:px-8">
                {/* Page Header */}
                <div className="mb-8">
                    <div className="flex items-center space-x-4">
                        <Button asChild variant="ghost" size="icon">
                            <Link href={`/scholarships/${scholarship.id}`}>
                                <ArrowLeft className="h-5 w-5" />
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold text-foreground">
                                Edit Scholarship
                            </h1>
                            <p className="mt-1 text-muted-foreground">
                                Update scholarship details
                            </p>
                        </div>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
                    {/* Basic Information */}
                    <div className="rounded-lg border dark:border-none bg-card p-6 shadow-sm">
                        <h2 className="mb-4 text-lg font-semibold text-foreground">
                            Basic Information
                        </h2>

                        <div className="space-y-4">
                            {/* Title */}
                            <div>
                                <Label htmlFor="title">
                                    Scholarship Title *
                                </Label>
                                <Input
                                    id="title"
                                    value={data.title}
                                    onChange={(e) =>
                                        setData('title', e.target.value)
                                    }
                                    className={
                                        errors.title ? 'border-red-500' : ''
                                    }
                                />
                                {errors.title && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {errors.title}
                                    </p>
                                )}
                            </div>

                            {/* Provider */}
                            <div>
                                <Label htmlFor="provider">
                                    Provider/Organization *
                                </Label>
                                <Input
                                    id="provider"
                                    value={data.provider}
                                    onChange={(e) =>
                                        setData('provider', e.target.value)
                                    }
                                    className={
                                        errors.provider ? 'border-red-500' : ''
                                    }
                                />
                                {errors.provider && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {errors.provider}
                                    </p>
                                )}
                            </div>

                            {/* Description */}
                            <div>
                                <Label htmlFor="description">
                                    Description *
                                </Label>
                                <Textarea
                                    id="description"
                                    rows={4}
                                    value={data.description}
                                    onChange={(e) =>
                                        setData('description', e.target.value)
                                    }
                                    placeholder="Describe the scholarship, its purpose, and what it covers..."
                                    className={
                                        errors.description
                                            ? 'border-red-500'
                                            : ''
                                    }
                                />
                                {errors.description && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {errors.description}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {/* Amount */}
                                <div>
                                    <Label htmlFor="amount">Amount (₱)</Label>
                                    <Input
                                        type="number"
                                        id="amount"
                                        min="0"
                                        step="0.01"
                                        value={data.amount}
                                        onChange={(e) =>
                                            setData('amount', e.target.value)
                                        }
                                        placeholder="5000.00"
                                        className={
                                            errors.amount
                                                ? 'border-red-500'
                                                : ''
                                        }
                                    />
                                    {errors.amount && (
                                        <p className="mt-1 text-sm text-red-600">
                                            {errors.amount}
                                        </p>
                                    )}
                                </div>

                                {/* Deadline */}
                                <div>
                                    <Label htmlFor="deadline">
                                        Application Deadline *
                                    </Label>
                                    <Input
                                        type="date"
                                        id="deadline"
                                        min={getTomorrowDate()}
                                        value={data.deadline}
                                        onChange={(e) =>
                                            setData('deadline', e.target.value)
                                        }
                                        className={
                                            errors.deadline
                                                ? 'border-red-500'
                                                : ''
                                        }
                                    />
                                    {errors.deadline && (
                                        <p className="mt-1 text-sm text-red-600">
                                            {errors.deadline}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Visibility */}
                            <div>
                                <Label htmlFor="visibility">Visibility</Label>
                                <Select
                                    value={data.visibility}
                                    onValueChange={(
                                        value: 'public' | 'same_school_only',
                                    ) => setData('visibility', value)}
                                >
                                    <SelectTrigger
                                        id="visibility"
                                        className={
                                            errors.visibility
                                                ? 'border-red-500'
                                                : ''
                                        }
                                    >
                                        <SelectValue placeholder="Select visibility" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {VISIBILITY_OPTIONS.map((option) => (
                                            <SelectItem
                                                key={option.value}
                                                value={option.value}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <option.icon className="h-4 w-4 text-muted-foreground" />
                                                    <span>{option.label}</span>
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {
                                        VISIBILITY_OPTIONS.find(
                                            (opt) =>
                                                opt.value === data.visibility,
                                        )?.description
                                    }
                                </p>
                                {errors.visibility && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {errors.visibility}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Requirements */}
                    <div className="rounded-lg border dark:border-none bg-card p-6 shadow-sm">
                        <h2 className="mb-4 text-lg font-semibold text-foreground">
                            Requirements & Eligibility
                        </h2>

                        <div className="space-y-4">
                            {/* Requirements */}
                            <div>
                                <Label htmlFor="requirements">
                                    General Requirements *
                                </Label>
                                <Textarea
                                    id="requirements"
                                    rows={4}
                                    value={data.requirements}
                                    onChange={(e) =>
                                        setData('requirements', e.target.value)
                                    }
                                    placeholder="List the general requirements for this scholarship..."
                                    className={
                                        errors.requirements
                                            ? 'border-red-500'
                                            : ''
                                    }
                                />
                                {errors.requirements && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {errors.requirements}
                                    </p>
                                )}
                            </div>

                            {/* Eligibility Criteria */}
                            <div>
                                <Label>Eligibility Criteria</Label>
                                <div className="mt-1 space-y-2">
                                    {data.eligibility_criteria.map(
                                        (criteria, index) => (
                                            <div
                                                key={index}
                                                className="flex items-center gap-2"
                                            >
                                                <Input
                                                    value={criteria}
                                                    onChange={(e) =>
                                                        updateEligibilityCriteria(
                                                            index,
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="e.g., Minimum GPA of 3.0"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() =>
                                                        removeEligibilityCriteria(
                                                            index,
                                                        )
                                                    }
                                                    className="text-red-600 hover:bg-red-100 hover:text-red-800"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ),
                                    )}
                                </div>
                                <Button
                                    type="button"
                                    variant="link"
                                    size="sm"
                                    className="mt-2 text-primary"
                                    onClick={addEligibilityCriteria}
                                >
                                    <Plus className="mr-1 h-4 w-4" />
                                    Add another criteria
                                </Button>
                            </div>

                            {/* Required Documents */}
                            <div>
                                <Label>Required Documents</Label>
                                <div className="mt-1 space-y-2">
                                    {data.required_documents.map(
                                        (doc, index) => (
                                            <div
                                                key={index}
                                                className="flex items-center gap-2"
                                            >
                                                <Input
                                                    value={doc}
                                                    onChange={(e) =>
                                                        updateRequiredDocument(
                                                            index,
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder="e.g., Official transcript"
                                                />
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() =>
                                                        removeRequiredDocument(
                                                            index,
                                                        )
                                                    }
                                                    className="text-red-600 hover:bg-red-100 hover:text-red-800"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ),
                                    )}
                                </div>
                                <Button
                                    type="button"
                                    variant="link"
                                    size="sm"
                                    className="mt-2 text-primary"
                                    onClick={addRequiredDocument}
                                >
                                    <Plus className="mr-1 h-4 w-4" />
                                    Add another document
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Application Process */}
                    <div className="rounded-lg border dark:border-none bg-card p-6 shadow-sm">
                        <h2 className="mb-4 text-lg font-semibold text-foreground">
                            Application Process
                        </h2>

                        <div className="space-y-4">
                            {/* Application Process */}
                            <div>
                                <Label htmlFor="application_process">
                                    Application Process *
                                </Label>
                                <Textarea
                                    id="application_process"
                                    rows={4}
                                    value={data.application_process}
                                    onChange={(e) =>
                                        setData(
                                            'application_process',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Describe how students can apply for this scholarship..."
                                    className={
                                        errors.application_process
                                            ? 'border-red-500'
                                            : ''
                                    }
                                />
                                {errors.application_process && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {errors.application_process}
                                    </p>
                                )}
                            </div>

                            {/* Application URL */}
                            <div>
                                <Label htmlFor="application_url">
                                    Application URL
                                </Label>
                                <Input
                                    type="url"
                                    id="application_url"
                                    value={data.application_url}
                                    onChange={(e) =>
                                        setData(
                                            'application_url',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="https://example.com/apply"
                                    className={
                                        errors.application_url
                                            ? 'border-red-500'
                                            : ''
                                    }
                                />
                                {errors.application_url && (
                                    <p className="mt-1 text-sm text-red-600">
                                        {errors.application_url}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Submit Buttons */}
                    <div className="flex justify-end gap-4">
                        <Button asChild variant="outline">
                            <Link href={`/scholarships/${scholarship.id}`}>
                                Cancel
                            </Link>
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
