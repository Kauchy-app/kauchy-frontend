"use client";
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CalendarClock, Rocket } from 'lucide-react';

import { LAUNCH_AT, LAUNCH_LABEL, launchTime } from '@/lib/launch';
export { LAUNCH_AT };

function remaining(target: number) {
    const ms = Math.max(0, target - Date.now());
    const s = Math.floor(ms / 1000);
    return { done: ms === 0, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

function Unit({ value, label }: { value: number; label: string }) {
    const text = String(value).padStart(2, '0');
    return (
        <div className="flex flex-col items-center">
            <div className="relative w-16 h-[72px] sm:w-20 sm:h-24 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md overflow-hidden flex items-center justify-center">
                <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
                <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                        key={text}
                        initial={{ y: '-60%', opacity: 0 }}
                        animate={{ y: '0%', opacity: 1 }}
                        exit={{ y: '60%', opacity: 0 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        className="font-display text-3xl sm:text-5xl font-extrabold tabular-nums text-white"
                    >
                        {text}
                    </motion.span>
                </AnimatePresence>
            </div>
            <span className="mt-2 text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-zinc-400">{label}</span>
        </div>
    );
}

export default function LaunchCountdown() {
    const target = launchTime();
    const [t, setT] = useState<ReturnType<typeof remaining> | null>(null);

    useEffect(() => {
        if (target === null) return;
        setT(remaining(target));
        const id = setInterval(() => setT(remaining(target)), 1000);
        return () => clearInterval(id);
    }, [target]);

    // No launch date yet: say so instead of counting down.
    if (target === null) {
        return (
            <div className="flex flex-col items-center gap-2">
                <p className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white font-semibold">
                    <CalendarClock size={18} className="text-amber-300" /> {LAUNCH_LABEL}
                </p>
                <p className="text-sm text-zinc-400">Exact date coming soon. Join the waitlist and we’ll tell you first.</p>
            </div>
        );
    }

    // Render nothing on the server / first paint to avoid a hydration mismatch.
    if (!t) return <div className="h-[104px] sm:h-[128px]" aria-hidden />;

    if (t.done) {
        return (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-4">
                <p className="inline-flex items-center gap-2 text-amber-300 font-bold text-lg"><Rocket size={20} /> Kauchy is live!</p>
                <Link href="/" className="h-12 px-6 rounded-full bg-amber-300 text-[#14112b] font-bold inline-flex items-center">Start exploring</Link>
            </motion.div>
        );
    }

    const launchLabel = new Date(target).toLocaleString('en-NG', {
        weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos',
    });

    return (
        <div className="flex flex-col items-center" role="timer" aria-live="off">
            <p className="mb-4 text-sm text-zinc-400">Going live <span className="text-white font-semibold">{launchLabel}</span> (WAT)</p>
            <div className="flex items-start gap-2 sm:gap-3">
                {t.days > 0 && <Unit value={t.days} label="Days" />}
                <Unit value={t.hours} label="Hours" />
                <span className="text-2xl sm:text-4xl font-bold text-white/30 mt-5 sm:mt-6">:</span>
                <Unit value={t.minutes} label="Mins" />
                <span className="text-2xl sm:text-4xl font-bold text-white/30 mt-5 sm:mt-6">:</span>
                <Unit value={t.seconds} label="Secs" />
            </div>
        </div>
    );
}
