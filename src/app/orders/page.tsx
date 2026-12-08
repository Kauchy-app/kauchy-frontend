"use client";
import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '@/context/AuthContext';
import { AuthWall } from '@/context/AuthGateContext';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { formatNaira, formatNairaFixed } from '@/utils/formatCurrency';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, ChevronLeft, MessageCircle, Package, ScanLine, ShoppingBag, Store, X } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { EmptyState, Pressable, Skeleton, Stagger, StaggerItem } from '@/components/ui/motion';

const QRScannerOverlay = dynamic(() => import('@/components/QRScannerOverlay'), { ssr: false });

function OrdersPageContent() {
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
    const [activeTab, setActiveTab] = useState<'qrcode' | 'camera'>('qrcode');
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [scanResult, setScanResult] = useState<string | null>(null);
    const [validationStatus, setValidationStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [validationMessage, setValidationMessage] = useState<string | null>(null);
    const [disputeOpen, setDisputeOpen] = useState(false);
    const [disputeMessage, setDisputeMessage] = useState('');
    const [disputeSubmitting, setDisputeSubmitting] = useState(false);
    const [filter, setFilter] = useState<'all' | 'buying' | 'selling'>('all');
    const [confirmReject, setConfirmReject] = useState(false);
    const { showToast } = useToast();

    const { user, loading: authLoading } = useAuth();
    const currentUserName = user?.user?.username || user?.username;
    const searchParams = useSearchParams();
    const orderIdParam = searchParams.get('id');

    // Effect to handle responsive sidebar state
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 1024) {
                setIsSidebarOpen(true);
            } else {
                setIsSidebarOpen(false);
            }
        };
        
        // Initial check
        handleResize();

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const fetchOrders = useCallback(async () => {
        if (!user?.access) return;
        setLoading(true);
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/my_orders/`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${user.access}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                setOrders(data);
                // Update selected order if it exists
                if (selectedOrder) {
                    const updatedSelected = data.find((o: any) => o.id === selectedOrder.id);
                    if (updatedSelected) {
                        setSelectedOrder(updatedSelected);
                    } else {
                        setSelectedOrder(null);
                    }
                } else if (orderIdParam) {
                    const orderFromParam = data.find((o: any) => o.id.toString() === orderIdParam);
                    if (orderFromParam) {
                        handleOrderClick(orderFromParam);
                        window.history.replaceState({}, document.title, window.location.pathname);
                    }
                }
            }
        } catch (error) {
            console.error("Error fetching orders:", error);
        } finally {
            setLoading(false);
        }
    }, [user, selectedOrder]);

    useEffect(() => {
        fetchOrders();
    }, [user]);

    // Keep a stable reference to the latest fetchOrders so the socket below can
    // call it without reconnecting every time selectedOrder changes.
    const fetchOrdersRef = useRef(fetchOrders);
    fetchOrdersRef.current = fetchOrders;

    // Live updates: the backend has no dedicated order socket, but it pushes an
    // 'order' notification to the vendor/buyer when an order is scanned/completed.
    // Listen on that same stream and refetch so the view (e.g. the QR panel)
    // reflects the new status without a manual reload.
    useEffect(() => {
        if (!user?.access) return;

        const wsHost = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000';
        const ws = new WebSocket(`${wsHost}/ws/notifications/?token=${user.access}`);

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.type === 'new_notification' && data.notification?.notification_type === 'order') {
                    fetchOrdersRef.current();
                }
            } catch (e) {
                console.error('Error parsing order update:', e);
            }
        };
        ws.onerror = (err) => console.error('Order updates WebSocket error:', err);

        return () => ws.close();
    }, [user?.access]);

    const handleVendorResponse = async (orderId: string, action: 'accept' | 'reject') => {
        if (!user?.access) return;
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/respond/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${user.access}`
                },
                body: JSON.stringify({ order_id: orderId, action })
            });
            if (response.ok) {
                const result = await response.json();
                // If rejected it might be deleted or set to expired, either way refresh list
                showToast(action === 'accept' ? 'Order accepted' : 'Order rejected and buyer refunded', 'success');
                fetchOrders();
            } else {
                const errData = await response.json();
                showToast(errData.error || "Failed to respond to order", 'error');
            }
        } catch (error) {
            console.error("Error responding to order:", error);
        }
    };

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    const handleOrderClick = async (order: any) => {
        setSelectedOrder(order);
        setConfirmReject(false);
        setScanResult(null);
        setValidationStatus('idle');
        setValidationMessage(null);
        if (window.innerWidth < 1024) {
            setIsSidebarOpen(false);
        }
        // Auto-select the correct tab based on role
        const isBuyer = currentUserName && order.buyer_username === currentUserName;
        const isVendor = currentUserName && order.vendor_username === currentUserName;
        if (isVendor) {
            setActiveTab('qrcode');
        } else if (isBuyer) {
            setActiveTab('camera');
        } else {
            setActiveTab('qrcode');
        }
        
        // Mark as read if it is unread
        if (!order.is_read && user?.access) {
            try {
                // Optimistically update the local state
                setOrders(prev => prev.map(o => o.id === order.id ? { ...o, is_read: true } : o));
                
                await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/mark_read/`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${user.access}`
                    },
                    body: JSON.stringify({ order_id: order.id })
                });
            } catch (error) {
                console.error("Error marking order as read:", error);
            }
        }
    };

    const handleScanSuccess = useCallback(async (data: string) => {        setScanResult(data);
        setIsScannerOpen(false);
        setValidationStatus('loading');
        setValidationMessage('Validating order...');

        try {
            let parsedData;
            try {
                parsedData = JSON.parse(data);
            } catch (e) {
                setValidationStatus('error');
                setValidationMessage('Invalid QR code format.');
                return;
            }

            const orderId = parsedData.id || data;

            if (!user?.access) {
                 setValidationStatus('error');
                 setValidationMessage('Authentication required.');
                 return;
            }

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/validate_order_qr/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${user.access}`
                },
                body: JSON.stringify({ order_id: orderId })
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                setValidationStatus('error');
                setValidationMessage(errData.error || errData.detail || 'Failed to validate order.');
                return;
            }

            const result = await response.json();
            setValidationStatus('success');
            setValidationMessage(result.message || 'Order validated successfully.');
            
            if (selectedOrder && selectedOrder.id === orderId) {
                setSelectedOrder({ ...selectedOrder, status: result.order_status || 'completed' });
            }

        } catch (error) {
            console.error("Error validating order:", error);
            setValidationStatus('error');
            setValidationMessage('Network error while validating order.');
        }
    }, [user, selectedOrder]);

    const handleSubmitDispute = async () => {
        const text = disputeMessage.trim();
        if (!text) return;
        if (!user?.access) { showToast('Please log in to raise a dispute.', 'error'); return; }
        setDisputeSubmitting(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/dispute/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.access}` },
                body: JSON.stringify({ message: selectedOrder ? `Order #${selectedOrder.id}: ${text}` : text }),
            });
            if (res.ok) {
                setDisputeOpen(false);
                setDisputeMessage('');
                showToast('Your report was sent. Our team will review it shortly.', 'success');
            } else {
                showToast('Could not send your report. Please try again.', 'error');
            }
        } catch (e) {
            showToast('Network error. Please try again.', 'error');
        } finally {
            setDisputeSubmitting(false);
        }
    };

    if (!user) return <AuthWall reason="view your orders" loading={authLoading} />;

    const isDone = (st: string) => st === 'completed' || st === 'successful';
    const isFailed = (st: string) => ['expired', 'rejected', 'cancelled', 'canceled', 'failed', 'refunded'].includes((st || '').toLowerCase());
    const statusStyle = (st: string) =>
        isDone(st) ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
            : isFailed(st) ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300'
                : st === 'pending' ? 'bg-amber-100 text-amber-800 dark:bg-amber-300/15 dark:text-amber-200'
                    : 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-200';

    const visibleOrders = orders.filter(o => {
        if (filter === 'buying') return o.buyer_username === currentUserName;
        if (filter === 'selling') return o.vendor_username === currentUserName;
        return true;
    });
    const hasSelling = orders.some(o => o.vendor_username === currentUserName);

    const sel = selectedOrder;
    const iAmVendor = !!sel && !!currentUserName && sel.vendor_username === currentUserName;
    const iAmBuyer = !!sel && !!currentUserName && sel.buyer_username === currentUserName;

    // Timeline: placed → vendor accepted → collected (QR verified)
    const timeline = sel ? (() => {
        const st = (sel.status || '').toLowerCase();
        const failed = isFailed(st);
        const done = isDone(st);
        const accepted = done || (!failed && st !== 'pending');
        return [
            { label: 'Order placed', sub: new Date(sel.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }), state: 'done' as const },
            { label: failed ? `Order ${st}` : 'Vendor accepts', sub: failed ? 'The buyer is refunded to their wallet' : iAmVendor ? 'Accept or reject below' : 'Waiting for the vendor to confirm', state: failed ? 'failed' as const : accepted ? 'done' as const : 'current' as const },
            { label: 'Handover & QR scan', sub: iAmVendor ? 'Show your QR to the buyer when you meet' : 'Scan the vendor’s QR when you collect', state: failed ? 'idle' as const : done ? 'done' as const : accepted ? 'current' as const : 'idle' as const },
            { label: 'Completed', sub: 'Payment released to the vendor', state: done ? 'done' as const : 'idle' as const },
        ];
    })() : [];

    const card = 'w-full rounded-[1.5rem] bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 shadow-legacy-card';

    return (
        <div className="h-full flex overflow-hidden relative lg:grid lg:grid-cols-[360px_1fr] chat-bg">
            {/* List */}
            <aside className={`${sel ? 'hidden lg:flex' : 'flex'} flex-col h-full w-full lg:border-r border-black/5 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] backdrop-blur-xl`}>
                <div className="px-4 pt-5 pb-3 shrink-0">
                    <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-white">Orders</h1>
                    <div className="mt-3 flex gap-1 p-1 rounded-full bg-black/5 dark:bg-white/5 w-fit">
                        {(['all', 'buying', ...(hasSelling ? ['selling'] : [])] as const).map(f => (
                            <button key={f} onClick={() => setFilter(f as any)} className={`relative h-8 px-4 rounded-full text-xs font-bold capitalize ${filter === f ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'}`}>
                                {filter === f && <motion.span layoutId="orders-filter" className="absolute inset-0 rounded-full bg-blue-600" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                                <span className="relative">{f}</span>
                            </button>
                        ))}
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto px-3 pb-24 lg:pb-4 custom-scrollbar">
                    {loading && orders.length === 0 ? (
                        Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-[84px] mb-2 rounded-2xl" />)
                    ) : visibleOrders.length === 0 ? (
                        <EmptyState icon={<Package size={28} />} title="No orders yet" body="When you check out, your orders show up here." action={<Link href="/marketplace" className="inline-flex h-10 items-center px-5 rounded-full bg-blue-600 text-white text-sm font-bold">Browse market</Link>} />
                    ) : (
                        <Stagger gap={0.03} className="flex flex-col gap-2">
                            {visibleOrders.map(order => {
                                const active = sel?.id === order.id;
                                const selling = order.vendor_username === currentUserName;
                                return (
                                    <StaggerItem key={order.id}>
                                        <button
                                            onClick={() => handleOrderClick(order)}
                                            className={`relative w-full text-left p-3.5 rounded-2xl transition-colors ${active ? 'bg-blue-600 text-white shadow-glow' : 'bg-white dark:bg-white/[0.04] hover:bg-blue-50 dark:hover:bg-white/[0.07] border border-black/5 dark:border-white/10'}`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-white/15' : selling ? 'bg-amber-100 dark:bg-amber-300/15 text-amber-700 dark:text-amber-200' : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-300'}`}>
                                                    {selling ? <Store size={18} /> : <ShoppingBag size={18} />}
                                                </span>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        {!order.is_read && <span className={`w-2 h-2 rounded-full ${active ? 'bg-amber-300' : 'bg-blue-600'}`} />}
                                                        <span className="text-sm font-bold truncate">{selling ? `To @${order.buyer_username}` : `From @${order.vendor_username}`}</span>
                                                    </div>
                                                    <p className={`text-xs truncate ${active ? 'text-white/75' : 'text-zinc-500 dark:text-zinc-400'}`}>#{order.id} · {new Date(order.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</p>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <p className="text-sm font-extrabold tabular-nums">{formatNaira(order.amount)}</p>
                                                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${active ? 'bg-white/20 text-white' : statusStyle(order.status)}`}>{order.status}</span>
                                                </div>
                                            </div>
                                        </button>
                                    </StaggerItem>
                                );
                            })}
                        </Stagger>
                    )}
                </div>
            </aside>

            {/* Detail */}
            <section className={`${sel ? 'flex' : 'hidden lg:flex'} flex-col h-full w-full overflow-hidden`}>
                {sel ? (
                    <>
                        <header className="flex items-center gap-3 px-4 sm:px-6 py-4 shrink-0 border-b border-black/5 dark:border-white/10 glass">
                            <button onClick={() => setSelectedOrder(null)} className="lg:hidden w-9 h-9 -ml-1 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10" aria-label="Back to orders"><ChevronLeft size={22} /></button>
                            <div className="flex-1 min-w-0">
                                <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white truncate">Order #{sel.id}</h2>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">{iAmVendor ? `You’re selling to @${sel.buyer_username}` : `You’re buying from @${sel.vendor_username}`}</p>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${statusStyle(sel.status)}`}>{sel.status}</span>
                        </header>

                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                            <motion.div key={sel.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                                className="max-w-[980px] mx-auto p-4 sm:p-6 pb-28 grid gap-5 lg:grid-cols-[1fr_340px] items-start">
                                <div className="flex flex-col gap-5">
                                    {/* Timeline */}
                                    <div className={`${card} p-5`}>
                                        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-4">Progress</h3>
                                        <ol className="relative">
                                            {timeline.map((t, i) => (
                                                <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
                                                    {i < timeline.length - 1 && (
                                                        <span className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-zinc-200 dark:bg-zinc-700 overflow-hidden">
                                                            <motion.span className="block w-full bg-blue-600" initial={{ height: 0 }} animate={{ height: t.state === 'done' ? '100%' : 0 }} transition={{ delay: 0.15 + i * 0.15, duration: 0.4 }} />
                                                        </span>
                                                    )}
                                                    <motion.span
                                                        initial={{ scale: 0.5, opacity: 0 }}
                                                        animate={{ scale: 1, opacity: 1 }}
                                                        transition={{ delay: i * 0.12, type: 'spring', stiffness: 400, damping: 20 }}
                                                        className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${t.state === 'done' ? 'bg-blue-600 text-white' : t.state === 'failed' ? 'bg-red-500 text-white' : t.state === 'current' ? 'bg-amber-300 text-[#14112b]' : 'bg-zinc-100 dark:bg-white/10 text-zinc-400'}`}
                                                    >
                                                        {t.state === 'done' ? <Check size={16} strokeWidth={3} /> : t.state === 'failed' ? <X size={16} strokeWidth={3} /> : <span className="text-xs font-bold">{i + 1}</span>}
                                                        {t.state === 'current' && <span className="absolute inset-0 rounded-full bg-amber-300 animate-ping opacity-40" />}
                                                    </motion.span>
                                                    <div className="pt-1">
                                                        <p className={`text-sm font-bold ${t.state === 'idle' ? 'text-zinc-400' : 'text-zinc-900 dark:text-white'}`}>{t.label}</p>
                                                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{t.sub}</p>
                                                    </div>
                                                </li>
                                            ))}
                                        </ol>

                                        {iAmVendor && sel.status === 'pending' && (
                                            <div className="mt-5 pt-5 border-t border-black/5 dark:border-white/10">
                                                {confirmReject ? (
                                                    <div className="rounded-2xl bg-red-50 dark:bg-red-500/10 p-4">
                                                        <p className="text-sm font-semibold text-red-700 dark:text-red-300">Reject this order?</p>
                                                        <p className="text-xs text-red-700/80 dark:text-red-300/80 mt-1">The buyer will be refunded and the stock returned.</p>
                                                        <div className="flex gap-2 mt-3">
                                                            <button onClick={() => setConfirmReject(false)} className="flex-1 h-10 rounded-full bg-white dark:bg-white/10 text-sm font-bold">Keep order</button>
                                                            <button onClick={() => { setConfirmReject(false); handleVendorResponse(sel.id, 'reject'); }} className="flex-1 h-10 rounded-full bg-red-600 text-white text-sm font-bold">Reject</button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="flex gap-2">
                                                        <Pressable onClick={() => handleVendorResponse(sel.id, 'accept')} className="flex-1 h-11 rounded-full bg-blue-600 text-white text-sm font-bold shadow-glow flex items-center justify-center gap-2"><Check size={16} strokeWidth={3} /> Accept order</Pressable>
                                                        <button onClick={() => setConfirmReject(true)} className="h-11 px-5 rounded-full text-sm font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10">Reject</button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Items */}
                                    <div className={`${card} p-5`}>
                                        <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-3">Items</h3>
                                        {(sel.items || []).map((item: any) => (
                                            <Link key={item.id} href={`/feed?type=product&id=${item.product}`} className="flex items-center justify-between gap-3 py-2.5 border-t first:border-t-0 border-black/5 dark:border-white/[0.06] group">
                                                <span className="flex items-center gap-3 min-w-0">
                                                    <span className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-200 text-xs font-bold flex items-center justify-center shrink-0">{item.quantity}×</span>
                                                    <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 truncate group-hover:text-blue-700 dark:group-hover:text-blue-300">{item.product_name}</span>
                                                </span>
                                                <span className="text-sm font-bold tabular-nums">{formatNaira(item.price)}</span>
                                            </Link>
                                        ))}
                                        <div className="flex justify-between pt-3 mt-2 border-t border-black/10 dark:border-white/10">
                                            <span className="text-sm font-semibold text-zinc-500">Total</span>
                                            <span className="text-lg font-extrabold tabular-nums">{formatNairaFixed(sel.amount)}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        <Link href={`/chat`} className="h-10 px-4 rounded-full bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 text-sm font-semibold flex items-center gap-2"><MessageCircle size={16} /> Messages</Link>
                                        <button onClick={() => { setDisputeMessage(''); setDisputeOpen(true); }} className="h-10 px-4 rounded-full text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-2"><AlertTriangle size={16} /> Report a problem</button>
                                    </div>
                                </div>

                                {/* Handover panel */}
                                <div className={`${card} p-5 lg:sticky lg:top-4 order-first lg:order-none`}>
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500 mb-1">Handover</h3>
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">{iAmVendor ? 'Let the buyer scan this when they collect.' : iAmBuyer ? 'Scan the vendor’s code when you collect your item.' : 'Verify this order with its QR code.'}</p>

                                    {!iAmBuyer && !iAmVendor && (
                                        <div className="flex p-1 rounded-full bg-black/5 dark:bg-white/5 mb-4">
                                            {(['qrcode', 'camera'] as const).map(tab => (
                                                <button key={tab} onClick={() => setActiveTab(tab)} className={`relative flex-1 h-8 rounded-full text-xs font-bold ${activeTab === tab ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'}`}>
                                                    {activeTab === tab && <motion.span layoutId="qr-tab" className="absolute inset-0 rounded-full bg-blue-600" />}
                                                    <span className="relative">{tab === 'qrcode' ? 'Show QR' : 'Scan'}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    <div className="aspect-square w-full max-w-[280px] mx-auto rounded-[1.25rem] bg-zinc-50 dark:bg-black/30 flex flex-col items-center justify-center p-5 text-center relative overflow-hidden">
                                        {isDone(sel.status) || isFailed(sel.status) ? (
                                            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-3">
                                                <span className={`w-16 h-16 rounded-full flex items-center justify-center text-white ${isDone(sel.status) ? 'bg-emerald-500' : 'bg-red-500'}`}>
                                                    {isDone(sel.status) ? <Check size={30} strokeWidth={3} /> : <X size={30} strokeWidth={3} />}
                                                </span>
                                                <p className="text-sm font-bold">{isDone(sel.status) ? 'Handover verified' : `Order ${sel.status}`}</p>
                                                <p className="text-xs text-zinc-500 max-w-[220px]">{isDone(sel.status) ? 'Payment has been released to the vendor.' : 'The buyer was refunded to their wallet.'}</p>
                                            </motion.div>
                                        ) : activeTab === 'qrcode' ? (
                                            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative w-full h-full bg-white rounded-2xl p-3">
                                                <Image
                                                    src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(JSON.stringify({ id: sel.id, status: sel.status }))}`}
                                                    alt="Order QR code"
                                                    fill
                                                    sizes="280px"
                                                    className="object-contain p-3"
                                                />
                                                {['tl', 'tr', 'bl', 'br'].map(c => (
                                                    <span key={c} className={`absolute w-6 h-6 border-blue-600 ${c === 'tl' ? 'top-0 left-0 border-t-4 border-l-4 rounded-tl-xl' : c === 'tr' ? 'top-0 right-0 border-t-4 border-r-4 rounded-tr-xl' : c === 'bl' ? 'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-xl' : 'bottom-0 right-0 border-b-4 border-r-4 rounded-br-xl'}`} />
                                                ))}
                                            </motion.div>
                                        ) : scanResult ? (
                                            validationStatus === 'loading' ? (
                                                <div className="flex flex-col items-center gap-3">
                                                    <motion.span className="w-12 h-12 rounded-2xl brand-gradient" animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }} />
                                                    <p className="text-sm font-bold">Checking code…</p>
                                                </div>
                                            ) : (
                                                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-3">
                                                    <span className={`w-16 h-16 rounded-full flex items-center justify-center text-white ${validationStatus === 'success' ? 'bg-emerald-500' : 'bg-red-500'}`}>
                                                        {validationStatus === 'success' ? <Check size={30} strokeWidth={3} /> : <X size={30} strokeWidth={3} />}
                                                    </span>
                                                    <p className="text-sm font-bold">{validationStatus === 'success' ? 'Verified' : 'Couldn’t verify'}</p>
                                                    <p className="text-xs text-zinc-500 max-w-[220px]">{validationMessage}</p>
                                                    <button onClick={() => { setScanResult(null); setValidationStatus('idle'); setIsScannerOpen(true); }} className="text-xs font-bold text-blue-700 dark:text-blue-300">
                                                        {validationStatus === 'success' ? 'Scan another' : 'Try again'}
                                                    </button>
                                                </motion.div>
                                            )
                                        ) : (
                                            <div className="flex flex-col items-center gap-4">
                                                <motion.span animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 2, repeat: Infinity }} className="w-20 h-20 rounded-3xl brand-gradient text-white flex items-center justify-center shadow-glow">
                                                    <ScanLine size={36} />
                                                </motion.span>
                                                <Pressable onClick={() => setIsScannerOpen(true)} className="h-11 px-6 rounded-full bg-blue-600 text-white text-sm font-bold shadow-glow">Open scanner</Pressable>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                        <EmptyState icon={<Package size={28} />} title="Pick an order" body="Select an order on the left to see its progress and handover code." />
                    </div>
                )}
            </section>

            {/* Dispute sheet */}
            <AnimatePresence>
                {disputeOpen && (
                    <div className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center sm:p-4">
                        <motion.div className="absolute inset-0 bg-black/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDisputeOpen(false)} />
                        <motion.div
                            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                            className="relative z-10 bg-white dark:bg-[#14121f] rounded-t-[1.75rem] sm:rounded-[1.75rem] shadow-legacy-modal w-full sm:max-w-md p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
                        >
                            <span className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-500/15 text-red-600 flex items-center justify-center mb-3"><AlertTriangle size={22} /></span>
                            <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">Report a problem</h3>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 mb-4">{sel ? `Order #${sel.id}. Tell us what went wrong and our team will review it.` : 'Describe your issue and our team will review it.'}</p>
                            <textarea
                                value={disputeMessage}
                                onChange={(e) => setDisputeMessage(e.target.value)}
                                rows={4}
                                autoFocus
                                placeholder="e.g. The item I collected doesn’t match the listing"
                                className="w-full p-4 rounded-2xl bg-zinc-50 dark:bg-white/5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
                            />
                            <div className="flex gap-3 mt-4">
                                <button onClick={() => setDisputeOpen(false)} className="flex-1 h-12 rounded-full bg-black/5 dark:bg-white/10 text-sm font-bold">Cancel</button>
                                <button onClick={handleSubmitDispute} disabled={disputeSubmitting || !disputeMessage.trim()} className="flex-1 h-12 rounded-full bg-red-600 text-white text-sm font-bold disabled:opacity-50">
                                    {disputeSubmitting ? 'Sending…' : 'Submit'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <QRScannerOverlay
                isOpen={isScannerOpen}
                onClose={() => setIsScannerOpen(false)}
                onScanSuccess={handleScanSuccess}
                orderData={sel ? { id: sel.id, status: sel.status } : undefined}
            />
        </div>
    );
}

export default function OrdersPage() {
    return (
        <Suspense fallback={<div className="h-full flex items-center justify-center text-sm text-zinc-500">Loading orders…</div>}>
            <OrdersPageContent />
        </Suspense>
    );
}
