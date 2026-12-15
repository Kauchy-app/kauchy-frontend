"use client";
import { useEffect, useState } from 'react';
import { isFestive } from '@/lib/season';

/** Client-only check so server and first client render match (no hydration warnings). */
export function useFestive() {
    const [on, setOn] = useState(false);
    useEffect(() => { setOn(isFestive()); }, []);
    return on;
}
