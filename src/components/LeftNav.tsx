"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { User, LogIn, UserPlus, ShoppingCart, Wallet, Bell, Command } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUserData } from '../context/UserDataContext';
import { useNotifications } from '../context/NotificationContext';
import { formatNaira } from '@/utils/formatCurrency';
import { PRIMARY_NAV, getRole, isActive } from '@/lib/nav';
import { Badge, spring } from './ui/motion';

/**
 * Desktop navigation rail. Collapsed to icons (72px) and expands on hover to
 * show labels, followed Kauchs, wallet and account. It stays collapsed at every
 * screen size and expands over the page on hover, so content never shifts.
 */
export default function LeftNav() {
    const { user } = useAuth();
    const pathname = usePathname();
    const { walletBalance, cartCount, profileAvatar } = useUserData();
    const { unreadCount } = useNotifications();
    const isVendor = getRole(user) === 'vendor';
    // The video feed is always dark, so the rail goes dark with it.
    const immersive = pathname === '/' || pathname.startsWith('/feed');

    // Kauchs the user follows (GET /kauch/following/).
    const [following, setFollowing] = useState<{ id: number; name: string; avatar_url?: string }[]>([]);

    useEffect(() => {
        if (!user?.access) return;
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/kauch/following/`, {
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.access}` },
        })
            .then(r => (r.ok ? r.json() : null))
            .then(d => { if (Array.isArray(d)) setFollowing(d); })
            .catch(() => { });
    }, [user]);

    const items = [
        ...PRIMARY_NAV.filter(i => !i.vendorOnly || isVendor).map(i => ({ ...i, badge: 0 })),
        ...(user
            ? [
                { href: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
                { href: '/cart', label: 'Cart', icon: ShoppingCart, badge: cartCount },
            ]
            : []),
    ];

    const row = 'relative flex items-center gap-4 rounded-2xl h-12 px-3 transition-colors';
    const label = 'whitespace-nowrap text-sm font-semibold opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200';

    const meActive = ['/account', '/profile', '/orders', '/wallet', '/bookmarks', '/inventory'].some(p => isActive(pathname, p));

    return (
        <aside className={`group hidden md:flex fixed top-0 left-0 h-screen w-[72px] hover:w-[244px] z-[100] flex-col py-4 overflow-hidden bg-white/85 dark:bg-[#0b0a14]/90 backdrop-blur-xl border-r border-black/5 dark:border-white/10 transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:shadow-legacy-modal ${immersive ? 'dark' : ''}`}>
            <Link href="/" className="flex items-center h-12 px-4 mb-6 shrink-0" aria-label="Kauchy home">
                <span className="flex group-hover:hidden">
                    <img src="/logo.png" alt="Kauchy" className="h-9 w-9 object-contain dark:hidden" />
                    <img src="/logo-dark.png" alt="Kauchy" className="h-9 w-9 object-contain hidden dark:block" />
                </span>
                <div className="hidden group-hover:flex w-[144px] h-12 overflow-hidden items-center">
                    <img src="/lightmodelogo.png" alt="Kauchy" className="h-[140px] w-auto object-cover object-[30%_40%] max-w-none dark:hidden" />
                    <img src="/darkmodelogo.png" alt="Kauchy" className="h-[140px] w-auto object-cover object-[30%_40%] max-w-none hidden dark:block" />
                </div>
            </Link>

            <div className="px-3 mb-3 shrink-0">
                <button
                    onClick={() => window.dispatchEvent(new Event('open-quick-jump'))}
                    title="Quick jump (Ctrl/⌘ K)"
                    className="relative w-full flex items-center gap-4 rounded-2xl h-11 px-3 bg-black/[0.04] dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                >
                    <Command size={20} className="shrink-0" />
                    <span className={`${label} flex-1 text-left font-medium`}>Jump to…</span>
                    <kbd className={`${label} text-[10px] font-bold border border-black/10 dark:border-white/15 rounded-md px-1.5 py-0.5`}>Ctrl K</kbd>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide">
                <nav className="flex flex-col gap-1 px-3" aria-label="Primary">
                    {items.map(item => {
                        const Icon = item.icon;
                        const active = isActive(pathname, item.href);
                        const isCreate = item.href === '/kauch/create';
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                title={item.label}
                                {...(item.href === '/cart' ? { 'data-cart-target': true } : {})}
                                className={`${row} ${
                                    isCreate
                                        ? 'brand-gradient text-white shadow-glow my-1'
                                        : active
                                            ? 'text-blue-700 dark:text-white'
                                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/5'
                                }`}
                            >
                                {active && !isCreate && (
                                    <motion.span layoutId="rail-pill" transition={spring} className="absolute inset-0 rounded-2xl bg-blue-50 dark:bg-white/10" />
                                )}
                                {active && !isCreate && (
                                    <motion.span layoutId="rail-bar" transition={spring} className="absolute -left-3 top-2.5 bottom-2.5 w-1 rounded-r-full bg-blue-600 dark:bg-amber-300" />
                                )}
                                <span className="relative shrink-0">
                                    <Icon size={22} strokeWidth={active ? 2.4 : 2} />
                                    <Badge count={item.badge} />
                                </span>
                                <span className={`relative ${label}`}>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                {following.length > 0 && (
                    <div className="mt-4 pt-4 px-3 border-t border-black/5 dark:border-white/10">
                        <p className={`px-3 mb-1 text-[11px] uppercase tracking-wider text-zinc-400 ${label}`}>Following</p>
                        {following.map(k => (
                            <Link
                                key={k.id}
                                href={`/kauch/${k.id}`}
                                title={k.name}
                                className={`${row} text-zinc-600 dark:text-zinc-300 hover:bg-black/[0.04] dark:hover:bg-white/5`}
                            >
                                <span className="w-8 h-8 -ml-1 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-amber-300 p-[2px] shrink-0">
                                    <span className="w-full h-full rounded-full overflow-hidden bg-white dark:bg-zinc-900 flex items-center justify-center">
                                        {k.avatar_url
                                            ? <Image src={k.avatar_url} alt={k.name} width={32} height={32} className="w-full h-full object-cover" />
                                            : <span className="text-xs font-bold text-blue-700 dark:text-blue-200">{k.name.charAt(0).toUpperCase()}</span>}
                                    </span>
                                </span>
                                <span className={label}>{k.name}</span>
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            {user ? (
                <div className="flex flex-col gap-1 px-3 pt-3 border-t border-black/5 dark:border-white/10">
                    <Link href="/wallet" title="Wallet" className={`${row} text-amber-600 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-300/10`}>
                        <Wallet size={22} className="shrink-0" />
                        <span className={label}>{formatNaira(walletBalance)}</span>
                    </Link>
                    <Link href="/account" title="Me" className={`${row} ${meActive ? 'bg-blue-50 dark:bg-white/10' : 'hover:bg-black/[0.04] dark:hover:bg-white/5'}`}>
                        <span className="w-8 h-8 -ml-1 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-700 shrink-0 flex items-center justify-center ring-2 ring-white dark:ring-zinc-900">
                            {profileAvatar
                                ? <Image src={profileAvatar} alt="" width={32} height={32} className="w-full h-full object-cover" />
                                : <User size={16} className="text-zinc-500 dark:text-zinc-300" />}
                        </span>
                        <span className={`${label} text-zinc-800 dark:text-zinc-100`}>Me</span>
                    </Link>
                </div>
            ) : (
                <div className="flex flex-col gap-2 px-3">
                    <Link href="/signup" title="Log in" className={`${row} text-zinc-700 dark:text-zinc-200 hover:bg-black/[0.04] dark:hover:bg-white/5`}>
                        <LogIn size={22} className="shrink-0" />
                        <span className={label}>Log in</span>
                    </Link>
                    <Link href="/signup" title="Join Kauchy" className={`${row} brand-gradient text-white shadow-glow`}>
                        <UserPlus size={22} className="shrink-0" />
                        <span className={label}>Join Kauchy</span>
                    </Link>
                </div>
            )}
        </aside>
    );
}
