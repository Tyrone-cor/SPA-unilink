import { PostImageViewer } from '@/components/feed/post-image-viewer';
import { cn } from '@/lib/utils';
import * as React from 'react';

export interface PostImageGridImage {
    id: string;
    url: string;
}

interface PostImageGridProps {
    images: PostImageGridImage[];
    className?: string;
    compact?: boolean;
    keyPrefix?: string;
    /** Disable the fullscreen viewer (useful for previews) */
    disableViewer?: boolean;
}

export function PostImageGrid({
    images,
    className,
    compact = false,
    keyPrefix = '',
    disableViewer = false,
}: PostImageGridProps) {
    const [viewerOpen, setViewerOpen] = React.useState(false);
    const [selectedIndex, setSelectedIndex] = React.useState(0);

    const handleImageClick = React.useCallback((index: number) => {
        if (disableViewer) return;
        setSelectedIndex(index);
        setViewerOpen(true);
    }, [disableViewer]);

    const handleCloseViewer = React.useCallback(() => {
        setViewerOpen(false);
    }, []);

    if (images.length === 0) return null;

    const getImageKey = (image: PostImageGridImage, index: number) => 
        keyPrefix ? `${keyPrefix}-img-${image.id}` : image.id;

    const cursorClass = disableViewer ? 'cursor-default' : 'cursor-pointer';

    const renderViewer = () => {
        if (disableViewer) return null;
        return (
            <PostImageViewer
                isOpen={viewerOpen}
                initialIndex={selectedIndex}
                images={images}
                onClose={handleCloseViewer}
            />
        );
    };

    if (images.length === 1) {
        return (
            <>
                <div className={className}>
                    <img
                        src={images[0].url}
                        alt="Post image"
                        className={cn(
                            'w-full object-cover transition-opacity hover:opacity-95',
                            cursorClass,
                            compact ? 'max-h-32' : 'max-h-96',
                        )}
                        loading="eager"
                        onClick={() => handleImageClick(0)}
                    />
                </div>
                {renderViewer()}
            </>
        );
    }

    if (images.length === 2) {
        return (
            <>
                <div className={cn('grid grid-cols-2 gap-1', className)}>
                    {images.slice(0, 2).map((image, index) => (
                        <img
                            key={getImageKey(image, index)}
                            src={image.url}
                            alt="Post image"
                            className={cn(
                                'w-full object-cover transition-opacity hover:opacity-95',
                                cursorClass,
                                compact ? 'h-20' : 'h-64',
                            )}
                            loading="lazy"
                            onClick={() => handleImageClick(index)}
                        />
                    ))}
                </div>
                {renderViewer()}
            </>
        );
    }

    if (images.length === 3) {
        return (
            <>
                <div className={cn('grid grid-cols-2 gap-1', className)}>
                    <img
                        src={images[0].url}
                        alt="Post image"
                        className={cn(
                            'row-span-2 h-full w-full object-cover transition-opacity hover:opacity-95',
                            cursorClass,
                        )}
                        loading="eager"
                        onClick={() => handleImageClick(0)}
                    />
                    {images.slice(1, 3).map((image, index) => (
                        <img
                            key={getImageKey(image, index + 1)}
                            src={image.url}
                            alt="Post image"
                            className={cn(
                                'h-full w-full object-cover transition-opacity hover:opacity-95',
                                cursorClass,
                            )}
                            loading="lazy"
                            onClick={() => handleImageClick(index + 1)}
                        />
                    ))}
                </div>
                {renderViewer()}
            </>
        );
    }

    // 4 or more images
    return (
        <>
            <div className={cn('grid grid-cols-2 gap-1', className)}>
                {images.slice(0, 4).map((image, index) => (
                    <div 
                        key={getImageKey(image, index)} 
                        className="relative"
                        onClick={() => handleImageClick(index)}
                    >
                        <img
                            src={image.url}
                            alt="Post image"
                            className={cn(
                                'w-full object-cover transition-opacity hover:opacity-95',
                                cursorClass,
                                compact ? 'h-20' : 'h-48',
                            )}
                            loading={index === 0 ? 'eager' : 'lazy'}
                        />
                        {index === 3 && images.length > 4 && (
                            <div className={cn(
                                'absolute inset-0 flex items-center justify-center bg-black/60',
                                cursorClass,
                            )}>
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
            {renderViewer()}
        </>
    );
}