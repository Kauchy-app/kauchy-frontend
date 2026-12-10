/**
 * Little "fly to cart" flourish: a marigold dot arcs from the tapped button to
 * whichever cart icon is visible (mobile top bar or desktop rail), then the
 * cart icon gives a small bounce. Pure Web Animations API, no layout impact.
 */
export function flyToCart(from: Element | null) {
    if (typeof window === 'undefined' || !from) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const target = Array.from(document.querySelectorAll<HTMLElement>('[data-cart-target]'))
        .find(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    if (!target) return;

    const a = from.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const dot = document.createElement('div');
    Object.assign(dot.style, {
        position: 'fixed', left: `${a.left + a.width / 2 - 10}px`, top: `${a.top + a.height / 2 - 10}px`,
        width: '20px', height: '20px', borderRadius: '6px', background: '#ffdb5c',
        boxShadow: '0 6px 20px rgba(255,219,92,.6)', zIndex: '10002', pointerEvents: 'none',
    } as CSSStyleDeclaration);
    document.body.appendChild(dot);

    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const anim = dot.animate(
        [
            { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
            { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 120}px) scale(1.2) rotate(180deg)`, opacity: 1, offset: 0.5 },
            { transform: `translate(${dx}px, ${dy}px) scale(0.3) rotate(360deg)`, opacity: 0.6 },
        ],
        { duration: 700, easing: 'cubic-bezier(.5,0,.4,1)' },
    );
    anim.onfinish = () => {
        dot.remove();
        target.animate(
            [{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(0.92)' }, { transform: 'scale(1)' }],
            { duration: 420, easing: 'ease-out' },
        );
    };
}
