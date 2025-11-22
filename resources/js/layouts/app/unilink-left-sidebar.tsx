import { cn, resolveUrl } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    Building2,
    ChevronRight,
    GraduationCap,
    MessageCircle,
    Network,
    School2,
    Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface UnilinkLeftSidebarProps {
    variant: 'desktop' | 'mobile';
    open?: boolean;
    onClose?: () => void;
}

const universityLinks = [
    { label: 'University Overview', href: '/university' },
    { label: 'Campuses', href: '/university/campuses' },
    { label: 'Offices & Directory', href: '/university/offices' },
];

const networkLinks = [
    { label: 'My Connections', href: '/connection-management/connections' },
    { label: 'Connected With', href: '/connection-management/connected-with' },
];

const drawerStorageKeys = {
    university: 'sidebar-university-open',
    connections: 'sidebar-connections-open',
};

export function UnilinkLeftSidebar({ variant, open = false, onClose }: UnilinkLeftSidebarProps) {
    const {
        props: { auth },
        url,
    } = usePage<SharedData>();

    const [sections, setSections] = useState({ university: false, connections: false });

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        setSections({
            university: localStorage.getItem(drawerStorageKeys.university) === 'true',
            connections: localStorage.getItem(drawerStorageKeys.connections) === 'true',
        });
    }, []);

    useEffect(() => {
        if (variant === 'mobile') {
            document.body.style.overflow = open ? 'hidden' : '';
            return () => {
                document.body.style.overflow = '';
            };
        }
    }, [variant, open]);

    const toggleSection = (key: keyof typeof sections) => {
        setSections((prev) => {
            const next = !prev[key];

            if (typeof window !== 'undefined') {
                localStorage.setItem(drawerStorageKeys[key], String(next));
            }

            return { ...prev, [key]: next };
        });
    };

    const isActive = (href: string) => url.startsWith(resolveUrl(href));

    const profileLink = (
        <Link
            href="/profile"
            className={cn(
                'flex items-center rounded-lg px-3 py-2 text-sm font-medium theme-transition cursor-pointer',
                isActive('/profile')
                    ? 'text-[var(--primary-color)] bg-[var(--secondary)] dark:text-[var(--primary-color)]'
                    : 'text-[var(--text-darkest)] hover:bg-[var(--secondary)] hover:text-[var(--primary-color)]',
            )}
            onClick={onClose}
        >
            <img
                src={auth.user.avatar ?? '/default-avatar.svg'}
                alt={auth.user.name}
                className="mr-3 h-9 w-9 rounded-full border-2 border-[var(--primary-color)] object-cover"
                onError={(event) => {
                    (event.currentTarget as HTMLImageElement).src = '/default-avatar.svg';
                }}
            />
            <span>{auth.user.name}</span>
        </Link>
    );

    const renderCollapsible = (
        label: string,
        icon: React.ReactNode,
        section: keyof typeof sections,
        links: typeof universityLinks,
    ) => (
        <div className="space-y-1">
            <button
                type="button"
                onClick={() => toggleSection(section)}
                className={cn(
                    'flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-medium theme-transition cursor-pointer',
                    sections[section]
                        ? 'text-[var(--primary-color)] bg-[var(--secondary)] dark:text-[var(--primary-color)]'
                        : 'text-[var(--text-darkest)] hover:bg-[var(--secondary)]',
                )}
            >
                <span className="mr-3 text-lg text-[var(--primary-color)]">{icon}</span>
                <span className="flex-1">{label}</span>
                <ChevronRight
                    className={cn('h-4 w-4 transition-transform', sections[section] && 'rotate-90')}
                />
            </button>
            {sections[section] && (
                <div className="space-y-1 pl-2">
                    {links.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={cn(
                                'flex items-center rounded-lg px-6 py-2 text-sm theme-transition cursor-pointer',
                                isActive(link.href)
                                    ? 'text-[var(--primary-color)] dark:text-[var(--primary-color)]'
                                    : 'text-[var(--text-darkest)] hover:bg-[var(--secondary)]',
                            )}
                            onClick={onClose}
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );

    const navContent = (
        <div className="flex h-full flex-col theme-transition">
            <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
                {profileLink}

                {renderCollapsible(
                    'University',
                    <School2 className="h-6 w-6" />,
                    'university',
                    universityLinks,
                )}

                <Link
                    href="/organizations"
                    className={cn(
                        'flex items-center rounded-lg px-3 py-2 text-sm font-medium theme-transition cursor-pointer',
                        isActive('/organizations') && !url.startsWith('/organizations/my')
                            ? 'text-[var(--primary-color)] dark:text-[var(--primary-color)]'
                            : 'text-[var(--text-darkest)] hover:bg-[var(--secondary)]',
                    )}
                    onClick={onClose}
                >
                    <Building2 className="mr-3 h-6 w-6" />
                    Organizations
                </Link>

                <Link
                    href="/groups"
                    className={cn(
                        'flex items-center rounded-lg px-3 py-2 text-sm font-medium theme-transition cursor-pointer',
                        isActive('/groups') && !url.startsWith('/groups/my')
                            ? 'text-[var(--primary-color)] dark:text-[var(--primary-color)]'
                            : 'text-[var(--text-darkest)] hover:bg-[var(--secondary)]',
                    )}
                    onClick={onClose}
                >
                    <Users className="mr-3 h-6 w-6" />
                    Groups
                </Link>

                {renderCollapsible(
                    'My Network',
                    <Network className="h-6 w-6" />,
                    'connections',
                    networkLinks,
                )}

                <Link
                    href="/scholarships"
                    className={cn(
                        'flex items-center rounded-lg px-3 py-2 text-sm font-medium theme-transition cursor-pointer',
                        isActive('/scholarships')
                            ? 'text-[var(--primary-color)] dark:text-[var(--primary-color)]'
                            : 'text-[var(--text-darkest)] hover:bg-[var(--secondary)]',
                    )}
                    onClick={onClose}
                >
                    <GraduationCap className="mr-3 h-6 w-6" />
                    Scholarships
                </Link>

                <Link
                    href="/chats"
                    className={cn(
                        'flex items-center rounded-lg px-3 py-2 text-sm font-medium theme-transition cursor-pointer',
                        isActive('/chats')
                            ? 'text-[var(--primary-color)] dark:text-[var(--primary-color)]'
                            : 'text-[var(--text-darkest)] hover:bg-[var(--secondary)]',
                    )}
                    onClick={onClose}
                >
                    <MessageCircle className="mr-3 h-6 w-6" />
                    Messages
                </Link>
            </div>

            <div className="border-t border-[var(--border)] px-4 py-4">
                <Link
                    href="/logout"
                    method="post"
                    as="button"
                    className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-medium text-[var(--text-darkest)] transition hover:bg-[var(--secondary)] hover:text-[var(--primary-color)]"
                    onClick={onClose}
                >
                    Logout
                </Link>
            </div>
        </div>
    );

    if (variant === 'desktop') {
        return (
            <aside className="hidden xl:flex">
                <div className="sidebar-stable sidebar-constrained fixed left-0 top-16 bottom-0 z-40 hidden w-80 flex-col xl:flex">
                    {navContent}
                </div>
            </aside>
        );
    }

    return (
        <div
            style={{ backgroundColor: 'oklch(17.463% 0.00002 271.152 / 0.8)' }}
            className={cn('xl:hidden fixed inset-0 z-50 transition-opacity duration-200',
                open ? 'visible opacity-100' : 'invisible opacity-0')}
            onClick={onClose}
        >
            <div
                className={cn(
                    'sidebar-stable absolute left-0 top-0 min-h-full bottom-0 flex flex-col xl:flex w-80 max-w-full -translate-x-full shadow-lg transition-transform duration-300 dark:bg-[var(--card)]',
                    open && 'translate-x-0',
                )}
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b px-4 py-4">
                    <p className="text-sm font-semibold text-[var(--text-darkest)]">Navigation</p>
                    <button
                        type="button"
                        className="text-sm font-medium text-[var(--text-second-darkest)] hover:text-[var(--primary-color)] cursor-pointer"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
                {navContent}
            </div>
        </div>
    );
}
