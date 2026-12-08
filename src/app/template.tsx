"use client";
import { motion, useReducedMotion } from 'framer-motion';

/** Re-mounts on every navigation, giving each page a soft entrance.
 *  Opacity only: a transform here would break `position: fixed` children. */
export default function Template({ children }: { children: React.ReactNode }) {
    const reduce = useReducedMotion();
    return (
        <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col flex-1 min-h-0 h-full w-full"
        >
            {children}
        </motion.div>
    );
}
