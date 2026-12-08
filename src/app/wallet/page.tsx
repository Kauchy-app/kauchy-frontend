"use client";
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { AuthWall } from '@/context/AuthGateContext';
import { useUserData } from '@/context/UserDataContext';
import { formatNairaFixed } from '@/utils/formatCurrency';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDownLeft, ArrowUpRight, Lock, Plus, Receipt, ShoppingCart, X } from 'lucide-react';
import { CountUp, EmptyState, FadeIn, Pressable, Stagger, StaggerItem } from '@/components/ui/motion';

interface Transaction {
    userId: number;
    type: string;
    amount: number;
    description: string;
    date: string;
}

interface Toast {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
}

export default function WalletPage() {
    const { user, logout, loading } = useAuth();

    const { walletBalance, refreshUserData } = useUserData();
    const [balance, setBalance] = useState<number>(0);

    useEffect(() => {
        setBalance(walletBalance);
    }, [walletBalance]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);

    // Drawer States
    const [isAddMoneyOpen, setIsAddMoneyOpen] = useState(false);
    const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
    const [drawerOverlayOpen, setDrawerOverlayOpen] = useState(false);

    // Form States
    const [addAmount, setAddAmount] = useState<string>('');
    const [withdrawAmount, setWithdrawAmount] = useState<string>('');
    const [bankAccount, setBankAccount] = useState('');
    const [routingNumber, setRoutingNumber] = useState('');

    // Payment Modal States
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [paymentState, setPaymentState] = useState<'loading' | 'success' | 'failed' | 'idle'>('idle');
    const [paymentDetails, setPaymentDetails] = useState<{ amount?: string, reference?: string, message?: string }>({});

    // Toast State
    const [toasts, setToasts] = useState<Toast[]>([]);

    // Last payment amount for retry
    const lastPaymentAmountRef = useRef<number>(0);

    // ─── Toast System ───
    const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 3500);
    }, []);

    // Where to send the user after a successful top-up (e.g. back to the cart).
    const [returnTo, setReturnTo] = useState<string | null>(null);

    useEffect(() => {
        if (loading) return;
        if (!user) return;
        const params = new URLSearchParams(window.location.search);
        const prefill = params.get('topup');
        const ret = params.get('return');
        if (ret && ret.startsWith('/')) sessionStorage.setItem('walletReturnTo', ret);
        setReturnTo(sessionStorage.getItem('walletReturnTo'));
        if (prefill && Number(prefill) > 0) {
            setAddAmount(String(Math.ceil(Number(prefill))));
            setIsAddMoneyOpen(true);
            setDrawerOverlayOpen(true);
            window.history.replaceState({}, '', window.location.pathname);
        }
        loadWalletData();
    }, [user, loading]);

    const loadWalletData = async () => {
        if (!user) return;

        // Check pending payment on return from Paystack
        let pendingRef = sessionStorage.getItem("pendingPaymentReference");
        let pendingAmt = sessionStorage.getItem("pendingPaymentAmount");

        // Fallback: check URL params from Paystack redirect (?trxref=xxx&reference=xxx)
        if (!pendingRef) {
            const urlParams = new URLSearchParams(window.location.search);
            const urlRef = urlParams.get('trxref') || urlParams.get('reference');
            if (urlRef) {
                pendingRef = urlRef;
                pendingAmt = pendingAmt || '0'; // Amount will be shown from backend
                // Clean URL params so we don't re-verify on refresh
                window.history.replaceState({}, '', window.location.pathname);
            }
        }

        if (pendingRef && pendingAmt) {
            sessionStorage.removeItem("pendingPaymentReference");
            sessionStorage.removeItem("pendingPaymentAmount");
            verifyPayment(pendingRef, parseFloat(pendingAmt));
        }

        try {
            // Load real transactions from API
            const historyResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/wallet/history/`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${user.access}`
                }
            });

            if (historyResponse.ok) {
                const historyData = await historyResponse.json();
                // Map the backend structure to our local interface if needed
                // Backend returns: { id, amount, status, transaction_type, reference, history_type, date, type, description }
                setTransactions(historyData);
            } else {
                console.error("Failed to load history from API");
                // Fallback to local transactions (legacy)
                const stored = localStorage.getItem("transactions");
                const allTrans = stored ? JSON.parse(stored) : [];
                const userTrans = allTrans.filter((t: any) => t.userId === user.user?.id);
                setTransactions(userTrans.reverse());
            }

        } catch (error) {
            console.error("Error loading wallet", error);
            showToast('Failed to load wallet. Check your connection.', 'error');
        }
    };

    const verifyPayment = async (reference: string, amount: number) => {
        setPaymentModalOpen(true);
        setPaymentState('loading');

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/wallet/verify-topup/${reference}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${user.access}`
                }
            });

            if (!response.ok) {
                console.error('Verification failed:', response.status);
                setPaymentState('failed');
                setPaymentDetails({
                    reference: reference,
                    message: "Payment verification failed. Please contact support."
                });
                showToast('Payment verification failed.', 'error');
                return;
            }

            const result = await response.json();

            // Backend returns { data: {...}, wallet_balance: ... } on success
            // response.ok means verification succeeded
            setPaymentState('success');
            setPaymentDetails({
                amount: formatNairaFixed(amount),
                reference: reference
            });
            showToast(`Payment of ${formatNairaFixed(amount)} successful!`, 'success');

            // Reload wallet data after a short delay
            refreshUserData();
            setTimeout(() => {
                if (!sessionStorage.getItem('walletReturnTo')) {
                    setPaymentModalOpen(false);
                    setPaymentState('idle');
                }
                loadWalletData();
            }, 2500);

        } catch (e) {
            console.error("Verification error:", e);
            setPaymentState('failed');
            setPaymentDetails({
                reference: reference,
                message: "Unable to verify payment. Please contact support."
            });
            showToast('Failed to verify payment. Check your connection.', 'error');
        }
    };

    const handleAddMoney = async () => {
        const amount = parseFloat(addAmount);
        if (!amount || amount <= 0) {
            showToast("Please enter a valid amount", 'error');
            return;
        }
        if (amount > 1000000) {
            showToast("Amount exceeds maximum limit of ₦1,000,000", 'error');
            return;
        }

        lastPaymentAmountRef.current = amount;

        setIsAddMoneyOpen(false);
        setDrawerOverlayOpen(false);
        setPaymentModalOpen(true);
        setPaymentState('loading');

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/wallet/topup`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${user.access}`
                },
                body: JSON.stringify({ amount, callback_url: window.location.href })
            });

            if (!response.ok) {
                const err = await response.json().catch(() => ({}));
                if (response.status === 401) {
                    showToast('Session expired. Redirecting to login...', 'error');
                    setTimeout(() => logout(), 1500);
                    return;
                }
                setPaymentState('failed');
                setPaymentDetails({ message: err.detail || err.error || "Payment initialization failed. Please try again." });
                showToast(err.detail || 'Failed to initialize payment', 'error');
                return;
            }

            const data = await response.json();
            if (data?.details?.data?.authorization_url) {
                sessionStorage.setItem("pendingPaymentReference", data.details.data.reference);
                sessionStorage.setItem("pendingPaymentAmount", amount.toString());
                window.location.href = data.details.data.authorization_url;
            } else {
                setPaymentState('failed');
                setPaymentDetails({ message: "Failed to initialize payment. Please try again." });
                showToast("Failed to initialize payment.", 'error');
            }

        } catch (e) {
            setPaymentState('failed');
            setPaymentDetails({ message: "An error occurred. Please try again." });
            showToast("Failed to process payment. Check your connection.", 'error');
        }
    };

    const retryPayment = () => {
        setPaymentModalOpen(false);
        setPaymentState('idle');
        if (lastPaymentAmountRef.current > 0) {
            setAddAmount(lastPaymentAmountRef.current.toString());
        }
        setIsAddMoneyOpen(true);
        setDrawerOverlayOpen(true);
    };

    const handleWithdraw = () => {
        const amount = parseFloat(withdrawAmount);
        if (!amount || amount <= 0) {
            showToast("Please enter a valid amount", 'error');
            return;
        }
        if (!bankAccount || !routingNumber) {
            showToast("Please fill in all bank details", 'error');
            return;
        }
        if (balance < amount) {
            showToast("Insufficient balance", 'error');
            return;
        }

        // Record transaction locally (no backend withdrawal endpoint yet)
        const newTrans: Transaction = {
            userId: user.user?.id,
            type: "debit",
            amount: amount,
            description: "Withdrew from wallet",
            date: new Date().toISOString()
        };

        const stored = localStorage.getItem("transactions");
        const allTrans = stored ? JSON.parse(stored) : [];
        allTrans.push(newTrans);
        localStorage.setItem("transactions", JSON.stringify(allTrans));

        setBalance(prev => prev - amount);
        showToast(`Successfully withdrew ${formatNairaFixed(amount)}`, 'success');

        setIsWithdrawOpen(false);
        setDrawerOverlayOpen(false);
        setWithdrawAmount('');
        setBankAccount('');
        setRoutingNumber('');
        loadWalletData();
    };

    const closeDrawers = () => {
        setIsAddMoneyOpen(false);
        setIsWithdrawOpen(false);
        setDrawerOverlayOpen(false);
    };

    if (!user) return <AuthWall reason="access your wallet" loading={loading} />;

    const quickAmounts = [1000, 2000, 5000, 10000, 20000];
    const isCredit = (t: any) => (t.type || t.transaction_type || '').toString().toLowerCase().includes('credit');
    const totalIn = transactions.filter(isCredit).reduce((a, t) => a + Number(t.amount || 0), 0);
    const totalOut = transactions.filter(t => !isCredit(t)).reduce((a, t) => a + Number(t.amount || 0), 0);

    const field = 'w-full h-12 px-4 rounded-2xl border border-black/10 dark:border-white/10 bg-zinc-50 dark:bg-white/5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:bg-white dark:focus:bg-white/10 transition';
    const goBack = () => {
        const r = sessionStorage.getItem('walletReturnTo');
        sessionStorage.removeItem('walletReturnTo');
        if (r) window.location.href = r;
    };

    const Sheet = ({ open, title, children }: { open: boolean; title: string; children: React.ReactNode }) => (
        <AnimatePresence>
            {open && (
                <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-label={title}
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', stiffness: 320, damping: 34 }}
                    className="fixed z-50 inset-x-0 bottom-0 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[420px] max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#14121f] rounded-t-[1.75rem] sm:rounded-[1.75rem] shadow-legacy-modal"
                >
                    <div className="sm:hidden mx-auto mt-2.5 w-10 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                    <div className="flex items-center justify-between px-6 pt-5">
                        <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">{title}</h3>
                        <button onClick={closeDrawers} className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center" aria-label="Close"><X size={18} /></button>
                    </div>
                    <div className="p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">{children}</div>
                </motion.div>
            )}
        </AnimatePresence>
    );

    return (
        <div className="w-full max-w-[960px] mx-auto px-3 py-5 sm:px-6 sm:py-10 text-zinc-900 dark:text-white">
            {/* Toasts */}
            <div className="fixed top-5 left-5 right-5 sm:left-auto sm:right-5 z-[10000] flex flex-col gap-2 pointer-events-none">
                <AnimatePresence>
                    {toasts.map(toast => (
                        <motion.div key={toast.id} initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                            className={`px-4 py-3 rounded-2xl text-white text-sm font-medium shadow-legacy-modal ${toast.type === 'error' ? 'bg-red-500' : toast.type === 'success' ? 'bg-emerald-600' : 'bg-blue-600'}`}>
                            {toast.message}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            <h1 className="text-3xl font-extrabold mb-5">Wallet</h1>

            {returnTo && (
                <FadeIn className="mb-4 flex items-center gap-3 rounded-2xl bg-amber-50 dark:bg-amber-300/10 p-3 pl-4 text-sm">
                    <ShoppingCart size={18} className="text-amber-600 dark:text-amber-300" />
                    <span className="flex-1">Top up, then head back to finish checking out.</span>
                    <button onClick={goBack} className="h-9 px-4 rounded-full bg-amber-300 text-[#14112b] font-bold text-xs">Back to cart</button>
                </FadeIn>
            )}

            {/* Card */}
            <motion.div
                initial={{ opacity: 0, y: 20, rotateX: 12 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="relative overflow-hidden rounded-[1.75rem] brand-gradient text-white p-6 sm:p-8 shadow-glow [perspective:800px]"
            >
                <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-amber-300/20 blur-3xl" />
                <div className="absolute right-6 top-6 grid grid-cols-2 gap-1.5">
                    <span className="w-4 h-4 rounded-[4px] bg-amber-300" /><span /><span /><span className="w-4 h-4 rounded-[4px] bg-amber-300" />
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/70">Kauchy wallet</p>
                <p className="mt-3 text-4xl sm:text-5xl font-extrabold font-display tabular-nums">
                    <CountUp value={balance} format={formatNairaFixed} />
                </p>
                <p className="text-sm text-white/70 mt-1">Available balance</p>
                <div className="mt-6 grid grid-cols-2 gap-3 max-w-sm">
                    <Pressable onClick={() => { setIsAddMoneyOpen(true); setDrawerOverlayOpen(true); setAddAmount(''); }} className="h-12 rounded-full bg-amber-300 text-[#14112b] font-bold flex items-center justify-center gap-2">
                        <Plus size={18} strokeWidth={3} /> Add money
                    </Pressable>
                    <Pressable onClick={() => { setIsWithdrawOpen(true); setDrawerOverlayOpen(true); }} className="h-12 rounded-full bg-white/15 backdrop-blur font-bold flex items-center justify-center gap-2 border border-white/20">
                        <ArrowUpRight size={18} /> Withdraw
                    </Pressable>
                </div>
            </motion.div>

            {/* In / out */}
            <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500"><span className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 flex items-center justify-center"><ArrowDownLeft size={14} /></span>Money in</div>
                    <p className="mt-2 text-lg font-extrabold tabular-nums">{formatNairaFixed(totalIn)}</p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500"><span className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-500/15 text-red-500 flex items-center justify-center"><ArrowUpRight size={14} /></span>Money out</div>
                    <p className="mt-2 text-lg font-extrabold tabular-nums">{formatNairaFixed(totalOut)}</p>
                </div>
            </div>

            {/* Transactions */}
            <section className="mt-6 rounded-[1.5rem] bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 shadow-legacy-card overflow-hidden">
                <h2 className="text-lg font-bold px-5 pt-5 pb-3">Activity</h2>
                {transactions.length === 0 ? (
                    <EmptyState icon={<Receipt size={28} />} title="No activity yet" body="Top-ups and payments will show up here." />
                ) : (
                    <Stagger gap={0.03}>
                        {transactions.map((t: any, i) => {
                            const credit = isCredit(t);
                            return (
                                <StaggerItem key={t.id ?? i} className="flex items-center gap-3 px-5 py-3.5 border-t border-black/5 dark:border-white/[0.06]">
                                    <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${credit ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600' : 'bg-red-100 dark:bg-red-500/15 text-red-500'}`}>
                                        {credit ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                                    </span>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold truncate">{t.description || (credit ? 'Wallet top-up' : 'Payment')}</p>
                                        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t.date ? new Date(t.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}{t.status ? ` · ${t.status}` : ''}</p>
                                    </div>
                                    <span className={`text-sm font-extrabold tabular-nums ${credit ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-900 dark:text-white'}`}>
                                        {credit ? '+' : '−'}{formatNairaFixed(t.amount)}
                                    </span>
                                </StaggerItem>
                            );
                        })}
                    </Stagger>
                )}
            </section>

            {/* Overlay */}
            <AnimatePresence>
                {drawerOverlayOpen && (
                    <motion.div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeDrawers} />
                )}
            </AnimatePresence>

            {Sheet({
                open: isAddMoneyOpen,
                title: 'Add money',
                children: (
                    <>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Amount</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-zinc-400">₦</span>
                            <input type="number" inputMode="numeric" placeholder="0" value={addAmount} onChange={(e) => setAddAmount(e.target.value)}
                                className="w-full h-16 pl-11 pr-4 rounded-2xl bg-zinc-50 dark:bg-white/5 text-3xl font-extrabold text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40" autoFocus />
                        </div>
                        <div className="flex flex-wrap gap-2 mt-3">
                            {quickAmounts.map(a => (
                                <button key={a} onClick={() => setAddAmount(String(a))} className={`h-9 px-3.5 rounded-full text-sm font-semibold border transition-colors ${Number(addAmount) === a ? 'bg-blue-600 text-white border-blue-600' : 'border-black/10 dark:border-white/10 hover:border-blue-500'}`}>
                                    {formatNairaFixed(a).replace(/\.00$/, '')}
                                </button>
                            ))}
                        </div>
                        <Pressable onClick={handleAddMoney} className="mt-6 w-full h-13 py-3.5 rounded-full brand-gradient text-white font-bold shadow-glow flex items-center justify-center gap-2">
                            <Lock size={16} /> Pay with Paystack
                        </Pressable>
                        <p className="mt-3 text-[11px] text-center text-zinc-500">You’ll be sent to Paystack to finish, then brought back here.</p>
                    </>
                ),
            })}

            {Sheet({
                open: isWithdrawOpen,
                title: 'Withdraw',
                children: (
                    <div className="flex flex-col gap-4">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Amount (₦)</label>
                            <input type="number" inputMode="numeric" placeholder="0" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} className={field} />
                            <button onClick={() => setWithdrawAmount(String(balance))} className="mt-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300">Use full balance ({formatNairaFixed(balance)})</button>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Account number</label>
                            <input type="text" inputMode="numeric" maxLength={10} placeholder="0123456789" value={bankAccount} onChange={(e) => setBankAccount(e.target.value.replace(/\D/g, ''))} className={field} />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">Bank</label>
                            <input type="text" placeholder="GTBank, Access, Opay…" value={routingNumber} onChange={(e) => setRoutingNumber(e.target.value)} className={field} />
                        </div>
                        <Pressable onClick={handleWithdraw} className="mt-2 w-full py-3.5 rounded-full bg-blue-600 text-white font-bold shadow-glow">Withdraw funds</Pressable>
                    </div>
                ),
            })}

            {/* Payment status */}
            <AnimatePresence>
                {paymentModalOpen && (
                    <>
                        <motion.div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9998]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.92, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                            className="fixed inset-x-4 top-1/2 -translate-y-1/2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[440px] bg-white dark:bg-[#14121f] rounded-[1.75rem] shadow-legacy-modal z-[9999] p-6 sm:p-8 text-center"
                        >
                            {paymentState === 'loading' && (
                                <div className="min-h-[240px] flex flex-col items-center justify-center">
                                    <motion.div className="w-14 h-14 rounded-2xl brand-gradient mb-6" animate={{ rotate: 360, borderRadius: ['30%', '50%', '30%'] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
                                    <h3 className="text-2xl font-extrabold">Processing</h3>
                                    <p className="text-sm text-zinc-500 mt-2">Hold on while we confirm your payment.</p>
                                </div>
                            )}
                            {paymentState === 'success' && (
                                <div className="flex flex-col items-center">
                                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }} className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center mb-5 shadow-[0_12px_32px_rgba(16,185,129,0.35)]">
                                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><motion.path d="M5 12l5 5L20 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2, duration: 0.4 }} /></svg>
                                    </motion.div>
                                    <h3 className="text-2xl font-extrabold">Wallet funded</h3>
                                    <p className="text-3xl font-extrabold text-blue-700 dark:text-blue-300 mt-2">{paymentDetails.amount}</p>
                                    <p className="text-xs text-zinc-500 mt-2 break-all">Ref: {paymentDetails.reference}</p>
                                    <div className="flex gap-3 w-full mt-6">
                                        <button className="flex-1 py-3 rounded-full bg-black/5 dark:bg-white/10 text-sm font-bold" onClick={() => { setPaymentModalOpen(false); setPaymentState('idle'); }}>Done</button>
                                        {returnTo && <button className="flex-1 py-3 rounded-full bg-blue-600 text-white text-sm font-bold shadow-glow" onClick={goBack}>Back to cart</button>}
                                    </div>
                                </div>
                            )}
                            {paymentState === 'failed' && (
                                <div className="flex flex-col items-center">
                                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1, x: [0, -8, 8, -6, 6, 0] }} transition={{ duration: 0.5 }} className="w-20 h-20 rounded-full bg-red-500 flex items-center justify-center mb-5 text-white"><X size={36} strokeWidth={3} /></motion.div>
                                    <h3 className="text-2xl font-extrabold">Payment failed</h3>
                                    <p className="text-sm text-zinc-500 mt-2">{paymentDetails.message}</p>
                                    {paymentDetails.reference && <p className="text-xs text-zinc-500 mt-2 break-all">Ref: {paymentDetails.reference}</p>}
                                    <div className="flex gap-3 w-full mt-6">
                                        <button className="flex-1 py-3 rounded-full bg-black/5 dark:bg-white/10 text-sm font-bold" onClick={() => { setPaymentModalOpen(false); setPaymentState('idle'); }}>Close</button>
                                        <button className="flex-1 py-3 rounded-full bg-blue-600 text-white text-sm font-bold" onClick={retryPayment}>Try again</button>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}
