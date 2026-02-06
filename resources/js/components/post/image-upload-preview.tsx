import { Camera, ImagePlus, X } from 'lucide-react';
import { type ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';

interface ImageUploadPreviewProps {
    files: File[];
    onFilesChange: (files: File[]) => void;
    maxFiles?: number;
    /** Existing images (for edit modal) - array of URL strings */
    existingImages?: string[];
    /** Which existing images are marked for removal */
    removedImages?: string[];
    /** Toggle removal of an existing image */
    onToggleRemoveExisting?: (path: string) => void;
}

interface PreviewItem {
    id: string;
    url: string;
    name: string;
    file?: File;
    /** For existing images */
    existingPath?: string;
    isRemoved?: boolean;
}

export function ImageUploadPreview({
    files,
    onFilesChange,
    maxFiles = 10,
    existingImages = [],
    removedImages = [],
    onToggleRemoveExisting,
}: ImageUploadPreviewProps) {
    const [previews, setPreviews] = useState<PreviewItem[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Generate previews for new files
    useEffect(() => {
        const newPreviews: PreviewItem[] = files.map((file, index) => ({
            id: `new-${index}-${file.name}`,
            url: URL.createObjectURL(file),
            name: file.name,
            file,
        }));

        setPreviews(newPreviews);

        return () => {
            newPreviews.forEach((p) => URL.revokeObjectURL(p.url));
        };
    }, [files]);

    const handleAddFiles = useCallback(
        (event: ChangeEvent<HTMLInputElement>) => {
            const newFiles = Array.from(event.target.files ?? []);
            if (newFiles.length === 0) return;

            const combined = [...files, ...newFiles].slice(0, maxFiles);
            onFilesChange(combined);

            // Reset input so same file can be re-selected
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

    const totalCount =
        existingImages.filter((img) => !removedImages.includes(img)).length +
        files.length;
    const canAddMore = totalCount < maxFiles;

    return (
        <div className="space-y-3">
            {/* Existing images (edit modal) */}
            {existingImages.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {existingImages.map((path) => {
                        const isRemoved = removedImages.includes(path);
                        return (
                            <div
                                key={path}
                                className={`group relative aspect-square overflow-hidden rounded-lg border transition ${
                                    isRemoved
                                        ? 'border-red-300 opacity-50 dark:border-red-700'
                                        : 'border-border'
                                }`}
                            >
                                <img
                                    src={`/storage/${path}`}
                                    alt="Existing image"
                                    className="h-full w-full object-cover"
                                />
                                {isRemoved && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-red-500/20">
                                        <span className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white">
                                            Removed
                                        </span>
                                    </div>
                                )}
                                <button
                                    type="button"
                                    onClick={() =>
                                        onToggleRemoveExisting?.(path)
                                    }
                                    className={`absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full shadow-sm transition ${
                                        isRemoved
                                            ? 'bg-green-600 text-white hover:bg-green-700'
                                            : 'bg-black/60 text-white opacity-0 hover:bg-black/80 group-hover:opacity-100'
                                    }`}
                                    title={isRemoved ? 'Undo remove' : 'Remove'}
                                >
                                    {isRemoved ? (
                                        <span className="text-xs font-bold">
                                            ↩
                                        </span>
                                    ) : (
                                        <X className="!h-3.5 !w-3.5" />
                                    )}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* New image previews */}
            {previews.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {previews.map((preview, index) => (
                        <div
                            key={preview.id}
                            className="group relative aspect-square overflow-hidden rounded-lg border border-border"
                        >
                            <img
                                src={preview.url}
                                alt={preview.name}
                                className="h-full w-full object-cover"
                            />
                            <button
                                type="button"
                                onClick={() => handleRemoveNew(index)}
                                className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 shadow-sm transition hover:bg-black/80 group-hover:opacity-100"
                                title="Remove image"
                            >
                                <X className="!h-3.5 !w-3.5" />
                            </button>
                            <div className="absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/50 to-transparent p-1.5">
                                <p className="truncate text-[10px] text-white/90">
                                    {preview.name}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add more / empty state */}
            {canAddMore && (
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border py-4 text-sm text-third-darkest transition hover:border-primary/50 hover:text-primary"
                >
                    {previews.length === 0 && existingImages.length === 0 ? (
                        <>
                            <Camera className="!h-5 !w-5" />
                            <span>Click to add photos</span>
                        </>
                    ) : (
                        <>
                            <ImagePlus className="!h-4 !w-4" />
                            <span>Add more photos</span>
                        </>
                    )}
                </button>
            )}

            <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleAddFiles}
            />
        </div>
    );
}
