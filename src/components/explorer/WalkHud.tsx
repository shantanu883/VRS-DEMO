'use client';

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import {
  useExplorerStore,
  type WalkPadState,
  type WalkRoom,
} from '@/store/useExplorerStore';

const ROOMS: { id: WalkRoom; label: string }[] = [
  { id: 'living', label: 'Living' },
  { id: 'master', label: 'Master' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'balcony', label: 'Balcony' },
];

export function WalkHud() {
  const walkMode = useExplorerStore((s) => s.walkMode);
  const jumpToRoom = useExplorerStore((s) => s.jumpToRoom);
  const exitWalk = useExplorerStore((s) => s.exitWalk);
  const setWalkPad = useExplorerStore((s) => s.setWalkPad);

  if (!walkMode) return null;

  const bindPad = (key: keyof WalkPadState) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      setWalkPad(key, true);
    },
    onPointerUp: () => setWalkPad(key, false),
    onPointerLeave: () => setWalkPad(key, false),
    onPointerCancel: () => setWalkPad(key, false),
  });

  const padBtn =
    'flex h-10 w-10 touch-none select-none items-center justify-center rounded-xl border border-[#d4af6a]/30 bg-[#1b1713]/90 text-[#f4eee4] active:bg-[#d4af6a]/25 active:text-[#e3c386]';

  return (
    <>
      {/* Touch-friendly directional pad (great on phones & tablets) */}
      <div
        aria-label="Walk movement controls"
        className="fixed bottom-[calc(112px+env(safe-area-inset-bottom,0px))] left-4 z-30 flex flex-col items-center gap-1.5 md:hidden"
      >
        <button type="button" aria-label="Walk forward" className={padBtn} {...bindPad('fwd')}>
          <ArrowUp className="h-4 w-4" />
        </button>
        <div className="flex gap-1.5">
          <button type="button" aria-label="Walk left" className={padBtn} {...bindPad('left')}>
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Walk backward" className={padBtn} {...bindPad('back')}>
            <ArrowDown className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Walk right" className={padBtn} {...bindPad('right')}>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Room jumps & exit */}
      <div className="fixed bottom-[calc(16px+env(safe-area-inset-bottom,0px))] left-1/2 z-30 flex max-w-[calc(100%-24px)] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#d4af6a]/35 bg-[#14110e]/92 px-3 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.5)] backdrop-blur-md">
        {ROOMS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => jumpToRoom(r.id)}
            className="rounded-lg border border-[#d4af6a]/20 bg-[#f8f2e8]/[0.03] px-3 py-1.5 text-xs font-semibold text-[#f4eee4] hover:border-[#d4af6a]/50 hover:bg-[#d4af6a]/15"
          >
            {r.label}
          </button>
        ))}
        <button
          type="button"
          onClick={exitWalk}
          className="btn-gold rounded-lg px-3.5 py-1.5 text-xs"
        >
          Exit walk
        </button>
        <div className="w-full text-center text-[10.5px] text-[#afa290]">
          <span className="md:hidden">Hold arrows to walk · Drag screen to look</span>
          <span className="hidden md:inline">WASD / Arrow keys to move · Drag to look · Esc to exit</span>
        </div>
      </div>
    </>
  );
}
