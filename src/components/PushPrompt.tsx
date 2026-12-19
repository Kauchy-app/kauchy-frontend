"use client";

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, X, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { enablePush, getPushState, syncPush } from '@/lib/push';

const DISMISS_KEY = 'kauchy_push_prompt_dismissed_at';
const DISMISS_FOR_MS = 1000 * 60 * 60 * 24 * 14; // ask again after 2 weeks
const SHOW_AFTER_MS = 20_000;                     // don't ambush people on arrival
const HIDDEN_ON = ['/waitlist', '/signup', '/notifications'];

/**
 * A gentle, dismissible ask to turn on push notifications for signed-in users.
 * The browser's own permission dialog only appears after they tap "Turn on".
 * Also re-links an already-allowed device to whoever signs in.
 */
export default function PushPrompt() {
    const { user } = useAuth();
    const pathname = usePathname() || '/';
    const [show, setShow] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (user?.access) syncPush(user.access).catch(() => undefined);
    }, [user?.access]);

    useEffect(() => {
        setShow(false);
        if (!user?.access) return;
        if (HIDDEN_ON.some(p => pathname === p || pathname.startsWith(p + '/'))) return;
        const last = Number(localStorage.getItem(DISMISS_KEY) || 0);
        if (Date.now() - last < DISMISS_FOR_MS) return;
        let cancelled = false;
        const t = setTimeout(async () => {
            const s = await getPushState();
            if (!cancelled && s === 'off' && Notification.permission === 'default') setShow(true);
        }, SHOW_AFTER_MS);
        return () => { cancelled = true; clearTimeout(t); };
    }, [user?.access, pathname]);

    const dismiss = () => {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
        setShow(false);
    };

    const turnOn = async () => {
        if (!user) return;
        setBusy(true);
        try { await enablePush(user.access); } catch { /* permission dialog closed or failed */ }
        setBusy(false);
        dismiss();
    };

    return (
        <AnimatePresence>
            {show && (
                <motion.div
                    role="dialog"
                    aria-label="Turn on notifications"
                    initial={{ opacity: 0, y: 24, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 24, scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="fixed z-[60] left-3 right-3 bottom-20 md:left-auto md:right-6 md:bottom-6 md:w-[360px] p-4 rounded-2xl bg-white dark:bg-[#15132a] border border-black/5 dark:border-white/10 shadow-2xl"
                >
                    <button onClick={dismiss} aria-label="Close" className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10">
                        <X size={16} />
                    </button>
                    <div className="flex items-start gap-3 pr-6">
                        <motion.span
                            className="w-10 h-10 rounded-xl bg-amber-300 text-[#14112b] flex items-center justify-center shrink-0"
                            animate={{ rotate: [0, -14, 12, -8, 6, 0] }}
                            transition={{ duration: 0.9, delay: 0.3 }}
                        >
                            <BellRing size={20} />
                        </motion.span>
                        <div>
                            <p className="font-semibold text-zinc-900 dark:text-white">Don’t miss a message</p>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">Get a heads-up for new chats, orders and payments, even when Kauchy is closed.</p>
                        </div>
                    </div>
                    <div className="mt-4 flex justify-end gap-2">
                        <button onClick={dismiss} className="h-9 px-4 rounded-full text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10">Not now</button>
                        <button onClick={turnOn} disabled={busy} className="h-9 px-4 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60">
                            {busy && <Loader2 size={14} className="animate-spin" />} Turn on
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
