import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { type ChatAttachment } from '@/types/chat';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import * as React from 'react';

interface MediaItem {
    id: number;
    url: string;
    type: 'image' | 'gif';
    originalFilename?: string;
    attachment?: ChatAttachment;
}

interface ImageGifViewerProps {
    /** The current media item being viewed */
    currentMedia: MediaItem | null;
    /** All media items (images and GIFs) from the conversation */
    mediaItems: MediaItem[];
    /** Callback when the viewer is closed */
    onClose: () => void;
    /** Callback when navigating to a different media item */
    onNavigate: (item: MediaItem) => void;
}

const INITIAL_THUMBNAIL_LOAD = 10;
const THUMBNAIL_SIZE = 64; // Base size in pixels
const THUMBNAIL_GAP = 8; // Gap between thumbnails

export function ImageGifViewer({
    currentMedia,
    mediaItems,
    onClose,
    onNavigate,
}: ImageGifViewerProps) {
    const [currentIndex, setCurrentIndex] = React.useState(0);
    const [thumbnailScrollPosition, setThumbnailScrollPosition] = React.useState(0);
    const [loadedThumbnailCount, setLoadedThumbnailCount] = React.useState(
        Math.min(INITIAL_THUMBNAIL_LOAD, mediaItems.length)
    );
    const thumbnailContainerRef = React.useRef<HTMLDivElement>(null);

    // Force initial load of first 10 thumbnails when viewer opens
    React.useEffect(() => {
        setLoadedThumbnailCount(Math.min(INITIAL_THUMBNAIL_LOAD, mediaItems.length));
    }, [mediaItems.length]);

    // Update current index when currentMedia changes
    React.useEffect(() => {
        if (currentMedia) {
            const index = mediaItems.findIndex(
                (item) => item.id === currentMedia.id,
            );
            if (index !== -1) {
                setCurrentIndex(index);
            }
        }
    }, [currentMedia, mediaItems]);

    const handlePrevious = React.useCallback(() => {
        if (currentIndex > 0) {
            const newIndex = currentIndex - 1;
            setCurrentIndex(newIndex);
            onNavigate(mediaItems[newIndex]);
        }
    }, [currentIndex, mediaItems, onNavigate]);

    const handleNext = React.useCallback(() => {
        if (currentIndex < mediaItems.length - 1) {
            const newIndex = currentIndex + 1;
            setCurrentIndex(newIndex);
            onNavigate(mediaItems[newIndex]);
        }
    }, [currentIndex, mediaItems, onNavigate]);

    const handleThumbnailClick = React.useCallback(
        (index: number) => {
            setCurrentIndex(index);
            onNavigate(mediaItems[index]);
        },
        [mediaItems, onNavigate],
    );

    const handleDownload = React.useCallback(() => {
        if (!currentMedia) return;

        const link = document.createElement('a');
        link.href = currentMedia.url;
        link.download =
            currentMedia.originalFilename || `image-${currentMedia.id}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [currentMedia]);

    // Thumbnail navigation handlers with automatic lazy loading
    const scrollThumbnails = React.useCallback((direction: 'left' | 'right') => {
        if (!thumbnailContainerRef.current) return;
        
        const container = thumbnailContainerRef.current;
        const scrollAmount = (THUMBNAIL_SIZE + THUMBNAIL_GAP) * 3; // Scroll 3 thumbnails at a time
        
        if (direction === 'left') {
            container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
        } else {
            container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
            
            // Load more thumbnails when scrolling right and approaching the end
            if (loadedThumbnailCount < mediaItems.length) {
                const scrollPercentage = (container.scrollLeft + container.clientWidth) / container.scrollWidth;
                if (scrollPercentage > 0.7) { // Load more when 70% scrolled
                    setLoadedThumbnailCount(prev => Math.min(prev + 10, mediaItems.length));
                }
            }
        }
    }, [loadedThumbnailCount, mediaItems.length]);

    // Update scroll position state for showing/hiding navigation arrows and lazy loading
    const handleThumbnailScroll = React.useCallback(() => {
        if (!thumbnailContainerRef.current) return;
        const container = thumbnailContainerRef.current;
        setThumbnailScrollPosition(container.scrollLeft);
        
        // Auto-load more thumbnails when scrolled near the end
        if (loadedThumbnailCount < mediaItems.length) {
            const scrollPercentage = (container.scrollLeft + container.clientWidth) / container.scrollWidth;
            if (scrollPercentage > 0.8) { // Load more when 80% scrolled
                setLoadedThumbnailCount(prev => Math.min(prev + 10, mediaItems.length));
            }
        }
    }, [loadedThumbnailCount, mediaItems.length]);

    // Keyboard navigation
    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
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

        if (currentMedia) {
            window.addEventListener('keydown', handleKeyDown);
            return () => window.removeEventListener('keydown', handleKeyDown);
        }
    }, [currentMedia, handlePrevious, handleNext, onClose]);

    // Auto-scroll to show current thumbnail
    React.useEffect(() => {
        if (!thumbnailContainerRef.current) return;
        
        const container = thumbnailContainerRef.current;
        const thumbnailWidth = THUMBNAIL_SIZE + THUMBNAIL_GAP;
        const targetScroll = Math.max(0, currentIndex * thumbnailWidth - container.clientWidth / 2 + thumbnailWidth / 2);
        
        container.scrollTo({ left: targetScroll, behavior: 'smooth' });
    }, [currentIndex]);

    if (!currentMedia) return null;

    // Resolve URL safely (allow relative URLs)
    const resolveUrl = (url?: string | null): string | null => {
        if (!url) return null;
        try {
            // If absolute URL, this will succeed
            // eslint-disable-next-line no-new
            new URL(url);
            return url;
        } catch (e) {
            try {
                // Try relative to current origin
                return new URL(url, window.location.origin).toString();
            } catch (err) {
                return null;
            }
        }
    };

    const currentMediaUrl = resolveUrl(currentMedia.url);

    const hasMultiple = mediaItems.length > 1;
    const hasPrevious = currentIndex > 0;
    const hasNext = currentIndex < mediaItems.length - 1;
    
    // Calculate if thumbnail navigation arrows are needed
    const visibleThumbnails = mediaItems.slice(0, loadedThumbnailCount);
    const showThumbnailNavigation = visibleThumbnails.length > 5;
    const canScrollThumbnailsLeft = thumbnailScrollPosition > 0;
    const canScrollThumbnailsRight = thumbnailContainerRef.current 
        ? thumbnailScrollPosition < (thumbnailContainerRef.current.scrollWidth - thumbnailContainerRef.current.clientWidth - 10)
        : false;

    return (
        <Dialog open={!!currentMedia} onOpenChange={onClose}>
            <DialogContent
                className="flex h-[100dvh] w-screen max-w-full flex-col overflow-hidden border-0 bg-black/95 p-0 sm:h-[90vh] sm:w-[90vw] md:h-[85vh] md:w-[85vw] lg:h-[80vh] lg:w-[80vw]"
                aria-describedby="image-viewer-description"
            >
                <DialogTitle className="sr-only">Image and GIF Viewer</DialogTitle>
                <DialogDescription id="image-viewer-description" className="sr-only">
                    Viewing image {currentIndex + 1} of {mediaItems.length}. Use
                    arrow keys or navigation buttons to browse through images.
                </DialogDescription>

                {/* Top bar with close and download buttons */}
                <div className="absolute right-0 top-0 z-50 flex items-center gap-1.5 p-2 sm:gap-2 sm:p-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleDownload}
                        className="h-9 w-9 text-white bg-black/30 hover:bg-white/20 sm:h-10 sm:w-10"
                        title="Download"
                    >
                        <Download className="!h-4 !w-4 sm:!h-5 sm:!w-5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="h-9 w-9 text-white bg-black/30 hover:bg-white/20 sm:h-10 sm:w-10"
                        title="Close (Esc)"
                    >
                        <X className="h-4 !w-4 sm:!h-5 sm:!w-5" />
                    </Button>
                </div>

                {/* Counter indicator */}
                {hasMultiple && (
                    <div className="absolute left-1/2 top-2 z-50 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white sm:top-4 sm:px-4 sm:py-2 sm:text-sm">
                        {currentIndex + 1} / {mediaItems.length}
                    </div>
                )}

                {/* Main image/GIF display container - FIXED HEIGHT */}
                <div className="relative flex h-[calc(100dvh-140px)] items-center justify-center overflow-hidden sm:h-[calc(90vh-160px)] md:h-[calc(85vh-160px)] lg:h-[calc(80vh-160px)]">
                    {currentMediaUrl ? (
                        <img
                            src={currentMediaUrl}
                            alt={
                                currentMedia.originalFilename ||
                                `${currentMedia.type} ${currentIndex + 1}`
                            }
                            className="h-full w-full object-contain"
                            loading="eager"
                            onError={() => console.warn('Failed to load media', currentMedia.id, currentMediaUrl)}
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center text-white">
                            <span>Unable to load media</span>
                        </div>
                    )}

                    {/* Navigation arrows - positioned outside image area */}
                    {hasMultiple && (
                        <>
                            {hasPrevious && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={handlePrevious}
                                    className="absolute left-1 top-1/2 z-50 h-10 w-10 -translate-y-1/2 rounded-full bg-black/60 text-white hover:bg-black/80 sm:left-2 sm:h-12 sm:w-12"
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
                                    className="absolute right-1 top-1/2 z-50 h-10 w-10 -translate-y-1/2 rounded-full bg-black/60 text-white hover:bg-black/80 sm:right-2 sm:h-12 sm:w-12"
                                    title="Next (→)"
                                >
                                    <ChevronRight className="!h-6 !w-6 sm:!h-8 sm:!w-8" />
                                </Button>
                            )}
                        </>
                    )}
                </div>

                {/* Thumbnail strip at the bottom - FIXED HEIGHT */}
                {hasMultiple && (
                    <div className="relative h-[100px] flex-shrink-0 border-t border-white/10 bg-black/80 p-2 sm:h-[120px] sm:p-3">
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
                                className="flex h-full items-center gap-2 overflow-x-auto overflow-y-hidden scrollbar-hide"
                                style={{ 
                                    scrollbarWidth: 'none',
                                    msOverflowStyle: 'none',
                                }}
                            >
                                {visibleThumbnails.map((item, index) => {
                                    const thumbUrl = resolveUrl(item.url);
                                    if (!thumbUrl) return null;
                                    return (
                                    <button
                                        key={item.id}
                                        onClick={() => handleThumbnailClick(index)}
                                        className={cn(
                                            'relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-md transition-all hover:ring-2 hover:ring-white/50 sm:h-16 sm:w-16',
                                            currentIndex === index
                                                ? 'ring-2 ring-primary'
                                                : 'opacity-60 hover:opacity-100',
                                        )}
                                        title={
                                            item.originalFilename ||
                                            `${item.type} ${index + 1}`
                                        }
                                    >
                                        <img
                                            src={thumbUrl}
                                            alt={`Thumbnail ${index + 1}`}
                                            className="h-full w-full object-cover"
                                            loading="lazy"
                                            onError={() => console.warn('Failed to load thumbnail', item.id, thumbUrl)}
                                        />
                                        {currentIndex === index && (
                                            <div className="absolute  rounded-md inset-0 border-2 border-primary" />
                                        )}
                                    </button>
                                    );
                                })}
                                
                                {/* Loading indicator for remaining thumbnails */}
                                {loadedThumbnailCount < mediaItems.length && (
                                    <div
                                        className="flex h-14 w-20 flex-shrink-0 items-center justify-center rounded-md bg-white/5 sm:h-16 sm:w-24"
                                        title={`${mediaItems.length - loadedThumbnailCount} more media items - scroll right to load`}
                                    >
                                        <div className="flex flex-col items-center">
                                            <span className="text-xs text-white/50 sm:text-sm">
                                                +{mediaItems.length - loadedThumbnailCount}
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
