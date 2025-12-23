import { PostResponsePayload } from '@/components/feed/types';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { UserAvatar } from '@/components/ui/user-avatar';
import { store as storePost } from '@/routes/posts';
import { GroupPostComposerOptions } from '@/types/group';
import { useForm } from '@inertiajs/react';
import {
    AlertCircle,
    Camera,
    Facebook,
    FileText,
    Loader2,
    LucideIcon,
    Sparkles,
    Tag,
    Users,
    Users2,
    X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';

interface GroupPostModalProps {
    open: boolean;
    onOpenChange: (isOpen: boolean) => void;
    avatar?: string;
    name: string;
    options: GroupPostComposerOptions;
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

export function GroupPostModal({
    open,
    onOpenChange,
    avatar,
    name,
    options,
    onPostCreated,
}: GroupPostModalProps) {
    const [sections, setSections] = useState<SectionState>(INITIAL_SECTIONS);
    const [submitting, setSubmitting] = useState(false);

    const form = useForm({
        title: '',
        content: '',
        visibility: options?.default_visibility ?? 'group_members_only',
        group_id: options?.group_id ?? null,
        tags: [] as number[],
        images: [] as File[],
        attachments: [] as File[],
        facebook_embed_url: '',
        status: 'published',
    });

    const visibilityOptions = options?.visibility_options ?? [
        {
            value: 'group_members_only',
            label: 'Group Members',
            description: '',
        },
        { value: 'public', label: 'Public', description: '' },
    ];

    useEffect(() => {
        if (options) {
            form.setData(
                'visibility',
                options.default_visibility ?? 'group_members_only',
            );
            form.setData('group_id', options.group_id);
        }
    }, [options?.default_visibility, options?.group_id]);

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
            options?.default_visibility ?? 'group_members_only',
        );
        form.setData('group_id', options?.group_id ?? null);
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

        const formData = new FormData();
        formData.append('title', form.data.title ?? '');
        formData.append('content', form.data.content);
        formData.append('visibility', form.data.visibility);
        formData.append('status', form.data.status);
        formData.append(
            'facebook_embed_url',
            form.data.facebook_embed_url ?? '',
        );

        if (form.data.group_id) {
            formData.append('group_id', String(form.data.group_id));
        }

        form.data.tags.forEach((tagId) => {
            formData.append('tags[]', String(tagId));
        });

        form.data.images.forEach((file) => {
            formData.append('images[]', file);
        });

        form.data.attachments.forEach((file) => {
            formData.append('attachments[]', file);
        });

        const { url } = storePost();
        const csrfToken = document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content');

        if (!csrfToken) {
            form.setError(
                'content',
                'Security token missing. Please refresh the page.',
            );
            setSubmitting(false);
            return;
        }

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: formData,
                credentials: 'same-origin',
            });

            if (response.status === 422) {
                const data = await response.json();
                if (data?.errors) {
                    const errors = data.errors as Record<
                        string,
                        string[] | string
                    >;
                    Object.entries(errors).forEach(([field, messages]) => {
                        const [first] = Array.isArray(messages)
                            ? messages
                            : [messages];
                        if (first) {
                            form.setError(
                                field as keyof typeof form.data,
                                first,
                            );
                        }
                    });
                }
                return;
            }

            if (!response.ok) {
                throw new Error('Unable to create post.');
            }

            const data = (await response.json()) as {
                message?: string;
                post?: PostResponsePayload;
            };

            if (data?.post) {
                onPostCreated?.(data.post);
            }

            resetForm();
            onOpenChange(false);
        } catch (error) {
            console.error(error);
        } finally {
            setSubmitting(false);
        }
    };

    const closeModal = () => onOpenChange(false);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex h-full max-h-[90vh] flex-col overflow-hidden border-0 p-0 sm:h-auto sm:max-h-[70vh] sm:max-w-lg">
                <div className="flex min-h-0 flex-1 flex-col bg-card">
                    <div className="flex items-center justify-between border-b p-4">
                        <DialogTitle className="text-lg font-semibold text-darkest">
                            Post to {options?.group_name ?? 'Group'}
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
                            {/* Author Info */}
                            <div className="flex items-center gap-3">
                                <UserAvatar
                                    avatar={avatar}
                                    name={name}
                                    size="lg"
                                />
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-darkest">
                                        {name}
                                    </p>
                                    <div className="flex items-center gap-1 text-xs text-second-darkest">
                                        <Users className="!h-3 !w-3" />
                                        <span>
                                            Posting to{' '}
                                            {options?.group_name ?? 'Group'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Post Approval Notice */}
                            {options?.requires_approval && (
                                <div className="flex items-center gap-2 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-700 dark:border-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">
                                    <AlertCircle className="!h-4 !w-4 shrink-0" />
                                    <span>
                                        Posts in this group require moderator
                                        approval before they appear.
                                    </span>
                                </div>
                            )}

                            {/* Errors */}
                            {Object.keys(form.errors).length > 0 && (
                                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                    {Object.entries(form.errors).map(
                                        ([field, message]) => (
                                            <p key={field}>{message}</p>
                                        ),
                                    )}
                                </div>
                            )}

                            {/* Content */}
                            <textarea
                                className="w-full resize-none border-0 bg-transparent text-lg font-medium text-darkest placeholder:text-third-darkest focus:outline-none"
                                rows={4}
                                placeholder="Share something with the group..."
                                value={form.data.content}
                                onChange={(event) =>
                                    form.setData('content', event.target.value)
                                }
                                required
                            />

                            {/* Optional Sections */}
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
                                                        className="!h-4 !w-4 rounded border text-primary focus:ring-primary"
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

                            {sections.facebook && (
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
                            )}
                        </div>

                        {/* Footer */}
                        <div className="border-t p-4">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm font-semibold text-second-darkest">
                                    Add to your post
                                </p>
                                <div className="flex flex-wrap items-center justify-between">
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
                                    <SectionButton
                                        icon={Facebook}
                                        label="Facebook"
                                        active={sections.facebook}
                                        onClick={() =>
                                            toggleSection('facebook')
                                        }
                                    />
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
                                ) : options?.requires_approval ? (
                                    'Submit for Approval'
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
