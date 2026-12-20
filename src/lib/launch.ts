/**
 * Launch time (ISO 8601 with offset), from NEXT_PUBLIC_LAUNCH_AT.
 *
 * Used by the waitlist countdown and by the pre-launch gate in src/middleware.ts.
 * When it is unset (or not a valid date) the launch is "to be announced": the gate
 * stays closed and the waitlist shows LAUNCH_LABEL instead of a countdown.
 * The launch moved from 20 Dec 2026 to 2027 with no date yet, so it is unset by default.
 */
export const LAUNCH_AT = process.env.NEXT_PUBLIC_LAUNCH_AT || '';

/** Shown on the waitlist while there is no launch date. */
export const LAUNCH_LABEL = process.env.NEXT_PUBLIC_LAUNCH_LABEL || 'Launching in 2027';

/** Launch timestamp in ms, or null while the date is to be announced. */
export function launchTime(): number | null {
    if (!LAUNCH_AT) return null;
    const t = new Date(LAUNCH_AT).getTime();
    return Number.isNaN(t) ? null : t;
}

export function isLaunched(now: number = Date.now()): boolean {
    const t = launchTime();
    return t !== null && now >= t;
}
