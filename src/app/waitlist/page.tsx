"use client";

import { AnimatePresence, motion } from 'framer-motion';
import React, { useState } from 'react';
import { Mail, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import Link from 'next/link';
import LaunchCountdown from '@/components/LaunchCountdown';
import Snowfall from '@/components/festive/Snowfall';

export default function WaitlistPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('Please enter a valid email or try again later.');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setStatus('loading');
    setErrorMessage('Please enter a valid email or try again later.');
    
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/waitlist/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        setStatus('success');
        setEmail('');
      } else {
        const errorData = await res.json().catch(() => null);
        setStatus('error');
        if (errorData?.email?.[0]) {
          setErrorMessage('This email is already on the waitlist!');
        }
      }
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0a14] text-white flex flex-col relative overflow-hidden">
      {/* Ambient brand glow */}
      <motion.div className="absolute top-[-20%] left-[-10%] w-[70vw] h-[70vh] bg-blue-600/40 blur-[150px] rounded-full pointer-events-none" animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 10, repeat: Infinity }} />
      <motion.div className="absolute bottom-[-20%] right-[-10%] w-[60vw] h-[60vh] bg-amber-300/25 blur-[150px] rounded-full pointer-events-none" animate={{ scale: [1.1, 1, 1.1] }} transition={{ duration: 12, repeat: Infinity }} />
      <Snowfall count={40} />
      {/* Floating logo squares */}
      <motion.span className="absolute left-[8%] top-[30%] w-10 h-10 rounded-lg bg-amber-300 hidden md:block" animate={{ y: [0, -14, 0], rotate: [0, 10, 0] }} transition={{ duration: 6, repeat: Infinity }} />
      <motion.span className="absolute right-[10%] top-[22%] w-16 h-16 rounded-xl bg-amber-300 hidden md:block" animate={{ y: [0, 12, 0], rotate: [0, -8, 0] }} transition={{ duration: 7, repeat: Infinity }} />

      <nav className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6">
        <Link href="/" className="inline-flex w-[150px] h-[50px] overflow-hidden items-center" aria-label="Kauchy home">
          <img src="/darkmodelogo.png" alt="Kauchy" className="h-[140px] w-auto object-cover object-[30%_40%] max-w-none" />
        </Link>
      </nav>

      <main className="flex-1 flex flex-col items-center justify-center relative z-10 px-6 max-w-4xl mx-auto w-full text-center">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm mb-8 backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span className="text-zinc-200 font-medium">Coming soon. Be the first in.</span>
        </motion.div>

        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 leading-[1.05]">
          Your market,<br className="hidden md:block" />{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-300 to-amber-300">all in one place</span>
        </motion.h1>

        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }} className="text-lg md:text-xl text-zinc-400 mb-10 max-w-2xl mx-auto leading-relaxed">
          Your business deserves more than “DM to order.” Join the waitlist for early access to Kauchy: scroll vendors’ Kauchs, chat, and pay securely from your wallet.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6 }} className="mb-10">
          <LaunchCountdown />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.6 }} className="w-full max-w-md mx-auto">
          <AnimatePresence mode="wait">
            {status === 'success' ? (
              <motion.div key="ok" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white/5 border border-white/10 rounded-[1.5rem] p-6 flex flex-col items-center text-center backdrop-blur-md">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 14 }}>
                  <CheckCircle2 className="w-14 h-14 text-emerald-400 mb-4" />
                </motion.div>
                <h3 className="text-xl font-bold text-white mb-2">You’re on the list</h3>
                <p className="text-zinc-400 text-sm">We’ll email you as soon as early access opens.</p>
                <button onClick={() => setStatus('idle')} className="mt-6 text-sm text-zinc-400 hover:text-white underline-offset-4 hover:underline">Add another email</button>
              </motion.div>
            ) : (
              <motion.form key="form" onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 p-2 rounded-[1.5rem] sm:rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
                <div className="relative flex-1">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="w-full bg-transparent rounded-full h-12 pl-12 pr-4 text-white placeholder:text-zinc-500 focus:outline-none"
                    required
                    disabled={status === 'loading'}
                  />
                </div>
                <motion.button whileTap={{ scale: 0.96 }} type="submit" disabled={status === 'loading'} className="h-12 px-6 rounded-full bg-amber-300 text-[#14112b] font-bold flex items-center justify-center gap-2 disabled:opacity-70 group whitespace-nowrap">
                  {status === 'loading' ? (
                    <div className="w-5 h-5 border-2 border-[#14112b]/30 border-t-[#14112b] rounded-full animate-spin" />
                  ) : (
                    <>Join the waitlist <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></>
                  )}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
          {status === 'error' && <p className="text-red-400 text-sm mt-3 font-medium">{errorMessage}</p>}
        </motion.div>
      </main>

      <footer className="relative z-10 w-full text-center py-6 border-t border-white/5 mt-auto">
        <p className="text-sm text-zinc-500">© {new Date().getFullYear()} Kauchy. All rights reserved.</p>
      </footer>
    </div>
  );
}
