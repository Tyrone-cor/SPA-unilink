import { LogoutConfirmationModal } from '@/components/logout-confirmation-modal';
import { UsernameConfirmationModal } from '@/components/username-confirmation-modal';
import { LogoutProvider, useLogoutConfirmation } from '@/contexts/logout-context';
import { useDialogBackdropManagement } from '@/hooks/use-dialog-backdrop-management';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem } from '@/types';
import { type PropsWithChildren, useState } from 'react';
import { UnilinkHeader } from './unilink-header';
import { UnilinkLeftSidebar } from './unilink-left-sidebar';
import { UnilinkRightSidebar } from './unilink-right-sidebar';

interface AppSidebarLayoutProps {
    breadcrumbs?: BreadcrumbItem[];
    hideRightSidebar?: boolean;
}

function AppSidebarLayoutContent({
    children,
    breadcrumbs = [],
    hideRightSidebar = false,
}: PropsWithChildren<AppSidebarLayoutProps>) {
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const { isLogoutConfirmationOpen, closeLogoutConfirmation } =
        useLogoutConfirmation();

    // Manage dialog backdrop opacity for multiple dialogs
    useDialogBackdropManagement();

    return (
        <div className="theme-transition min-h-screen">
            <UnilinkHeader onToggleSidebar={() => setMobileSidebarOpen(true)} />

            <UnilinkLeftSidebar variant="desktop" />
            {!hideRightSidebar && <UnilinkRightSidebar />}

            <main
                className={cn(
                    'theme-transition main-content-constrained pt-14 sm:pt-16',
                    hideRightSidebar
                        ? 'no-right-sidebar'
                        : 'with-right-sidebar',
                )}
            >
                <div
                    className={cn(
                        'scrollbar-hide',
                        hideRightSidebar
                            ? 'h-[calc(100vh-3.5rem)] overflow-hidden sm:h-[calc(100vh-4rem)]'
                            : 'central-content-scroll',
                    )}
                >
                    <div
                        className={cn(
                            'h-full',
                            hideRightSidebar
                                ? 'w-full overflow-hidden'
                                : 'mx-auto max-w-full sm:max-w-2xl md:max-w-3xl lg:max-w-3xl',
                        )}
                    >
                        <div
                            className={cn(
                                hideRightSidebar
                                    ? 'h-full w-full sm:px-4 sm:py-4'
                                    : 'mb-0 space-y-1 sm:mb-3 sm:space-y-2',
                            )}
                        >
                            {children}
                        </div>
                    </div>
                </div>
            </main>

            <UnilinkLeftSidebar
                variant="mobile"
                open={mobileSidebarOpen}
                onClose={() => setMobileSidebarOpen(false)}
            />

            {/* Username confirmation modal - shown on first login */}
            <UsernameConfirmationModal />

            {/* Logout confirmation modal */}
            <LogoutConfirmationModal
                open={isLogoutConfirmationOpen}
                onOpenChange={closeLogoutConfirmation}
            />
        </div>
    );
}

export default function AppSidebarLayout(
    props: PropsWithChildren<AppSidebarLayoutProps>,
) {
    return (
        <LogoutProvider>
            <AppSidebarLayoutContent {...props} />
        </LogoutProvider>
    );
}
