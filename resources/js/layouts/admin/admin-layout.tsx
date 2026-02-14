import { type PropsWithChildren } from 'react';
import AdminSidebarLayout from './admin-sidebar-layout';

interface AdminLayoutProps {
    title?: string;
    description?: string;
}

export default function AdminLayout({
    children,
    title,
    description,
}: PropsWithChildren<AdminLayoutProps>) {
    return (
        <AdminSidebarLayout title={title} description={description}>
            {children}
        </AdminSidebarLayout>
    );
}
