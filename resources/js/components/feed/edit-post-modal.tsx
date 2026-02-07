import {
    type NormalizedFeedItem,
    type PostComposerOptions,
    type PostResponsePayload,
} from '@/components/feed/types';
import {
    FileAttachmentPreview,
    ImageUploadPreview,
    SectionButton,
} from '@/components/post';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { router, useForm } from '@inertiajs/react';
import {
    Camera,
    Facebook,
    FileText,
    Loader2,
    Sparkles,
    Tag,
    Users2,
    X,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';

interface EditPostModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    post: NormalizedFeedItem | null;
    options?: PostComposerOptions;
    onPostUpdated?: (payload: PostResponsePayload) => void;
}

interface EditFormData {
    title: string;
    content: string;
    visibility: string;
    status: string;
    facebook_embed_url: string;
    tags: number[];
    images: File[];
    attachments: File[];
}

interface SectionState {
    title: boolean;
    visibility: boolean;
    tags: boolean;
    images: boolean;
    files: boolean;
    facebook: boolean;
}

export function EditPostModal({
    open,
    onOpenChange,
    post,
    options,
    onPostUpdated,
}: EditPostModalProps) {
    const [submitting, setSubmitting] = useState(false);
    const [removeImages, setRemoveImages] = useState<string[]>([]);
    const [removeAttachments, setRemoveAttachments] = useState<number[]>([]);
    const [sections, setSections] = useState<SectionState>({
        title: false,
        visibility: false,
        tags: false,
        images: false,
        files: false,
        facebook: false,
    });

    const form = useForm<EditFormData>({
        title: '',
        content: '',
        visibility: options?.default_visibility ?? 'connections_only',
        status: 'published',
        facebook_embed_url: '',
        tags: [],
        images: [],
        attachments: [],
    });

    useEffect(() => {
        if (open && post) {
            const initialTagIds: number[] = (() => {
                if (!options?.tags || !post.tags?.length) return [];

                const postTagIds = new Set(post.tags.map((t) => Number(t.id)));

                return options.tags
                    .filter((tag) => postTagIds.has(Number(tag.id)))
                    .map((tag) => tag.id);
            })();

            form.setData({
                title: post.title ?? '',
                content: post.body ?? '',
                visibility:
                    post.visibility ??
                    options?.default_visibility ??
                    'connections_only',
                status: post.status ?? 'published',
                facebook_embed_url: post.facebookEmbedUrl ?? '',
                tags: initialTagIds,
                images: [],
                attachments: [],
            });
            setRemoveImages([]);
            setRemoveAttachments([]);
            form.clearErrors();

            // Auto-expand sections that have existing data
            setSections({
                title: !!post.title,
                visibility: true,
                tags: initialTagIds.length > 0,
                images:
                    (post.rawImages?.length ?? 0) > 0,
                files:
                    (post.fileAttachments?.length ?? 0) > 0,
                facebook: !!post.facebookEmbedUrl,
            });
        }
    }, [open, post?.id, options?.tags]);

    const visibilityOptions = useMemo(() => {
        const postOrigin = post?.origin;
        const hasGroupId =
            (post as any)?.group_id || (post as any)?.groupId;
        const hasOrgId =
            (post as any)?.organization_id ||
            (post as any)?.organizationId;

        if (postOrigin === 'organization' || hasOrgId) {
            return [
                {
                    value: 'organization_only',
                    label: 'Organization Members',
                    description: '',
                },
                {
                    value: 'officers_only',
                    label: 'Officers Only',
                    description: '',
                },
                {
                    value: 'same_school_only',
                    label: 'Same School',
                    description: '',
                },
                {
                    value: 'same_campus_only',
                    label: 'Same Campus',
                    description: '',
                },
                { value: 'public', label: 'Public', description: '' },
            ];
        }

        if (postOrigin === 'group' || hasGroupId) {
            return [
                {
                    value: 'group_members_only',
                    label: 'Group Members',
                    description: '',
                },
                {
                    value: 'same_school_only',
                    label: 'Same School',
                    description: '',
                },
                {
                    value: 'same_campus_only',
                    label: 'Same Campus',
                    description: '',
                },
                { value: 'public', label: 'Public', description: '' },
            ];
        }

        return [
            {
                value: 'connections_only',
                label: 'Connections only',
                description: '',
            },
            { value: 'public', label: 'Public', description: '' },
            {
                value: 'same_school_only',
                label: 'Same school only',
                description: '',
            },
            {
                value: 'same_campus_only',
                label: 'Same campus only',
                description: '',
            },
            { value: 'private', label: 'Only me', description: '' },
        ];
    }, [post?.origin, post]);

    const toggleSection = (key: keyof SectionState) => {
        setSections((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const toggleRemoveImage = (path: string) => {
        setRemoveImages((prev) =>
            prev.includes(path)
                ? prev.filter((p) => p !== path)
                : [...prev, path],
        );
    };

    const toggleRemoveAttachment = (attachmentId: number) => {
        setRemoveAttachments((prev) =>
            prev.includes(attachmentId)
                ? prev.filter((id) => id !== attachmentId)
                : [...prev, attachmentId],
        );
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!post || submitting) {
            return;
        }

        const postIdentifier =
            post.uuid ?? post.id.replace(/^(post|share)_/, '');

        setSubmitting(true);
        form.clearErrors();

        const payload = form.data;

        const formData = new FormData();
        formData.append('_method', 'PUT');
        formData.append('title', payload.title || '');
        formData.append('content', payload.content);
        formData.append('visibility', payload.visibility);
        formData.append('status', payload.status || 'published');
        formData.append(
            'facebook_embed_url',
            payload.facebook_embed_url || '',
        );

        payload.tags.forEach((tagId) => {
            formData.append('tags[]', String(tagId));
        });

        payload.images.forEach((file) => {
            formData.append('images[]', file);
        });

        removeImages.forEach((path) => {
            formData.append('remove_images[]', path);
        });

        payload.attachments.forEach((file) => {
            formData.append('attachments[]', file);
        });

        removeAttachments.forEach((id) => {
            formData.append('remove_attachments[]', String(id));
        });

        router.post(`/posts/${postIdentifier}`, formData, {
            preserveScroll: true,
            preserveState: true,
            forceFormData: true,
            onError: (errors) => {
                console.error('[Edit Post] Validation errors:', errors);
                Object.entries(errors).forEach(([field, message]) => {
                    form.setError(field as keyof EditFormData, message);
                });
            },
            onSuccess: (page) => {
                const props = page.props as any;
                const updatedPost =
                    props?.flash?.post || props?.post;

                if (updatedPost) {
                    onPostUpdated?.(updatedPost);
                }

                onOpenChange(false);
            },
            onFinish: () => {
                setSubmitting(false);
            },
        });
    };

    const handleClose = () => {
        if (submitting) return;
        onOpenChange(false);
    };

    if (!post) {
        return null;
    }

    const hasContent =
        form.data.content.trim().length > 0 ||
        form.data.images.length > 0 ||
        form.data.attachments.length > 0 ||
        (post.rawImages?.length ?? 0) - removeImages.length > 0;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex h-full max-h-[90vh] flex-col overflow-hidden border-0 p-0 sm:h-auto sm:max-h-[75vh] sm:max-w-lg">
                <div className="flex min-h-0 flex-1 flex-col bg-card">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-border/60 px-5 py-3.5">
                        <DialogTitle className="text-base font-semibold text-darkest">
                            Edit Post
                        </DialogTitle>
                        <button
                            type="button"
                            onClick={handleClose}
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
                                placeholder="Update your post..."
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
                                    placeholder="Post title (optional)"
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
                                        existingImages={
                                            post.rawImages ?? []
                                        }
                                        removedImages={removeImages}
                                        onToggleRemoveExisting={
                                            toggleRemoveImage
                                        }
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
                                        existingAttachments={
                                            post.fileAttachments ?? []
                                        }
                                        removedAttachments={
                                            removeAttachments
                                        }
                                        onToggleRemoveExisting={
                                            toggleRemoveAttachment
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
                                        value={
                                            form.data.facebook_embed_url
                                        }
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
                                    Sections:
                                </span>
                                <SectionButton
                                    icon={Sparkles}
                                    label="Title"
                                    active={sections.title}
                                    onClick={() =>
                                        toggleSection('title')
                                    }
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
                                    onClick={() =>
                                        toggleSection('tags')
                                    }
                                    disabled={!options?.tags?.length}
                                />
                                <SectionButton
                                    icon={Camera}
                                    label="Photos"
                                    active={sections.images}
                                    onClick={() =>
                                        toggleSection('images')
                                    }
                                />
                                <SectionButton
                                    icon={FileText}
                                    label="Files"
                                    active={sections.files}
                                    onClick={() =>
                                        toggleSection('files')
                                    }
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

                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="inline-flex flex-1 cursor-pointer items-center justify-center rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-second-darkest transition hover:bg-secondary disabled:opacity-50 sm:flex-none"
                                    disabled={submitting}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="inline-flex flex-1 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:flex-1"
                                    disabled={submitting || !hasContent}
                                >
                                    {submitting ? (
                                        <span className="inline-flex items-center gap-2">
                                            <Loader2 className="!h-4 !w-4 animate-spin" />
                                            Saving...
                                        </span>
                                    ) : (
                                        'Save changes'
                                    )}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}
