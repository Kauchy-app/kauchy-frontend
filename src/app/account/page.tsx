"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import { Moon, Sun, LogOut, ChevronRight, Plus, Package, Store } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AuthWall } from '@/context/AuthGateContext';
import { useUserData } from '@/context/UserDataContext';
import { formatNairaFixed } from '@/utils/formatCurrency';
import { ME_LINKS, getRole } from '@/lib/nav';
import { CountUp, Stagger, StaggerItem, spring } from '@/components/ui/motion';

/** "Me" hub: one place for orders, wallet, saved items, vendor tools and settings. */
export default function AccountPage() {
    const { user, logout, loading } = useAuth();
    const { theme, setTheme, systemTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const currentTheme = theme === 'system' ? systemTheme : theme;

    const { walletBalance, cartCount, profile } = useUserData();
    const [ordersCount, setOrdersCount] = useState<number | null>(null);
    const isVendor = getRole(user) === 'vendor';

    useEffect(() => {
        if (!user?.access) return;
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/my_orders/`, {
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.access}` },
        })
            .then(r => (r.ok ? r.json() : null))
            .then(d => { if (Array.isArray(d)) setOrdersCount(d.length); })
            .catch(() => {});
    }, [user]);

    if (!user) return <AuthWall reason="view your account" loading={loading} />;

    const username = profile?.username || user?.user?.username || user?.username || 'User';
    const role = profile?.role || user?.user?.role || user?.role || '';
    const university = profile?.institute || profile?.university || '';
    const avatar = profile?.profile_url || profile?.pfp || '/placeholder.svg';

    const links = ME_LINKS.filter(l => (l.vendorOnly ? isVendor : true) && !['/wallet', '/orders', '/cart'].includes(l.href));
    const isDark = mounted && currentTheme === 'dark';

    return (
        <main className="relative min-h-[calc(100dvh-135px)] md:min-h-screen chat-bg">
            <Stagger className="max-w-[680px] mx-auto px-4 py-6 sm:py-10 flex flex-col gap-4">
                {/* Identity */}
                <StaggerItem className="flex items-center gap-4">
                    <div className="relative w-[72px] h-[72px] rounded-full p-[3px] bg-gradient-to-br from-blue-600 via-blue-500 to-amber-300 shrink-0">
                        <div className="w-full h-full rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800 ring-2 ring-white dark:ring-[#0b0a14]">
                            <Image src={avatar} alt={username} width={72} height={72} className="w-full h-full object-cover" />
                        </div>
                    </div>
                    <div className="min-w-0 flex-1">
                        <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-white truncate">{username}</h1>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                            {role && (
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide bg-blue-600 text-white">{role}</span>
                            )}
                            {university && <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{university}</span>}
                        </div>
                    </div>
                    <Link href="/profile" className="shrink-0 text-sm font-semibold text-blue-700 dark:text-blue-300 px-3 py-2 rounded-full hover:bg-blue-50 dark:hover:bg-white/5">
                        Edit
                    </Link>
                </StaggerItem>

                {/* Wallet card */}
                <StaggerItem>
                    <Link href="/wallet" className="group relative block overflow-hidden rounded-[1.5rem] brand-gradient text-white p-5 shadow-glow">
                        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-amber-300/25 blur-2xl" />
                        <div className="absolute right-6 bottom-5 grid grid-cols-2 gap-1.5 opacity-90">
                            <span className="w-3 h-3 rounded-[3px] bg-amber-300" />
                            <span />
                            <span />
                            <span className="w-3 h-3 rounded-[3px] bg-amber-300" />
                        </div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-white/70">Wallet balance</p>
                        <p className="mt-1 text-3xl font-extrabold font-display">
                            <CountUp value={walletBalance} format={formatNairaFixed} />
                        </p>
                        <span className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white text-blue-700 text-sm font-bold group-hover:bg-amber-300 group-hover:text-[#14112b] transition-colors">
                            <Plus size={16} strokeWidth={3} /> Top up
                        </span>
                    </Link>
                </StaggerItem>

                {/* Quick tiles */}
                <StaggerItem className="grid grid-cols-2 gap-3">
                    <Link href="/orders" className="rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 p-4 shadow-legacy-card hover:shadow-legacy-hover hover:-translate-y-0.5 transition-all">
                        <Package size={20} className="text-blue-600 dark:text-blue-300" />
                        <p className="mt-3 text-2xl font-extrabold text-zinc-900 dark:text-white leading-none">{ordersCount ?? '–'}</p>
                        <p className="mt-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">Orders</p>
                    </Link>
                    <Link href="/cart" className="rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 p-4 shadow-legacy-card hover:shadow-legacy-hover hover:-translate-y-0.5 transition-all">
                        <Store size={20} className="text-amber-600 dark:text-amber-300" />
                        <p className="mt-3 text-2xl font-extrabold text-zinc-900 dark:text-white leading-none">{cartCount}</p>
                        <p className="mt-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">In cart</p>
                    </Link>
                </StaggerItem>

                {/* Links */}
                <StaggerItem className="rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 overflow-hidden shadow-legacy-card">
                    {links.map((l, i) => {
                        const Icon = l.icon;
                        return (
                            <Link
                                key={l.href}
                                href={l.href}
                                className={`group flex items-center gap-3.5 px-4 py-3.5 hover:bg-blue-50/60 dark:hover:bg-white/[0.04] transition-colors ${i ? 'border-t border-black/5 dark:border-white/[0.06]' : ''}`}
                            >
                                <span className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                    <Icon size={19} className="text-blue-600 dark:text-blue-300" />
                                </span>
                                <span className="flex-1 min-w-0">
                                    <span className="block text-sm font-semibold text-zinc-800 dark:text-zinc-100">{l.label}</span>
                                    <span className="block text-xs text-zinc-500 dark:text-zinc-400 truncate">{l.sub}</span>
                                </span>
                                <ChevronRight size={18} className="text-zinc-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                            </Link>
                        );
                    })}

                    <div className="flex items-center gap-3.5 px-4 py-3.5 border-t border-black/5 dark:border-white/[0.06]">
                        <span className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center shrink-0">
                            {isDark ? <Sun size={19} className="text-amber-400" /> : <Moon size={19} className="text-blue-600" />}
                        </span>
                        <span className="flex-1">
                            <span className="block text-sm font-semibold text-zinc-800 dark:text-zinc-100">Dark mode</span>
                            <span className="block text-xs text-zinc-500 dark:text-zinc-400">Switch the app appearance</span>
                        </span>
                        {mounted && (
                            <button
                                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                                role="switch"
                                aria-checked={isDark}
                                aria-label="Toggle dark mode"
                                className={`relative w-12 h-7 rounded-full transition-colors shrink-0 flex items-center px-1 ${isDark ? 'bg-blue-600 justify-end' : 'bg-zinc-300 justify-start'}`}
                            >
                                <motion.span layout transition={spring} className="w-5 h-5 bg-white rounded-full shadow" />
                            </button>
                        )}
                    </div>
                </StaggerItem>

                <StaggerItem>
                    <button
                        onClick={logout}
                        className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl text-red-600 dark:text-red-400 font-semibold hover:bg-red-500/10 transition-colors"
                    >
                        <LogOut size={18} /> Log out
                    </button>
                </StaggerItem>
            </Stagger>
        </main>
    );
}
