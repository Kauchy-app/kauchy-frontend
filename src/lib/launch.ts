/**
 * Launch time (ISO 8601 with offset). Used by the waitlist countdown and by the
 * pre-launch gate in src/middleware.ts. Override with NEXT_PUBLIC_LAUNCH_AT.
 */
export const LAUNCH_AT = process.env.NEXT_PUBLIC_LAUNCH_AT || '2026-12-20T17:00:00+01:00';

export function isLaunched(now: number = Date.now()): boolean {
    const t = new Date(LAUNCH_AT).getTime();
    return Number.isNaN(t) || now >= t;
}
