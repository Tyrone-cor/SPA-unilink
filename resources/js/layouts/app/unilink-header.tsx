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
    SquareMenu,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface UnilinkHeaderProps {
    onToggleSidebar: () => void;
}

const mainNav = [
    { label: 'Home', href: '/' },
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
            <div className="mx-auto max-w-screen-2xl px-2 sm:px-4">
                <div className="flex h-14 items-center justify-between sm:h-16">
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
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 300 351"
                                className="!h-6 !w-6"
                                aria-hidden
                            >
                                <g
                                    transform="translate(0,351) scale(0.1,-0.1)"
                                    fill="#7bc74d"
                                    stroke="none"
                                >
                                    <path d="M60 3290 l0 -160 73 0 c117 0 206 -32 313 -111 90 -66 147 -149 190 -274 l27 -80 2 -645 c1 -355 6 -661 10 -680 23 -107 92 -270 139 -327 8 -10 33 -41 55 -69 85 -110 262 -218 436 -266 92 -26 268 -27 380 -4 98 21 261 99 330 158 85 73 169 163 190 204 11 21 26 45 32 52 7 7 13 19 13 27 0 7 4 15 8 17 15 6 51 106 72 197 18 81 20 121 18 318 l-3 226 -156 -199 c-119 -153 -158 -210 -163 -240 -34 -184 -143 -327 -312 -411 -90 -45 -95 -46 -191 -47 -83 -1 -111 3 -182 28 -47 15 -101 38 -120 51 -79 49 -174 175 -214 282 -22 57 -22 69 -28 718 -3 363 -9 676 -13 695 -22 101 -85 245 -147 335 -48 70 -191 204 -249 235 -14 7 -27 16 -30 20 -3 3 -36 21 -73 39 -100 47 -204 71 -314 71 l-93 0 0 -160z" />
                                    <path d="M2785 3416 c-91 -23 -197 -64 -203 -78 -2 -4 -9 -8 -16 -8 -23 0 -161 -98 -219 -155 -32 -32 -80 -87 -107 -123 -59 -77 -157 -271 -165 -326 -3 -22 -13 -60 -23 -85 -15 -41 -17 -102 -20 -516 -2 -260 1 -466 5 -460 25 29 81 104 98 130 10 17 39 55 65 85 26 30 69 84 96 119 l49 64 6 241 c5 223 14 304 40 361 5 11 15 39 23 62 14 41 78 138 133 201 35 41 145 115 218 147 31 14 85 31 120 37 l65 13 0 157 0 158 -37 -1 c-21 -1 -78 -11 -128 -23z" />
                                    <path d="M78 2853 c-16 -4 -18 -52 -18 -751 0 -594 3 -764 14 -832 78 -471 372 -873 786 -1074 249 -121 451 -164 715 -153 135 6 323 41 400 76 22 10 64 27 94 39 70 28 231 117 262 145 13 12 42 35 64 52 59 44 184 170 247 250 57 71 158 232 158 250 0 6 11 30 24 55 49 93 83 212 111 385 20 123 22 1555 3 1555 -7 0 -40 -13 -73 -28 -101 -48 -190 -160 -218 -277 -6 -22 -13 -303 -17 -625 -7 -634 -5 -606 -67 -795 -21 -66 -95 -204 -151 -285 -98 -140 -275 -291 -433 -368 -275 -133 -600 -145 -884 -32 -299 118 -556 393 -661 706 -53 158 -54 183 -59 854 -3 344 -7 643 -11 665 -20 127 -162 221 -286 188z" />
                                </g>
                            </svg>
                            <span className="inline-block text-primary">
                                ni
                            </span>
                            <span className="inline-block text-darkest">
                                Link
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
                                'relative hidden sm:inline-flex h-6 w-11 bg-primary cursor-pointer items-center rounded-full transition-colors focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:outline-none',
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
                                            className="flex w-full cursor-pointer items-center justify-between px-4 py-2 text-left text-sm text-darkest transition hover:bg-secondary-hover hover:text-primary sm:hidden"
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
