"use client";
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { X, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from './AuthContext';

interface AuthGateContextType {
    /**
     * Returns true if the user is authenticated. Otherwise opens a contextual
     * sign-up / log-in modal and returns false, so callers can early-return:
     *
     *   if (!requireAuth('like posts')) return;
     *
     * `reason` completes the sentence "… to <reason>" shown in the modal.
     */
    requireAuth: (reason?: string) => boolean;
}

const AuthGateContext = createContext<AuthGateContextType | undefined>(undefined);

export function AuthGateProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState<string | undefined>(undefined);

    const requireAuth = useCallback((nextReason?: string) => {
        if (user) return true;
        setReason(nextReason);
        setOpen(true);
        return false;
    }, [user]);

    const close = () => setOpen(false);

    // Send the user back to where they were after authenticating.
    const go = (path: string) => {
        const next =
            typeof window !== 'undefined'
                ? window.location.pathname + window.location.search
                : '/';
        close();
        router.push(`${path}?next=${encodeURIComponent(next)}`);
    };

    return (
        <AuthGateContext.Provider value={{ requireAuth }}>
            {children}

            {open && (
                <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-scannerFadeIn"
                        onClick={close}
                        aria-hidden="true"
                    />

                    {/* Card */}
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Sign in required"
                        className="relative w-full sm:w-[420px] bg-white dark:bg-[#14121f] rounded-t-[1.75rem] sm:rounded-[1.75rem] shadow-legacy-modal p-6 sm:p-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] animate-slideInUp"
                    >
                        <button
                            onClick={close}
                            className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:bg-black/5 dark:hover:bg-white/10 hover:text-zinc-900 dark:hover:text-white transition-colors"
                            aria-label="Close"
                        >
                            <X size={20} />
                        </button>

                        <div className="flex flex-col items-center text-center gap-2 mb-6 pt-2">
                            <>
                                <img src="/logo.png" alt="Kauchy" className="w-14 h-14 rounded-2xl mb-2 object-contain shadow-glow animate-pop" />
                            </>
                            <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-white">Join Kauchy</h2>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-[300px]">
                                Create a free account or log in{reason ? ` to ${reason}` : ''} and unlock the full campus marketplace.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3">
                            <button
                                onClick={() => go('/signup')}
                                className="w-full flex items-center justify-center gap-2 h-12 brand-gradient text-white rounded-full font-bold text-sm shadow-glow active:scale-[0.98] transition-transform"
                            >
                                <UserPlus size={18} />
                                Sign up
                            </button>
                            <button
                                onClick={() => go('/signup')}
                                className="w-full flex items-center justify-center gap-2 h-12 bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-zinc-900 dark:text-white rounded-full font-semibold text-sm transition-colors"
                            >
                                <LogIn size={18} />
                                Log in
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthGateContext.Provider>
    );
}

export function useAuthGate() {
    const ctx = useContext(AuthGateContext);
    if (!ctx) throw new Error('useAuthGate must be used within an AuthGateProvider');
    return ctx;
}

/**
 * Full-page guard for routes that require a signed-in user (wallet, profile,
 * chat, …). Render this in place of the page body when there's no user:
 *
 *   const { user, loading } = useAuth();
 *   if (!user) return <AuthWall reason="access your wallet" loading={loading} />;
 *
 * While auth is still resolving it shows a neutral loading state. Once resolved
 * with no user it opens the shared sign-up / log-in modal (instead of doing a
 * hard redirect to /signup) and shows a contextual prompt behind it.
 */
export function AuthWall({ reason, loading }: { reason?: string; loading?: boolean }) {
    const { requireAuth } = useAuthGate();

    useEffect(() => {
        if (!loading) requireAuth(reason);
    }, [loading, reason, requireAuth]);

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <img src="/logo.png" alt="" className="w-12 h-12 rounded-2xl animate-pulse" />
            </div>
        );
    }

    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
            <img src="/logo.png" alt="Kauchy" className="w-16 h-16 rounded-2xl object-contain shadow-glow animate-pop" />
            <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-white">You’re almost in</h1>
            <p className="text-zinc-500 dark:text-zinc-400 max-w-[300px] -mt-2">
                Sign in{reason ? ` to ${reason}` : ''} to continue.
            </p>
            <button
                onClick={() => requireAuth(reason)}
                className="flex items-center justify-center gap-2 h-12 px-7 brand-gradient text-white rounded-full font-bold text-sm shadow-glow active:scale-95 transition-transform"
            >
                <LogIn size={18} />
                Sign in
            </button>
        </div>
    );
}
