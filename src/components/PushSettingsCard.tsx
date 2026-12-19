"use client";

import React, { useEffect, useState } from 'react';
import { BellRing, BellOff, Smartphone, Check, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { disablePush, enablePush, getPushState, PushState } from '@/lib/push';

/** "Notifications on this device" card for the notifications page. */
export default function PushSettingsCard() {
    const { user } = useAuth();
    const [state, setState] = useState<PushState | null>(null);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let alive = true;
        getPushState().then(s => { if (alive) setState(s); });
        return () => { alive = false; };
    }, []);

    // Nothing useful to show until the server has push turned on, or on browsers that can't do it.
    if (!state || state === 'disabled' || state === 'unsupported' || !user) return null;

    const turnOn = async () => {
        setBusy(true);
        try { setState(await enablePush(user.access)); } catch { setState(await getPushState()); }
        setBusy(false);
    };
    const turnOff = async () => {
        setBusy(true);
        try { await disablePush(user.access); } finally { setState(await getPushState()); setBusy(false); }
    };

    let icon = <BellRing size={20} />;
    let title = 'Get notified on this device';
    let body = 'Hear about new messages, orders and payments even when Kauchy is closed.';
    let action: React.ReactNode = (
        <button onClick={turnOn} disabled={busy} className="h-10 px-4 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60 shrink-0">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <BellRing size={16} />} Turn on
        </button>
    );

    if (state === 'on') {
        icon = <Check size={20} />;
        title = 'Notifications are on for this device';
        body = 'We’ll let you know about messages, orders and payments.';
        action = (
            <button onClick={turnOff} disabled={busy} className="h-10 px-4 rounded-full text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10 flex items-center gap-2 disabled:opacity-60 shrink-0">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <BellOff size={16} />} Turn off
            </button>
        );
    } else if (state === 'denied') {
        icon = <BellOff size={20} />;
        title = 'Notifications are blocked';
        body = 'Allow notifications for Kauchy in your browser’s site settings (the icon next to the address bar), then come back here.';
        action = null;
    } else if (state === 'ios-install') {
        icon = <Smartphone size={20} />;
        title = 'Want notifications on your iPhone?';
        body = 'Tap Share, then “Add to Home Screen”. Open Kauchy from your Home Screen and turn notifications on here.';
        action = null;
    }

    return (
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl border border-blue-200/70 dark:border-blue-400/20 bg-gradient-to-br from-blue-50 to-amber-50/60 dark:from-blue-500/10 dark:to-amber-300/5">
            <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${state === 'on' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200' : 'bg-amber-300 text-[#14112b]'}`}>
                    {icon}
                </span>
                <div className="min-w-0">
                    <p className="font-semibold text-zinc-900 dark:text-white">{title}</p>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-0.5">{body}</p>
                </div>
            </div>
            {action}
        </div>
    );
}
