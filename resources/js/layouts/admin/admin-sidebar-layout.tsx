import AppearanceToggleDropdown from '@/components/appearance-dropdown';
import { UserAvatar } from '@/components/ui/user-avatar';
import { UserMenuContent } from '@/components/user-menu-content';
import { LogoutProvider } from '@/contexts/logout-context';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Building2,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    FileText,
    GraduationCap,
    LayoutDashboard,
    Menu,
    ScrollText,
    Settings,
    Shield,
    ShieldAlert,
    Users,
    X,
} from 'lucide-react';
import { type PropsWithChildren, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';

interface AdminSidebarLayoutProps {
    title?: string;
    description?: string;
}

interface NavItem {
    label: string;
    href: string;
    icon: React.ElementType;
    badge?: number;
}

const navSections: { title: string; items: NavItem[] }[] = [
    {
        title: 'Overview',
        items: [
            { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
            { label: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
        ],
    },
    {
        title: 'Management',
        items: [
            { label: 'Users', href: '/admin/users', icon: Users },
            { label: 'Posts', href: '/admin/posts', icon: FileText },
            {
                label: 'Organizations',
                href: '/admin/organizations',
                icon: Building2,
            },
            { label: 'Groups', href: '/admin/groups', icon: Users },
            {
                label: 'Scholarships',
                href: '/admin/scholarships',
                icon: GraduationCap,
            },
        ],
    },
    {
        title: 'Moderation',
        items: [
            {
                label: 'Moderation',
                href: '/admin/moderation',
                icon: ShieldAlert,
            },
            {
                label: 'Audit Logs',
                href: '/admin/audit-logs',
                icon: ScrollText,
            },
        ],
    },
    {
        title: 'Configuration',
        items: [
            {
                label: 'Roles & Permissions',
                href: '/admin/roles',
                icon: Shield,
            },
            {
                label: 'System Settings',
                href: '/admin/settings',
                icon: Settings,
            },
        ],
    },
];

function isActivePath(href: string): boolean {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname;
    if (href === '/admin') return path === '/admin';
    return path.startsWith(href);
}

export default function AdminSidebarLayout({
    children,
    title,
    description,
}: PropsWithChildren<AdminSidebarLayoutProps>) {
    const { auth } = usePage<SharedData>().props;
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

    return (
        <LogoutProvider>
        <div className="flex h-screen overflow-hidden bg-background">
            {/* Desktop Sidebar */}
            <aside
                className={cn(
                    'hidden flex-col border-r border-border bg-card transition-all duration-300 lg:flex',
                    sidebarOpen ? 'w-64' : 'w-16',
                )}
            >
                {/* Logo Area */}
                <div className="flex h-16 items-center justify-between border-b border-border px-4">
                    {sidebarOpen && (
                        <Link
                            href="/admin"
                            className="flex items-center gap-1"
                        >
                            <AppLogoIcon className="!h-15 !w-15 text-primary inline-block -mx-2" />

                            <div className="flex flex-col leading-tight">
                                <div className="flex text-2xl font-bold items-baseline">
                                    <span className="text-primary">
                                        Acad
                                    </span>
                                    <span className="text-darkest">
                                        Sphere
                                    </span>
                                </div>

                                <span className="text-sm text-third-darkest text-foreground">
                                    Admin Panel
                                </span>
                            </div>
                        </Link>
                    )}
                    <button
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                        {sidebarOpen ? (
                            <ChevronLeft className="h-5 w-5" />
                        ) : (
                            <ChevronRight className="h-5 w-5" />
                        )}
                    </button>
                </div>

                {/* Navigation */}
                <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4">
                    {navSections.map((section) => (
                        <div key={section.title} className="mb-6">
                            {sidebarOpen && (
                                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    {section.title}
                                </p>
                            )}
                            <div className="space-y-1">
                                {section.items.map((item) => {
                                    const active = isActivePath(item.href);
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={cn(
                                                'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all',
                                                active
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                                                !sidebarOpen &&
                                                    'justify-center px-2',
                                            )}
                                            title={
                                                !sidebarOpen
                                                    ? item.label
                                                    : undefined
                                            }
                                        >
                                            <item.icon
                                                className={cn(
                                                    'h-5 w-5 shrink-0',
                                                    active
                                                        ? 'text-primary'
                                                        : 'text-muted-foreground group-hover:text-foreground',
                                                )}
                                            />
                                            {sidebarOpen && (
                                                <span>{item.label}</span>
                                            )}
                                            {sidebarOpen &&
                                                item.badge !== undefined &&
                                                item.badge > 0 && (
                                                    <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-medium text-white">
                                                        {item.badge}
                                                    </span>
                                                )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* Back to App */}
                <div className="border-t border-border p-3">
                    <Link
                        href="/"
                        className={cn(
                            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-accent hover:text-foreground',
                            !sidebarOpen && 'justify-center px-2',
                        )}
                        title={!sidebarOpen ? 'Back to App' : undefined}
                    >
                        <ChevronLeft className="h-5 w-5" />
                        {sidebarOpen && <span>Back to App</span>}
                    </Link>
                </div>
            </aside>

            {/* Mobile Sidebar Overlay */}
            {mobileSidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                    onClick={() => setMobileSidebarOpen(false)}
                />
            )}

            {/* Mobile Sidebar */}
            <aside
                className={cn(
                    'fixed inset-y-0 left-0 z-50 w-64 transform border-r border-border bg-card transition-transform duration-300 lg:hidden',
                    mobileSidebarOpen
                        ? 'translate-x-0'
                        : '-translate-x-full',
                )}
            >
                <div className="flex h-16 items-center justify-between border-b border-border px-4">
                    <Link
                        href="/admin"
                        className="flex items-center gap-1"
                    >
                        <AppLogoIcon className="!h-15 !w-15 text-primary inline-block -mx-2" />

                        <div className="flex flex-col leading-tight">
                            <div className="flex text-2xl font-bold items-baseline">
                                <span className="text-primary">
                                    Acad
                                </span>
                                <span className="text-darkest">
                                    Sphere
                                </span>
                            </div>

                            <span className="text-sm text-foreground">
                                Admin Panel
                            </span>
                        </div>
                    </Link>
                    <button
                        onClick={() => setMobileSidebarOpen(false)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-accent"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-4">
                    {navSections.map((section) => (
                        <div key={section.title} className="mb-6">
                            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                {section.title}
                            </p>
                            <div className="space-y-1">
                                {section.items.map((item) => {
                                    const active = isActivePath(item.href);
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={() =>
                                                setMobileSidebarOpen(false)
                                            }
                                            className={cn(
                                                'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all',
                                                active
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                                            )}
                                        >
                                            <item.icon
                                                className={cn(
                                                    'h-5 w-5 shrink-0',
                                                    active
                                                        ? 'text-primary'
                                                        : 'text-muted-foreground group-hover:text-foreground',
                                                )}
                                            />
                                            <span>{item.label}</span>
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="border-t border-border p-3">
                    <Link
                        href="/"
                        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                        <ChevronLeft className="h-5 w-5" />
                        <span>Back to App</span>
                    </Link>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex flex-1 flex-col overflow-hidden">
                {/* Top Bar */}
                <header className="flex h-16 items-center justify-between border-b border-border bg-card px-4 lg:px-6">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setMobileSidebarOpen(true)}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent lg:hidden"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        {title && (
                            <div>
                                <h1 className="text-lg font-semibold text-foreground">
                                    {title}
                                </h1>
                                {description && (
                                    <p className="text-xs text-muted-foreground">
                                        {description}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        <AppearanceToggleDropdown />
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-accent">
                                    <UserAvatar
                                        avatar={auth.user.avatar}
                                        name={auth.user.name}
                                        size="sm"
                                    />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="end"
                                className="w-56"
                            >
                                <UserMenuContent user={auth.user} />
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                {/* Page Content */}
                <main className="scrollbar-thin flex-1 overflow-y-auto bg-background p-4 lg:p-6">
                    {children}
                </main>
            </div>
        </div>
        </LogoutProvider>
    );
}
