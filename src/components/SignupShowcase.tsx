"use client";
import { motion, useReducedMotion } from 'framer-motion';
import { Heart, MessageCircle, ShoppingCart, Bookmark, Check, QrCode, Wallet, ShieldCheck, Zap } from 'lucide-react';

/**
 * Right-hand panel on the sign-in / sign-up page.
 * Built from the app's own UI (a Kauch card, wallet payment, chat, QR handover)
 * instead of a stock picture, so it shows what Kauchy actually does.
 */
export default function SignupShowcase() {
    const reduce = useReducedMotion();
    const float = (delay: number, y = 10) =>
        reduce ? {} : { animate: { y: [0, -y, 0] }, transition: { duration: 5, repeat: Infinity, ease: 'easeInOut' as const, delay } };

    return (
        <div className="brand-gradient w-full h-full relative rounded-2xl overflow-hidden flex flex-col shadow-xl shadow-black/20 text-white">
            {/* decorative squares from the logo */}
            <span aria-hidden className="absolute -top-8 -right-8 h-32 w-32 rotate-12 rounded-3xl bg-amber-300/90" />
            <span aria-hidden className="absolute top-1/3 -left-10 h-24 w-24 -rotate-12 rounded-2xl bg-amber-300/25" />
            <span aria-hidden className="absolute bottom-40 right-10 h-10 w-10 rotate-6 rounded-lg bg-white/15" />

            {/* Phone mock */}
            <div className="relative flex-1 flex items-center justify-center min-h-0 pt-10">
                <motion.div
                    initial={{ opacity: 0, y: 30, rotate: -4 }}
                    animate={{ opacity: 1, y: 0, rotate: -4 }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    className="relative"
                >
                    <motion.div {...float(0, 8)} className="relative w-[230px] h-[min(430px,48vh)] rounded-[34px] bg-zinc-950 p-2.5 shadow-2xl shadow-black/40 ring-1 ring-white/10">
                        <div className="relative w-full h-full rounded-[26px] overflow-hidden bg-gradient-to-b from-[#2a1d6e] via-[#1a1240] to-black">
                            {/* "product" visual */}
                            <div className="absolute inset-x-0 top-0 h-[62%] flex items-center justify-center">
                                <div className="relative">
                                    <div className="h-28 w-28 rounded-[28px] bg-gradient-to-br from-amber-200 to-amber-400 rotate-6 shadow-lg" />
                                    <div className="absolute -bottom-4 -left-6 h-16 w-20 rounded-2xl bg-white/90 -rotate-6 shadow-lg" />
                                    <ShoppingCart className="absolute inset-0 m-auto text-[#1a00ac]" size={40} strokeWidth={2.2} />
                                </div>
                            </div>
                            {/* side actions */}
                            <div className="absolute right-2.5 bottom-24 flex flex-col items-center gap-3">
                                {[Heart, MessageCircle, Bookmark].map((I, i) => (
                                    <span key={i} className={`h-8 w-8 rounded-full flex items-center justify-center bg-white/15 backdrop-blur ${i === 0 ? 'text-rose-400' : 'text-white'}`}>
                                        <I size={15} fill={i === 0 ? 'currentColor' : 'none'} />
                                    </span>
                                ))}
                            </div>
                            {/* caption */}
                            <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-black/90 to-transparent">
                                <div className="flex items-center gap-2 mb-1.5">
                                    <span className="h-6 w-6 rounded-full bg-amber-300 ring-2 ring-[#5b3bf5]" />
                                    <span className="text-[11px] font-semibold">@yourfavvendor</span>
                                </div>
                                <p className="text-[11px] text-white/80 leading-snug mb-2">New drop just landed. Tap to shop this Kauch.</p>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-extrabold text-amber-300">₦12,500</span>
                                    <span className="rounded-full bg-amber-300 text-zinc-900 text-[10px] font-bold px-2.5 py-1">Shop this Kauch</span>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* floating cards */}
                    <motion.div
                        initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute -right-28 top-10"
                    >
                        <motion.div {...float(0.6)} className="flex items-center gap-2.5 rounded-2xl bg-white text-zinc-900 px-3.5 py-2.5 shadow-xl rotate-3">
                            <span className="h-8 w-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center"><Check size={16} strokeWidth={3} /></span>
                            <div className="leading-tight">
                                <p className="text-xs font-bold">Paid from wallet</p>
                                <p className="text-[11px] text-zinc-500 flex items-center gap-1"><Wallet size={11} /> ₦12,500</p>
                            </div>
                        </motion.div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute -left-32 top-1/2"
                    >
                        <motion.div {...float(1.2)} className="rounded-2xl rounded-bl-md bg-white text-zinc-900 px-3.5 py-2.5 shadow-xl -rotate-3 max-w-[170px]">
                            <p className="text-[11px] text-zinc-500 mb-0.5">Chat with vendor</p>
                            <p className="text-xs font-semibold">Is the black one still available?</p>
                        </motion.div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute -right-16 -bottom-10"
                    >
                        <motion.div {...float(1.8)} className="flex items-center gap-2.5 rounded-2xl bg-zinc-950 text-white px-3.5 py-2.5 shadow-xl ring-1 ring-white/10 -rotate-2">
                            <span className="h-8 w-8 rounded-xl bg-amber-300 text-zinc-900 flex items-center justify-center"><QrCode size={16} /></span>
                            <div className="leading-tight">
                                <p className="text-xs font-bold">Scan to collect</p>
                                <p className="text-[11px] text-white/60">Handover confirmed</p>
                            </div>
                        </motion.div>
                    </motion.div>
                </motion.div>
            </div>

            {/* Copy */}
            <div className="relative px-8 pb-10 pt-12">
                <h2 className="text-4xl font-extrabold leading-tight max-w-md">Your market, <span className="text-amber-300">in your pocket.</span></h2>
                <div className="mt-6 flex flex-col gap-3 max-w-sm [@media(max-height:820px)]:hidden">
                    {[
                        { icon: Zap, t: 'Scroll Kauchs from vendors near you' },
                        { icon: MessageCircle, t: 'Chat with sellers without sharing your number' },
                        { icon: ShieldCheck, t: 'Pay from your wallet, confirm handover with a QR' },
                    ].map((f, i) => (
                        <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.15, ease: [0.16, 1, 0.3, 1] }}
                            className="flex items-center gap-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-4 py-3">
                            <span className="w-8 h-8 rounded-lg bg-amber-300 text-[#14112b] flex items-center justify-center shrink-0"><f.icon size={16} /></span>
                            <span className="text-sm font-medium">{f.t}</span>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
}
