"use client";
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUp, ArrowUpRight, Store, ListTodo, Sparkles } from 'lucide-react';

/**
 * Fill these in when the pages/accounts exist. Any entry with an empty href is hidden,
 * so the footer never shows dead links.
 */
const LEGAL_LINKS: { label: string; href: string }[] = [
    { label: 'Terms of Service', href: '' },
    { label: 'Privacy Policy', href: '' },
];
const SOCIAL_LINKS: { label: string; href: string }[] = [
    { label: 'Instagram', href: 'https://www.instagram.com/kauchymart' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@kauchylimited' },
    { label: 'YouTube', href: 'https://www.youtube.com/@trykauchy' },
    { label: 'Facebook', href: 'https://www.facebook.com/share/156jUnZbJD3/' },
];
const CONTACT_EMAIL = '';

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
    {
        title: 'Explore',
        links: [
            { label: 'Kauch feed', href: '/' },
            { label: 'Marketplace', href: '/marketplace' },
            { label: 'Product requests', href: '/requests' },
            { label: 'Search', href: '/search' },
        ],
    },
    {
        title: 'Your account',
        links: [
            { label: 'Orders', href: '/orders' },
            { label: 'Wallet', href: '/wallet' },
            { label: 'Cart', href: '/cart' },
            { label: 'Saved', href: '/bookmarks' },
        ],
    },
    {
        title: 'Sell on Kauchy',
        links: [
            { label: 'Become a vendor', href: '/signup' },
            { label: 'Kauch Studio', href: '/kauch/create' },
            { label: 'Inventory', href: '/inventory' },
            { label: 'Messages', href: '/chat' },
        ],
    },
];

const linkClass =
    'group inline-flex items-center gap-1 text-sm text-zinc-600 dark:text-zinc-400 hover:text-blue-700 dark:hover:text-amber-300 transition-colors';

export default function Footer(): JSX.Element {
    const year = new Date().getFullYear();
    const legal = LEGAL_LINKS.filter(l => l.href);
    const social = SOCIAL_LINKS.filter(l => l.href);

    return (
        <footer className="relative mt-6 md:mt-10 overflow-hidden border-t border-black/5 dark:border-white/10 bg-white dark:bg-zinc-950">
            {/* CTA band */}
            <div className="max-w-[1400px] mx-auto px-4 md:px-8 pt-8 md:pt-12">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    className="brand-gradient relative overflow-hidden rounded-3xl px-6 py-7 md:px-10 md:py-9 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-5"
                >
                    <span aria-hidden className="absolute -right-6 -top-6 h-24 w-24 rotate-12 rounded-2xl bg-amber-300/90 hidden sm:block" />
                    <span aria-hidden className="absolute right-24 -bottom-8 h-16 w-16 -rotate-6 rounded-xl bg-amber-300/40 hidden sm:block" />
                    <div className="relative max-w-xl">
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                            <Sparkles size={14} /> Can't find it?
                        </p>
                        <h3 className="mt-2 font-display text-2xl md:text-3xl font-extrabold leading-tight">
                            Tell vendors what you need.
                        </h3>
                        <p className="mt-1.5 text-sm text-white/75">Post a request and let sellers come to you.</p>
                    </div>
                    <div className="relative flex flex-wrap gap-3">
                        <Link href="/requests" className="inline-flex items-center gap-2 rounded-full bg-amber-300 px-5 py-3 text-sm font-bold text-zinc-900 hover:bg-amber-200 transition-colors">
                            <ListTodo size={16} /> Post a request
                        </Link>
                        <Link href="/marketplace" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/20 transition-colors">
                            <Store size={16} /> Browse market
                        </Link>
                    </div>
                </motion.div>
            </div>

            {/* Links */}
            <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-10 md:py-14 grid grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr] gap-x-6 gap-y-10">
                <div className="col-span-2 md:col-span-1 flex flex-col gap-4">
                    <Link href="/" aria-label="Kauchy home" className="w-[140px] h-[48px] overflow-hidden flex items-center">
                        <img src="/lightmodelogo.png" alt="Kauchy" className="h-[134px] w-auto object-cover object-[30%_40%] max-w-none dark:hidden" />
                        <img src="/darkmodelogo.png" alt="Kauchy" className="h-[134px] w-auto object-cover object-[30%_40%] max-w-none hidden dark:block" />
                    </Link>
                    <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-xs">
                        The marketplace where buyers and vendors meet. Watch Kauchs, shop from local sellers, pay from your wallet and collect with a QR code.
                    </p>
                    {CONTACT_EMAIL && (
                        <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>{CONTACT_EMAIL}</a>
                    )}
                    {social.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {social.map(s => (
                                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer"
                                   className="inline-flex items-center gap-1 rounded-full border border-black/10 dark:border-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-blue-600 hover:text-blue-700 dark:hover:border-amber-300 dark:hover:text-amber-300 transition-colors">
                                    {s.label} <ArrowUpRight size={12} />
                                </a>
                            ))}
                        </div>
                    )}
                </div>

                {COLUMNS.map(col => (
                    <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
                        <h4 className="font-display text-sm font-bold text-zinc-900 dark:text-white mb-1">{col.title}</h4>
                        {col.links.map(l => (
                            <Link key={l.href + l.label} href={l.href} className={linkClass}>
                                <span className="relative">
                                    {l.label}
                                    <span className="absolute left-0 -bottom-0.5 h-px w-0 bg-current transition-all duration-200 group-hover:w-full" />
                                </span>
                            </Link>
                        ))}
                    </nav>
                ))}
            </div>

            {/* Bottom bar */}
            <div className="border-t border-black/5 dark:border-white/10">
                <div className="max-w-[1400px] mx-auto px-4 md:px-8 py-5 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                    <p>&copy; {year} Kauchy. Made in Nigeria.</p>
                    <div className="flex items-center gap-4">
                        {legal.map(l => (
                            <Link key={l.label} href={l.href} className="hover:text-blue-700 dark:hover:text-amber-300 transition-colors">{l.label}</Link>
                        ))}
                        <motion.button
                            type="button"
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.92 }}
                            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 dark:bg-white/10 px-3 py-1.5 font-semibold text-zinc-700 dark:text-zinc-200"
                        >
                            <ArrowUp size={14} /> Back to top
                        </motion.button>
                    </div>
                </div>
            </div>
        </footer>
    );
}
