"use client";
import { motion, useReducedMotion } from 'framer-motion';

const BULB_COLORS = ['#FFDB5C', '#FF4D5E', '#34D399', '#FFFFFF', '#7C6CFF'];

/** Garland of twinkling lights hanging across the top edge. */
function Lights() {
    const reduce = useReducedMotion();
    const bulbs = Array.from({ length: 22 }, (_, i) => {
        const x = 2 + i * (96 / 21);
        const y = 10 + Math.sin((i / 21) * Math.PI * 4) * 5 + 6;
        return { x, y, color: BULB_COLORS[i % BULB_COLORS.length], delay: (i % 5) * 0.35 };
    });
    const wire = bulbs.map((b, i) => `${i === 0 ? 'M' : 'L'} ${b.x} ${b.y - 3}`).join(' ');
    return (
        <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-10 sm:h-12 w-full pointer-events-none">
            <path d={`M 0 8 ${wire} L 100 8`} stroke="rgba(0,0,0,0.45)" strokeWidth="0.35" fill="none" vectorEffect="non-scaling-stroke" />
            {bulbs.map((b, i) => (
                <motion.ellipse
                    key={i}
                    cx={b.x}
                    cy={b.y}
                    rx={0.55}
                    ry={2.2}
                    fill={b.color}
                    style={{ filter: `drop-shadow(0 0 2px ${b.color})` }}
                    animate={reduce ? undefined : { opacity: [1, 0.35, 1] }}
                    transition={{ duration: 1.6, repeat: Infinity, delay: b.delay, ease: 'easeInOut' }}
                />
            ))}
        </svg>
    );
}

/** Tree with a glowing star, blinking ornaments and gifts underneath. */
function Tree() {
    const reduce = useReducedMotion();
    const ornaments = [
        [100, 92, '#FFDB5C'], [76, 118, '#FF4D5E'], [124, 122, '#FFFFFF'], [92, 146, '#7C6CFF'],
        [60, 170, '#FFDB5C'], [118, 164, '#FF4D5E'], [140, 186, '#34D399'], [84, 190, '#FFFFFF'], [108, 198, '#FFDB5C'],
    ] as const;
    return (
        <svg aria-hidden viewBox="0 0 220 260" className="w-full h-full overflow-visible">
            {/* glow */}
            <defs><radialGradient id="starGlow"><stop offset="0%" stopColor="#FFDB5C" stopOpacity="0.55" /><stop offset="100%" stopColor="#FFDB5C" stopOpacity="0" /></radialGradient></defs>
            <circle cx="100" cy="36" r="52" fill="url(#starGlow)" />
            {/* tiers */}
            <path d="M100 38 L150 110 L50 110 Z" fill="#1F7A4D" />
            <path d="M100 38 L150 110 L100 110 Z" fill="#17603C" />
            <path d="M100 70 L166 160 L34 160 Z" fill="#1F7A4D" />
            <path d="M100 70 L166 160 L100 160 Z" fill="#17603C" />
            <path d="M100 108 L182 214 L18 214 Z" fill="#228B57" />
            <path d="M100 108 L182 214 L100 214 Z" fill="#1A6B44" />
            {/* tinsel */}
            <path d="M62 104 Q100 122 140 98" stroke="#FFDB5C" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.9" />
            <path d="M46 152 Q100 176 156 146" stroke="#FFDB5C" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.9" />
            <path d="M32 204 Q100 226 170 198" stroke="#FFDB5C" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.9" />
            {/* trunk */}
            <rect x="90" y="214" width="20" height="20" rx="3" fill="#6B3E1F" />
            {/* star */}
            <motion.path
                d="M100 14 L106 30 L123 30 L109 40 L114 57 L100 47 L86 57 L91 40 L77 30 L94 30 Z"
                fill="#FFDB5C"
                style={{ transformOrigin: '100px 36px', filter: 'drop-shadow(0 0 6px #FFDB5C)' }}
                animate={reduce ? undefined : { scale: [1, 1.12, 1], rotate: [0, 6, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            />
            {ornaments.map(([cx, cy, c], i) => (
                <motion.circle
                    key={i}
                    cx={cx}
                    cy={cy}
                    r={6}
                    fill={c}
                    style={{ filter: `drop-shadow(0 0 3px ${c})` }}
                    animate={reduce ? undefined : { opacity: [1, 0.45, 1] }}
                    transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.25 }}
                />
            ))}
            {/* gifts */}
            <g>
                <rect x="128" y="206" width="46" height="34" rx="4" fill="#1A00AC" />
                <rect x="147" y="206" width="8" height="34" fill="#FFDB5C" />
                <rect x="128" y="218" width="46" height="8" fill="#FFDB5C" />
                <path d="M151 206 C140 192 132 202 151 206 C170 202 162 192 151 206" fill="none" stroke="#FFDB5C" strokeWidth="4" />
            </g>
            <g>
                <rect x="30" y="216" width="40" height="26" rx="4" fill="#E11D48" />
                <rect x="46" y="216" width="7" height="26" fill="#FFFFFF" />
                <path d="M49 216 C40 205 34 213 49 216 C64 213 58 205 49 216" fill="none" stroke="#FFFFFF" strokeWidth="3.5" />
            </g>
            <g>
                <rect x="176" y="222" width="30" height="20" rx="3" fill="#FFDB5C" />
                <rect x="188" y="222" width="6" height="20" fill="#E11D48" />
            </g>
        </svg>
    );
}

/** Full-bleed festive backdrop for the Christmas hero slide. */
export default function ChristmasScene() {
    return (
        <motion.div
            aria-hidden
            className="absolute inset-0 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            style={{ background: 'radial-gradient(120% 140% at 85% 100%, #0F5132 0%, rgba(15,81,50,0) 55%), linear-gradient(120deg, #7A0019 0%, #B3001B 45%, #5A0012 100%)' }}
        >
            <Lights />
            {/* snowy ground */}
            <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-8 sm:h-10 w-full">
                <path d="M0 6 Q 12 2 25 5 T 50 4 T 75 5 T 100 3 L 100 10 L 0 10 Z" fill="#FFFFFF" opacity="0.92" />
            </svg>
            <div className="hidden sm:block absolute right-[6%] bottom-3 w-[220px] h-[260px] lg:w-[240px] lg:h-[284px]">
                <Tree />
            </div>
            {/* small gift on mobile */}
            <div className="sm:hidden absolute right-4 top-12 w-12 h-12">
                <svg viewBox="0 0 48 48" className="w-full h-full">
                    <rect x="6" y="18" width="36" height="26" rx="4" fill="#FFDB5C" />
                    <rect x="21" y="18" width="6" height="26" fill="#1A00AC" />
                    <rect x="4" y="13" width="40" height="8" rx="2" fill="#FFE68F" />
                    <path d="M24 13 C16 3 9 11 24 13 C39 11 32 3 24 13" fill="none" stroke="#1A00AC" strokeWidth="3" />
                </svg>
            </div>
        </motion.div>
    );
}
