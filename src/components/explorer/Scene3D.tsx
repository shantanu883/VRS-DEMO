'use client';

import { Component, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Minus, Plus } from 'lucide-react';
import { TowerScene } from './TowerScene';
import { useExplorerStore } from '@/store/useExplorerStore';

interface ErrorState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, ErrorState> {
  state: ErrorState = { hasError: false };
  static getDerivedStateFromError(): ErrorState {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#14110e] p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-[#d4af6a]/30 bg-[#1b1713] p-6">
            <h3 className="font-serif text-2xl font-semibold text-[#e3c386]">
              3D View Unavailable
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#afa290]">
              WebGL could not initialize on this device or browser. Please try
              reloading or enabling hardware acceleration.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function Scene3D() {
  const flat = useExplorerStore((s) => s.flat);
  const sheetOpen = useExplorerStore((s) => s.sheetOpen);
  const walkMode = useExplorerStore((s) => s.walkMode);
  const quality = useExplorerStore((s) => s.quality);
  const zoomStep = useExplorerStore((s) => s.zoomStep);
  const showWholeBuilding = useExplorerStore((s) => s.showWholeBuilding);
  const openEnquire = useExplorerStore((s) => s.openEnquire);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#14110f]">
      <SceneErrorBoundary>
        <Canvas
          shadows
          dpr={quality === 'high' ? [1, 1.75] : [1, 1.15]}
          camera={{ fov: 38, near: 0.25, far: 480, position: [31, 27, 46] }}
          gl={{
            antialias: quality === 'high',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
        >
          <TowerScene />
        </Canvas>
      </SceneErrorBoundary>

      {/* Floating on-canvas quick controls */}
      {!walkMode && (
        <div
          className={`pointer-events-none absolute right-3 z-20 flex flex-col items-end gap-2 transition-all duration-200 sm:right-4 sm:bottom-4 ${
            sheetOpen
              ? 'bottom-[calc(144px+env(safe-area-inset-bottom,0px))] opacity-0 md:opacity-100'
              : 'bottom-[calc(144px+env(safe-area-inset-bottom,0px))] opacity-100'
          }`}
        >
          <div className="pointer-events-auto flex items-center gap-1 border border-[#f4f1ec]/20 bg-[#171412]/88 p-1 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => zoomStep(0.8)}
              aria-label="Zoom in"
              title="Zoom in"
              className="flex h-8 w-8 items-center justify-center text-[#f4f1ec] hover:bg-[#c9ae86]/15 hover:text-[#dfd0b4]"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => zoomStep(1.25)}
              aria-label="Zoom out"
              title="Zoom out"
              className="flex h-8 w-8 items-center justify-center text-[#f4f1ec] hover:bg-[#c9ae86]/15 hover:text-[#dfd0b4]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="mx-0.5 h-5 w-px bg-[#f4f1ec]/15" />
            <button
              type="button"
              onClick={showWholeBuilding}
              className="px-3 py-1.5 text-xs font-medium text-[#f4f1ec] hover:bg-[#c9ae86]/15 hover:text-[#dfd0b4]"
            >
              Show whole building
            </button>
            {flat && (
              <button
                type="button"
                onClick={() => openEnquire()}
                className="btn-gold px-3.5 py-1.5 text-xs"
              >
                Enquire ↗
              </button>
            )}
          </div>
          <div className="hidden bg-[#171412]/72 px-3 py-1 text-[10.5px] uppercase tracking-[0.08em] text-[#f4f1ec]/65 backdrop-blur-sm sm:block">
            Drag to rotate · Scroll to zoom · Click any floor or flat
          </div>
        </div>
      )}
    </div>
  );
}
