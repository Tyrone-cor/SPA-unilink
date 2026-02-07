import { PostResponsePayload } from '@/components/feed/types';
import {
    FileAttachmentPreview,
    ImageUploadPreview,
    SectionButton,
} from '@/components/post';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { UserAvatar } from '@/components/ui/user-avatar';
import { store as storePost } from '@/routes/posts';
import { router, useForm } from '@inertiajs/react';
import {
    Building2,
    Camera,
    Facebook,
    FileText,
    Loader2,
    Sparkles,
    Tag,
    Users2,
    X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

interface OrganizationPostComposerOptions {
    organization_id: number;
    organization_name: string;
    default_visibility: string;
    visibility_options: Array<{
        value: string;
        label: string;
        description: string;
    }>;
    tags: Array<{ id: number; name: string; slug: string; color: string }>;
    limits: {
        images: number;
        attachments: number;
    };
}

interface OrganizationPostModalProps {
    open: boolean;
    onOpenChange: (isOpen: boolean) => void;
    avatar?: string;
    name: string;
    options: OrganizationPostComposerOptions;
    onPostCreated?: (payload: PostResponsePayload) => void;
}

interface SectionState {
    title: boolean;
    visibility: boolean;
    tags: boolean;
    images: boolean;
    files: boolean;
    facebook: boolean;
}

const INITIAL_SECTIONS: SectionState = {
    title: false,
    visibility: false,
    tags: false,
    images: false,
    files: false,
    facebook: false,
};

export function OrganizationPostModal({
    open,
    onOpenChange,
    avatar,
    name,
    options,
    onPostCreated,
}: OrganizationPostModalProps) {
    const [sections, setSections] = useState<SectionState>(INITIAL_SECTIONS);
    const [submitting, setSubmitting] = useState(false);

    const form = useForm({
        title: '',
        content: '',
        visibility: options?.default_visibility ?? 'organization_only',
        organization_id: options?.organization_id ?? null,
        tags: [] as number[],
        images: [] as File[],
        attachments: [] as File[],
        facebook_embed_url: '',
        status: 'published',
    });

    const visibilityOptions = options?.visibility_options ?? [
        {
            value: 'organization_only',
            label: 'Organization Members',
            description: '',
        },
        { value: 'officers_only', label: 'Officers Only', description: '' },
        { value: 'public', label: 'Public', description: '' },
    ];

    useEffect(() => {
        if (options) {
            form.setData(
                'visibility',
                options.default_visibility ?? 'organization_only',
            );
            form.setData('organization_id', options.organization_id);
        }
    }, [options?.default_visibility, options?.organization_id]);

    useEffect(() => {
        if (!open) {
            resetForm();
        }
    }, [open]);

    const toggleSection = (key: keyof SectionState) => {
        setSections((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const resetForm = () => {
        form.reset();
        form.setData(
            'visibility',
            options?.default_visibility ?? 'organization_only',
        );
        form.setData('organization_id', options?.organization_id ?? null);
        setSections(INITIAL_SECTIONS);
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (submitting) return;

        setSubmitting(true);
        form.clearErrors();

        const payload = {
            ...form.data,
            organization_id: form.data.organization_id
                ? Number(form.data.organization_id)
                : null,
        };

        const formData = new FormData();
        formData.append('title', payload.title ?? '');
        formData.append('content', payload.content);
        formData.append('visibility', payload.visibility);
        formData.append('status', payload.status);
        formData.append('facebook_embed_url', payload.facebook_embed_url ?? '');

        if (payload.organization_id) {
            formData.append('organization_id', String(payload.organization_id));
        }

        payload.tags.forEach((tagId) => {
            formData.append('tags[]', String(tagId));
        });

        payload.images.forEach((file) => {
            formData.append('images[]', file);
        });

        payload.attachments.forEach((file) => {
            formData.append('attachments[]', file);
        });

        const { url } = storePost();

        router.post(url, formData, {
            preserveScroll: true,
            preserveState: true,
            forceFormData: true,
            onError: (errors) => {
                Object.entries(errors).forEach(([field, message]) => {
                    form.setError(field as keyof typeof form.data, message);
                });
            },
            onSuccess: (page) => {
                const data = page.props as any;
                if (data?.post) {
                    onPostCreated?.(data.post);
                }
                resetForm();
                onOpenChange(false);
            },
            onFinish: () => {
                setSubmitting(false);
            },
        });
    };

    const closeModal = () => onOpenChange(false);

    const hasContent =
        form.data.content.trim().length > 0 ||
        form.data.images.length > 0 ||
        form.data.attachments.length > 0;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex h-full max-h-[90vh] flex-col overflow-hidden border-0 p-0 sm:h-auto sm:max-h-[75vh] sm:max-w-lg">
                <div className="flex min-h-0 flex-1 flex-col bg-card">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-border/60 px-5 py-3.5">
                        <DialogTitle className="text-base font-semibold text-darkest">
                            Post to{' '}
                            {options?.organization_name ?? 'Organization'}
                        </DialogTitle>
                        <button
                            type="button"
                            onClick={closeModal}
                            className="cursor-pointer rounded-full p-1.5 text-third-darkest transition hover:bg-secondary hover:text-second-darkest"
                        >
                            <X className="!h-5 !w-5" />
                        </button>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                            {/* Author Info */}
                            <div className="flex items-center gap-3">
                                <UserAvatar
                                    avatar={avatar}
                                    name={name}
                                    size="lg"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-darkest">
                                        {name}
                                    </p>
                                    <div className="flex items-center gap-1 text-xs text-second-darkest">
                                        <Building2 className="!h-3 !w-3" />
                                        <span>
                                            Posting as{' '}
                                            {options?.organization_name ??
                                                'Organization'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Errors */}
                            {Object.keys(form.errors).length > 0 && (
                                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                                    {Object.entries(form.errors).map(
                                        ([field, message]) => (
                                            <p key={field}>{message}</p>
                                        ),
                                    )}
                                </div>
                            )}

                            {/* Content */}
                            <textarea
                                className="w-full resize-none border-0 bg-transparent text-base text-darkest placeholder:text-third-darkest focus:outline-none"
                                rows={7}
                                placeholder="Share an update with your organization..."
                                value={form.data.content}
                                onChange={(event) =>
                                    form.setData('content', event.target.value)
                                }
                                required
                            />

                            {/* Title */}
                            {sections.title && (
                                <input
                                    type="text"
                                    className="w-full rounded-lg border border-border bg-secondary/50 px-3 py-2.5 text-sm text-darkest placeholder:text-third-darkest focus:border-primary focus:outline-none"
                                    placeholder="Post title"
                                    value={form.data.title}
                                    onChange={(event) =>
                                        form.setData(
                                            'title',
                                            event.target.value,
                                        )
                                    }
                                />
                            )}

                            {/* Visibility */}
                            {sections.visibility && (
                                <div className="rounded-lg border border-border bg-secondary/50 p-3">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-third-darkest">
                                        Who can see this?
                                    </label>
                                    <select
                                        className="mt-2 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-darkest focus:border-primary focus:outline-none"
                                        value={form.data.visibility}
                                        onChange={(event) =>
                                            form.setData(
                                                'visibility',
                                                event.target.value,
                                            )
                                        }
                                    >
                                        {visibilityOptions.map((option) => (
                                            <option
                                                value={option.value}
                                                key={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                    {visibilityOptions.find(
                                        (entry) =>
                                            entry.value ===
                                            form.data.visibility,
                                    )?.description && (
                                        <p className="mt-1.5 text-xs text-third-darkest">
                                            {
                                                visibilityOptions.find(
                                                    (entry) =>
                                                        entry.value ===
                                                        form.data.visibility,
                                                )?.description
                                            }
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Tags */}
                            {sections.tags && options?.tags?.length ? (
                                <div className="rounded-lg border border-border bg-secondary/50 p-3">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-third-darkest">
                                        Post tags
                                    </label>
                                    <div className="mt-2.5 flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                                        {options.tags.map((tag) => {
                                            const active =
                                                form.data.tags.includes(tag.id);
                                            return (
                                                <button
                                                    key={tag.id}
                                                    type="button"
                                                    onClick={() =>
                                                        form.setData(
                                                            'tags',
                                                            active
                                                                ? form.data.tags.filter(
                                                                      (id) =>
                                                                          id !==
                                                                          tag.id,
                                                                  )
                                                                : [
                                                                      ...form
                                                                          .data
                                                                          .tags,
                                                                      tag.id,
                                                                  ],
                                                        )
                                                    }
                                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                                                        active
                                                            ? 'bg-primary/15 text-primary ring-1 ring-primary/25'
                                                            : 'bg-card text-second-darkest ring-1 ring-border hover:bg-secondary-hover'
                                                    }`}
                                                >
                                                    <span
                                                        className="inline-block h-2 w-2 rounded-full"
                                                        style={{
                                                            backgroundColor:
                                                                tag.color ||
                                                                '#7BC74D',
                                                        }}
                                                    />
                                                    {tag.name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}

                            {/* Images */}
                            {sections.images && (
                                <div className="rounded-lg border border-border bg-secondary/50 p-3">
                                    <label className="mb-2.5 block text-xs font-semibold uppercase tracking-wide text-third-darkest">
                                        Photos
                                    </label>
                                    <ImageUploadPreview
                                        files={form.data.images}
                                        onFilesChange={(files) =>
                                            form.setData('images', files)
                                        }
                                        maxFiles={options?.limits?.images ?? 10}
                                    />
                                </div>
                            )}

                            {/* Files */}
                            {sections.files && (
                                <div className="rounded-lg border border-border bg-secondary/50 p-3">
                                    <label className="mb-2.5 block text-xs font-semibold uppercase tracking-wide text-third-darkest">
                                        Attachments
                                    </label>
                                    <FileAttachmentPreview
                                        files={form.data.attachments}
                                        onFilesChange={(files) =>
                                            form.setData('attachments', files)
                                        }
                                        maxFiles={
                                            options?.limits?.attachments ?? 10
                                        }
                                    />
                                </div>
                            )}

                            {/* Facebook embed */}
                            {sections.facebook && (
                                <div className="rounded-lg border border-border bg-secondary/50 p-3">
                                    <label className="text-xs font-semibold uppercase tracking-wide text-third-darkest">
                                        Facebook post URL
                                    </label>
                                    <input
                                        type="url"
                                        className="mt-2 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-darkest placeholder:text-third-darkest focus:border-primary focus:outline-none"
                                        placeholder="https://www.facebook.com/..."
                                        value={form.data.facebook_embed_url}
                                        onChange={(event) =>
                                            form.setData(
                                                'facebook_embed_url',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="border-t border-border/60 px-5 py-3.5">
                            <div className="mb-3 flex flex-wrap items-center gap-1.5">
                                <span className="mr-1 text-xs font-medium text-third-darkest">
                                    Add:
                                </span>
                                <SectionButton
                                    icon={Sparkles}
                                    label="Title"
                                    active={sections.title}
                                    onClick={() => toggleSection('title')}
                                />
                                <SectionButton
                                    icon={Users2}
                                    label="Audience"
                                    active={sections.visibility}
                                    onClick={() =>
                                        toggleSection('visibility')
                                    }
                                />
                                <SectionButton
                                    icon={Tag}
                                    label="Tags"
                                    active={sections.tags}
                                    onClick={() => toggleSection('tags')}
                                    disabled={!options?.tags?.length}
                                />
                                <SectionButton
                                    icon={Camera}
                                    label="Photos"
                                    active={sections.images}
                                    onClick={() => toggleSection('images')}
                                />
                                <SectionButton
                                    icon={FileText}
                                    label="Files"
                                    active={sections.files}
                                    onClick={() => toggleSection('files')}
                                />
                                {/* <SectionButton
                                    icon={Facebook}
                                    label="Facebook"
                                    active={sections.facebook}
                                    onClick={() =>
                                        toggleSection('facebook')
                                    }
                                /> */}
                            </div>

                            <button
                                type="submit"
                                className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                                disabled={submitting || !hasContent}
                            >
                                {submitting ? (
                                    <span className="inline-flex items-center gap-2">
                                        <Loader2 className="!h-4 !w-4 animate-spin" />
                                        Posting...
                                    </span>
                                ) : (
                                    'Post'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}
