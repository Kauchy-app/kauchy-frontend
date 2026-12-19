"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { Bell, X, Trash2, Package, MessageCircle, CheckCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthWall } from '@/context/AuthGateContext';
import { EmptyState } from '@/components/ui/motion';
import PushSettingsCard from '@/components/PushSettingsCard';

export default function NotificationsPage() {
    const { user, loading } = useAuth();
    const router = useRouter();
    const { notifications, unreadCount, markRead, markAllRead, deleteNotification, clearAll } = useNotifications();

    if (!user) return <AuthWall reason="see your notifications" loading={loading} />;

    const handleNotificationClick = (notif: any) => {
        markRead(notif.id);
        if (notif.link) router.push(notif.link);
        else if (notif.notification_type === 'message') router.push('/chat');
        else if (notif.notification_type === 'order') router.push('/orders');
    };

    const iconFor = (t: string) => t === 'order' ? Package : t === 'message' ? MessageCircle : Bell;
    const tint = (t: string) => t === 'order' ? 'bg-amber-100 text-amber-700 dark:bg-amber-300/15 dark:text-amber-200' : t === 'message' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-200' : 'bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-300';

    return (
        <div className="max-w-3xl mx-auto w-full px-4 py-6 md:py-10">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white">Notifications</h1>
                    <AnimatePresence>
                        {unreadCount > 0 && (
                            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="flex items-center h-6 px-2.5 bg-amber-300 text-[#14112b] text-xs font-bold rounded-full">
                                {unreadCount} new
                            </motion.span>
                        )}
                    </AnimatePresence>
                </div>
                <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                        <button onClick={markAllRead} className="h-9 px-3 rounded-full text-sm font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-white/5 flex items-center gap-1.5">
                            <CheckCheck size={16} /> <span className="hidden sm:inline">Mark all read</span>
                        </button>
                    )}
                    {notifications.length > 0 && (
                        <button onClick={clearAll} className="h-9 px-3 rounded-full text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-1.5">
                            <Trash2 size={16} /> <span className="hidden sm:inline">Clear all</span>
                        </button>
                    )}
                </div>
            </div>

            <PushSettingsCard />

            {notifications.length === 0 ? (
                <div className="rounded-[1.5rem] bg-white dark:bg-white/[0.04] border border-black/5 dark:border-white/10">
                    <EmptyState icon={<Bell size={28} />} title="You’re all caught up" body="Order updates and new messages will show up here." />
                </div>
            ) : (
                <ul className="flex flex-col gap-2">
                    <AnimatePresence initial={false}>
                        {notifications.map((notif, i) => {
                            const Icon = iconFor(notif.notification_type);
                            return (
                                <motion.li
                                    key={notif.id}
                                    layout
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 10) * 0.025 } }}
                                    exit={{ opacity: 0, x: 80, height: 0, marginBottom: -8 }}
                                    transition={{ duration: 0.25 }}
                                    className={`group relative flex items-start gap-3.5 p-4 rounded-2xl cursor-pointer border transition-colors ${notif.is_read ? 'bg-white/60 dark:bg-white/[0.02] border-black/5 dark:border-white/5' : 'bg-white dark:bg-white/[0.06] border-blue-200/60 dark:border-blue-400/20 shadow-legacy-card'}`}
                                    onClick={() => handleNotificationClick(notif)}
                                >
                                    <span className={`relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tint(notif.notification_type)}`}>
                                        <Icon size={18} />
                                        {!notif.is_read && <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-blue-600 ring-2 ring-white dark:ring-[#0b0a14]" />}
                                    </span>
                                    <div className="flex-1 min-w-0 pr-8">
                                        <p className={`text-sm font-bold ${notif.is_read ? 'text-zinc-600 dark:text-zinc-300' : 'text-zinc-900 dark:text-white'}`}>{notif.title}</p>
                                        <p className={`text-sm mt-0.5 leading-relaxed ${notif.is_read ? 'text-zinc-500 dark:text-zinc-400' : 'text-zinc-700 dark:text-zinc-200'}`}>{notif.message}</p>
                                        <span className="text-xs font-medium text-zinc-400 mt-1.5 block">
                                            {new Date(notif.created_at).toLocaleString('en-NG', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); deleteNotification(notif.id); }}
                                        className="absolute right-3 top-3 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-400 hover:text-red-500 transition-all"
                                        aria-label="Delete notification"
                                    >
                                        <X size={16} />
                                    </button>
                                </motion.li>
                            );
                        })}
                    </AnimatePresence>
                </ul>
            )}
        </div>
    );
}
