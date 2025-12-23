import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import { type BreadcrumbItem } from '@/types';
import { type ReactNode } from 'react';

interface AppLayoutProps {
    children: ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    hideRightSidebar?: boolean;
}

export default ({
    children,
    breadcrumbs,
    hideRightSidebar,
    ...props
}: AppLayoutProps) => (
    <AppLayoutTemplate
        breadcrumbs={breadcrumbs}
        hideRightSidebar={hideRightSidebar}
        {...props}
    >
        {children}
    </AppLayoutTemplate>
);
