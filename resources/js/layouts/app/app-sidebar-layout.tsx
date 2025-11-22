import { Breadcrumbs } from '@/components/breadcrumbs';
import { type BreadcrumbItem } from '@/types';
import { type PropsWithChildren, useState } from 'react';
import { UnilinkHeader } from './unilink-header';
import { UnilinkLeftSidebar } from './unilink-left-sidebar';
import { UnilinkRightSidebar } from './unilink-right-sidebar';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: PropsWithChildren<{ breadcrumbs?: BreadcrumbItem[] }>) {
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen theme-transition">
            <UnilinkHeader onToggleSidebar={() => setMobileSidebarOpen(true)} />

            <UnilinkLeftSidebar variant="desktop" />
            <UnilinkRightSidebar />

            <main className="md:mr-80 xl:ml-80 pt-14 sm:pt-16 theme-transition">
                <div className="central-content-scroll scrollbar-hide">
                    <div className="mx-auto max-w-full sm:max-w-2xl md:max-w-3xl lg:max-w-3xl px-0 sm:px-4 md:px-6 lg:px-8">
                        <div className="space-y-1 sm:space-y-2 mb-0 sm:mb-3">{children}</div>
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
