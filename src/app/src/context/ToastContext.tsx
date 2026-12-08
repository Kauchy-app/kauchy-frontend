"use client";
import React, { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
    id: number;
    message: string;
    type: ToastType;
}

interface ToastContextType {
    showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const STYLES: Record<ToastType, { icon: React.ElementType; ring: string; iconColor: string }> = {
    success: { icon: CheckCircle2, ring: 'ring-emerald-500/20', iconColor: 'text-emerald-500' },
    error: { icon: AlertCircle, ring: 'ring-red-500/20', iconColor: 'text-red-500' },
    info: { icon: Info, ring: 'ring-blue-500/20', iconColor: 'text-blue-600 dark:text-blue-300' },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const removeToast = useCallback((id: number) => setToasts(prev => prev.filter(t => t.id !== id)), []);

    const showToast = useCallback((message: string, type: ToastType = 'info') => {
        const id = Date.now() + Math.random();
        setToasts(prev => [...prev.slice(-3), { id, message, type }]);
        setTimeout(() => removeToast(id), 3800);
    }, [removeToast]);

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div className="fixed z-[10001] top-4 inset-x-4 sm:inset-x-auto sm:right-5 sm:w-[360px] flex flex-col gap-2 pointer-events-none" aria-live="polite">
                <AnimatePresence initial={false}>
                    {toasts.map(t => {
                        const S = STYLES[t.type];
                        const Icon = S.icon;
                        return (
                            <motion.div
                                key={t.id}
                                layout
                                initial={{ opacity: 0, y: -16, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, x: 60, transition: { duration: 0.2 } }}
                                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                                role="status"
                                className={`pointer-events-auto flex items-start gap-3 p-3.5 pr-2.5 rounded-2xl bg-white dark:bg-[#1a1828] text-zinc-900 dark:text-white shadow-legacy-modal ring-1 ${S.ring}`}
                            >
                                <Icon size={20} className={`shrink-0 mt-0.5 ${S.iconColor}`} />
                                <p className="flex-1 text-sm font-medium leading-snug">{t.message}</p>
                                <button onClick={() => removeToast(t.id)} className="p-1 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-white" aria-label="Dismiss">
                                    <X size={14} />
                                </button>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) throw new Error('useToast must be used within a ToastProvider');
    return context;
};
