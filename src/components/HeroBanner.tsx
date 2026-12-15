"use client";
import React, { useEffect, useState } from 'react';
import Snowfall from '@/components/festive/Snowfall';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ShieldCheck, QrCode, ListTodo, Store, Gift, TreePine } from 'lucide-react';
import ChristmasScene from '@/components/festive/ChristmasScene';
import { useFestive } from '@/components/festive/useFestive';

/**
 * Marketplace hero. Every slide describes something Kauchy actually does and
 * links to a real page, instead of generic stock-photo promotions.
 */
const baseSlides = [
    {
        tag: 'Your local market',
        title: ['Buy from vendors', 'around you'],
        body: 'Browse what vendors near you are selling, then chat with them before you buy.',
        cta: { label: 'Start browsing', href: '#products' },
        icon: Store,
    },
    {
        tag: 'Safe handover',
        title: ['Pay with your wallet,', 'confirm with a QR scan'],
        body: 'Top up with Paystack, check out in one tap, and scan the order QR when you meet the vendor.',
        cta: { label: 'Open wallet', href: '/wallet' },
        icon: QrCode,
    },
    {
        tag: 'Can’t find it?',
        title: ['Post a request.', 'Let vendors come to you.'],
        body: 'Describe what you need and vendors can respond with an offer.',
        cta: { label: 'Make a request', href: '/requests' },
        icon: ListTodo,
    },
];

/** Shown first while the festive window is open (see src/lib/season.ts). */
const christmasSlide = {
    tag: 'Christmas on Kauchy 🎄',
    title: ['Find gifts from', 'vendors around you'],
    body: 'Christmas items and gift ideas from vendors near you. Order early and collect before the holidays.',
    cta: { label: 'Shop Christmas', href: '#products' },
    icon: Gift,
    category: 'christmas',
};

export default function HeroBanner() {
    const festive = useFestive();
    const slides = festive ? [christmasSlide, ...baseSlides] : baseSlides;
    const [i, setI] = useState(0);
    const [paused, setPaused] = useState(false);
    const reduce = useReducedMotion();

    useEffect(() => {
        if (paused || reduce) return;
        const t = setInterval(() => setI(p => (p + 1) % slides.length), 6000);
        return () => clearInterval(t);
    }, [paused, reduce, slides.length]);

    const s = slides[i];
    const Icon = s.icon;
    const xmas = (s as { category?: string }).category === 'christmas';

    return (
        <section
            className="relative overflow-hidden rounded-[1.75rem] brand-gradient text-white mb-8 min-h-[260px] sm:min-h-[300px]"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            aria-roledescription="carousel"
        >
            <AnimatePresence>{xmas && <ChristmasScene key="xmas" />}</AnimatePresence>
            <Snowfall count={xmas ? 45 : 22} />
            {/* Ambient shapes echoing the logo's marigold squares (hidden behind the Christmas scene) */}
            <motion.div className="absolute inset-0" animate={{ opacity: xmas ? 0 : 1 }} transition={{ duration: 0.4 }}>
            <motion.div
                className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-blue-400/30 blur-3xl"
                animate={reduce ? undefined : { scale: [1, 1.15, 1] }}
                transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.span
                className="hidden sm:block absolute right-[12%] top-[18%] w-20 h-20 rounded-xl bg-amber-300 shadow-[0_20px_40px_rgba(255,219,92,0.35)]"
                animate={reduce ? undefined : { y: [0, -10, 0], rotate: [0, 6, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.span
                className="absolute right-5 top-5 sm:right-[24%] sm:top-auto sm:bottom-[14%] w-6 h-6 sm:w-12 sm:h-12 rounded-md sm:rounded-lg bg-amber-300/90"
                animate={reduce ? undefined : { y: [0, 8, 0], rotate: [0, -8, 0] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
            />
            <div className="hidden sm:flex absolute right-[10%] bottom-[16%] w-24 h-24 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 items-center justify-center">
                <AnimatePresence mode="wait">
                    <motion.span key={i} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}>
                        <Icon size={40} />
                    </motion.span>
                </AnimatePresence>
            </div>
            </motion.div>

            <div className="relative z-10 p-6 sm:p-10 max-w-xl">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    >
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold backdrop-blur">
                            {xmas ? <TreePine size={14} className="text-emerald-300" /> : <ShieldCheck size={14} className="text-amber-300" />} {s.tag}
                        </span>
                        <h1 className="mt-4 text-3xl sm:text-[2.6rem] leading-[1.05] font-extrabold">
                            {s.title[0]}
                            <br />
                            <span className="text-amber-300">{s.title[1]}</span>
                        </h1>
                        <p className="mt-3 text-sm sm:text-base text-white/80 max-w-md">{s.body}</p>
                        <Link
                            href={s.cta.href}
                            onClick={() => {
                                const cat = (s as { category?: string }).category;
                                if (cat) window.dispatchEvent(new CustomEvent('kauchy:select-category', { detail: cat }));
                            }}
                            className="group mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-full bg-amber-300 text-[#14112b] text-sm font-bold hover:bg-white transition-colors"
                        >
                            {s.cta.label}
                            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </motion.div>
                </AnimatePresence>
            </div>

            <div className="absolute left-6 sm:left-10 bottom-5 z-10 flex gap-2">
                {slides.map((_, n) => (
                    <button key={n} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`} className={`h-1.5 rounded-full overflow-hidden ${xmas ? 'bg-[#7A0019]/25' : 'bg-white/30'}`} style={{ width: n === i ? 32 : 12, transition: 'width .3s' }}>
                        {n === i && !paused && !reduce && (
                            <motion.span className={`block h-full ${xmas ? 'bg-[#B3001B]' : 'bg-white'}`} initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 6, ease: 'linear' }} />
                        )}
                        {n === i && (paused || reduce) && <span className={`block h-full w-full ${xmas ? 'bg-[#B3001B]' : 'bg-white'}`} />}
                    </button>
                ))}
            </div>
        </section>
    );
}
