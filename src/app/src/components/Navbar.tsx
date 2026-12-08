"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import { Home, Store, MessageSquare, PlusSquare, Search, User, ShoppingCart, Bell, Wallet, ChevronLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUserData } from '../context/UserDataContext';
import { useNotifications } from '../context/NotificationContext';
import { formatNaira } from '@/utils/formatCurrency';
import { Badge, spring } from './ui/motion';
import { getRole, isActive, innerPage } from '@/lib/nav';

/**
 * Mobile navigation: a slim glass top bar (brand, wallet, alerts, cart) and a
 * five-slot bottom tab bar. Desktop uses <LeftNav /> instead, so both are md:hidden.
 */
export default function Navbar() {
    const { user } = useAuth();
    const pathname = usePathname();
    const { resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    const { walletBalance, cartCount, profileAvatar } = useUserData();
    const { unreadCount, notifications } = useNotifications();
    const router = useRouter();
    const inner = innerPage(pathname);
    // Unread chat alerts badge the Messages tab; everything else badges Me.
    const unreadMessages = notifications.filter(n => !n.is_read && n.notification_type === 'message').length;
    const otherUnread = Math.max(0, unreadCount - unreadMessages);

    const goBack = () => {
        if (typeof window !== 'undefined' && window.history.length > 1) router.back();
        else router.push(inner?.parent || '/');
    };
    const isVendor = getRole(user) === 'vendor';

    // The home feed is always dark; elsewhere follow the theme.
    const immersive = pathname === '/' || pathname.startsWith('/feed');
    const dark = immersive || (mounted && resolvedTheme === 'dark');
    const hideTopHeader = pathname === '/chat' || pathname === '/search';

    // Centre slot: vendors create, everyone else searches.
    const centre = isVendor
        ? { href: '/kauch/create', label: 'Create', icon: PlusSquare }
        : { href: '/search', label: 'Search', icon: Search };

    const tabs = [
        { href: '/', label: 'Feed', icon: Home, badge: 0 },
        { href: '/marketplace', label: 'Market', icon: Store, badge: 0 },
        { ...centre, badge: 0 },
        { href: '/chat', label: 'Messages', icon: MessageSquare, badge: unreadMessages },
        { href: user ? '/account' : '/signup', label: 'Me', icon: User, badge: otherUnread },
    ];

    // Tapping the tab you're already on scrolls back to the top.
    const onTabClick = (active: boolean) => (e: React.MouseEvent) => {
        if (!active) return;
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        document.querySelectorAll('main, main *').forEach(el => {
            if (el instanceof HTMLElement && el.scrollTop > 0 && getComputedStyle(el).overflowY.match(/auto|scroll/)) el.scrollTo({ top: 0, behavior: 'smooth' });
        });
    };

    const meActive = ['/account', '/profile', '/orders', '/wallet', '/bookmarks', '/inventory', '/notifications', '/cart'].some(p => isActive(pathname, p));

    const iconBtn = `relative flex items-center justify-center w-10 h-10 rounded-full transition-colors ${dark ? 'text-zinc-100 hover:bg-white/10' : 'text-zinc-700 hover:bg-black/5'}`;

    return (
        <>
            {!hideTopHeader && (
                <header
                    className={`md:hidden fixed top-0 inset-x-0 z-[100] h-[70px] px-4 flex items-center justify-between border-b ${
                        immersive ? 'bg-gradient-to-b from-black/80 to-black/40 backdrop-blur-md border-white/5' : 'glass border-black/5 dark:border-white/10'
                    }`}
                >
                    {inner ? (
                        <div className="flex items-center gap-1 min-w-0">
                            <motion.button whileTap={{ scale: 0.9 }} onClick={goBack} className={`${iconBtn} -ml-2 shrink-0`} aria-label="Go back">
                                <ChevronLeft size={24} />
                            </motion.button>
                            <motion.h1 key={inner.title} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className={`text-lg font-extrabold truncate ${dark ? 'text-white' : 'text-zinc-900'}`}>
                                {inner.title}
                            </motion.h1>
                        </div>
                    ) : (
                        <Link href="/" className="w-[128px] h-[44px] overflow-hidden flex items-center" aria-label="Kauchy home">
                            <img
                                src={dark ? '/darkmodelogo.png' : '/lightmodelogo.png'}
                                alt="Kauchy"
                                className="h-[124px] w-auto object-cover object-[30%_40%] max-w-none"
                            />
                        </Link>
                    )}

                    {user ? (
                        <div className="flex items-center gap-1">
                            <Link
                                href="/wallet"
                                className="flex items-center gap-1.5 h-9 pl-2.5 pr-3 rounded-full bg-amber-300 text-[#14112b] text-xs font-bold shadow-sm active:scale-95 transition-transform"
                                aria-label="Wallet"
                            >
                                <Wallet size={15} />
                                {formatNaira(walletBalance)}
                            </Link>
                            <Link href="/notifications" className={iconBtn} aria-label="Notifications">
                                <Bell size={21} />
                                <Badge count={unreadCount} className={dark ? 'ring-black' : ''} />
                            </Link>
                            <Link href="/cart" className={iconBtn} aria-label="Cart" data-cart-target>
                                <ShoppingCart size={21} />
                                <Badge count={cartCount} className={dark ? 'ring-black' : ''} />
                            </Link>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link href="/signup" className={`text-sm font-semibold px-3 py-2 ${dark ? 'text-zinc-100' : 'text-zinc-700'}`}>
                                Log in
                            </Link>
                            <Link href="/signup" className="text-sm font-semibold text-white bg-blue-600 px-4 py-2 rounded-full shadow-glow active:scale-95 transition-transform">
                                Join
                            </Link>
                        </div>
                    )}
                </header>
            )}

            <nav
                className={`md:hidden fixed bottom-0 inset-x-0 z-[100] border-t pb-[env(safe-area-inset-bottom)] ${
                    dark ? 'bg-black/90 backdrop-blur-xl border-white/10' : 'glass border-black/5'
                }`}
                aria-label="Primary"
            >
                <div className="max-w-[560px] mx-auto grid grid-cols-5 h-[65px] px-1">
                    {tabs.map((t, i) => {
                        const Icon = t.icon;
                        const active = t.label === 'Me' ? meActive : isActive(pathname, t.href);
                        const isCentre = i === 2;

                        if (isCentre) {
                            return (
                                <Link key={t.label} href={t.href} className="flex items-center justify-center" aria-label={t.label}>
                                    <motion.span
                                        whileTap={{ scale: 0.88 }}
                                        transition={spring}
                                        className={`flex items-center justify-center w-12 h-12 rounded-2xl shadow-glow ${active ? 'bg-amber-300 text-[#14112b]' : 'brand-gradient text-white'}`}
                                    >
                                        <Icon size={22} strokeWidth={2.4} />
                                    </motion.span>
                                </Link>
                            );
                        }

                        return (
                            <Link
                                key={t.label}
                                href={t.href}
                                onClick={onTabClick(active)}
                                aria-current={active ? 'page' : undefined}
                                className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors ${
                                    active ? (dark ? 'text-white' : 'text-blue-700') : dark ? 'text-zinc-400' : 'text-zinc-500'
                                }`}
                            >
                                {active && (
                                    <motion.span
                                        layoutId="mobile-tab-pill"
                                        transition={spring}
                                        className={`absolute top-1.5 h-8 w-14 rounded-full ${dark ? 'bg-white/10' : 'bg-blue-50'}`}
                                    />
                                )}
                                <span className="relative">
                                    {t.label === 'Me' && profileAvatar ? (
                                        <span className={`block w-6 h-6 rounded-full overflow-hidden ${active ? 'ring-2 ring-blue-500' : ''}`}>
                                            <Image src={profileAvatar} alt="" width={24} height={24} className="w-full h-full object-cover" />
                                        </span>
                                    ) : (
                                        <Icon size={22} strokeWidth={active ? 2.4 : 2} />
                                    )}
                                    <Badge count={t.badge} className={dark ? 'ring-black' : ''} />
                                </span>
                                <span className="relative text-[10px] font-semibold">{t.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}
