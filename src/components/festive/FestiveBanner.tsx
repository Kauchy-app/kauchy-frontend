"use client";
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Gift, X } from 'lucide-react';
import { useFestive } from './useFestive';

const KEY = 'kauchy_festive_banner_closed_2026';

export default function FestiveBanner() {
    const festive = useFestive();
    const [closed, setClosed] = useState(true);
    useEffect(() => { setClosed(localStorage.getItem(KEY) === '1'); }, []);

    const show = festive && !closed;
    return (
        <AnimatePresence initial={false}>
            {show && (
                <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    className="overflow-hidden"
                >
                    <div className="mb-4 flex items-center gap-3 rounded-2xl bg-amber-300 text-zinc-900 px-4 py-3">
                        <span className="h-9 w-9 shrink-0 rounded-xl bg-[#1a00ac] text-amber-300 flex items-center justify-center"><Gift size={18} /></span>
                        <p className="flex-1 text-sm font-semibold leading-snug">
                            Christmas on Kauchy 🎄 <span className="font-normal">Find gifts from vendors near you.</span>
                        </p>
                        <a href="#products" className="hidden sm:inline-flex rounded-full bg-[#1a00ac] text-white text-xs font-bold px-4 py-2 hover:bg-[#2a12c9] transition-colors">Shop gifts</a>
                        <button
                            type="button"
                            aria-label="Close Christmas banner"
                            onClick={() => { localStorage.setItem(KEY, '1'); setClosed(true); }}
                            className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
