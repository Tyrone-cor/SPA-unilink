import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface PaginatedData {
    data?: unknown[];
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
}

interface UseInfiniteScrollOptions {
    /**
     * The name of the prop that contains the paginated data (e.g., 'feed', 'posts')
     */
    propName: string;
    /**
     * The paginated data object
     */
    data: PaginatedData;
    /**
     * The ID of the element to observe for triggering load more
     * @default 'feed-scroll-trigger'
     */
    triggerElementId?: string;
    /**
     * Threshold for the intersection observer (0-1)
     * @default 0.1
     */
    threshold?: number;
    /**
     * Root margin for the intersection observer
     * @default '100px'
     */
    rootMargin?: string;
    /**
     * Custom page parameter name (if different from 'page')
     */
    pageParam?: string;
    /**
     * Whether to reset to page 1 on hard refresh when on page > 1
     * @default true
     */
    resetOnRefresh?: boolean;
}

interface UseInfiniteScrollReturn {
    /**
     * Whether there are more pages to load
     */
    hasMorePages: boolean;
    /**
     * Whether more data is currently being loaded
     */
    isLoading: boolean;
    /**
     * Current page number
     */
    currentPage: number;
    /**
     * Total number of pages
     */
    totalPages: number;
    /**
     * Manually trigger loading more data
     */
    loadMore: () => void;
}

export function useInfiniteScroll({
    propName,
    data,
    triggerElementId = 'feed-scroll-trigger',
    threshold = 0.1,
    rootMargin = '100px',
    pageParam = 'page',
    resetOnRefresh = true,
}: UseInfiniteScrollOptions): UseInfiniteScrollReturn {
    const [isLoading, setIsLoading] = useState(false);
    const loadingRef = useRef(false);
    const hasResetRef = useRef(false);

    const currentPage = data.current_page ?? 1;
    const totalPages = data.last_page ?? 1;
    const hasMorePages = currentPage < totalPages;

    // Reset to page 1 on hard refresh if we're on page > 1
    // This handles the case where user refreshes while on page 2+
    useEffect(() => {
        if (hasResetRef.current || !resetOnRefresh) {
            return;
        }

        const url = new URL(window.location.href);
        const pageFromUrl = url.searchParams.get(pageParam);
        
        // If URL has page > 1, this is likely a hard refresh - reset to page 1
        if (pageFromUrl && parseInt(pageFromUrl, 10) > 1) {
            hasResetRef.current = true;
            url.searchParams.delete(pageParam);
            
            // Replace the URL and reload from page 1
            router.visit(url.toString(), {
                preserveState: false,
                preserveScroll: false,
                replace: true,
            });
        }
    }, [pageParam, resetOnRefresh]);

    const loadMore = useCallback(() => {
        if (loadingRef.current || !hasMorePages) {
            return;
        }

        loadingRef.current = true;
        setIsLoading(true);

        const nextPage = currentPage + 1;
        const url = new URL(window.location.href);
        url.searchParams.set(pageParam, String(nextPage));

        router.visit(url.toString(), {
            preserveState: true,
            preserveScroll: true,
            only: [propName],
            replace: true, // Don't add to browser history
            onFinish: () => {
                loadingRef.current = false;
                setIsLoading(false);
                
                // Clean up URL after loading - remove page param to keep URL clean
                const cleanUrl = new URL(window.location.href);
                if (cleanUrl.searchParams.has(pageParam)) {
                    cleanUrl.searchParams.delete(pageParam);
                    window.history.replaceState({}, '', cleanUrl.toString());
                }
            },
        });
    }, [currentPage, hasMorePages, pageParam, propName]);

    // Set up intersection observer
    useEffect(() => {
        const triggerElement = document.getElementById(triggerElementId);
        if (!triggerElement) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                const entry = entries[0];
                if (entry.isIntersecting && hasMorePages && !loadingRef.current) {
                    loadMore();
                }
            },
            {
                threshold,
                rootMargin,
            }
        );

        observer.observe(triggerElement);

        return () => {
            observer.disconnect();
        };
    }, [hasMorePages, loadMore, rootMargin, threshold, triggerElementId]);

    // Reset loading state when data changes (new page loaded)
    useEffect(() => {
        setIsLoading(false);
        loadingRef.current = false;
    }, [data]);

    return {
        hasMorePages,
        isLoading,
        currentPage,
        totalPages,
        loadMore,
    };
}
