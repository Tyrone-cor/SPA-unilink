import { type BreadcrumbItem } from '@/types';
import { cn } from '@/lib/utils';
import { type PropsWithChildren, useState } from 'react';
import { UnilinkHeader } from './unilink-header';
import { UnilinkLeftSidebar } from './unilink-left-sidebar';
import { UnilinkRightSidebar } from './unilink-right-sidebar';

interface AppSidebarLayoutProps {
    breadcrumbs?: BreadcrumbItem[];
    hideRightSidebar?: boolean;
}

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
    hideRightSidebar = false,
}: PropsWithChildren<AppSidebarLayoutProps>) {
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen theme-transition">
            <UnilinkHeader onToggleSidebar={() => setMobileSidebarOpen(true)} />

            <UnilinkLeftSidebar variant="desktop" />
            {!hideRightSidebar && <UnilinkRightSidebar />}

            <main className={cn(
                "pt-14 sm:pt-16 theme-transition main-content-constrained",
                hideRightSidebar ? "no-right-sidebar" : "with-right-sidebar"
            )}>
                <div className={cn(
                    "scrollbar-hide",
                    hideRightSidebar 
                        ? "h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] overflow-hidden" 
                        : "central-content-scroll"
                )}>
                    <div className={cn(
                        "h-full",
                        hideRightSidebar 
                            ? "w-full overflow-hidden" 
                            : "mx-auto max-w-full sm:max-w-2xl md:max-w-3xl lg:max-w-3xl"
                    )}>
                        <div className={cn(
                            hideRightSidebar 
                                ? "h-full w-full sm:px-4 sm:py-4" 
                                : "space-y-1 sm:space-y-2 mb-0 sm:mb-3"
                        )}>{children}</div>
                    </div>
                </div>
            </main>

            <UnilinkLeftSidebar
                variant="mobile"
                open={mobileSidebarOpen}
                onClose={() => setMobileSidebarOpen(false)}
            />
        </div>
    );
}
