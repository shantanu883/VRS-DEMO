'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getUnitInfo, type UnitId, type UnitInfo } from '@/data/skyline';

export type FilterMode = 'all' | 'available' | '2' | '3';
export type FurnishingLevel = 'none' | 'semi' | 'full';
export type FlooringOption = 'oak' | 'marble' | 'slate';
export type SofaOption = 'sage' | 'terracotta' | 'espresso';
export type SidebarTab = 'explore' | 'customize' | 'finance' | 'saved';
export type WalkRoom = 'living' | 'master' | 'kitchen' | 'balcony';
export type QualityMode = 'high' | 'eco';

export interface WalkPadState {
  fwd: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
}

export interface CameraCommand {
  id: number;
  kind: 'building' | 'floor' | 'flat' | 'balcony' | 'zoom';
  factor?: number;
}

export interface WalkJumpCommand {
  id: number;
  room: WalkRoom;
}

interface ExplorerState {
  floor: number;
  flat: UnitId | null;
  filterMode: FilterMode;
  furnLevel: FurnishingLevel;
  flooring: FlooringOption;
  sofa: SofaOption;
  sunHour: number;
  showSunArc: boolean;
  quality: QualityMode;
  activeTab: SidebarTab;
  walkMode: boolean;
  walkPad: WalkPadState;
  sheetOpen: boolean;

  compareList: string[];
  favorites: string[];

  blueprintOpen: boolean;
  compareOpen: boolean;
  enquireOpen: boolean;
  enquireUnit: UnitInfo | null;

  toast: string | null;
  camCommand: CameraCommand | null;
  walkJump: WalkJumpCommand | null;

  // Actions
  selectFloor: (f: number) => void;
  selectFlat: (f: number, id: UnitId) => void;
  showWholeBuilding: () => void;
  setFilterMode: (m: FilterMode) => void;
  setFurnLevel: (l: FurnishingLevel) => void;
  setFlooring: (f: FlooringOption) => void;
  setSofa: (s: SofaOption) => void;
  setSunHour: (h: number) => void;
  setShowSunArc: (show: boolean) => void;
  setQuality: (q: QualityMode) => void;
  setActiveTab: (t: SidebarTab) => void;
  setSheetOpen: (open: boolean) => void;
  toggleSheet: () => void;

  zoomStep: (factor: number) => void;
  triggerBalconyView: () => void;
  enterWalk: () => void;
  exitWalk: () => void;
  jumpToRoom: (room: WalkRoom) => void;
  setWalkPad: (key: keyof WalkPadState, pressed: boolean) => void;

  toggleFavorite: (key: string) => void;
  toggleCompare: (key: string) => void;

  setBlueprintOpen: (open: boolean) => void;
  setCompareOpen: (open: boolean) => void;
  openEnquire: (unit?: UnitInfo | null) => void;
  closeEnquire: () => void;

  showToast: (msg: string) => void;
  clearToast: () => void;
  hydrateFromHash: (f: number, id: UnitId | null) => void;
}

let cmdSeq = 1;
let toastTimeout: ReturnType<typeof setTimeout> | null = null;

