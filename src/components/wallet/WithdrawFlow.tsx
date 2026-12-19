"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Clock, Landmark, Loader2, Pencil, Search, ShieldCheck, X } from 'lucide-react';
import { formatNairaFixed } from '@/utils/formatCurrency';
import { Pressable } from '@/components/ui/motion';

/**
 * Vendor withdrawal to a bank account through the backend's Paystack transfer API:
 *   GET  /wallet/banks/                      bank list
 *   GET  /wallet/bank-account/               saved payout account (404 = none)
 *   POST /wallet/bank-account/               save + verify account name
 *   POST /wallet/withdraw/                   start transfer (Idempotency-Key header)
 *   POST /wallet/withdraw/finalize/          OTP, when Paystack asks for one
 *   GET  /wallet/withdraw/verify/<ref>/      poll status while processing
 *   GET  /wallet/withdrawals/                recent withdrawals
 */

const API = () => process.env.NEXT_PUBLIC_API_URL;
const MIN_WITHDRAWAL = 100;
const POLL_EVERY_MS = 4000;
const POLL_FOR_MS = 60_000;

type Bank = { name: string; code: string };
type PayoutAccount = { bank_code: string; bank_name: string; account_number: string; account_name: string };
export type Withdrawal = {
    id: string; amount: string; reference: string; status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
    bank_name: string; account_number: string; account_name: string; failure_reason: string;
    otp_required: boolean; created_at: string; completed_at: string | null;
};

type Step =
    | { kind: 'loading' }
    | { kind: 'not-vendor' }
    | { kind: 'bank' }
    | { kind: 'amount' }
    | { kind: 'otp'; reference: string; amount: string }
    | { kind: 'processing'; reference: string; amount: string; slow?: boolean }
    | { kind: 'done'; amount: string }
    | { kind: 'failed'; message: string };

async function readJson(res: Response): Promise<any> {
    try { return await res.json(); } catch { return {}; }
}
function errorText(data: any, fallback: string): string {
    if (!data) return fallback;
    if (typeof data.error === 'string') return data.error;
    if (typeof data.detail === 'string') return data.detail;
    const first = Object.values(data).find(v => Array.isArray(v) && typeof v[0] === 'string') as string[] | undefined;
    return first ? first[0] : fallback;
}
const mask = (n: string) => `•••• ${n.slice(-4)}`;
const newKey = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

export function withdrawalStatusLabel(s: Withdrawal['status']) {
    return s === 'COMPLETED' ? 'Paid' : s === 'FAILED' ? 'Failed, refunded' : 'Processing';
}

