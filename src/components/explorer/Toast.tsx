'use client';

import { useExplorerStore } from '@/store/useExplorerStore';

export function Toast() {
  const toast = useExplorerStore((s) => s.toast);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-[calc(16px+env(safe-area-inset-top,0px))] right-4 z-[60] max-w-[calc(100vw-32px)] rounded-xl border border-[#d4af6a]/35 bg-[#231d17]/95 px-4 py-2.5 text-[12.5px] font-semibold text-[#fbf7f0] shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md transition-all duration-200 ${
        toast
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none -translate-y-2 opacity-0'
      }`}
    >
      {toast}
    </div>
  );
}
