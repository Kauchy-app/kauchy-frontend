import React from 'react';

export default function LoadingModal() {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden" role="status" aria-label="Loading">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[4px] animate-scannerFadeIn" />
      <div className="relative z-[10000] animate-pop">
        <img src="/logo.png" alt="" className="w-14 h-14 rounded-2xl shadow-glow animate-pulse" />
      </div>
    </div>
  );
}
