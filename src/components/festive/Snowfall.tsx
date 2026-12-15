"use client";
import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useFestive } from './useFestive';

/** Light snowfall overlay. Place inside a `relative overflow-hidden` parent. */
export default function Snowfall({ count = 28, className = '' }: { count?: number; className?: string }) {
    const festive = useFestive();
    const reduce = useReducedMotion();
    const flakes = useMemo(
        () => Array.from({ length: count }, (_, i) => ({
            left: (i * 37) % 100 + ((i * 13) % 7) / 10,
            size: 3 + ((i * 7) % 5),
            delay: (i * 0.53) % 8,
            duration: 7 + ((i * 11) % 7),
            drift: ((i % 2 ? 1 : -1) * (8 + (i * 5) % 18)),
            opacity: 0.35 + ((i * 3) % 5) / 10,
        })),
        [count],
    );
    if (!festive || reduce) return null;
    return (
        <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
            {flakes.map((f, i) => (
                <motion.span
                    key={i}
                    className="absolute rounded-full bg-white"
                    style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: f.opacity, filter: 'blur(0.3px)' }}
                    animate={{ top: ['-4%', '104%'], x: [0, f.drift, 0] }}
                    transition={{ duration: f.duration, delay: f.delay, repeat: Infinity, ease: 'linear' }}
                />
            ))}
        </div>
    );
}
