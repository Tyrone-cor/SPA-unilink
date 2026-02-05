import { useEffect } from 'react';

/**
 * Hook to manage dialog backdrop opacity when multiple dialogs are open.
 * Ensures only one backdrop is visible at full opacity to prevent excessive darkening.
 *
 * When multiple dialogs are open, only the topmost (last in DOM) overlay will show the backdrop.
 * All other overlays will be transparent.
 */
export function useDialogBackdropManagement() {
    useEffect(() => {
        const updateBackdrops = () => {
            const overlays = document.querySelectorAll(
                '[data-slot="dialog-overlay"][data-state="open"]',
            ) as NodeListOf<HTMLElement>;

            // Clear all overlays first
            overlays.forEach((overlay) => {
                overlay.style.backgroundColor = 'transparent';
            });

            // Make only the last (topmost) overlay visible
            if (overlays.length > 0) {
                const topOverlay = overlays[overlays.length - 1];
                topOverlay.style.backgroundColor = 'rgb(0 0 0 / 0.8)';
            }
        };

        // Run on mount to handle initial state
        updateBackdrops();

        // Watch for changes to the DOM to handle dynamic dialog open/close
        const observer = new MutationObserver(updateBackdrops);

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['data-state'],
        });

        return () => {
            observer.disconnect();
        };
    }, []);
}
