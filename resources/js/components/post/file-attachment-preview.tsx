import { File as FileIcon, FileText, Image, Music, Paperclip, Plus, Video, X } from 'lucide-react';
import { type ChangeEvent, useCallback, useRef } from 'react';

interface FileAttachmentPreviewProps {
    files: File[];
    onFilesChange: (files: File[]) => void;
    maxFiles?: number;
    /** Existing attachments (for edit modal) */
    existingAttachments?: Array<{
        id: string | number;
        name?: string;
        url?: string;
        mime_type?: string;
    }>;
    /** Which existing attachments are marked for removal */
    removedAttachments?: number[];
    /** Toggle removal of an existing attachment */
    onToggleRemoveExisting?: (id: number) => void;
}

function getFileIcon(fileName: string, mimeType?: string) {
    const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
    const mime = mimeType?.toLowerCase() ?? '';

    if (
        mime.startsWith('image/') ||
        ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)
    ) {
        return Image;
    }
    if (
        mime.startsWith('video/') ||
        ['mp4', 'avi', 'mov', 'mkv', 'webm'].includes(ext)
    ) {
        return Video;
    }
    if (
        mime.startsWith('audio/') ||
        ['mp3', 'wav', 'ogg', 'flac', 'aac'].includes(ext)
    ) {
        return Music;
    }
    if (
        ['pdf', 'doc', 'docx', 'txt', 'rtf', 'odt', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext)
    ) {
        return FileText;
    }
    return FileIcon;
}

function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function getFileExtension(fileName: string): string {
    return fileName.split('.').pop()?.toUpperCase() ?? '';
}

export function FileAttachmentPreview({
    files,
    onFilesChange,
    maxFiles = 10,
    existingAttachments = [],
    removedAttachments = [],
    onToggleRemoveExisting,
}: FileAttachmentPreviewProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAddFiles = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const newFiles = Array.from(event.target.files ?? []);
            if (newFiles.length === 0) return;

            const combined = [...files, ...newFiles].slice(0, maxFiles);
            onFilesChange(combined);

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        },
        [files, onFilesChange, maxFiles],
    );

    const handleRemoveNew = useCallback(
        (index: number) => {
            const updated = files.filter((_, i) => i !== index);
            onFilesChange(updated);
        },
        [files, onFilesChange],
    );

    const activeExisting = existingAttachments.filter(
        (a) => !removedAttachments.includes(Number(a.id)),
    );
    const totalCount = activeExisting.length + files.length;
    const canAddMore = totalCount < maxFiles;

    return (
        <div className="space-y-2">
            {/* Existing attachments (edit modal) */}
            {existingAttachments.length > 0 && (
                <div className="space-y-1.5">
                    {existingAttachments.map((attachment) => {
                        const numericId = Number(attachment.id);
                        const isRemoved = removedAttachments.includes(numericId);
                        const Icon = getFileIcon(
                            attachment.name ?? 'file',
                            attachment.mime_type,
                        );

                        return (
                            <div
                                key={attachment.id}
                                className={`flex items-center gap-3 rounded-lg border p-2.5 transition ${
                                    isRemoved
                                        ? 'border-red-200 bg-red-50/50 opacity-60 dark:border-red-800 dark:bg-red-900/10'
                                        : 'border-border bg-secondary/50'
                                }`}
                            >
                                <div
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                        isRemoved
                                            ? 'bg-red-100 text-red-500 dark:bg-red-900/30'
                                            : 'bg-primary/10 text-primary'
                                    }`}
                                >
                                    <Icon className="!h-4 !w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p
                                        className={`truncate text-sm font-medium ${
                                            isRemoved
                                                ? 'text-red-600 line-through dark:text-red-400'
                                                : 'text-darkest'
                                        }`}
                                    >
                                        {attachment.name ?? 'Attachment'}
                                    </p>
                                    <p className="text-xs text-third-darkest">
                                        {getFileExtension(
                                            attachment.name ?? 'file',
                                        )}{' '}
                                        file
                                    </p>
                                </div>
                                {Number.isFinite(numericId) && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onToggleRemoveExisting?.(numericId)
                                        }
                                        className={`shrink-0 rounded-full p-1.5 transition ${
                                            isRemoved
                                                ? 'text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30'
                                                : 'text-third-darkest hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30'
                                        }`}
                                        title={
                                            isRemoved ? 'Undo remove' : 'Remove'
                                        }
                                    >
                                        {isRemoved ? (
                                            <span className="text-xs font-bold">
                                                ↩
                                            </span>
                                        ) : (
                                            <X className="!h-4 !w-4" />
                                        )}
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* New file previews */}
            {files.length > 0 && (
                <div className="space-y-1.5">
                    {files.map((file, index) => {
                        const Icon = getFileIcon(file.name, file.type);
                        return (
                            <div
                                key={`${file.name}-${index}`}
                                className="flex items-center gap-3 rounded-lg border border-border bg-secondary/50 p-2.5 transition"
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Icon className="!h-4 !w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-darkest">
                                        {file.name}
                                    </p>
                                    <p className="text-xs text-third-darkest">
                                        {getFileExtension(file.name)} &middot;{' '}
                                        {formatFileSize(file.size)}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveNew(index)}
                                    className="shrink-0 rounded-full p-1.5 text-third-darkest transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30"
                                    title="Remove file"
                                >
                                    <X className="!h-4 !w-4" />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Add button / empty state */}
            {canAddMore && (
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border py-3 text-sm text-third-darkest transition hover:border-primary/50 hover:text-primary"
                >
                    {files.length === 0 && existingAttachments.length === 0 ? (
                        <>
                            <Paperclip className="!h-4 !w-4" />
                            <span>Click to attach files</span>
                        </>
                    ) : (
                        <>
                            <Plus className="!h-4 !w-4" />
                            <span>Add more files</span>
                        </>
                    )}
                </button>
            )}

            <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleAddFiles}
            />
        </div>
    );
}