export const useExplorerStore = create<ExplorerState>()(
  persist(
    (set, get) => ({
      floor: 0,
      flat: null,
      filterMode: 'all',
      furnLevel: 'full',
      flooring: 'oak',
      sofa: 'sage',
      sunHour: 17.2,
      showSunArc: false,
      quality: 'high',
      activeTab: 'explore',
      walkMode: false,
      walkPad: { fwd: false, back: false, left: false, right: false },
      sheetOpen: false,

      compareList: [],
      favorites: [],

      blueprintOpen: false,
      compareOpen: false,
      enquireOpen: false,
      enquireUnit: null,

      toast: null,
      camCommand: null,
      walkJump: null,

      selectFloor: (f) =>
        set({
          floor: f,
          flat: null,
          walkMode: false,
          camCommand: { id: cmdSeq++, kind: 'floor' },
        }),

      selectFlat: (f, id) =>
        set({
          floor: f,
          flat: id,
          walkMode: false,
          camCommand: { id: cmdSeq++, kind: 'flat' },
        }),

      showWholeBuilding: () =>
        set({
          floor: 0,
          flat: null,
          walkMode: false,
          camCommand: { id: cmdSeq++, kind: 'building' },
        }),

      setFilterMode: (filterMode) => set({ filterMode }),
      setFurnLevel: (furnLevel) => set({ furnLevel }),
      setFlooring: (flooring) => set({ flooring }),
      setSofa: (sofa) => set({ sofa }),
      setSunHour: (sunHour) => set({ sunHour }),
      setShowSunArc: (showSunArc) => set({ showSunArc }),
      setQuality: (quality) => set({ quality }),
      setActiveTab: (activeTab) => set({ activeTab }),
      setSheetOpen: (sheetOpen) => set({ sheetOpen }),
      toggleSheet: () => set((s) => ({ sheetOpen: !s.sheetOpen })),

      zoomStep: (factor) => {
        if (get().walkMode) return;
        set({ camCommand: { id: cmdSeq++, kind: 'zoom', factor } });
      },

      triggerBalconyView: () => {
        const { floor, flat } = get();
        if (!flat || !floor) return;
        const info = getUnitInfo(floor, flat);
        set({
          walkMode: false,
          sheetOpen: false,
          camCommand: { id: cmdSeq++, kind: 'balcony' },
        });
        get().showToast(`Viewing outward from Flat ${info.flatNo} balcony`);
      },

      enterWalk: () => {
        const { flat } = get();
        if (!flat) return;
        set({
          walkMode: true,
          sheetOpen: false,
          walkJump: { id: cmdSeq++, room: 'living' },
        });
      },

      exitWalk: () => {
        const { flat } = get();
        set({
          walkMode: false,
          walkPad: { fwd: false, back: false, left: false, right: false },
          camCommand: { id: cmdSeq++, kind: flat ? 'flat' : 'building' },
        });
      },

      jumpToRoom: (room) => set({ walkJump: { id: cmdSeq++, room } }),
      setWalkPad: (key, pressed) =>
        set((s) => ({ walkPad: { ...s.walkPad, [key]: pressed } })),

      toggleFavorite: (key) => {
        const { favorites, showToast } = get();
        if (favorites.includes(key)) {
          set({ favorites: favorites.filter((k) => k !== key) });
        } else {
          set({ favorites: [...favorites, key] });
          showToast('Saved to shortlist');
        }
      },

      toggleCompare: (key) => {
        const { compareList, showToast } = get();
        if (compareList.includes(key)) {
          set({ compareList: compareList.filter((k) => k !== key) });
        } else {
          if (compareList.length >= 2) {
            showToast('Compare supports up to 2 flats. Remove one first.');
            return;
          }
          const [fStr, id] = key.split('-');
          const info = getUnitInfo(parseInt(fStr, 10), id as UnitId);
          set({ compareList: [...compareList, key] });
          showToast(`Pinned Flat ${info.flatNo} to compare`);
        }
      },

      setBlueprintOpen: (blueprintOpen) => set({ blueprintOpen }),
      setCompareOpen: (compareOpen) => set({ compareOpen }),
      openEnquire: (unit) => {
        const { floor, flat } = get();
        const resolved =
          unit !== undefined
            ? unit
            : floor && flat
              ? getUnitInfo(floor, flat)
              : null;
        set({ enquireOpen: true, enquireUnit: resolved });
      },
      closeEnquire: () => set({ enquireOpen: false }),

      showToast: (msg) => {
        if (toastTimeout) clearTimeout(toastTimeout);
        set({ toast: msg });
        toastTimeout = setTimeout(() => set({ toast: null }), 2600);
      },
      clearToast: () => set({ toast: null }),

      hydrateFromHash: (f, id) => {
        set({
          floor: f,
          flat: id,
          camCommand: { id: cmdSeq++, kind: id ? 'flat' : f ? 'floor' : 'building' },
        });
      },
    }),
    {
      name: 'vrconstructs_skyline_prefs',
      partialize: (state) => ({ favorites: state.favorites }),
    }
  )
);
