import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from 'lucide-react';
import * as React from 'react';

export interface PostImageItem {
    id: string;
    url: string;
    alt?: string;
}

interface PostImageViewerProps {
    /** Whether the viewer is open */
    isOpen: boolean;
    /** The index of the initially selected image */
    initialIndex: number;
    /** All images to display */
    images: PostImageItem[];
    /** Callback when the viewer is closed */
    onClose: () => void;
}

const INITIAL_THUMBNAIL_LOAD = 10;
const THUMBNAIL_SIZE = 64;
const THUMBNAIL_GAP = 8;

export function PostImageViewer({
    isOpen,
    initialIndex,
    images,
    onClose,
}: PostImageViewerProps) {
    const [currentIndex, setCurrentIndex] = React.useState(initialIndex);
    const [thumbnailScrollPosition, setThumbnailScrollPosition] = React.useState(0);
    const [loadedThumbnailCount, setLoadedThumbnailCount] = React.useState(
        Math.min(INITIAL_THUMBNAIL_LOAD, images.length)
    );
    const [isZoomed, setIsZoomed] = React.useState(false);
    const thumbnailContainerRef = React.useRef<HTMLDivElement>(null);
    const imageRef = React.useRef<HTMLImageElement>(null);

    // Reset state when viewer opens with new initial index
    React.useEffect(() => {
        if (isOpen) {
            setCurrentIndex(initialIndex);
            setIsZoomed(false);
            setLoadedThumbnailCount(Math.min(INITIAL_THUMBNAIL_LOAD, images.length));
        }
    }, [isOpen, initialIndex, images.length]);

    // Prevent body scroll when modal is open
    React.useEffect(() => {
        if (isOpen) {
            const originalOverflow = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            return () => {
                document.body.style.overflow = originalOverflow;
            };
        }
    }, [isOpen]);

    const handlePrevious = React.useCallback(() => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
            setIsZoomed(false);
        }
    }, [currentIndex]);

    const handleNext = React.useCallback(() => {
        if (currentIndex < images.length - 1) {
            setCurrentIndex(currentIndex + 1);
            setIsZoomed(false);
        }
    }, [currentIndex, images.length]);

    const handleThumbnailClick = React.useCallback((index: number) => {
        setCurrentIndex(index);
        setIsZoomed(false);
    }, []);

    const handleDownload = React.useCallback(() => {
        const currentImage = images[currentIndex];
        if (!currentImage) return;

        const link = document.createElement('a');
        link.href = currentImage.url;
        link.download = currentImage.alt || `post-image-${currentIndex + 1}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [currentIndex, images]);

    const toggleZoom = React.useCallback(() => {
        setIsZoomed((prev) => !prev);
    }, []);

    // Thumbnail navigation handlers with automatic lazy loading
    const scrollThumbnails = React.useCallback((direction: 'left' | 'right') => {
        if (!thumbnailContainerRef.current) return;
        
        const container = thumbnailContainerRef.current;
        const scrollAmount = (THUMBNAIL_SIZE + THUMBNAIL_GAP) * 3;
        
        if (direction === 'left') {
            container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
        } else {
            container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            
            if (loadedThumbnailCount < images.length) {
                const scrollPercentage = (container.scrollLeft + container.clientWidth) / container.scrollWidth;
                if (scrollPercentage > 0.7) {
                    setLoadedThumbnailCount(prev => Math.min(prev + 10, images.length));
                }
            }
        }
    }, [loadedThumbnailCount, images.length]);

    // Update scroll position state for showing/hiding navigation arrows
    const handleThumbnailScroll = React.useCallback(() => {
        if (!thumbnailContainerRef.current) return;
        const container = thumbnailContainerRef.current;
        setThumbnailScrollPosition(container.scrollLeft);
        
        if (loadedThumbnailCount < images.length) {
            const scrollPercentage = (container.scrollLeft + container.clientWidth) / container.scrollWidth;
            if (scrollPercentage > 0.8) {
                setLoadedThumbnailCount(prev => Math.min(prev + 10, images.length));
            }
        }
    }, [loadedThumbnailCount, images.length]);

    // Keyboard navigation
    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;
            
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                handlePrevious();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                handleNext();
            } else if (e.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, handlePrevious, handleNext, onClose]);

    // Auto-scroll to show current thumbnail
    React.useEffect(() => {
        if (!thumbnailContainerRef.current || !isOpen) return;
        
        const container = thumbnailContainerRef.current;
        const thumbnailWidth = THUMBNAIL_SIZE + THUMBNAIL_GAP;
        const targetScroll = Math.max(0, currentIndex * thumbnailWidth - container.clientWidth / 2 + thumbnailWidth / 2);
        
        container.scrollTo({ left: targetScroll, behavior: 'smooth' });
    }, [currentIndex, isOpen]);

    if (!isOpen || images.length === 0) return null;

    const currentImage = images[currentIndex];
    const hasMultiple = images.length > 1;
    const hasPrevious = currentIndex > 0;
    const hasNext = currentIndex < images.length - 1;
    
    const visibleThumbnails = images.slice(0, loadedThumbnailCount);
    const showThumbnailNavigation = visibleThumbnails.length > 5;
    const canScrollThumbnailsLeft = thumbnailScrollPosition > 0;
    const canScrollThumbnailsRight = thumbnailContainerRef.current 
        ? thumbnailScrollPosition < (thumbnailContainerRef.current.scrollWidth - thumbnailContainerRef.current.clientWidth - 10)
        : false;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent
                className="flex h-[100dvh] w-screen max-w-full flex-col overflow-hidden border-0 bg-black/5 backdrop-blur-sm p-0 sm:rounded-none"
                style={{ maxWidth: '100vw', maxHeight: '100dvh' }}
            >
                <DialogTitle className="sr-only">Post Image Viewer</DialogTitle>
                <DialogDescription className="sr-only">
                    Viewing image {currentIndex + 1} of {images.length}. Use
                    arrow keys or navigation buttons to browse through images.
                </DialogDescription>

                {/* Top bar with actions */}
                <div className="absolute right-0 top-0 z-50 flex items-center gap-1.5 p-2 sm:gap-2 sm:p-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleZoom}
                        className="h-9 w-9 text-white bg-black/5 backdrop-blur-sm hover:bg-white/20 sm:h-10 sm:w-10"
                        title={isZoomed ? "Zoom out" : "Zoom in"}
                    >
                        {isZoomed ? (
                            <ZoomOut className="!h-4 !w-4 sm:!h-5 sm:!w-5" />
                        ) : (
                            <ZoomIn className="!h-4 !w-4 sm:!h-5 sm:!w-5" />
                        )}
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleDownload}
                        className="h-9 w-9 text-white bg-black/5 backdrop-blur-sm hover:bg-white/20 sm:h-10 sm:w-10"
                        title="Download"
                    >
                        <Download className="!h-4 !w-4 sm:!h-5 sm:!w-5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="h-9 w-9 text-white bg-black/5 backdrop-blur-sm hover:bg-white/20 sm:h-10 sm:w-10"
                        title="Close (Esc)"
                    >
                        <X className="!h-4 !w-4 sm:!h-5 sm:!w-5" />
                    </Button>
                </div>

                {/* Counter indicator */}
                {hasMultiple && (
                    <div className="absolute left-1/2 top-2 z-50 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white sm:top-4 sm:px-4 sm:py-2 sm:text-sm">
                        {currentIndex + 1} / {images.length}
                    </div>
                )}

                {/* Main image display container */}
                <div 
                    className={cn(
                        "relative flex items-center justify-center overflow-hidden transition-all duration-300",
                        hasMultiple 
                            ? "h-[calc(100dvh-120px)] sm:h-[calc(100dvh-140px)]" 
                            : "h-[100dvh]",
                        isZoomed && "overflow-auto"
                    )}
                >
                    {currentImage ? (
                        <img
                            ref={imageRef}
                            src={currentImage.url}
                            alt={currentImage.alt || `Post image ${currentIndex + 1}`}
                            className={cn(
                                "transition-transform duration-300",
                                isZoomed 
                                    ? "max-w-none cursor-zoom-out" 
                                    : "h-full w-full object-contain cursor-zoom-in"
                            )}
                            style={isZoomed ? { transform: 'scale(1.5)' } : undefined}
                            loading="eager"
                            onClick={toggleZoom}
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center text-white">
                            <span>Unable to load image</span>
                        </div>
                    )}

                    {/* Navigation arrows */}
                    {hasMultiple && !isZoomed && (
                        <>
                            {hasPrevious && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={handlePrevious}
                                    className="absolute left-1 top-1/2 z-50 h-10 w-10 -translate-y-1/2 rounded-full bg-black/60 text-white hover:bg-black/80 sm:left-4 sm:h-12 sm:w-12"
                                    title="Previous (←)"
                                >
                                    <ChevronLeft className="!h-6 !w-6 sm:!h-8 sm:!w-8" />
                                </Button>
                            )}
                            {hasNext && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={handleNext}
                                    className="absolute right-1 top-1/2 z-50 h-10 w-10 -translate-y-1/2 rounded-full bg-black/60 text-white hover:bg-black/80 sm:right-4 sm:h-12 sm:w-12"
                                    title="Next (→)"
                                >
                                    <ChevronRight className="!h-6 !w-6 sm:!h-8 sm:!w-8" />
                                </Button>
                            )}
                        </>
                    )}
                </div>

                {/* Thumbnail strip at the bottom */}
                {hasMultiple && (
                    <div className="relative h-[100px] flex-shrink-0 border-t border-white/5 p-2 sm:h-[120px] sm:p-3">
                        <div className="relative mx-auto h-full max-w-full">
                            {/* Left scroll arrow */}
                            {showThumbnailNavigation && canScrollThumbnailsLeft && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => scrollThumbnails('left')}
                                    className="absolute -left-1 top-1/2 z-10 h-8 w-8 -translate-y-1/2 rounded-full bg-black/70 text-white hover:bg-black/90 sm:-left-2 sm:h-10 sm:w-10"
                                    title="Scroll left"
                                >
                                    <ChevronLeft className="!h-5 !w-5 sm:!h-6 sm:!w-6" />
                                </Button>
                            )}

                            {/* Thumbnail container */}
                            <div
                                ref={thumbnailContainerRef}
                                onScroll={handleThumbnailScroll}
                                className="flex h-full items-center justify-center gap-2 overflow-x-auto overflow-y-hidden scrollbar-hide"
                                style={{ 
                                    scrollbarWidth: 'none',
                                    msOverflowStyle: 'none',
                                }}
                            >
                                {visibleThumbnails.map((image, index) => (
                                    <button
                                        key={image.id}
                                        onClick={() => handleThumbnailClick(index)}
                                        className={cn(
                                            'relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-md transition-all hover:ring-2 hover:ring-white/50 sm:h-16 sm:w-16',
                                            currentIndex === index
                                                ? 'ring-2 ring-primary'
                                                : 'opacity-60 hover:opacity-100',
                                        )}
                                        title={image.alt || `Image ${index + 1}`}
                                    >
                                        <img
                                            src={image.url}
                                            alt={`Thumbnail ${index + 1}`}
                                            className="h-full w-full object-cover"
                                            loading="lazy"
                                        />
                                        {currentIndex === index && (
                                            <div className="absolute inset-0 rounded-md border-2 border-primary" />
                                        )}
                                    </button>
                                ))}
                                
                                {/* Loading indicator for remaining thumbnails */}
                                {loadedThumbnailCount < images.length && (
                                    <div
                                        className="flex h-14 w-20 flex-shrink-0 items-center justify-center rounded-md bg-white/5 sm:h-16 sm:w-24"
                                        title={`${images.length - loadedThumbnailCount} more images - scroll right to load`}
                                    >
                                        <div className="flex flex-col items-center">
                                            <span className="text-xs text-white/50 sm:text-sm">
                                                +{images.length - loadedThumbnailCount}
                                            </span>
                                            <span className="text-[9px] text-white/30 sm:text-[10px]">
                                                Scroll →
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Right scroll arrow */}
                            {showThumbnailNavigation && canScrollThumbnailsRight && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => scrollThumbnails('right')}
                                    className="absolute -right-1 top-1/2 z-10 h-8 w-8 -translate-y-1/2 rounded-full bg-black/70 text-white hover:bg-black/90 sm:-right-2 sm:h-10 sm:w-10"
                                    title="Scroll right"
                                >
                                    <ChevronRight className="!h-5 !w-5 sm:!h-6 sm:!w-6" />
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
