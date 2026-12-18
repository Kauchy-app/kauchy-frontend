"use client";
import React, { useEffect, useRef } from 'react';
import { motion, useInView, useMotionValue, useReducedMotion, animate, type HTMLMotionProps } from 'framer-motion';

export const spring = { type: 'spring' as const, stiffness: 420, damping: 32 };
export const softSpring = { type: 'spring' as const, stiffness: 260, damping: 28 };
export const easeOut = [0.16, 1, 0.3, 1] as const;

/** Fades + lifts content in when it enters the viewport. */
export function FadeIn({ delay = 0, y = 12, className, children, ...rest }: HTMLMotionProps<'div'> & { delay?: number; y?: number }) {
    const reduce = useReducedMotion();
    return (
        <motion.div
            initial={reduce ? false : { opacity: 0, y }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, ease: easeOut, delay }}
            className={className}
            {...rest}
        >
            {children}
        </motion.div>
    );
}

/** Parent that staggers its <StaggerItem> children in. */
export function Stagger({ className, children, gap = 0.05, ...rest }: HTMLMotionProps<'div'> & { gap?: number }) {
    return (
        <motion.div
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
            className={className}
            {...rest}
        >
            {children}
        </motion.div>
    );
}

export const staggerItem = {
    hidden: { opacity: 0, y: 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: easeOut } },
};

export function StaggerItem({ className, children, ...rest }: HTMLMotionProps<'div'>) {
    return (
        <motion.div variants={staggerItem} className={className} {...rest}>
            {children}
        </motion.div>
    );
}

/** Button with a tactile press. */
export const Pressable = React.forwardRef<HTMLButtonElement, HTMLMotionProps<'button'>>(function Pressable({ className, children, ...rest }, ref) {
    return (
        <motion.button ref={ref} whileTap={{ scale: 0.96 }} whileHover={{ y: -1 }} transition={spring} className={className} {...rest}>
            {children}
        </motion.button>
    );
});

/** Animated number (e.g. wallet balance). */
export function CountUp({ value, format = (n: number) => Math.round(n).toLocaleString(), className }: { value: number; format?: (n: number) => string; className?: string }) {
    const ref = useRef<HTMLSpanElement>(null);
    const mv = useMotionValue(0);
    const inView = useInView(ref, { once: true });
    const reduce = useReducedMotion();

    useEffect(() => {
        if (!inView) return;
        if (reduce) {
            if (ref.current) ref.current.textContent = format(value);
            return;
        }
        const controls = animate(mv, value, {
            duration: 0.9,
            ease: easeOut,
            onUpdate: v => { if (ref.current) ref.current.textContent = format(v); },
        });
        return () => controls.stop();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value, inView, reduce]);

    return <span ref={ref} className={className}>{format(0)}</span>;
}

/** Count badge that pops whenever its number changes. */
export function Badge({ count, className = '' }: { count: number; className?: string }) {
    if (!count) return null;
    return (
        <motion.span
            key={count}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 600, damping: 18 }}
            className={`absolute -top-1.5 -right-1.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-amber-300 text-[#14112b] text-[10px] font-bold ring-2 ring-white dark:ring-[#0b0a14] ${className}`}
        >
            {count > 99 ? '99+' : count}
        </motion.span>
    );
}

/** Shimmer placeholder block. */
export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
    return <div className={`skeleton rounded-xl ${className}`} style={style} aria-hidden />;
}

/** Friendly empty state. */
export function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
    return (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: easeOut }} className="flex flex-col items-center text-center py-16 px-6">
            <motion.div
                initial={{ scale: 0.8, rotate: -6 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={softSpring}
                className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-300 flex items-center justify-center mb-4"
            >
                {icon}
            </motion.div>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white">{title}</h3>
            {body && <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400 max-w-xs">{body}</p>}
            {action && <div className="mt-5">{action}</div>}
        </motion.div>
    );
}
