'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { BrandMark } from '@/components/BrandMark';
import { Sidebar } from './Sidebar';
import { TourHud } from './TourHud';
import { WalkHud } from './WalkHud';
import { BlueprintModal } from './BlueprintModal';
import { CompareModal } from './CompareModal';
import { EnquireModal } from './EnquireModal';
import { Toast } from './Toast';
import { TOTAL_FLOORS, type UnitId } from '@/data/skyline';
import { useExplorerStore } from '@/store/useExplorerStore';

// Dynamically import WebGL Scene with SSR disabled
const Scene3D = dynamic(
  () => import('./Scene3D').then((m) => m.Scene3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#14110f]">
        <div className="text-center">
          <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-[#d4af6a]/25 border-t-[#d4af6a]" />
          <p className="font-serif text-lg text-[#e3c386]">
            Loading 3D Explorer…
          </p>
        </div>
      </div>
    ),
  }
);

export function ExplorerShell() {
  const floor = useExplorerStore((s) => s.floor);
  const flat = useExplorerStore((s) => s.flat);
  const hydrateFromHash = useExplorerStore((s) => s.hydrateFromHash);

  // Global Escape handler to close modals or exit walkthrough
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const st = useExplorerStore.getState();
      if (st.enquireOpen) st.closeEnquire();
      else if (st.blueprintOpen) st.setBlueprintOpen(false);
      else if (st.compareOpen) st.setCompareOpen(false);
      else if (st.tourActive) st.stopTour();
      else if (st.walkMode) st.exitWalk();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Hydrate initial floor/flat from URL hash once on mount
  useEffect(() => {
    const h = window.location.hash.replace(/^#/, '');
    if (!h) return;
    const p = new URLSearchParams(h);
    const f = parseInt(p.get('floor') ?? '', 10);
    const u = (p.get('flat') ?? '').toUpperCase();
    if (f >= 1 && f <= TOTAL_FLOORS) {
      hydrateFromHash(
        f,
        (['A', 'B', 'C', 'D'].includes(u) ? u : null) as UnitId | null
      );
    }
  }, [hydrateFromHash]);

  // Keep URL hash synchronized with active floor/flat for shareable deep links
  useEffect(() => {
    const parts: string[] = [];
    if (floor) parts.push(`floor=${floor}`);
    if (flat) parts.push(`flat=${flat}`);
    const next = parts.length ? `#${parts.join('&')}` : '';
    if (window.location.hash !== next) {
      window.history.replaceState(
        null,
        '',
        next || window.location.pathname + window.location.search
      );
    }
  }, [floor, flat]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#110f0d] md:flex">
      <Sidebar />

      <main className="relative h-dvh w-full flex-1 md:h-dvh">
        {/* Mobile floating brand header matching VRCONSTRUCTS main site */}
        <div className="pointer-events-none absolute top-[calc(10px+env(safe-area-inset-top,0px))] right-3 left-3 z-20 flex items-center justify-between gap-2 md:hidden">
          <div className="pointer-events-auto border border-[#f4f1ec]/18 bg-[#171412]/88 px-3 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <BrandMark compact showSubline href="/" />
          </div>
          <span className="pointer-events-auto border border-[#c9ae86]/45 bg-[#171412]/88 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#dfd0b4] shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md">
            Demo
          </span>
        </div>

        {/* Subtle architectural corner frame ticks on desktop */}
        <div aria-hidden="true" className="pointer-events-none hidden md:block">
          <span className="absolute top-4 left-4 z-10 h-5 w-5 border-t border-l border-[#c9ae86]/35" />
          <span className="absolute top-4 right-4 z-10 h-5 w-5 border-t border-r border-[#c9ae86]/35" />
        </div>

        <Scene3D />
      </main>

      <TourHud />
      <WalkHud />
      <BlueprintModal />
      <CompareModal />
      <EnquireModal />
      <Toast />
    </div>
  );
}
