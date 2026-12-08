"use client";

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from 'next-themes';
import { motion } from 'framer-motion';
import { useAuthGate } from '@/context/AuthGateContext';
import { EmptyState, Skeleton, Stagger, StaggerItem } from '@/components/ui/motion';
import { PlusCircle, MessageSquare, Search, Tag, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import CreateRequestModal from '@/components/CreateRequestModal';
import RequestResponseModal from '@/components/RequestResponseModal';

// Dummy implementation for the API url
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

type ProductRequest = {
    id: string;
    customer_username: string;
    customer_avatar: string;
    item_name: string;
    category: string;
    description: string;
    image_url: string;
    budget: string;
    is_active: boolean;
    created_at: string;
    responses_count: number;
    customer: number;
};

export default function RequestsPage() {
    const { user } = useAuth();
    const { requireAuth } = useAuthGate();
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    const [requests, setRequests] = useState<ProductRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [categoryFilter, setCategoryFilter] = useState('');
    
    // Modal states
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [respondModalData, setRespondModalData] = useState<{isOpen: boolean, requestId: string}>({isOpen: false, requestId: ''});

    const fetchRequests = async () => {
        setLoading(true);
        try {
            let url = `${API}/products/requests/`;
            if (categoryFilter) url += `?category=${categoryFilter}`;
            
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                setRequests(data);
            }
        } catch (error) {
            console.error("Failed to fetch requests", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, [categoryFilter]);

    const cats = ['', 'Fashion', 'Electronics', 'Home', 'Beauty', 'Sports', 'Food'];

    return (
        <>
            <div className="w-full max-w-4xl mx-auto px-4 py-6 sm:py-10">
                {/* Header */}
                <div className="relative overflow-hidden rounded-[1.75rem] brand-gradient text-white p-6 sm:p-8 mb-6">
                    <motion.span className="hidden sm:block absolute right-8 top-6 w-12 h-12 rounded-xl bg-amber-300" animate={{ rotate: [0, 8, 0], y: [0, -6, 0] }} transition={{ duration: 5, repeat: Infinity }} />
                    <motion.span className="hidden sm:block absolute right-24 bottom-6 w-7 h-7 rounded-lg bg-amber-300/80" animate={{ rotate: [0, -10, 0], y: [0, 6, 0] }} transition={{ duration: 6, repeat: Infinity }} />
                    <h1 className="text-3xl sm:text-4xl font-extrabold max-w-md">Requests board</h1>
                    <p className="text-white/80 mt-2 max-w-md">Can’t find it in the market? Post what you need and vendors on campus will respond.</p>
                    <button
                        onClick={() => { if (requireAuth('post a request')) setIsCreateModalOpen(true); }}
                        className="mt-5 inline-flex items-center gap-2 h-11 px-5 rounded-full bg-amber-300 text-[#14112b] font-bold hover:bg-white transition-colors"
                    >
                        <PlusCircle size={18} /> Post a request
                    </button>
                </div>

                {/* Filters */}
                <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1 scrollbar-hide -mx-4 px-4">
                    {cats.map(cat => {
                        const on = categoryFilter === cat;
                        return (
                            <button key={cat || 'all'} onClick={() => setCategoryFilter(cat)}
                                className={`relative h-10 px-4 rounded-full whitespace-nowrap text-sm font-semibold transition-colors ${on ? 'text-white' : 'bg-white dark:bg-white/5 border border-black/5 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:text-blue-700'}`}>
                                {on && <motion.span layoutId="req-cat" className="absolute inset-0 rounded-full bg-blue-600" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
                                <span className="relative">{cat || 'All'}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Feed */}
                {loading ? (
                    <div className="grid gap-4">
                        {[0, 1, 2].map(i => (
                            <div key={i} className="rounded-[1.5rem] bg-white dark:bg-white/[0.04] p-5 space-y-3">
                                <div className="flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 w-32" /></div>
                                <Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-full" />
                            </div>
                        ))}
                    </div>
                ) : requests.length === 0 ? (
                    <div className="rounded-[1.5rem] bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10">
                        <EmptyState icon={<Search size={28} />} title="No requests yet" body="Be the first to post a request in this category." />
                    </div>
                ) : (
                    <Stagger className="grid gap-4" gap={0.05}>
                        {requests.map(req => (
                            <StaggerItem key={req.id}>
                                <article className="group bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10 rounded-[1.5rem] p-5 sm:p-6 shadow-legacy-card hover:shadow-legacy-hover transition-shadow">
                                    <div className="flex justify-between items-start gap-3 mb-4">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <Image src={req.customer_avatar || '/placeholder.svg'} alt={req.customer_username} width={40} height={40} className="w-10 h-10 rounded-full bg-zinc-100 object-cover" />
                                            <div className="min-w-0">
                                                <p className="font-semibold text-zinc-900 dark:text-white leading-tight truncate">@{req.customer_username}</p>
                                                <p className="text-xs text-zinc-500">{new Date(req.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</p>
                                            </div>
                                        </div>
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-200 text-xs font-semibold shrink-0">
                                            <Tag size={12} /> {req.category}
                                        </span>
                                    </div>

                                    <h3 className="text-xl font-extrabold text-zinc-900 dark:text-white">{req.item_name}</h3>
                                    <p className="text-zinc-600 dark:text-zinc-300 mt-1.5 whitespace-pre-wrap">{req.description}</p>

                                    {req.budget && (
                                        <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 bg-amber-100 dark:bg-amber-300/15 text-amber-800 dark:text-amber-200 font-bold text-sm rounded-full">
                                            Budget ₦{Number(req.budget).toLocaleString()}
                                        </div>
                                    )}

                                    {req.image_url && (
                                        <div className="relative w-full h-48 md:h-64 mt-4 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                                            <Image src={req.image_url} alt="Reference" fill className="object-cover group-hover:scale-[1.02] transition-transform duration-700" />
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between pt-4 border-t border-black/5 dark:border-white/10 mt-4">
                                        <div className="flex items-center gap-2 text-zinc-500 font-medium text-sm">
                                            <MessageSquare size={18} />
                                            <span>{req.responses_count} {req.responses_count === 1 ? 'response' : 'responses'}</span>
                                        </div>
                                        {user?.id !== req.customer && (
                                            <motion.button whileTap={{ scale: 0.95 }}
                                                onClick={() => { if (requireAuth('respond to requests')) setRespondModalData({ isOpen: true, requestId: req.id }); }}
                                                className="h-10 px-5 brand-gradient text-white font-bold rounded-full text-sm shadow-glow"
                                            >
                                                I have this
                                            </motion.button>
                                        )}
                                    </div>
                                </article>
                            </StaggerItem>
                        ))}
                    </Stagger>
                )}
            </div>

            <CreateRequestModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} onSuccess={fetchRequests} />
            <RequestResponseModal
                isOpen={respondModalData.isOpen}
                onClose={() => setRespondModalData({ isOpen: false, requestId: '' })}
                requestId={respondModalData.requestId}
                onSuccess={fetchRequests}
            />
        </>
    );
}
