"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { CornerDownLeft, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ME_LINKS, PRIMARY_NAV, getRole } from '@/lib/nav';

/**
 * Quick-jump menu: press Ctrl/⌘ + K (or "/") anywhere to jump to any page,
 * or type a product name and press Enter to search the market.
 * Also opens from the "open-quick-jump" window event (used by the sidebar button).
 */
export default function QuickJump() {
    const router = useRouter();
    const pathname = usePathname();
    const { user } = useAuth();
    const isVendor = getRole(user) === 'vendor';
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState('');
    const [sel, setSel] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName) || (e.target as HTMLElement)?.isContentEditable;
            if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
                e.preventDefault();
                setOpen(o => !o);
            } else if (e.key === 'Escape') setOpen(false);
        };
        const onOpen = () => setOpen(true);
        window.addEventListener('keydown', onKey);
        window.addEventListener('open-quick-jump', onOpen);
        return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('open-quick-jump', onOpen); };
    }, []);

    useEffect(() => { setOpen(false); }, [pathname]);
    useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => inputRef.current?.focus(), 30); } }, [open]);

    const pages = useMemo(() => {
        const seen = new Set<string>();
        return [...PRIMARY_NAV, ...ME_LINKS]
            .filter(i => (!i.vendorOnly || isVendor) && (!i.authOnly || user))
            .filter(i => (seen.has(i.href) ? false : (seen.add(i.href), true)));
    }, [isVendor, user]);

    const term = q.trim().toLowerCase();
    const matches = pages.filter(p => !term || p.label.toLowerCase().includes(term) || ('sub' in p && (p as any).sub.toLowerCase().includes(term)));
    const items = [
        ...matches.map(p => ({ key: p.href, label: p.label, sub: (p as any).sub as string | undefined, icon: p.icon, go: () => router.push(p.href) })),
        ...(term ? [{ key: 'search', label: `Search the market for “${q.trim()}”`, sub: undefined, icon: Search, go: () => router.push(`/search?q=${encodeURIComponent(q.trim())}`) }] : []),
    ];

    const run = (i: number) => { const it = items[i]; if (it) { setOpen(false); it.go(); } };

    return (
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[400] flex items-start justify-center pt-[12vh] px-4">
                    <motion.div className="absolute inset-0 bg-black/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
                    <motion.div
                        role="dialog"
                        aria-label="Quick jump"
                        initial={{ opacity: 0, y: -12, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="relative w-full max-w-lg rounded-[1.5rem] bg-white dark:bg-[#14121f] shadow-legacy-modal overflow-hidden"
                    >
                        <div className="flex items-center gap-3 px-4 border-b border-black/5 dark:border-white/10">
                            <Search size={18} className="text-zinc-400 shrink-0" />
                            <input
                                ref={inputRef}
                                value={q}
                                onChange={e => { setQ(e.target.value); setSel(0); }}
                                onKeyDown={e => {
                                    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, items.length - 1)); }
                                    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)); }
                                    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
                                }}
                                placeholder="Go to a page or search products…"
                                className="flex-1 h-14 bg-transparent text-[15px] text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none"
                            />
                            <kbd className="text-[10px] font-bold text-zinc-400 border border-black/10 dark:border-white/10 rounded-md px-1.5 py-0.5">ESC</kbd>
                        </div>
                        <ul className="max-h-[50vh] overflow-y-auto p-2 custom-scrollbar">
                            {items.map((it, i) => {
                                const Icon = it.icon;
                                const on = i === sel;
                                return (
                                    <li key={it.key}>
                                        <button
                                            onMouseEnter={() => setSel(i)}
                                            onClick={() => run(i)}
                                            className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left ${on ? 'text-blue-700 dark:text-white' : 'text-zinc-700 dark:text-zinc-300'}`}
                                        >
                                            {on && <motion.span layoutId="qj-sel" className="absolute inset-0 rounded-xl bg-blue-50 dark:bg-white/10" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                                            <span className="relative w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-300 flex items-center justify-center shrink-0"><Icon size={17} /></span>
                                            <span className="relative flex-1 min-w-0">
                                                <span className="block text-sm font-semibold truncate">{it.label}</span>
                                                {it.sub && <span className="block text-xs text-zinc-500 dark:text-zinc-400 truncate">{it.sub}</span>}
                                            </span>
                                            {on && <CornerDownLeft size={14} className="relative text-zinc-400" />}
                                        </button>
                                    </li>
                                );
                            })}
                            {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-zinc-500">No matching pages</li>}
                        </ul>
                        <div className="px-4 py-2.5 border-t border-black/5 dark:border-white/10 text-[11px] text-zinc-400 flex gap-4">
                            <span>↑↓ to move</span><span>Enter to open</span><span>Ctrl/⌘ K or / to toggle</span>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
