"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { festiveConfetti } from '@/components/festive/confetti';
import { useAuth } from '@/context/AuthContext';
import { AuthWall } from '@/context/AuthGateContext';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { formatNairaFixed } from '@/utils/formatCurrency';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Lock, Minus, Plus, ShoppingBag, Trash2, Wallet, X } from 'lucide-react';
import { useUserData } from '@/context/UserDataContext';
import { CountUp, EmptyState, Pressable, Skeleton } from '@/components/ui/motion';

const ProductModal = dynamic(() => import('@/components/ProductModal'), { ssr: false });

interface CartItem {
    id: number;
    user: number;
    product: number;
    quantity: number;
    product_name: string;
    product_image: string[] | null;
    product_price: number;
    // Sent by the backend once sale prices are live; product_price is then the sale price.
    product_original_price?: number;
    product_on_sale?: boolean;
    vendor_name: string;
}

interface Toast {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
}

interface CheckoutResult {
    message: string;
    total_amount_naira: number;
    orders_created: number;
    orders: Array<{
        order_id: string;
        vendor_id: number;
        amount: number;
        status: string;
    }>;
}

export default function CartPage(): JSX.Element {
    const { user, logout, loading: authLoading } = useAuth();
    const router = useRouter();
    const { walletBalance, refreshUserData } = useUserData();
    const [cartItems, setCartItems] = useState<CartItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Checkout states
    const [checkoutLoading, setCheckoutLoading] = useState(false);
    const [checkoutResult, setCheckoutResult] = useState<CheckoutResult | null>(null);
    const [checkoutError, setCheckoutError] = useState<{ error: string; balance_naira?: number; required_naira?: number } | null>(null);
    const [showCheckoutModal, setShowCheckoutModal] = useState(false);

    // Toast State
    const [toasts, setToasts] = useState<Toast[]>([]);

    const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 3500);
    }, []);

    useEffect(() => {
        if (user) {
            fetchCart();
        } else {
            setLoading(false);
        }
    }, [user]);

    const fetchCart = async () => {
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/cart/cart-items/`, {
                headers: {
                    Authorization: `Bearer ${user?.access}`,
                    "Content-Type": "application/json"
                }
            });

            if (!res.ok) {
                if (res.status === 401) {
                    showToast('Session expired. Redirecting to login...', 'error');
                    setTimeout(() => logout(), 1500);
                    return;
                }
                showToast('Failed to load cart.', 'error');
                return;
            }

            const data = await res.json();
            setCartItems(data);
        } catch (e) {
            console.error(e);
            showToast('Failed to load cart. Check your connection.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const removeFromCart = async (cartItemId: number) => {
        // Optimistic removal
        const previousItems = [...cartItems];
        setCartItems(prev => prev.filter(item => item.id !== cartItemId));

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/cart/cart-items/${cartItemId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${user?.access}` }
            });

            if (res.ok) {
                showToast('Item removed from cart', 'success');
                refreshUserData();
            } else {
                // Revert on failure
                setCartItems(previousItems);
                showToast('Failed to remove item', 'error');
            }
        } catch (e) {
            console.error("Failed to remove item", e);
            setCartItems(previousItems);
            showToast('Failed to remove item. Check your connection.', 'error');
        }
    };

    const updateQuantity = async (cartItemId: number, change: number) => {
        const item = cartItems.find(i => i.id === cartItemId);
        if (!item) return;

        const newQty = (item.quantity || 1) + change;
        if (newQty <= 0) {
            removeFromCart(cartItemId);
            return;
        }

        // Optimistic update
        setCartItems(prev => prev.map(i => i.id === cartItemId ? { ...i, quantity: newQty } : i));

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/cart/cart-items/${cartItemId}`, {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${user?.access}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ quantity: newQty })
            });

            if (!res.ok) {
                const errorData = await res.json();
                showToast(errorData.message || 'Failed to update quantity', 'error');
                // Revert to original quantity on failure
                setCartItems(prev => prev.map(i => i.id === cartItemId ? { ...i, quantity: item.quantity } : i));
            }
        } catch (e) {
            console.error("Failed to update quantity", e);
            showToast('Failed to update quantity. Check your connection.', 'error');
            // Revert on network failure
            setCartItems(prev => prev.map(i => i.id === cartItemId ? { ...i, quantity: item.quantity } : i));
        }
    };

    const subtotal = cartItems.reduce((acc, item) => {
        const price = Number(item.product_price || 0);
        const qty = Number(item.quantity || 1);
        return acc + (price * qty);
    }, 0);

    const handleCheckoutAll = async () => {
        if (cartItems.length === 0) {
            showToast("Your cart is empty", 'error');
            return;
        }

        setCheckoutLoading(true);
        setShowCheckoutModal(true);
        setCheckoutResult(null);
        setCheckoutError(null);

        try {
            const cartIds = cartItems.map(item => item.id);

            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payment/create-order/`, {
                method: 'POST',
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${user?.access}`
                },
                body: JSON.stringify({ cart_id: cartIds })
            });

            const data = await res.json();

            if (res.ok) {
                setCheckoutResult(data);
                festiveConfetti();
                showToast('Checkout successful! Orders created.', 'success');
                // Refresh cart — backend already cleared the items
                setCartItems([]);
                refreshUserData();
            } else if (res.status === 400 && data.error?.includes('Insufficient funds')) {
                setCheckoutError({
                    error: data.error,
                    balance_naira: data.balance_naira,
                    required_naira: data.required_naira
                });
            } else if (res.status === 401) {
                showToast('Session expired. Redirecting to login...', 'error');
                setShowCheckoutModal(false);
                setTimeout(() => logout(), 1500);
                return;
            } else if (res.status === 404) {
                setCheckoutError({ error: data.error || "Wallet not found. Please set up your wallet first." });
            } else if (res.status === 409) {
                setCheckoutError({ error: data.error || "Stock conflict. Please refresh and try again." });
                // Refresh cart to get updated data
                fetchCart();
            } else {
                setCheckoutError({ error: data.error || "Checkout failed. Please try again." });
            }
        } catch (e) {
            console.error("Checkout error:", e);
            setCheckoutError({ error: "Network error. Please check your connection and try again." });
        } finally {
            setCheckoutLoading(false);
        }
    };

    const handleProductClick = async (productId: number) => {
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}`);
            if (res.ok) {
                const data = await res.json();
                setSelectedProduct(data);
                setIsModalOpen(true);
            }
        } catch (e) { }
    };

    const closeCheckoutModal = () => {
        setShowCheckoutModal(false);
        setCheckoutResult(null);
        setCheckoutError(null);
    };

    if (!user) {
        return <AuthWall reason="view your cart" loading={authLoading} />;
    }

    // Checkout creates one order per vendor, so show the cart grouped that way.
    const groups = cartItems.reduce<Record<string, CartItem[]>>((acc, item) => {
        const k = item.vendor_name || 'Vendor';
        (acc[k] = acc[k] || []).push(item);
        return acc;
    }, {});
    const vendorCount = Object.keys(groups).length;
    const shortfall = Math.max(0, subtotal - walletBalance);
    const canPay = cartItems.length > 0 && shortfall === 0;
    const itemCount = cartItems.reduce((n, i) => n + Number(i.quantity || 1), 0);

    const steps = ['Cart', 'Pay', 'Collect'];
    const stepIndex = checkoutResult ? 2 : showCheckoutModal ? 1 : 0;

    return (
        <div className="w-full max-w-[1200px] mx-auto px-3 py-5 sm:px-6 sm:py-10 pb-40 lg:pb-10">
            {/* Toasts */}
            <div className="fixed top-5 right-5 z-[10000] flex flex-col gap-2 pointer-events-none">
                <AnimatePresence>
                    {toasts.map(toast => (
                        <motion.div
                            key={toast.id}
                            initial={{ opacity: 0, x: 40, scale: 0.95 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: 40 }}
                            className={`px-4 py-3 rounded-2xl text-white text-sm font-medium shadow-legacy-modal ${toast.type === 'error' ? 'bg-red-500' : toast.type === 'success' ? 'bg-emerald-600' : 'bg-blue-600'}`}
                        >
                            {toast.message}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {/* Header + progress */}
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white">Your cart</h1>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                        {cartItems.length === 0 ? 'Nothing here yet' : `${itemCount} ${itemCount === 1 ? 'item' : 'items'} from ${vendorCount} ${vendorCount === 1 ? 'vendor' : 'vendors'}`}
                    </p>
                </div>
                <ol className="flex items-center gap-2 text-xs font-semibold">
                    {steps.map((st, i) => (
                        <li key={st} className="flex items-center gap-2">
                            <span className={`flex items-center gap-1.5 h-8 px-3 rounded-full ${i <= stepIndex ? 'bg-blue-600 text-white' : 'bg-white dark:bg-white/5 text-zinc-500 border border-black/5 dark:border-white/10'}`}>
                                {i < stepIndex ? <Check size={14} /> : <span>{i + 1}</span>} {st}
                            </span>
                            {i < steps.length - 1 && <span className={`w-6 h-0.5 rounded ${i < stepIndex ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-zinc-700'}`} />}
                        </li>
                    ))}
                </ol>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
                {/* Items */}
                <div className="flex flex-col gap-5">
                    {loading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="flex gap-4 p-4 rounded-[1.25rem] bg-white dark:bg-white/[0.04]">
                                <Skeleton className="w-24 h-24 shrink-0" />
                                <div className="flex-1 space-y-2 py-1"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /><Skeleton className="h-4 w-1/4 mt-4" /></div>
                            </div>
                        ))
                    ) : cartItems.length === 0 ? (
                        <div className="rounded-[1.5rem] bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10">
                            <EmptyState
                                icon={<ShoppingBag size={28} />}
                                title="Your cart is empty"
                                body="Scroll the feed or browse the market, then add what you like."
                                action={
                                    <div className="flex gap-2">
                                        <Link href="/marketplace" className="inline-flex h-11 items-center px-5 rounded-full bg-blue-600 text-white text-sm font-bold shadow-glow">Browse market</Link>
                                        <Link href="/" className="inline-flex h-11 items-center px-5 rounded-full bg-black/5 dark:bg-white/10 text-sm font-bold text-zinc-800 dark:text-white">Open feed</Link>
                                    </div>
                                }
                            />
                        </div>
                    ) : (
                        Object.entries(groups).map(([vendor, items]) => (
                            <section key={vendor} className="rounded-[1.5rem] bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 shadow-legacy-card overflow-hidden">
                                <header className="flex items-center gap-2 px-4 py-3 border-b border-black/5 dark:border-white/10">
                                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">{vendor.charAt(0).toUpperCase()}</span>
                                    <span className="text-sm font-bold text-zinc-900 dark:text-white">{vendor}</span>
                                    <span className="ml-auto text-xs text-zinc-500">1 order</span>
                                </header>
                                <AnimatePresence initial={false}>
                                    {items.map(item => {
                                        const imageSrc = item.product_image?.[0] || '/placeholder.svg';
                                        const name = item.product_name || 'Unknown product';
                                        const price = Number(item.product_price || 0);
                                        const qty = Number(item.quantity || 1);
                                        return (
                                            <motion.div
                                                key={item.id}
                                                layout
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0, x: -40 }}
                                                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                                                className="overflow-hidden"
                                            >
                                                <div className="flex gap-4 p-4 border-t first:border-t-0 border-black/5 dark:border-white/[0.06]">
                                                    <button onClick={() => handleProductClick(item.product)} className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0" aria-label={`View ${name}`}>
                                                        <Image src={imageSrc} alt={name} fill sizes="112px" className="object-cover hover:scale-105 transition-transform duration-500" onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
                                                    </button>
                                                    <div className="flex-1 min-w-0 flex flex-col">
                                                        <button onClick={() => handleProductClick(item.product)} className="text-left text-[15px] font-semibold text-zinc-900 dark:text-white line-clamp-2 hover:text-blue-700 dark:hover:text-blue-300">{name}</button>
                                                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                                                            {formatNairaFixed(price)} each
                                                            {item.product_on_sale && Number(item.product_original_price) > price && (
                                                                <s className="ml-1.5 text-xs opacity-70">{formatNairaFixed(Number(item.product_original_price))}</s>
                                                            )}
                                                        </p>
                                                        <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                                                            <div className="flex items-center h-9 rounded-full bg-zinc-100 dark:bg-white/5 p-1">
                                                                <button className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white dark:hover:bg-white/10" onClick={() => updateQuantity(item.id, -1)} aria-label="Decrease quantity">
                                                                    {qty === 1 ? <Trash2 size={14} className="text-red-500" /> : <Minus size={14} />}
                                                                </button>
                                                                <AnimatePresence mode="popLayout" initial={false}>
                                                                    <motion.span key={qty} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} className="w-8 text-center text-sm font-bold tabular-nums">{qty}</motion.span>
                                                                </AnimatePresence>
                                                                <button className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white dark:hover:bg-white/10" onClick={() => updateQuantity(item.id, 1)} aria-label="Increase quantity">
                                                                    <Plus size={14} />
                                                                </button>
                                                            </div>
                                                            <span className="text-base font-extrabold text-zinc-900 dark:text-white tabular-nums">{formatNairaFixed(price * qty)}</span>
                                                        </div>
                                                    </div>
                                                    <button className="self-start p-1.5 -m-1 rounded-full text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10" onClick={() => removeFromCart(item.id)} aria-label="Remove">
                                                        <X size={16} />
                                                    </button>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            </section>
                        ))
                    )}
                </div>

                {/* Summary: sticky card on desktop, bottom sheet bar on mobile */}
                {cartItems.length > 0 && (
                    <aside className="fixed lg:sticky bottom-[65px] lg:bottom-auto lg:top-8 inset-x-0 lg:inset-x-auto z-40 lg:z-auto rounded-t-[1.5rem] lg:rounded-[1.5rem] bg-white dark:bg-[#14121f] border border-black/5 dark:border-white/10 shadow-legacy-modal lg:shadow-legacy-card p-5">
                        <div className="hidden lg:block">
                            <h2 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">Summary</h2>
                            <div className="flex justify-between text-sm text-zinc-500 dark:text-zinc-400 mb-2"><span>Subtotal</span><span className="font-semibold text-zinc-900 dark:text-white">{formatNairaFixed(subtotal)}</span></div>
                            <div className="flex justify-between text-sm text-zinc-500 dark:text-zinc-400 mb-4"><span>Orders created</span><span className="font-semibold text-zinc-900 dark:text-white">{vendorCount}</span></div>
                        </div>

                        {/* Wallet check */}
                        <div className={`flex items-center gap-3 rounded-2xl p-3 mb-4 ${shortfall > 0 ? 'bg-amber-50 dark:bg-amber-300/10' : 'bg-emerald-50 dark:bg-emerald-500/10'}`}>
                            <Wallet size={18} className={shortfall > 0 ? 'text-amber-600 dark:text-amber-300' : 'text-emerald-600 dark:text-emerald-400'} />
                            <div className="flex-1 text-xs">
                                <p className="font-semibold text-zinc-800 dark:text-zinc-100">Wallet: {formatNairaFixed(walletBalance)}</p>
                                <p className="text-zinc-500 dark:text-zinc-400">{shortfall > 0 ? `You need ${formatNairaFixed(shortfall)} more` : 'Enough to pay for this cart'}</p>
                            </div>
                            {shortfall > 0 && (
                                <Link href={`/wallet?topup=${Math.ceil(shortfall)}&return=/cart`} className="h-8 px-3 rounded-full bg-amber-300 text-[#14112b] text-xs font-bold flex items-center">Top up</Link>
                            )}
                        </div>

                        <div className="flex items-center justify-between mb-4">
                            <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400">Total</span>
                            <span className="text-2xl font-extrabold text-zinc-900 dark:text-white font-display"><CountUp value={subtotal} format={formatNairaFixed} /></span>
                        </div>

                        {canPay ? (
                            <Pressable
                                className="w-full h-13 py-3.5 rounded-full brand-gradient text-white font-bold shadow-glow disabled:opacity-60 flex items-center justify-center gap-2"
                                disabled={checkoutLoading}
                                onClick={handleCheckoutAll}
                            >
                                <Lock size={16} /> {checkoutLoading ? 'Processing…' : `Pay ${formatNairaFixed(subtotal)} from wallet`}
                            </Pressable>
                        ) : (
                            <Link href={`/wallet?topup=${Math.ceil(shortfall)}&return=/cart`} className="w-full py-3.5 rounded-full bg-amber-300 text-[#14112b] font-bold flex items-center justify-center gap-2">
                                <Plus size={16} strokeWidth={3} /> Top up {formatNairaFixed(shortfall)} to continue
                            </Link>
                        )}
                        <p className="hidden lg:block mt-3 text-[11px] text-center text-zinc-500 dark:text-zinc-400">Each vendor gets a QR code to confirm handover when you collect.</p>
                    </aside>
                )}
            </div>

            {/* Checkout result sheet */}
            <AnimatePresence>
                {showCheckoutModal && (
                    <>
                        <motion.div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9998]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !checkoutLoading && closeCheckoutModal()} />
                        <motion.div
                            role="dialog"
                            aria-modal="true"
                            initial={{ y: '100%', opacity: 0.6 }}
                            animate={{ y: 0, opacity: 1 }}
                            exit={{ y: '100%', opacity: 0 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                            className="fixed z-[9999] inset-x-0 bottom-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 w-full sm:w-[460px] bg-white dark:bg-[#14121f] rounded-t-[1.75rem] sm:rounded-[1.75rem] shadow-legacy-modal p-6 sm:p-8 text-center"
                        >
                            {checkoutLoading && (
                                <div className="min-h-[240px] flex flex-col items-center justify-center">
                                    <motion.div className="w-14 h-14 rounded-2xl brand-gradient mb-6" animate={{ rotate: [0, 90, 180, 270, 360], borderRadius: ['30%', '50%', '30%'] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
                                    <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-white">Paying vendors…</h3>
                                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2">Hold on while we create your orders.</p>
                                </div>
                            )}

                            {!checkoutLoading && checkoutResult && (
                                <div className="flex flex-col items-center">
                                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }} className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center mb-5 shadow-[0_12px_32px_rgba(16,185,129,0.35)]">
                                        <motion.svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                            <motion.path d="M5 12l5 5L20 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2, duration: 0.4 }} />
                                        </motion.svg>
                                    </motion.div>
                                    <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-white">Order placed</h3>
                                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 mb-5">{checkoutResult.message}</p>
                                    <div className="w-full rounded-2xl bg-zinc-50 dark:bg-white/5 p-4 text-left text-sm mb-5">
                                        <div className="flex justify-between py-1.5"><span className="text-zinc-500">Paid</span><span className="font-bold text-zinc-900 dark:text-white">{formatNairaFixed(checkoutResult.total_amount_naira)}</span></div>
                                        <div className="flex justify-between py-1.5"><span className="text-zinc-500">Orders</span><span className="font-bold text-zinc-900 dark:text-white">{checkoutResult.orders_created}</span></div>
                                        {checkoutResult.orders.map((order, i) => (
                                            <div key={i} className="flex justify-between py-1.5 border-t border-black/5 dark:border-white/10 mt-1.5">
                                                <span className="text-zinc-500 truncate mr-3">#{order.order_id}</span>
                                                <span className="font-semibold capitalize text-amber-600 dark:text-amber-300">{order.status}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-5">Next: chat with each vendor to arrange pickup, then show your order QR when you collect.</p>
                                    <div className="flex gap-3 w-full">
                                        <button className="flex-1 py-3 rounded-full bg-black/5 dark:bg-white/10 text-sm font-bold text-zinc-800 dark:text-white" onClick={() => { closeCheckoutModal(); router.push('/marketplace'); }}>Keep shopping</button>
                                        <button className="flex-1 py-3 rounded-full bg-blue-600 text-white text-sm font-bold shadow-glow" onClick={() => { closeCheckoutModal(); router.push('/orders'); }}>Track orders</button>
                                    </div>
                                </div>
                            )}

                            {!checkoutLoading && checkoutError && (
                                <div className="flex flex-col items-center">
                                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1, x: [0, -8, 8, -6, 6, 0] }} transition={{ duration: 0.5 }} className="w-20 h-20 rounded-full bg-red-500 flex items-center justify-center mb-5 text-white">
                                        <X size={36} strokeWidth={3} />
                                    </motion.div>
                                    <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-white">Checkout didn’t go through</h3>
                                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 mb-5">{checkoutError.error}</p>
                                    {checkoutError.balance_naira !== undefined && checkoutError.required_naira !== undefined && (
                                        <div className="w-full rounded-2xl bg-zinc-50 dark:bg-white/5 p-4 text-left text-sm mb-5">
                                            <div className="flex justify-between py-1.5"><span className="text-zinc-500">Your balance</span><span className="font-bold text-red-500">{formatNairaFixed(checkoutError.balance_naira)}</span></div>
                                            <div className="flex justify-between py-1.5"><span className="text-zinc-500">Required</span><span className="font-bold text-zinc-900 dark:text-white">{formatNairaFixed(checkoutError.required_naira)}</span></div>
                                        </div>
                                    )}
                                    <div className="flex gap-3 w-full">
                                        <button className="flex-1 py-3 rounded-full bg-black/5 dark:bg-white/10 text-sm font-bold text-zinc-800 dark:text-white" onClick={closeCheckoutModal}>Close</button>
                                        {checkoutError.balance_naira !== undefined ? (
                                            <button className="flex-1 py-3 rounded-full bg-amber-300 text-[#14112b] text-sm font-bold" onClick={() => { closeCheckoutModal(); router.push(`/wallet?topup=${Math.ceil((checkoutError.required_naira || 0) - (checkoutError.balance_naira || 0))}&return=/cart`); }}>Add funds</button>
                                        ) : (
                                            <button className="flex-1 py-3 rounded-full bg-blue-600 text-white text-sm font-bold" onClick={() => { closeCheckoutModal(); handleCheckoutAll(); }}>Try again</button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {isModalOpen && selectedProduct && (
                <ProductModal product={selectedProduct} onClose={() => setIsModalOpen(false)} addToCart={() => { }} />
            )}
        </div>
    );
}
