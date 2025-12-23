import {
    PostComposerOptions,
    PostResponsePayload,
} from '@/components/feed/types';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { store as storePost } from '@/routes/posts';
import { router, useForm } from '@inertiajs/react';
import {
    Camera,
    FileText,
    Loader2,
    LucideIcon,
    Sparkles,
    Tag,
    Users2,
    X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';

interface PersonalPostModalProps {
    open: boolean;
    onOpenChange: (isOpen: boolean) => void;
    avatar?: string;
    name: string;
    options?: PostComposerOptions;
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

export function PersonalPostModal({
    open,
    onOpenChange,
    avatar,
    name,
    options,
    onPostCreated,
}: PersonalPostModalProps) {
    const [sections, setSections] = useState<SectionState>(INITIAL_SECTIONS);
    const [submitting, setSubmitting] = useState(false);
    const form = useForm({
        title: '',
        content: '',
        visibility: options?.default_visibility ?? 'connections_only',
        organization_id: '',
        tags: [] as number[],
        images: [] as File[],
        attachments: [] as File[],
        facebook_embed_url: '',
        status: 'published',
    });

    const fallbackVisibilityOptions = useMemo(
        () =>
            Object.entries(options?.visibility_options ?? []).length
                ? (options?.visibility_options ?? [])
                : [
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
                  ],
        [options?.visibility_options],
    );

    const visibilityOptions = options?.visibility_options?.length
        ? options.visibility_options
        : fallbackVisibilityOptions;

    useEffect(() => {
        form.setData(
            'visibility',
            options?.default_visibility ?? 'connections_only',
        );
    }, [options?.default_visibility]);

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
            options?.default_visibility ?? 'connections_only',
        );
        setSections(INITIAL_SECTIONS);
    };

    const handleFileInput =
        (field: 'images' | 'attachments') =>
        (event: ChangeEvent<HTMLInputElement>) => {
            form.setData(field, Array.from(event.target.files ?? []));
        };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (submitting) {
            return;
        }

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

        console.log('[Post Creation] Submitting to:', url);
        console.log('[Post Creation] Payload:', payload);

        // Use Inertia's router which handles CSRF automatically
        router.post(url, formData, {
            preserveScroll: true,
            preserveState: true,
            forceFormData: true,
            onError: (errors) => {
                console.error('[Post Creation] Validation errors:', errors);
                Object.entries(errors).forEach(([field, message]) => {
                    form.setError(field as keyof typeof form.data, message);
                });
            },
            onSuccess: (page) => {
                console.log('[Post Creation] Success:', page);
                const data = page.props as any;

                if (data?.post) {
                    console.log(
                        '[Post Creation] Calling onPostCreated with:',
                        data.post,
                    );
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

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex h-full max-h-[90vh] flex-col overflow-hidden border-0 p-0 sm:h-auto sm:max-h-[70vh] sm:max-w-lg">
                <div className="flex min-h-0 flex-1 flex-col bg-card">
                    <div className="flex items-center justify-between border-b p-4">
                        <DialogTitle className="text-lg font-semibold text-darkest">
                            Create Post
                        </DialogTitle>
                        <button
                            type="button"
                            onClick={closeModal}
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
                            <div className="flex items-center gap-3">
                                <AvatarDisplay avatar={avatar} name={name} />
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-darkest">
                                        {name}
                                    </p>
                                    <select
                                        className="mt-0.5 w-full border-0 bg-transparent text-xs text-second-darkest focus:ring-0 focus:outline-none"
                                        value={form.data.organization_id}
                                        onChange={(event) =>
                                            form.setData(
                                                'organization_id',
                                                event.target.value,
                                            )
                                        }
                                    >
                                        <option value="">Personal</option>
                                        {(options?.organizations ?? []).map(
                                            (organization) => (
                                                <option
                                                    key={organization.id}
                                                    value={organization.id}
                                                >
                                                    {organization.name}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </div>
                            </div>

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
                                placeholder="Any updates from school?"
                                value={form.data.content}
                                onChange={(event) =>
                                    form.setData('content', event.target.value)
                                }
                                required
                            />

                            {sections.title && (
                                <input
                                    type="text"
                                    className="w-full rounded-md border bg-secondary px-3 py-2 text-sm text-darkest shadow-sm focus:border-primary focus:outline-none"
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

                            {sections.visibility && (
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
                                    {visibilityOptions.find(
                                        (entry) =>
                                            entry.value ===
                                            form.data.visibility,
                                    )?.description && (
                                        <p className="mt-1 text-xs text-second-darkest">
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

                            {sections.tags && options?.tags?.length ? (
                                <div className="rounded-lg border bg-secondary p-3">
                                    <label className="text-sm font-semibold text-second-darkest">
                                        Post tags
                                    </label>
                                    <div className="mt-3 grid max-h-48 grid-cols-2 gap-2 overflow-y-auto">
                                        {options.tags.map((tag) => {
                                            const active =
                                                form.data.tags.includes(tag.id);
                                            return (
                                                <label
                                                    key={tag.id}
                                                    className="flex cursor-pointer items-center rounded-lg border p-3 transition hover:bg-secondary-hover"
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

                            {sections.images && (
                                <div className="rounded-lg border bg-secondary p-3">
                                    <label className="text-sm font-semibold text-second-darkest">
                                        Add images
                                    </label>
                                    <input
                                        type="file"
                                        multiple
                                        accept="image/*"
                                        className="mt-2 w-full cursor-pointer text-sm text-second-darkest file:mr-3 file:rounded-full file:border-0 file:bg-primary-lightest file:px-4 file:py-2 file:text-sm file:font-semibold file:text-primary hover:file:bg-primary-lightest"
                                        onChange={handleFileInput('images')}
                                    />
                                    {form.data.images.length > 0 && (
                                        <ul className="mt-2 space-y-1 text-xs text-second-darkest">
                                            {form.data.images.map(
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
                            )}

                            {sections.files && (
                                <div className="rounded-lg border bg-secondary p-3">
                                    <label className="text-sm font-semibold text-second-darkest">
                                        Attach files
                                    </label>
                                    <input
                                        type="file"
                                        multiple
                                        className="mt-2 w-full cursor-pointer text-sm text-second-darkest file:mr-3 file:rounded-full file:border-0 file:bg-secondary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-second-darkest hover:file:bg-secondary-hover"
                                        onChange={handleFileInput(
                                            'attachments',
                                        )}
                                    />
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
                            )}

                            {/* {sections.facebook && (
                                <div className="rounded-lg border bg-secondary p-3">
                                    <label className="text-sm font-semibold text-second-darkest">Facebook post URL</label>
                                    <input
                                        type="url"
                                        className="mt-2 w-full rounded-md border px-3 py-2 text-sm text-second-darkest focus:border-primary focus:outline-none bg-secondary"
                                        placeholder="https://www.facebook.com/..."
                                        value={form.data.facebook_embed_url}
                                        onChange={(event) => form.setData('facebook_embed_url', event.target.value)}
                                    />
                                </div>
                            )} */}
                        </div>

                        <div className="border-t p-4">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm font-semibold text-second-darkest">
                                    Add to your post
                                </p>
                                <div className="flex flex-wrap items-center justify-between gap-5">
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
                                    {/* <SectionButton icon={Facebook} label="Facebook" active={sections.facebook} onClick={() => toggleSection('facebook')} /> */}
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="inline-flex w-full cursor-pointer items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-lightest disabled:opacity-60"
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <span className="inline-flex items-center gap-2">
                                        <Loader2 className="!h-4 !w-4 animate-spin" />{' '}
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

function SectionButton({
    icon: Icon,
    label,
    active,
    disabled,
    onClick,
}: {
    icon: LucideIcon;
    label: string;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                active
                    ? 'bg-primary/15 text-primary'
                    : 'text-second-darkest hover:bg-secondary'
            } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
        >
            <Icon className="!h-4 !w-4" />
            {label}
        </button>
    );
}

function AvatarDisplay({ avatar, name }: { avatar?: string; name: string }) {
    const DEFAULT_AVATAR = '/default-avatar.svg';
    return (
        <img
            src={avatar || DEFAULT_AVATAR}
            alt={name}
            className="h-10 w-10 rounded-full object-cover"
        />
    );
}
