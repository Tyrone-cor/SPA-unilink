import {
    type NormalizedFeedItem,
    type PostComposerOptions,
    type PostResponsePayload,
} from '@/components/feed/types';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { router, useForm } from '@inertiajs/react';
import { Loader2, X } from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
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

                // post.tags has string IDs (from normalization), options.tags has number IDs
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
        }
    }, [open, post?.id, options?.tags]);

    const visibilityOptions = useMemo(() => {
        // Always use context-aware fallback logic based on post origin
        // to ensure correct visibility options for each post type
        const postOrigin = post?.origin;
        const hasGroupId = (post as any)?.group_id || (post as any)?.groupId;
        const hasOrgId = (post as any)?.organization_id || (post as any)?.organizationId;
        
        // Check if it's an organization post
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

        // Check if it's a group post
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

        // Default fallback for personal posts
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

    const handleFileInput =
        (field: 'images' | 'attachments') =>
        (event: ChangeEvent<HTMLInputElement>) => {
            form.setData(field, Array.from(event.target.files ?? []));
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

        // Use uuid for the route (required by posts/{post:uuid})
        const postIdentifier = post.uuid ?? post.id.replace(/^(post|share)_/, '');

        setSubmitting(true);
        form.clearErrors();

        const payload = form.data;

        // Manually build FormData to ensure proper formatting
        const formData = new FormData();
        formData.append('_method', 'PUT');
        formData.append('title', payload.title || '');
        formData.append('content', payload.content);
        formData.append('visibility', payload.visibility);
        formData.append('status', payload.status || 'published');
        formData.append('facebook_embed_url', payload.facebook_embed_url || '');

        // Add tags array
        payload.tags.forEach((tagId) => {
            formData.append('tags[]', String(tagId));
        });

        // Add new images
        payload.images.forEach((file) => {
            formData.append('images[]', file);
        });

        // Add remove_images array
        removeImages.forEach((path) => {
            formData.append('remove_images[]', path);
        });

        // Add new attachments
        payload.attachments.forEach((file) => {
            formData.append('attachments[]', file);
        });

        // Add remove_attachments array
        removeAttachments.forEach((id) => {
            formData.append('remove_attachments[]', String(id));
        });

        // Use POST with _method spoofing for PUT requests with FormData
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
                // Check for post data in flash session (Inertia redirect) or direct props (JSON response)
                const updatedPost = props?.flash?.post || props?.post;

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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex h-full max-h-[90vh] flex-col overflow-hidden border-0 p-0 sm:h-auto sm:max-h-[70vh] sm:max-w-lg">
                <div className="flex min-h-0 flex-1 flex-col bg-card">
                    <div className="flex items-center justify-between border-b p-4">
                        <DialogHeader>
                            <DialogTitle className="text-lg font-semibold text-darkest">
                                Edit Post
                            </DialogTitle>
                        </DialogHeader>
                        <button
                            type="button"
                            onClick={handleClose}
                            className="cursor-pointer rounded-full p-1 text-third-darkest transition hover:bg-secondary-hover hover:text-second-darkest"
                        >
                            <X className="!h-5 !w-5" />
                        </button>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="flex min-h-0 flex-1 flex-col"
                    >
                        <div className="flex-1 space-y-4 overflow-y-auto p-4">
                            {Object.keys(form.errors).length > 0 && (
                                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                    {Object.entries(form.errors).map(
                                        ([field, message]) => (
                                            <p key={field}>{message}</p>
                                        ),
                                    )}
                                </div>
                            )}

                            <textarea
                                className="w-full resize-none border-0 bg-transparent text-lg font-medium text-darkest placeholder:text-third-darkest focus:outline-none"
                                rows={4}
                                placeholder="Update your post..."
                                value={form.data.content}
                                onChange={(event) =>
                                    form.setData('content', event.target.value)
                                }
                                required
                            />

                            <input
                                type="text"
                                className="w-full rounded-md border bg-secondary px-3 py-2 text-sm text-darkest shadow-sm focus:border-primary focus:outline-none"
                                placeholder="Post title (optional)"
                                value={form.data.title}
                                onChange={(event) =>
                                    form.setData('title', event.target.value)
                                }
                            />

                            <div className="rounded-lg border bg-secondary p-3">
                                <label className="text-sm font-semibold text-second-darkest">
                                    Who can see this?
                                </label>
                                <select
                                    className="mt-2 w-full rounded-md border bg-secondary px-3 py-2 text-sm font-medium text-second-darkest focus:border-primary focus:outline-none"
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

                            {options?.tags?.length ? (
                                <div className="rounded-lg border bg-secondary p-3">
                                    <div className="mb-2 flex items-center justify-between">
                                        <label className="text-sm font-semibold text-second-darkest">
                                            Post tags
                                        </label>
                                        <span className="text-xs text-third-darkest">
                                            Optional
                                        </span>
                                    </div>
                                    <div className="mt-2 grid max-h-48 grid-cols-2 gap-2 overflow-y-auto">
                                        {options.tags.map((tag) => {
                                            const active =
                                                form.data.tags.includes(tag.id);
                                            return (
                                                <label
                                                    key={tag.id}
                                                    className="flex cursor-pointer items-center rounded-lg border p-2 transition hover:bg-secondary-hover"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={active}
                                                        onChange={() =>
                                                            form.setData(
                                                                'tags',
                                                                active
                                                                    ? form.data.tags.filter(
                                                                          (
                                                                              id,
                                                                          ) =>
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
                                                        className="!h-4 !w-4 rounded border text-blue-600 focus:ring-blue-500 dark:text-blue-500"
                                                    />
                                                    <div className="ml-3 flex items-center">
                                                        <span
                                                            className="mr-2 inline-block !h-3 !w-3 rounded-full"
                                                            style={{
                                                                backgroundColor:
                                                                    tag.color ||
                                                                    '#7BC74D',
                                                            }}
                                                        />
                                                        <span className="text-sm text-second-darkest">
                                                            {tag.name}
                                                        </span>
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}

                            <div className="rounded-lg border bg-secondary p-3">
                                <label className="text-sm font-semibold text-second-darkest">
                                    Photos
                                </label>
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    className="mt-2 w-full cursor-pointer text-sm text-second-darkest file:mr-3 file:rounded-full file:border-0 file:bg-primary-lightest file:px-4 file:py-2 file:text-sm file:font-semibold file:text-primary hover:file:bg-primary-lightest"
                                    onChange={handleFileInput('images')}
                                />
                                {post.rawImages &&
                                    post.rawImages.length > 0 && (
                                        <ul className="mt-3 space-y-2 text-xs text-second-darkest">
                                            {post.rawImages.map((path) => (
                                                <li
                                                    key={path}
                                                    className="flex items-center justify-between gap-2"
                                                >
                                                    <span className="flex-1 truncate">
                                                        {path}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="cursor-pointer text-xs font-semibold text-red-600 hover:text-red-700"
                                                        onClick={() =>
                                                            toggleRemoveImage(
                                                                path,
                                                            )
                                                        }
                                                    >
                                                        {removeImages.includes(
                                                            path,
                                                        )
                                                            ? 'Undo remove'
                                                            : 'Remove'}
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                {form.data.images.length > 0 && (
                                    <ul className="mt-2 space-y-1 text-xs text-second-darkest">
                                        {form.data.images.map((file, index) => (
                                            <li key={`${file.name}-${index}`}>
                                                {file.name}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            <div className="rounded-lg border bg-secondary p-3">
                                <label className="text-sm font-semibold text-second-darkest">
                                    Attach files
                                </label>
                                <input
                                    type="file"
                                    multiple
                                    className="mt-2 w-full cursor-pointer text-sm text-second-darkest file:mr-3 file:rounded-full file:border-0 file:bg-secondary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-second-darkest hover:file:bg-secondary-hover"
                                    onChange={handleFileInput('attachments')}
                                />
                                {post.fileAttachments &&
                                    post.fileAttachments.length > 0 && (
                                        <ul className="mt-3 space-y-2 text-xs text-second-darkest">
                                            {post.fileAttachments.map(
                                                (attachment) => {
                                                    const numericId = Number(
                                                        attachment.id,
                                                    );
                                                    if (
                                                        !Number.isFinite(
                                                            numericId,
                                                        )
                                                    ) {
                                                        return (
                                                            <li
                                                                key={
                                                                    attachment.id
                                                                }
                                                                className="flex items-center justify-between gap-2"
                                                            >
                                                                <span className="flex-1 truncate">
                                                                    {attachment.name ??
                                                                        'Attachment'}
                                                                </span>
                                                            </li>
                                                        );
                                                    }

                                                    const marked =
                                                        removeAttachments.includes(
                                                            numericId,
                                                        );

                                                    return (
                                                        <li
                                                            key={attachment.id}
                                                            className="flex items-center justify-between gap-2"
                                                        >
                                                            <span className="flex-1 truncate">
                                                                {attachment.name ??
                                                                    'Attachment'}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                className="cursor-pointer text-xs font-semibold text-red-600 hover:text-red-700"
                                                                onClick={() =>
                                                                    toggleRemoveAttachment(
                                                                        numericId,
                                                                    )
                                                                }
                                                            >
                                                                {marked
                                                                    ? 'Undo remove'
                                                                    : 'Remove'}
                                                            </button>
                                                        </li>
                                                    );
                                                },
                                            )}
                                        </ul>
                                    )}
                                {form.data.attachments.length > 0 && (
                                    <ul className="mt-2 space-y-1 text-xs text-second-darkest">
                                        {form.data.attachments.map(
                                            (file, index) => (
                                                <li
                                                    key={`${file.name}-${index}`}
                                                >
                                                    {file.name}
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                )}
                            </div>

                            <div className="rounded-lg border bg-secondary p-3">
                                <label className="text-sm font-semibold text-second-darkest">
                                    Facebook post URL
                                </label>
                                <input
                                    type="url"
                                    className="mt-2 w-full rounded-md border bg-secondary px-3 py-2 text-sm text-second-darkest focus:border-primary focus:outline-none"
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
                        </div>

                        <div className="flex flex-col gap-2 border-t p-4 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="inline-flex w-full cursor-pointer items-center justify-center rounded-md border border-secondary px-4 py-2 text-sm font-semibold text-second-darkest shadow-sm transition hover:bg-secondary-hover disabled:opacity-60 sm:w-auto"
                                disabled={submitting}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="inline-flex w-full cursor-pointer items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-lightest disabled:opacity-60 sm:w-auto"
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <span className="inline-flex items-center gap-2">
                                        <Loader2 className="!h-4 !w-4 animate-spin" />{' '}
                                        Saving...
                                    </span>
                                ) : (
                                    'Save changes'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}
