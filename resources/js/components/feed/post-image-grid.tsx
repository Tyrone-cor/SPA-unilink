import { cn } from '@/lib/utils';

export interface PostImageGridImage {
    id: string;
    url: string;
}

interface PostImageGridProps {
    images: PostImageGridImage[];
    className?: string;
    compact?: boolean;
    keyPrefix?: string;
}

export function PostImageGrid({
    images,
    className,
    compact = false,
    keyPrefix = '',
}: PostImageGridProps) {
    if (images.length === 0) return null;

    const getImageKey = (image: PostImageGridImage, index: number) => 
        keyPrefix ? `${keyPrefix}-img-${image.id}` : image.id;

    if (images.length === 1) {
        return (
            <div className={className}>
                <img
                    src={images[0].url}
                    alt="Post image"
                    className={cn(
                        'w-full cursor-pointer object-cover transition-opacity hover:opacity-95',
                        compact ? 'max-h-32' : 'max-h-96',
                    )}
                    loading="eager"
                />
            </div>
        );
    }

    if (images.length === 2) {
        return (
            <div className={cn('grid grid-cols-2 gap-1', className)}>
                {images.slice(0, 2).map((image, index) => (
                    <img
                        key={getImageKey(image, index)}
                        src={image.url}
                        alt="Post image"
                        className={cn(
                            'w-full cursor-pointer object-cover transition-opacity hover:opacity-95',
                            compact ? 'h-20' : 'h-64',
                        )}
                        loading="lazy"
                    />
                ))}
            </div>
        );
    }

    if (images.length === 3) {
        return (
            <div className={cn('grid grid-cols-2 gap-1', className)}>
                <img
                    src={images[0].url}
                    alt="Post image"
                    className="row-span-2 h-full w-full cursor-pointer object-cover transition-opacity hover:opacity-95"
                    loading="eager"
                />
                {images.slice(1, 3).map((image, index) => (
                    <img
                        key={getImageKey(image, index + 1)}
                        src={image.url}
                        alt="Post image"
                        className="h-full w-full cursor-pointer object-cover transition-opacity hover:opacity-95"
                        loading="lazy"
                    />
                ))}
            </div>
        );
    }

    // 4 or more images
    return (
        <div className={cn('grid grid-cols-2 gap-1', className)}>
            {images.slice(0, 4).map((image, index) => (
                <div key={getImageKey(image, index)} className="relative">
                    <img
                        src={image.url}
                        alt="Post image"
                        className={cn(
                            'w-full cursor-pointer object-cover transition-opacity hover:opacity-95',
                            compact ? 'h-20' : 'h-48',
                        )}
                        loading={index === 0 ? 'eager' : 'lazy'}
                    />
                    {index === 3 && images.length > 4 && (
                        <div className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/60">
                            <span className={cn(
                                'font-semibold text-white',
                                compact ? 'text-sm' : 'text-2xl',
                            )}>
                                +{images.length - 4}
                            </span>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}