import { GlobalSearch } from '@/components/global-search';
import { NotificationDropdown } from '@/components/notifications';
import { useLogoutConfirmation } from '@/contexts/logout-context';
import { useNotifications } from '@/hooks/use-notifications';
import { useConversations } from '@/hooks/use-chat';
import { UserAvatar } from '@/components/ui/user-avatar';
import { cn, resolveUrl } from '@/lib/utils';
import { type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    MessageCircle,
    Search,
    Shield,
    SquareMenu,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
interface UnilinkHeaderProps {
    onToggleSidebar: () => void;
}

const mainNav = [
    // { label: 'Home', href: '/' },
    { label: 'My Organizations', href: '/organizations/my' },
    { label: 'My Groups', href: '/groups/my' },
];

const quickLinks = [
    { label: 'Scholarships', href: '/scholarships' },
    { label: 'Search Portal', href: '/search' },
    { label: 'Student Services', href: '/university/offices' },
    { label: 'University Overview', href: '/university' },
];

export function UnilinkHeader({ onToggleSidebar }: UnilinkHeaderProps) {
    const {
        props: { auth },
        url,
    } = usePage<SharedData>();
    const { openLogoutConfirmation } = useLogoutConfirmation();
    const [isDark, setIsDark] = useState<boolean>(() => {
        if (typeof window === 'undefined') {
            return false;
        }

        return document.documentElement.classList.contains('dark');
    });
    const [quickLinksOpen, setQuickLinksOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [isMobileSearchExpanded, setIsMobileSearchExpanded] = useState(false);
    const quickLinksRef = useRef<HTMLDivElement | null>(null);
    const userMenuRef = useRef<HTMLDivElement | null>(null);

    // Notifications hook
    const {
        notifications,
        unreadCount,
        isLoading: isNotificationsLoading,
        hasPermission: hasNotificationPermission,
        markAsRead,
        markAllAsRead,
        requestBrowserPermission,
        handleNotificationClick,
    } = useNotifications({
        userId: auth.user.id,
        enableBrowserNotifications: true,
    });

    // Conversations hook for unread message count
    const { conversations } = useConversations(auth.user.id);
    const totalUnreadMessages = useMemo(
        () => conversations.reduce((sum, conv) => sum + (conv.unread_count || 0), 0),
        [conversations],
    );

    useEffect(() => {
        function handleClick(event: MouseEvent) {
            if (
                quickLinksRef.current &&
                !quickLinksRef.current.contains(event.target as Node)
            ) {
                setQuickLinksOpen(false);
            }

            if (
                userMenuRef.current &&
                !userMenuRef.current.contains(event.target as Node)
            ) {
                setUserMenuOpen(false);
            }
        }

        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const toggleTheme = () => {
        if (typeof document === 'undefined') {
            return;
        }

        const root = document.documentElement;
        const nextTheme = root.classList.contains('dark') ? 'light' : 'dark';
        root.classList.toggle('dark', nextTheme === 'dark');
        localStorage.setItem('unilink-theme', nextTheme);
        setIsDark(nextTheme === 'dark');

        if (typeof window !== 'undefined') {
            window.dispatchEvent(
                new CustomEvent('theme-changed', {
                    detail: { theme: nextTheme },
                }),
            );
        }
    };

    const navItems = useMemo(
        () =>
            mainNav.map((item) => ({
                ...item,
                isActive: url.startsWith(resolveUrl(item.href)),
            })),
        [url],
    );

    return (
        <nav className="theme-transition fixed top-0 z-50 w-full border-b bg-secondary">
            <div className="mx-auto max-w-screen-2xl px-2 md:px-4">
                <div className="flex h-14 items-center justify-between md:h-16">
                    <div className={cn(
                        'flex items-center xl:gap-4 transition-opacity duration-200',
                        isMobileSearchExpanded ? 'pointer-events-none opacity-0 md:pointer-events-auto md:opacity-100' : ''
                    )}>
                        <button
                            type="button"
                            onClick={onToggleSidebar}
                            className={cn(
                                'inline-flex h-8 w-8 cursor-pointer -mx-1 mr-1 items-center justify-center rounded-md text-second-darkest transition hover:bg-secondary-hover focus:ring-2 focus:ring-primary focus:outline-none focus:ring-inset xl:hidden',
                                isMobileSearchExpanded && 'hidden md:inline-flex'
                            )}
                            aria-label="Open navigation"
                        >
                            <SquareMenu className="!h-7 !w-7" />
                        </button>

                        <Link
                            href="/dashboard"
                            className={cn(
                                'flex cursor-pointer items-center text-2xl font-bold text-darkest',
                                isMobileSearchExpanded && 'hidden md:flex'
                            )}
                        >
                            <AppLogoIcon className="!h-13 !w-13 text-primary hidden md:inline-block -mx-2" />
                            <span className="text-primary hidden md:inline-block">
                                Acad
                            </span>
                            <span className="text-darkest hidden md:inline-block">
                                Sphere
                            </span>
                        </Link>

                        <div className="hidden xl:ml-10 xl:flex xl:space-x-4">
                            {navItems.map((item) => (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    className={cn(
                                        'cursor-pointer rounded-md px-3 py-2 text-sm font-medium transition-colors',
                                        item.isActive
                                            ? 'bg-tertiary text-primary hover:bg-tertiary-hover'
                                            : 'text-darkest hover:bg-tertiary hover:text-primary',
                                    )}
                                >
                                    {item.label}
                                </Link>
                            ))}
                            <div className="relative" ref={quickLinksRef}>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setQuickLinksOpen((prev) => !prev)
                                    }
                                    className="flex cursor-pointer items-center rounded-md px-3 py-2 text-sm font-medium text-darkest transition hover:text-primary"
                                >
                                    Quick Links
                                    <ChevronDown className="ml-1 !h-4 !w-4" />
                                </button>

                                {quickLinksOpen && (
                                    <div className="absolute left-0 mt-2 w-56 rounded-md border bg-card py-1 shadow-lg">
                                        <div className="px-4 py-2 text-xs font-semibold tracking-wider text-second-darkest uppercase">
                                            Academic Resources
                                        </div>
                                        {quickLinks.map((link) => (
                                            <Link
                                                key={link.href}
                                                href={link.href}
                                                className="block cursor-pointer px-4 py-2 text-sm text-darkest transition hover:bg-secondary hover:text-primary"
                                            >
                                                {link.label}
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Desktop Search */}
                    <div className="hidden max-w-2xl flex-1 px-4 md:block lg:px-8">
                        <GlobalSearch />
                    </div>

                    {/* Mobile Search - Expandable */}
                    <div
                        className={cn(
                            'md:hidden transition-all duration-300 ease-in-out',
                            isMobileSearchExpanded
                                ? 'absolute inset-x-0 top-0 z-50 flex h-14 items-center bg-secondary px-2 sm:h-16'
                                : 'relative'
                        )}
                    >
                        {isMobileSearchExpanded ? (
                            <GlobalSearch
                                isMobileExpanded={true}
                                onMobileToggle={setIsMobileSearchExpanded}
                                className="flex-1"
                            />
                        ) : (
                            <button
                                type="button"
                                onClick={() => setIsMobileSearchExpanded(true)}
                                className="inline-flex cursor-pointer items-center rounded-full p-2 text-second-darkest transition hover:bg-secondary-hover hover:text-darkest"
                                aria-label="Search"
                            >
                                <Search className="!h-6 !w-6" />
                            </button>
                        )}
                    </div>

                    <div className={cn(
                        'flex items-center sm:space-x-3 transition-opacity duration-200',
                        isMobileSearchExpanded ? 'pointer-events-none opacity-0 md:pointer-events-auto md:opacity-100' : ''
                    )}>
                        <Link
                            href="/messages"
                            className={cn(
                                'relative cursor-pointer rounded-full p-2 text-second-darkest transition hover:bg-secondary-hover hover:text-darkest focus:ring-2 focus:ring-primary focus:outline-none',
                                isMobileSearchExpanded && 'hidden md:block'
                            )}
                            aria-label="Messages"
                        >
                            <MessageCircle className="!h-5 !w-5" />
                            {/* Unread message badge */}
                            {totalUnreadMessages > 0 && (
                                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                                    {totalUnreadMessages > 99 ? '99+' : totalUnreadMessages}
                                </span>
                            )}
                        </Link>

                        <div className={cn(isMobileSearchExpanded && 'hidden md:block')}>
                            <NotificationDropdown
                                notifications={notifications}
                                unreadCount={unreadCount}
                                isLoading={isNotificationsLoading}
                                hasPermission={hasNotificationPermission}
                                onMarkAsRead={markAsRead}
                                onMarkAllAsRead={markAllAsRead}
                                onRequestPermission={requestBrowserPermission}
                                onNotificationClick={handleNotificationClick}
                            />
                        </div>

                        <button
                            type="button"
                            onClick={toggleTheme}
                            className={cn(
                                'relative hidden lg:inline-flex h-6 w-11 bg-primary cursor-pointer items-center rounded-full transition-colors focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:outline-none',
                                isDark
                                    ? 'bg-primary'
                                    : 'hover:bg-secondary-hover',
                            )}
                            aria-label="Toggle theme"
                        >
                            <span
                                className={cn(
                                    'inline-block !h-4 !w-4 transform rounded-full bg-white shadow transition',
                                    isDark ? 'translate-x-6' : 'translate-x-1',
                                )}
                            />
                            <span className="sr-only">Toggle theme</span>
                        </button>

                        <div className="relative" ref={userMenuRef}>

                           <button
                                type="button"
                                className="flex cursor-pointer items-center sm:gap-2 rounded-full bg-card sm:py-1 sm:px-1 text-left shadow-sm transition hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                                onClick={() => setUserMenuOpen((prev) => !prev)}
                            >
                                {/* Avatar wrapper */}
                                <div className="relative overflow-hidden rounded-full">
                                    <UserAvatar
                                        avatar={auth.user.avatar}
                                        name={auth.user.name}
                                        size="md"
                                    />

                                    {/* Mobile-only bottom overlay (30%) */}
                                    <div className="absolute bottom-0 left-0 flex h-[30%] w-full items-center justify-center bg-black/40 sm:hidden">
                                        <ChevronDown className="h-4 w-4 text-white" />
                                    </div>
                                </div>

                                {/* Text (hidden on mobile) */}
                                <span className="hidden text-sm font-medium text-darkest sm:flex sm:flex-col">
                                    {auth.user.name}
                                    <span className="text-xs font-normal text-second-darkest">
                                        View profile
                                    </span>
                                </span>

                                {/* Desktop-only original arrow */}
                                <ChevronDown className="hidden h-4 w-4 text-second-darkest sm:block" />
                            </button>

                            {userMenuOpen && (
                                <div className="absolute right-0 mt-2 w-60 rounded-2xl border bg-card shadow-xl">
                                    <div className="px-4 py-3 text-sm text-second-darkest">
                                        <p className="font-semibold text-darkest">
                                            {auth.user.name}
                                        </p>
                                        <p className="text-xs text-second-darkest">
                                            {auth.user.email}
                                        </p>
                                    </div>
                                    <div className="border-t">
                                        {auth.user.is_admin && (
                                            <a
                                                href="/admin"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex cursor-pointer items-center px-4 py-2 text-sm text-darkest transition hover:bg-secondary-hover hover:text-primary"
                                                onClick={() => setUserMenuOpen(false)}
                                            >
                                                <Shield className="mr-2 h-4 w-4" />
                                                Admin Panel
                                            </a>
                                        )}
                                        <Link
                                            href="/settings/profile"
                                            className="block cursor-pointer px-4 py-2 text-sm text-darkest transition hover:bg-secondary-hover hover:text-primary"
                                            onClick={() =>
                                                setUserMenuOpen(false)
                                            }
                                        >
                                            Profile & Settings
                                        </Link>
                                        <Link
                                            href="/saved-posts"
                                            className="block cursor-pointer px-4 py-2 text-sm text-darkest transition hover:bg-secondary-hover hover:text-primary"
                                            onClick={() =>
                                                setUserMenuOpen(false)
                                            }
                                        >
                                            Saved posts
                                        </Link>
                                        <Link
                                            href="/settings"
                                            className="block cursor-pointer px-4 py-2 text-sm text-darkest transition hover:bg-secondary-hover hover:text-primary"
                                            onClick={() =>
                                                setUserMenuOpen(false)
                                            }
                                        >
                                            Account Security
                                        </Link>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                toggleTheme();
                                                setUserMenuOpen(false);
                                            }}
                                            className="flex w-full cursor-pointer items-center justify-between px-4 py-2 text-left text-sm text-darkest transition hover:bg-secondary-hover hover:text-primary lg:hidden"
                                        >
                                            <span>Dark Mode</span>
                                            <div
                                                className={cn(
                                                    'relative inline-flex h-5 w-9 items-center rounded-full transition-colors',
                                                    isDark
                                                        ? 'bg-primary'
                                                        : 'bg-gray-300 dark:bg-gray-600',
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition',
                                                        isDark
                                                            ? 'translate-x-5'
                                                            : 'translate-x-0.5',
                                                    )}
                                                />
                                            </div>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setUserMenuOpen(false);
                                                openLogoutConfirmation();
                                            }}
                                            className="block w-full cursor-pointer px-4 py-2 text-left text-sm text-red-600 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                                        >
                                            Logout
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
}
