/**
 * Christmas / New Year touches. Everything festive checks isFestive(), so the
 * whole layer switches itself off after FESTIVE_UNTIL with no code change.
 * Override with NEXT_PUBLIC_FESTIVE_UNTIL (ISO 8601), or set it to "off".
 */
const RAW = process.env.NEXT_PUBLIC_FESTIVE_UNTIL || '2027-01-06T23:59:59+01:00';

export function isFestive(now: number = Date.now()): boolean {
    if (RAW === 'off') return false;
    const end = new Date(RAW).getTime();
    return !Number.isNaN(end) && now <= end;
}

/** Product category vendors pick for Christmas items. Stored as a plain string by the backend. */
export const FESTIVE_CATEGORY = { id: 'christmas', label: 'Christmas & gifts' };
