import { isFestive } from '@/lib/season';

/**
 * Short brand-coloured confetti burst (Web Animations API, no extra dependency).
 * Only runs during the festive window and when the user hasn't asked for reduced motion.
 */
export function festiveConfetti() {
    if (typeof window === 'undefined' || !isFestive()) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#FFDB5C', '#1A00AC', '#5B3BF5', '#FFFFFF', '#10B981'];
    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden';
    document.body.appendChild(layer);
    const w = window.innerWidth, h = window.innerHeight;
    for (let i = 0; i < 70; i++) {
        const p = document.createElement('span');
        const size = 6 + Math.random() * 6;
        p.style.cssText = `position:absolute;left:${w / 2}px;top:${h * 0.45}px;width:${size}px;height:${size * 0.6}px;background:${colors[i % colors.length]};border-radius:2px`;
        layer.appendChild(p);
        const angle = Math.random() * Math.PI * 2;
        const dist = 120 + Math.random() * Math.min(w, 520) * 0.6;
        const dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist - 120;
        p.animate(
            [
                { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
                { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.55 },
                { transform: `translate(${dx * 1.1}px, ${dy + 260}px) rotate(${Math.random() * 900}deg)`, opacity: 0 },
            ],
            { duration: 1400 + Math.random() * 700, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' },
        );
    }
    setTimeout(() => layer.remove(), 2400);
}
