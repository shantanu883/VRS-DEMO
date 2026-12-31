'use client';

import { Component, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import {
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Minus,
  Play,
  Plus,
  Square,
} from 'lucide-react';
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
        <div className="flex h-full w-full items-center justify-center bg-[#171412] p-6 text-center">
          <div className="max-w-sm border border-[#c9ae86]/35 bg-[#1d1916] p-6">
            <h3 className="font-serif text-2xl font-normal text-[#e4cfa9]">
              3D View Unavailable
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#b9afa2]">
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
  const floor = useExplorerStore((s) => s.floor);
  const flat = useExplorerStore((s) => s.flat);
  const sheetOpen = useExplorerStore((s) => s.sheetOpen);
  const walkMode = useExplorerStore((s) => s.walkMode);
  const tourActive = useExplorerStore((s) => s.tourActive);
  const quality = useExplorerStore((s) => s.quality);
  const zoomStep = useExplorerStore((s) => s.zoomStep);
  const stepFloor = useExplorerStore((s) => s.stepFloor);
  const stepFlat = useExplorerStore((s) => s.stepFlat);
  const showWholeBuilding = useExplorerStore((s) => s.showWholeBuilding);
  const openEnquire = useExplorerStore((s) => s.openEnquire);
  const startTour = useExplorerStore((s) => s.startTour);
  const stopTour = useExplorerStore((s) => s.stopTour);
  const requestSnapshot = useExplorerStore((s) => s.requestSnapshot);

  // Adaptive DPR controlled by Drei's PerformanceMonitor (prevents hangs on slower GPUs)
  const [dynDpr, setDynDpr] = useState(1.5);
  const effectiveDpr = quality === 'eco' ? 1 : dynDpr;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#171412]">
      <SceneErrorBoundary>
        <Canvas
          shadows
          dpr={effectiveDpr}
          camera={{ fov: 38, near: 0.25, far: 480, position: [31, 27, 46] }}
          gl={{
            antialias: quality === 'high',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
        >
          <PerformanceMonitor
            onDecline={() => setDynDpr(1)}
            onIncline={() => setDynDpr(1.6)}
          />
          <TowerScene />
        </Canvas>
      </SceneErrorBoundary>

      {/* Tour active pill */}
      {tourActive && (
        <div className="pointer-events-auto absolute top-[calc(14px+env(safe-area-inset-top,0px))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 border border-[#c9ae86]/50 bg-[#171412]/90 px-4 py-2 text-xs text-[#dfd0b4] shadow-lg backdrop-blur-md">
          <span className="inline-flex items-center gap-2 uppercase tracking-[0.12em]">
            <span className="h-2 w-2 animate-pulse bg-[#c9ae86]" />
            Guided Tour
          </span>
          <button
            type="button"
            onClick={stopTour}
            className="inline-flex items-center gap-1 border border-[#f4f1ec]/20 px-2 py-0.5 text-[11px] font-medium text-[#f4f1ec] hover:border-[#c9ae86] hover:text-[#dfd0b4]"
          >
            <Square className="h-2.5 w-2.5 fill-current" />
            Stop
          </button>
        </div>
      )}

      {/* Floating on-canvas quick controls + floor/flat stepper */}
      {!walkMode && (
        <div
          className={`pointer-events-none absolute right-3 z-20 flex flex-col items-end gap-2 transition-all duration-200 sm:right-4 sm:bottom-4 ${
            sheetOpen
              ? 'bottom-[calc(144px+env(safe-area-inset-bottom,0px))] opacity-0 md:opacity-100'
              : 'bottom-[calc(144px+env(safe-area-inset-bottom,0px))] opacity-100'
          }`}
        >
          {/* Compact on-canvas Floor / Flat Stepper when inspecting */}
          {floor > 0 && (
            <div className="pointer-events-auto flex items-center gap-1 border border-[#f4f1ec]/18 bg-[#171412]/88 p-1 text-[11px] text-[#f4f1ec] shadow-[0_12px_32px_rgba(0,0,0,0.42)] backdrop-blur-md">
              <button
                type="button"
                onClick={() => stepFloor(-1)}
                disabled={floor <= 1}
                aria-label="Previous floor"
                className="flex h-7 w-7 items-center justify-center hover:bg-[#c9ae86]/15 disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 font-semibold tracking-[0.06em] text-[#dfd0b4]">
                F{floor}
              </span>
              <button
                type="button"
                onClick={() => stepFloor(1)}
                disabled={floor >= 7}
                aria-label="Next floor"
                className="flex h-7 w-7 items-center justify-center hover:bg-[#c9ae86]/15 disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <span className="mx-0.5 h-4 w-px bg-[#f4f1ec]/15" />
              <button
                type="button"
                onClick={() => stepFlat(-1)}
                aria-label="Previous flat"
                className="flex h-7 w-7 items-center justify-center hover:bg-[#c9ae86]/15"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[28px] text-center font-semibold text-[#dfd0b4]">
                {flat ?? 'All'}
              </span>
              <button
                type="button"
                onClick={() => stepFlat(1)}
                aria-label="Next flat"
                className="flex h-7 w-7 items-center justify-center hover:bg-[#c9ae86]/15"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Main Camera Bar */}
          <div className="pointer-events-auto flex items-center gap-1 border border-[#f4f1ec]/20 bg-[#171412]/88 p-1 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => (tourActive ? stopTour() : startTour())}
              aria-label={tourActive ? 'Stop tour' : 'Play guided tour'}
              title={tourActive ? 'Stop tour' : 'Play guided tour'}
              className={`flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium ${
                tourActive
                  ? 'bg-[#c9ae86]/20 text-[#dfd0b4]'
                  : 'text-[#f4f1ec] hover:bg-[#c9ae86]/15 hover:text-[#dfd0b4]'
              }`}
            >
              {tourActive ? (
                <Square className="h-3 w-3 fill-current" />
              ) : (
                <Play className="h-3 w-3 fill-current" />
              )}
              <span className="hidden sm:inline">
                {tourActive ? 'Stop' : 'Tour'}
              </span>
            </button>
            <button
              type="button"
              onClick={requestSnapshot}
              aria-label="Save snapshot PNG"
              title="Save watermarked PNG snapshot"
              className="flex h-8 w-8 items-center justify-center text-[#f4f1ec] hover:bg-[#c9ae86]/15 hover:text-[#dfd0b4]"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <span className="mx-0.5 h-5 w-px bg-[#f4f1ec]/15" />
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
              className="px-2.5 py-1.5 text-xs font-medium text-[#f4f1ec] hover:bg-[#c9ae86]/15 hover:text-[#dfd0b4]"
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
