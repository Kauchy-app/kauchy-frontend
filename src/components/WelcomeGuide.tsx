"use client";
import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Store, User, ArrowRight } from 'lucide-react';

const KEY = 'kauchy_welcome_seen';

const SLIDES = [
    { icon: Play, title: 'Scroll Kauchs', body: 'The Feed shows videos and photos from vendors near you. Swipe up for the next one, double-tap to like, and tap a product to shop it.' },
    { icon: Store, title: 'Browse the market', body: 'Market lists everything for sale, by category. Can’t find something? Post a request and vendors come to you.' },
    { icon: User, title: 'Everything else lives in Me', body: 'Your wallet, orders, QR handover codes, saved posts and settings are all on the Me tab.' },
];

/** Three-step welcome shown once per device, the first time someone opens the app. */
export default function WelcomeGuide() {
    const [open, setOpen] = useState(false);
    const [i, setI] = useState(0);

    useEffect(() => {
        try { if (!localStorage.getItem(KEY)) setTimeout(() => setOpen(true), 900); } catch { /* storage blocked */ }
    }, []);

    const close = () => {
        setOpen(false);
        try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ }
    };

    const s = SLIDES[i];
    const Icon = s.icon;
    const last = i === SLIDES.length - 1;

    return (
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-[350] flex items-end sm:items-center justify-center">
                    <motion.div className="absolute inset-0 bg-black/55 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
                    <motion.div
                        role="dialog"
                        aria-label="Welcome to Kauchy"
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ type: 'spring', stiffness: 300, damping: 32 }}
                        className="relative w-full sm:w-[420px] bg-white dark:bg-[#14121f] rounded-t-[1.75rem] sm:rounded-[1.75rem] shadow-legacy-modal p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] overflow-hidden"
                    >
                        <button onClick={close} className="absolute top-4 right-5 text-sm font-semibold text-zinc-400 hover:text-zinc-700 dark:hover:text-white">Skip</button>
                        <AnimatePresence mode="wait">
                            <motion.div key={i} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>
                                <motion.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 16 }}
                                    className="w-16 h-16 rounded-2xl brand-gradient text-white flex items-center justify-center shadow-glow mb-5">
                                    <Icon size={28} />
                                </motion.div>
                                <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-white">{s.title}</h2>
                                <p className="mt-2 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300">{s.body}</p>
                            </motion.div>
                        </AnimatePresence>
                        <div className="mt-7 flex items-center justify-between">
                            <div className="flex gap-1.5">
                                {SLIDES.map((_, n) => (
                                    <button key={n} onClick={() => setI(n)} aria-label={`Step ${n + 1}`} className={`h-2 rounded-full transition-all ${n === i ? 'w-6 bg-blue-600' : 'w-2 bg-zinc-300 dark:bg-zinc-700'}`} />
                                ))}
                            </div>
                            <motion.button whileTap={{ scale: 0.95 }} onClick={() => (last ? close() : setI(i + 1))} className="h-11 px-5 rounded-full bg-amber-300 text-[#14112b] font-bold flex items-center gap-2">
                                {last ? 'Start exploring' : 'Next'} <ArrowRight size={16} />
                            </motion.button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