export default function WithdrawFlow({ access, role, balance, onClose, onChanged }: {
    access: string;
    role: string;
    balance: number;
    onClose: () => void;
    /** Balance or withdrawals changed: reload wallet data. */
    onChanged: () => void;
}) {
    const [step, setStep] = useState<Step>({ kind: 'loading' });
    const [account, setAccount] = useState<PayoutAccount | null>(null);
    const [banks, setBanks] = useState<Bank[]>([]);
    const [recent, setRecent] = useState<Withdrawal[]>([]);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    // Bank form
    const [bankQuery, setBankQuery] = useState('');
    const [bankOpen, setBankOpen] = useState(false);
    const [bank, setBank] = useState<Bank | null>(null);
    const [accountNumber, setAccountNumber] = useState('');

    // Amount + OTP
    const [amount, setAmount] = useState('');
    const [otp, setOtp] = useState('');
    // One key per withdrawal attempt, so a double tap or retry never debits twice.
    const attemptKey = useRef<string>(newKey());

    const authHeaders = useMemo(() => ({ Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' }), [access]);

    const loadRecent = useCallback(async () => {
        try {
            const res = await fetch(`${API()}/wallet/withdrawals/`, { headers: authHeaders });
            if (res.ok) setRecent(((await res.json()) as Withdrawal[]).slice(0, 3));
        } catch { /* optional */ }
    }, [authHeaders]);

    const loadBanks = useCallback(async () => {
        if (banks.length) return;
        try {
            const res = await fetch(`${API()}/wallet/banks/`, { headers: authHeaders });
            const data = await readJson(res);
            if (res.ok) setBanks(data.banks || []);
            else setError(errorText(data, 'Couldn’t load banks. Try again.'));
        } catch {
            setError('Couldn’t load banks. Check your connection.');
        }
    }, [authHeaders, banks.length]);

    // Initial load
    useEffect(() => {
        if (role && role !== 'vendor') { setStep({ kind: 'not-vendor' }); return; }
        let alive = true;
        (async () => {
            try {
                const res = await fetch(`${API()}/wallet/bank-account/`, { headers: authHeaders });
                if (!alive) return;
                if (res.ok) {
                    setAccount(await res.json());
                    setStep({ kind: 'amount' });
                } else {
                    setStep({ kind: 'bank' });
                    loadBanks();
                }
            } catch {
                if (alive) { setStep({ kind: 'bank' }); loadBanks(); }
            }
            loadRecent();
        })();
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [role, access]);

    // Poll while processing
    useEffect(() => {
        if (step.kind !== 'processing') return;
        const started = Date.now();
        let stopped = false;
        const tick = async () => {
            if (stopped) return;
            try {
                const res = await fetch(`${API()}/wallet/withdraw/verify/${encodeURIComponent(step.reference)}/`, { headers: authHeaders });
                const w = await readJson(res) as Partial<Withdrawal>;
                if (stopped) return;
                if (res.ok && w.status === 'COMPLETED') { setStep({ kind: 'done', amount: step.amount }); onChanged(); loadRecent(); return; }
                if (res.ok && w.status === 'FAILED') { setStep({ kind: 'failed', message: w.failure_reason || 'The bank transfer failed. Your money is back in your wallet.' }); onChanged(); loadRecent(); return; }
                if (res.ok && w.otp_required) { setStep({ kind: 'otp', reference: step.reference, amount: step.amount }); return; }
            } catch { /* keep polling */ }
            if (Date.now() - started > POLL_FOR_MS) { setStep({ ...step, slow: true }); loadRecent(); return; }
            setTimeout(tick, POLL_EVERY_MS);
        };
        const t = setTimeout(tick, POLL_EVERY_MS);
        return () => { stopped = true; clearTimeout(t); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step.kind === 'processing' ? (step as any).reference : null, step.kind === 'processing' && (step as any).slow]);

    /** Handle any withdraw/finalize response shape from the backend. */
    const handleResult = (res: Response, data: any, amt: string) => {
        if (data?.requires_otp) { setStep({ kind: 'otp', reference: data.reference, amount: data.amount || amt }); return; }
        if (res.ok && data?.status === 'COMPLETED') { setStep({ kind: 'done', amount: data.amount || amt }); }
        else if (res.ok && data?.reference) { setStep({ kind: 'processing', reference: data.reference, amount: data.amount || amt }); }
        else if (res.status === 409 && data?.reference) { setStep({ kind: 'processing', reference: data.reference, amount: data.amount || amt }); }
        else { setError(errorText(data, 'Withdrawal failed. Please try again.')); attemptKey.current = newKey(); return; }
        attemptKey.current = newKey();
        onChanged();
        loadRecent();
    };

    const saveBank = async () => {
        setError('');
        if (!bank) return setError('Choose your bank.');
        if (!/^\d{10}$/.test(accountNumber)) return setError('Account number must be 10 digits.');
        setBusy(true);
        try {
            const res = await fetch(`${API()}/wallet/bank-account/`, {
                method: 'POST', headers: authHeaders,
                body: JSON.stringify({ bank_code: bank.code, account_number: accountNumber, bank_name: bank.name }),
            });
            const data = await readJson(res);
            if (res.ok) { setAccount(data); setStep({ kind: 'amount' }); }
            else setError(errorText(data, 'We couldn’t verify that account.'));
        } catch {
            setError('Couldn’t reach the server. Check your connection.');
        } finally { setBusy(false); }
    };

    const withdraw = async () => {
        setError('');
        const value = Number(amount);
        if (!value || value < MIN_WITHDRAWAL) return setError(`The minimum withdrawal is ${formatNairaFixed(MIN_WITHDRAWAL)}.`);
        if (value > balance) return setError('That’s more than your balance.');
        setBusy(true);
        try {
            const res = await fetch(`${API()}/wallet/withdraw/`, {
                method: 'POST',
                headers: { ...authHeaders, 'Idempotency-Key': attemptKey.current },
                body: JSON.stringify({ amount: value.toFixed(2) }),
            });
            handleResult(res, await readJson(res), value.toFixed(2));
        } catch {
            // Network dropped after sending: the same key makes a retry safe.
            setError('Connection lost. Tap Withdraw again; you won’t be charged twice.');
        } finally { setBusy(false); }
    };

    const finalize = async () => {
        if (step.kind !== 'otp') return;
        setError('');
        if (!otp.trim()) return setError('Enter the code.');
        setBusy(true);
        try {
            const res = await fetch(`${API()}/wallet/withdraw/finalize/`, {
                method: 'POST', headers: authHeaders,
                body: JSON.stringify({ reference: step.reference, otp: otp.trim() }),
            });
            const data = await readJson(res);
            if (res.ok && data?.status === 'FAILED') { setStep({ kind: 'failed', message: data.failure_reason || 'The transfer failed. Your money is back in your wallet.' }); onChanged(); }
            else handleResult(res, data, step.amount);
        } catch {
            setError('Couldn’t reach the server. Try again.');
        } finally { setBusy(false); }
    };

    const field = "w-full px-4 py-3.5 rounded-2xl bg-zinc-50 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 text-base focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-500/60";
    const label = "block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2";
    const filteredBanks = banks.filter(b => b.name.toLowerCase().includes(bankQuery.toLowerCase())).slice(0, 60);

    const ErrorLine = () => (
        <AnimatePresence>
            {error && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert"
                    className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 rounded-xl px-3 py-2">{error}</motion.p>
            )}
        </AnimatePresence>
    );

    const Result = ({ icon, tone, title, body, action }: { icon: React.ReactNode; tone: string; title: string; body: React.ReactNode; action?: React.ReactNode }) => (
        <div className="flex flex-col items-center text-center pt-2">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 16 }}
                className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${tone}`}>{icon}</motion.span>
            <h3 className="text-xl font-extrabold">{title}</h3>
            <div className="text-sm text-zinc-500 mt-2 max-w-xs">{body}</div>
            {action ?? <Pressable onClick={onClose} className="mt-6 w-full py-3.5 rounded-full bg-blue-600 text-white font-bold shadow-glow">Done</Pressable>}
        </div>
    );

    if (step.kind === 'loading') {
        return <div className="flex items-center justify-center py-14 text-zinc-500"><Loader2 className="animate-spin" size={22} /></div>;
    }

    if (step.kind === 'not-vendor') {
        return <Result icon={<Landmark size={26} />} tone="bg-amber-300 text-[#14112b]" title="Withdrawals are for vendors"
            body="Your wallet balance can be spent on anything in the marketplace." />;
    }

    if (step.kind === 'done') {
        return <Result icon={<Check size={30} strokeWidth={3} />} tone="bg-emerald-500 text-white shadow-[0_12px_32px_rgba(16,185,129,0.35)]"
            title="Money sent" body={<>{formatNairaFixed(Number(step.amount))} is on its way to {account?.account_name} ({account?.bank_name} {account && mask(account.account_number)}).</>} />;
    }

    if (step.kind === 'failed') {
        return <Result icon={<X size={30} strokeWidth={3} />} tone="bg-red-500 text-white" title="Transfer failed"
            body={<>{step.message}<br />Any amount taken has been returned to your wallet.</>}
            action={<Pressable onClick={() => { setError(''); setStep({ kind: 'amount' }); }} className="mt-6 w-full py-3.5 rounded-full bg-blue-600 text-white font-bold">Try again</Pressable>} />;
    }

    if (step.kind === 'processing') {
        return <Result
            icon={step.slow ? <Clock size={28} /> : <Loader2 size={28} className="animate-spin" />}
            tone="bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-200"
            title={step.slow ? 'Still processing' : 'Sending to your bank…'}
            body={step.slow
                ? <>Your bank is taking a little longer. {formatNairaFixed(Number(step.amount))} is reserved for this transfer, and if it fails it comes straight back to your wallet. Check “Recent withdrawals” later.</>
                : <>Sending {formatNairaFixed(Number(step.amount))}. This usually takes a few seconds.</>}
            action={step.slow ? undefined : <p className="mt-6 text-xs text-zinc-500">You can close this; it keeps going.</p>} />;
    }

    if (step.kind === 'otp') {
        return (
            <div className="flex flex-col gap-4">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Paystack sent a code to confirm this {formatNairaFixed(Number(step.amount))} transfer. Enter it below.</p>
                <input inputMode="numeric" autoComplete="one-time-code" maxLength={12} value={otp} onChange={e => setOtp(e.target.value.replace(/\s/g, ''))} placeholder="Code" className={`${field} text-center tracking-[0.4em] font-bold`} />
                <ErrorLine />
                <Pressable onClick={finalize} disabled={busy} className="w-full py-3.5 rounded-full bg-blue-600 text-white font-bold shadow-glow flex items-center justify-center gap-2 disabled:opacity-60">
                    {busy && <Loader2 size={16} className="animate-spin" />} Confirm transfer
                </Pressable>
            </div>
        );
    }

    if (step.kind === 'bank') {
        return (
            <div className="flex flex-col gap-4">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Add the bank account you want to be paid into. We’ll check the account name with your bank.</p>
                <div className="relative">
                    <label className={label}>Bank</label>
                    <button type="button" onClick={() => { setBankOpen(o => !o); loadBanks(); }} className={`${field} flex items-center justify-between text-left`}>
                        <span className={bank ? '' : 'text-zinc-400'}>{bank?.name || 'Choose your bank'}</span>
                        <ChevronDown size={18} className={`text-zinc-400 transition-transform ${bankOpen ? 'rotate-180' : ''}`} />
                    </button>
                    <AnimatePresence>
                        {bankOpen && (
                            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                                className="absolute z-10 mt-2 inset-x-0 rounded-2xl bg-white dark:bg-[#1b1930] border border-black/10 dark:border-white/10 shadow-2xl overflow-hidden">
                                <div className="flex items-center gap-2 px-3 border-b border-black/5 dark:border-white/10">
                                    <Search size={16} className="text-zinc-400" />
                                    <input autoFocus value={bankQuery} onChange={e => setBankQuery(e.target.value)} placeholder="Search banks" className="flex-1 py-3 bg-transparent text-sm focus:outline-none" />
                                </div>
                                <ul className="max-h-56 overflow-y-auto py-1">
                                    {!banks.length && <li className="px-4 py-3 text-sm text-zinc-500 flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Loading banks…</li>}
                                    {banks.length > 0 && !filteredBanks.length && <li className="px-4 py-3 text-sm text-zinc-500">No bank matches “{bankQuery}”.</li>}
                                    {filteredBanks.map(b => (
                                        <li key={`${b.code}-${b.name}`}>
                                            <button type="button" onClick={() => { setBank(b); setBankOpen(false); setBankQuery(''); }}
                                                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 dark:hover:bg-white/5 ${bank?.code === b.code ? 'font-semibold text-blue-700 dark:text-blue-300' : ''}`}>{b.name}</button>
                                        </li>
                                    ))}
                                </ul>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
                <div>
                    <label className={label}>Account number</label>
                    <input inputMode="numeric" maxLength={10} placeholder="0123456789" value={accountNumber} onChange={e => setAccountNumber(e.target.value.replace(/\D/g, ''))} className={`${field} tabular-nums tracking-wider`} />
                </div>
                <ErrorLine />
                <Pressable onClick={saveBank} disabled={busy} className="w-full py-3.5 rounded-full bg-blue-600 text-white font-bold shadow-glow flex items-center justify-center gap-2 disabled:opacity-60">
                    {busy ? <><Loader2 size={16} className="animate-spin" /> Checking account…</> : 'Verify account'}
                </Pressable>
                {account && <button onClick={() => { setError(''); setStep({ kind: 'amount' }); }} className="text-sm font-semibold text-zinc-500">Cancel</button>}
            </div>
        );
    }

    // step.kind === 'amount'
    const value = Number(amount) || 0;
    return (
        <div className="flex flex-col gap-4">
            {account && (
                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-400/20">
                    <span className="w-10 h-10 rounded-xl bg-white dark:bg-white/10 text-blue-700 dark:text-blue-200 flex items-center justify-center shrink-0"><Landmark size={18} /></span>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate flex items-center gap-1.5">{account.account_name} <ShieldCheck size={14} className="text-emerald-600 shrink-0" aria-label="Verified" /></p>
                        <p className="text-xs text-zinc-500 truncate"><span className="tabular-nums">{mask(account.account_number)}</span> · {account.bank_name || 'Bank'}</p>
                    </div>
                    <button onClick={() => { setError(''); setBank(null); setAccountNumber(''); setStep({ kind: 'bank' }); loadBanks(); }} className="h-8 px-3 rounded-full text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-white/70 dark:hover:bg-white/10 flex items-center gap-1"><Pencil size={12} /> Change</button>
                </div>
            )}
            <div>
                <label className={label}>Amount (₦)</label>
                <input type="number" inputMode="decimal" min={MIN_WITHDRAWAL} placeholder="0" value={amount} onChange={e => setAmount(e.target.value)} className={`${field} text-2xl font-extrabold tabular-nums`} />
                <div className="mt-1.5 flex items-center justify-between text-xs">
                    <button onClick={() => setAmount(String(Math.floor(balance * 100) / 100))} className="font-semibold text-blue-700 dark:text-blue-300">Use full balance ({formatNairaFixed(balance)})</button>
                    <span className="text-zinc-500">Min {formatNairaFixed(MIN_WITHDRAWAL)}</span>
                </div>
            </div>
            <ErrorLine />
            <Pressable onClick={withdraw} disabled={busy || balance < MIN_WITHDRAWAL} className="w-full py-3.5 rounded-full bg-blue-600 text-white font-bold shadow-glow flex items-center justify-center gap-2 disabled:opacity-60">
                {busy ? <><Loader2 size={16} className="animate-spin" /> Sending…</> : value >= MIN_WITHDRAWAL ? `Withdraw ${formatNairaFixed(value)}` : 'Withdraw'}
            </Pressable>
            {balance < MIN_WITHDRAWAL && <p className="text-xs text-center text-zinc-500">You need at least {formatNairaFixed(MIN_WITHDRAWAL)} to withdraw.</p>}

            {recent.length > 0 && (
                <div className="mt-2">
                    <p className={label}>Recent withdrawals</p>
                    <ul className="flex flex-col gap-1.5">
                        {recent.map(w => (
                            <li key={w.id} className="flex items-center justify-between text-sm py-1.5">
                                <span className="text-zinc-500">{new Date(w.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</span>
                                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${w.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-200' : w.status === 'FAILED' ? 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-300/15 dark:text-amber-200'}`}>{withdrawalStatusLabel(w.status)}</span>
                                <span className="font-bold tabular-nums">{formatNairaFixed(Number(w.amount))}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
