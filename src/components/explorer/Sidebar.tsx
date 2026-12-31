'use client';

import { useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Heart,
  Layers,
  Link2,
  Map as MapIcon,
  MapPin,
  Play,
  Plus,
  Printer,
  Sun,
  Volume2,
} from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import {
  FLOOR_RISE_LAKHS,
  fmtCompact,
  fmtINR,
  formatHour,
  getUnitInfo,
  parseUnitKey,
  PROJECT_NAME,
  TOTAL_FLOORS,
  UNITS,
} from '@/data/skyline';
import { openPrintableUnitSheet } from '@/lib/unitSheet';
import {
  useExplorerStore,
  type FilterMode,
  type FlooringOption,
  type FurnishingLevel,
  type QualityMode,
  type SidebarTab,
  type SofaOption,
} from '@/store/useExplorerStore';

const TABS: { id: SidebarTab; label: string }[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'customize', label: 'Customize' },
  { id: 'finance', label: 'Finance' },
  { id: 'saved', label: 'Saved' },
];

const FILTERS: { id: FilterMode; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'available', label: 'Available' },
  { id: '2', label: '2 BHK' },
  { id: '3', label: '3 BHK' },
];

const MAIN_SITE_URL = process.env.NEXT_PUBLIC_MAIN_SITE_URL || '';

const PRESETS = [
  { hour: 10.5, label: 'Morning' },
  { hour: 15.5, label: 'Daylight' },
  { hour: 17.2, label: 'Golden' },
  { hour: 19.4, label: 'Dusk' },
];

const FLOOR_SWATCHES: { id: FlooringOption; label: string; color: string }[] = [
  { id: 'oak', label: 'Warm Oak', color: '#b98f61' },
  { id: 'marble', label: 'Calacatta', color: '#e2e5e6' },
  { id: 'slate', label: 'Charcoal Slate', color: '#4f585e' },
];

const SOFA_SWATCHES: { id: SofaOption; label: string; color: string }[] = [
  { id: 'sage', label: 'Olive Sage', color: '#4d6b5e' },
  { id: 'terracotta', label: 'Terracotta', color: '#a65c42' },
  { id: 'espresso', label: 'Warm Espresso', color: '#564538' },
];

function badgeClass(status: string) {
  if (status === 'available')
    return 'text-[#68c08a] bg-[#68c08a]/15 border border-[#68c08a]/25';
  if (status === 'reserved')
    return 'text-[#e2ad58] bg-[#e2ad58]/15 border border-[#e2ad58]/25';
  return 'text-[#9aa0a6] bg-[#9aa0a6]/15 border border-[#9aa0a6]/25';
}

export function Sidebar() {
  const floor = useExplorerStore((s) => s.floor);
  const flat = useExplorerStore((s) => s.flat);
  const filterMode = useExplorerStore((s) => s.filterMode);
  const furnLevel = useExplorerStore((s) => s.furnLevel);
  const flooring = useExplorerStore((s) => s.flooring);
  const sofa = useExplorerStore((s) => s.sofa);
  const sunHour = useExplorerStore((s) => s.sunHour);
  const showSunArc = useExplorerStore((s) => s.showSunArc);
  const showHeatmap = useExplorerStore((s) => s.showHeatmap);
  const showAmenities = useExplorerStore((s) => s.showAmenities);
  const tourActive = useExplorerStore((s) => s.tourActive);
  const quality = useExplorerStore((s) => s.quality);
  const activeTab = useExplorerStore((s) => s.activeTab);
  const sheetOpen = useExplorerStore((s) => s.sheetOpen);
  const walkMode = useExplorerStore((s) => s.walkMode);
  const favorites = useExplorerStore((s) => s.favorites);
  const compareList = useExplorerStore((s) => s.compareList);

  const selectFloor = useExplorerStore((s) => s.selectFloor);
  const selectFlat = useExplorerStore((s) => s.selectFlat);
  const showWholeBuilding = useExplorerStore((s) => s.showWholeBuilding);
  const setFilterMode = useExplorerStore((s) => s.setFilterMode);
  const setFurnLevel = useExplorerStore((s) => s.setFurnLevel);
  const setFlooring = useExplorerStore((s) => s.setFlooring);
  const setSofa = useExplorerStore((s) => s.setSofa);
  const setSunHour = useExplorerStore((s) => s.setSunHour);
  const setShowSunArc = useExplorerStore((s) => s.setShowSunArc);
  const setShowHeatmap = useExplorerStore((s) => s.setShowHeatmap);
  const setShowAmenities = useExplorerStore((s) => s.setShowAmenities);
  const startTour = useExplorerStore((s) => s.startTour);
  const stopTour = useExplorerStore((s) => s.stopTour);
  const requestSnapshot = useExplorerStore((s) => s.requestSnapshot);
  const setQuality = useExplorerStore((s) => s.setQuality);
  const setActiveTab = useExplorerStore((s) => s.setActiveTab);
  const toggleSheet = useExplorerStore((s) => s.toggleSheet);
  const zoomStep = useExplorerStore((s) => s.zoomStep);
  const triggerBalconyView = useExplorerStore((s) => s.triggerBalconyView);
  const enterWalk = useExplorerStore((s) => s.enterWalk);
  const setBlueprintOpen = useExplorerStore((s) => s.setBlueprintOpen);
  const setCompareOpen = useExplorerStore((s) => s.setCompareOpen);
  const openEnquire = useExplorerStore((s) => s.openEnquire);
  const toggleFavorite = useExplorerStore((s) => s.toggleFavorite);
  const toggleCompare = useExplorerStore((s) => s.toggleCompare);
  const showToast = useExplorerStore((s) => s.showToast);

  // Local Finance calculator sliders
  const [dpPct, setDpPct] = useState(20);
  const [rate, setRate] = useState(8.5);
  const [tenure, setTenure] = useState(20);

  const selectedInfo = floor && flat ? getUnitInfo(floor, flat) : null;
  const finInfo = selectedInfo ?? getUnitInfo(1, 'B');
  const loan = finInfo.totalRupees * (1 - dpPct / 100);
  const r = rate / 12 / 100;
  const n = tenure * 12;
  const emi = (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalInterest = emi * n - loan;

  const statusText = selectedInfo
    ? `Flat ${selectedInfo.flatNo} (${selectedInfo.T.name}) · ${selectedInfo.T.area} · ${fmtINR(selectedInfo.totalRupees)}`
    : floor
      ? `Floor ${floor} selected. Choose a flat to look inside.`
      : 'Choose a floor on the building or from the list below.';

  const sheetTitle = selectedInfo
    ? `Flat ${selectedInfo.flatNo} · ${selectedInfo.T.name}`
    : floor
      ? `Floor ${floor} · 4 Flats`
      : `${PROJECT_NAME} · Demo`;

  const sheetSub = selectedInfo
    ? `${selectedInfo.T.area} · ${fmtINR(selectedInfo.totalRupees)} (demo)`
    : floor
      ? 'Tap any unit to inspect furnished interior'
      : 'Tap a floor on the tower or open controls';

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link copied to clipboard');
    } catch {
      showToast('Share URL updated in address bar');
    }
  };

  const pillBtn = (active: boolean) =>
    `border px-2.5 py-1.5 text-xs font-medium tracking-[0.02em] transition-colors ${
      active
        ? 'border-[#c9ae86] bg-[#c9ae86]/15 text-[#dfd0b4]'
        : 'border-[#f4f1ec]/15 bg-transparent text-[#f4f1ec]/90 hover:border-[#c9ae86]/50 hover:bg-[#c9ae86]/[0.08]'
    }`;

  return (
    <aside
      className={`fixed right-0 bottom-0 left-0 z-30 flex h-[74dvh] max-h-[74dvh] flex-col border-t border-[#c9ae86]/35 bg-[#171412]/96 shadow-[0_-14px_44px_rgba(0,0,0,0.58)] backdrop-blur-xl transition-transform duration-300 ease-out md:static md:h-dvh md:max-h-dvh md:w-[372px] md:shrink-0 md:border-t-0 md:border-r md:border-[#f4f1ec]/14 md:shadow-none ${
        walkMode
          ? 'translate-y-[110%] pointer-events-none md:translate-y-0 md:pointer-events-auto'
          : sheetOpen
            ? 'translate-y-0'
            : 'translate-y-[calc(100%-132px)] md:translate-y-0'
      }`}
    >
      {/* Mobile drag/tap bottom-sheet handle */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={sheetOpen}
        onClick={toggleSheet}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleSheet();
          }
        }}
        className="relative flex cursor-pointer items-center justify-between gap-3 border-b border-[#c9ae86]/15 px-4 pt-4 pb-2.5 select-none md:hidden"
      >
        <div className="absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-[#c9ae86]/45" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-serif text-[19px] font-semibold leading-tight text-[#fbf7f0]">
            {sheetTitle}
          </div>
          <div className="mt-0.5 truncate text-[11.5px] text-[#afa290]">
            {sheetSub}
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 border border-[#c9ae86]/35 bg-[#c9ae86]/12 px-2.5 py-1.5 text-[11.5px] font-bold text-[#dfd0b4]">
          {sheetOpen ? (
            <>
              Hide <ChevronDown className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Controls <ChevronUp className="h-3.5 w-3.5" />
            </>
          )}
        </span>
      </div>

      {/* Desktop brand + project header matching VRCONSTRUCTS main website */}
      <div className="border-b border-[#f4f1ec]/12 bg-[#171412] px-5 pt-4 pb-3 md:pt-5 md:pb-4">
        <div className="hidden items-start justify-between gap-2 md:flex">
          <BrandMark href="/" />
          {MAIN_SITE_URL && (
            <a
              href={MAIN_SITE_URL}
              className="inline-flex items-center gap-1 border border-[#f4f1ec]/18 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-[#b9afa2] transition-colors hover:border-[#c9ae86]/60 hover:text-[#dfd0b4]"
            >
              Main site
              <ArrowUpRight className="h-3 w-3" />
            </a>
          )}
        </div>

        <div className="md:mt-3.5 md:border-t md:border-[#f4f1ec]/10 md:pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-[#c9ae86]">
              <span className="h-px w-5 bg-[#c9ae86]/70" />
              3D Visualization Demo
            </span>
            <span className="border border-[#c9ae86]/35 bg-[#c9ae86]/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#dfd0b4]">
              Sample Data
            </span>
          </div>
          <h1 className="mt-1.5 font-serif text-[23px] font-normal leading-tight text-[#f4f1ec] md:text-[28px]">
            {PROJECT_NAME}
          </h1>
          <p className="mt-0.5 text-[11px] text-[#8b8073]">
            Beyond the blueprint. Sample layouts, availability &amp; prices.
          </p>
          <p className="mt-1.5 text-[12px] leading-snug text-[#b9afa2]">
            {statusText}
          </p>
        </div>
      </div>

      {/* 4-Tab Bar */}
      <div
        role="tablist"
        className="grid grid-cols-4 border-b border-[#c9ae86]/18 bg-[#0c0a08]/45"
      >
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`border-b-2 px-1 py-2.5 text-[10.5px] font-bold uppercase tracking-[0.06em] transition-colors ${
                active
                  ? 'border-[#c9ae86] bg-[#c9ae86]/[0.07] text-[#dfd0b4]'
                  : 'border-transparent text-[#847766] hover:text-[#f4eee4]'
              }`}
            >
              {t.label}
              {t.id === 'saved' && favorites.length > 0
                ? ` (${favorites.length})`
                : ''}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-3.5 pb-[calc(22px+env(safe-area-inset-bottom,0px))]">
        {/* TAB: EXPLORE */}
        {activeTab === 'explore' && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-serif text-[16.5px] font-semibold tracking-[0.02em] text-[#dfd0b4]">
                Filter Units
              </h2>
              <span className="text-[11px] font-semibold text-[#847766]">
                Demo inventory
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterMode(f.id)}
                  className={pillBtn(filterMode === f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#847766]">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-1.5 w-1.5 rounded-full bg-[#68c08a]" />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-1.5 w-1.5 rounded-full bg-[#e2ad58]" />
                Reserved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-1.5 w-1.5 rounded-full bg-[#9aa0a6]" />
                Sold
              </span>
            </div>

            <div className="mt-4 mb-2 flex items-center justify-between">
              <h2 className="font-serif text-[16.5px] font-semibold tracking-[0.02em] text-[#dfd0b4]">
                Select Floor
              </h2>
              <span className="text-[11px] font-semibold text-[#847766]">
                Floors 1–{TOTAL_FLOORS}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {Array.from({ length: TOTAL_FLOORS }, (_, i) => i + 1).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => selectFloor(f)}
                  className={`${pillBtn(floor === f)} min-w-[36px] flex-1 text-center font-bold`}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Featured Guided Voiceover Tour Trigger */}
            <button
              type="button"
              onClick={() => (tourActive ? stopTour() : startTour())}
              className={`mt-4 flex w-full items-center justify-between border px-3.5 py-2.5 text-left transition-colors ${
                tourActive
                  ? 'border-[#c9ae86] bg-[#c9ae86]/18 text-[#dfd0b4]'
                  : 'border-[#c9ae86]/40 bg-[#c9ae86]/[0.07] text-[#f4f1ec] hover:border-[#c9ae86] hover:bg-[#c9ae86]/14'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center border border-[#c9ae86]/50 bg-[#171412]/70 text-[#e4cfa9]">
                  <Play className="h-3 w-3 fill-current" />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="text-xs font-semibold tracking-[0.03em]">
                    {tourActive ? 'Stop Guided Tour' : 'Play Guided Tour'}
                  </span>
                  <span className="text-[10.5px] text-[#b9afa2]">
                    5-stop walkthrough with voiceover
                  </span>
                </span>
              </span>
              <Volume2 className="h-4 w-4 text-[#c9ae86]" />
            </button>

            {floor > 0 && (
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-serif text-[16.5px] font-semibold tracking-[0.02em] text-[#dfd0b4]">
                    Select Flat
                  </h2>
                  <span className="text-[11px] font-semibold text-[#847766]">
                    4 units / floor
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {UNITS.map((u) => {
                    const info = getUnitInfo(floor, u.id);
                    const matches =
                      filterMode === 'all'
                        ? true
                        : filterMode === 'available'
                          ? info.status === 'available'
                          : String(info.typeCode) === filterMode;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => selectFlat(floor, u.id)}
                        className={`${pillBtn(flat === u.id)} flex items-center justify-between gap-2 text-left ${
                          matches ? '' : 'opacity-35'
                        }`}
                      >
                        <span>
                          <b>{u.id}</b> · {info.T.name}
                        </span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.05em] ${badgeClass(
                            info.status
                          )}`}
                        >
                          {info.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Selected Flat Card */}
            {selectedInfo && (
              <div className="mt-4 border border-[#c9ae86]/40 bg-gradient-to-br from-[#231e19] to-[#171412] p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.34)]">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-serif text-[21px] font-normal leading-tight text-[#fbf9f5]">
                    Flat {selectedInfo.flatNo}{' '}
                    <span className="text-[#c9ae86]">({selectedInfo.id})</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] ${badgeClass(
                      selectedInfo.status
                    )}`}
                  >
                    {selectedInfo.status}
                  </span>
                </div>

                {/* Crisp 3-metric architectural strip */}
                <div className="mt-2.5 grid grid-cols-3 border border-[#f4f1ec]/12 bg-[#14110e]/60 text-center">
                  <div className="border-r border-[#f4f1ec]/10 px-1.5 py-2">
                    <div className="text-[9px] uppercase tracking-[0.1em] text-[#8b8073]">
                      Type
                    </div>
                    <div className="mt-0.5 text-[11.5px] font-semibold text-[#f4f1ec]">
                      {selectedInfo.T.name}
                    </div>
                  </div>
                  <div className="border-r border-[#f4f1ec]/10 px-1.5 py-2">
                    <div className="text-[9px] uppercase tracking-[0.1em] text-[#8b8073]">
                      Area
                    </div>
                    <div className="mt-0.5 text-[11.5px] font-semibold text-[#f4f1ec]">
                      {selectedInfo.T.areaNum} ft²
                    </div>
                  </div>
                  <div className="px-1.5 py-2">
                    <div className="text-[9px] uppercase tracking-[0.1em] text-[#8b8073]">
                      Sample
                    </div>
                    <div className="mt-0.5 text-[11.5px] font-semibold text-[#dfd0b4]">
                      {fmtINR(selectedInfo.totalRupees).replace(' crore', ' Cr').replace(' lakh', ' L')}
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-[11px] text-[#8b8073]">
                  Rate {fmtCompact(selectedInfo.pricePerSqFt)}/sq ft · Floor rise{' '}
                  {fmtINR((selectedInfo.f - 1) * FLOOR_RISE_LAKHS * 100000)}
                </div>
                <div className="mt-2 border-t border-dashed border-[#c9ae86]/25 pt-2 text-[11.5px] leading-relaxed text-[#dfd0b4]">
                  <span className="font-semibold text-[#c9ae86]">Aspect:</span>{' '}
                  {selectedInfo.facing}
                  <div className="mt-0.5 text-[#b9afa2]">
                    {selectedInfo.vastu}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openEnquire(selectedInfo)}
                  className="btn-gold mt-3 flex w-full items-center justify-between px-3.5 py-2.5 text-xs"
                >
                  <span>Enquire about this flat</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>

                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      toggleFavorite(`${selectedInfo.f}-${selectedInfo.id}`)
                    }
                    className={`${pillBtn(
                      favorites.includes(`${selectedInfo.f}-${selectedInfo.id}`)
                    )} inline-flex items-center justify-center gap-1 px-2`}
                  >
                    <Heart className="h-3.5 w-3.5" />
                    {favorites.includes(`${selectedInfo.f}-${selectedInfo.id}`)
                      ? 'Saved'
                      : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toggleCompare(`${selectedInfo.f}-${selectedInfo.id}`)
                    }
                    className={`${pillBtn(
                      compareList.includes(
                        `${selectedInfo.f}-${selectedInfo.id}`
                      )
                    )} inline-flex items-center justify-center gap-1 px-2`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {compareList.includes(
                      `${selectedInfo.f}-${selectedInfo.id}`
                    )
                      ? 'Pinned'
                      : 'Compare'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!openPrintableUnitSheet(selectedInfo)) {
                        showToast('Allow pop-ups to open the unit sheet');
                      }
                    }}
                    className={`${pillBtn(false)} inline-flex items-center justify-center gap-1 px-2`}
                    title="Open printable unit sheet / PDF"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    PDF
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 border-t border-[#f4f1ec]/10 pt-3.5">
              <h2 className="mb-2 font-serif text-[16.5px] font-semibold tracking-[0.02em] text-[#dfd0b4]">
                View &amp; Tools
              </h2>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => zoomStep(0.8)}
                  className={pillBtn(false)}
                >
                  Zoom in
                </button>
                <button
                  type="button"
                  onClick={() => zoomStep(1.25)}
                  className={pillBtn(false)}
                >
                  Zoom out
                </button>
                <button
                  type="button"
                  onClick={showWholeBuilding}
                  className={`${pillBtn(false)} col-span-2`}
                >
                  Show whole building
                </button>
                <button
                  type="button"
                  onClick={() => setShowHeatmap(!showHeatmap)}
                  className={`${pillBtn(showHeatmap)} inline-flex items-center justify-center gap-1.5`}
                  title="Show availability colors on exterior tower"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Heatmap
                </button>
                <button
                  type="button"
                  onClick={() => setShowAmenities(!showAmenities)}
                  className={`${pillBtn(showAmenities)} inline-flex items-center justify-center gap-1.5`}
                  title="Show lobby, rooftop, and solar pins"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Amenities
                </button>
                {selectedInfo && (
                  <>
                    <button
                      type="button"
                      onClick={() => setBlueprintOpen(true)}
                      className={`${pillBtn(false)} inline-flex items-center justify-center gap-1.5`}
                    >
                      <MapIcon className="h-3.5 w-3.5" />
                      2D Blueprint
                    </button>
                    <button
                      type="button"
                      onClick={enterWalk}
                      className={`${pillBtn(false)} inline-flex items-center justify-center gap-1.5`}
                    >
                      <Compass className="h-3.5 w-3.5" />
                      Walk inside
                    </button>
                    <button
                      type="button"
                      onClick={triggerBalconyView}
                      className={`${pillBtn(false)} col-span-2`}
                    >
                      Balcony view
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={requestSnapshot}
                  className={`${pillBtn(false)} inline-flex items-center justify-center gap-1.5`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Snapshot
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className={`${pillBtn(false)} inline-flex items-center justify-center gap-1.5`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Copy link
                </button>
              </div>
            </div>

            <h2 className="mt-4 mb-2 font-serif text-[16.5px] font-semibold tracking-[0.02em] text-[#dfd0b4]">
              Sun-Path &amp; Mood
            </h2>
            <div className="mb-2">
              <div className="mb-1 flex justify-between text-xs font-semibold">
                <span>Time of day</span>
                <span className="font-bold text-[#dfd0b4]">
                  {formatHour(sunHour)}
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={20}
                step={0.25}
                value={sunHour}
                onChange={(e) => setSunHour(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setSunHour(p.hour)}
                  className={pillBtn(Math.abs(sunHour - p.hour) < 0.35)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowSunArc(!showSunArc)}
                className={`${pillBtn(showSunArc)} inline-flex items-center gap-1.5`}
              >
                <Sun className="h-3.5 w-3.5" />
                {showSunArc ? 'Sun arc: On' : 'Sun arc: Off'}
              </button>
              {(['high', 'eco'] as QualityMode[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuality(q)}
                  className={pillBtn(quality === q)}
                >
                  {q === 'high' ? 'High quality' : 'Eco mode'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => openEnquire(selectedInfo)}
              className="btn-gold mt-4 flex w-full items-center justify-between px-4 py-2.5 text-xs"
            >
              <span>
                {selectedInfo
                  ? 'Enquire about this flat'
                  : 'Start a conversation'}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>

            <p className="mt-3.5 border-t border-white/[0.06] pt-2.5 text-[11px] leading-relaxed text-[#847766]">
              Interactive demo by{' '}
              <b className="text-[#dfd0b4]">VRCONSTRUCTS</b>. {PROJECT_NAME}{' '}
              uses sample layouts, illustrative floor-rise charges (+₹1.5
              L/floor), sample availability, and demo pricing only.
            </p>
          </div>
        )}

        {/* TAB: CUSTOMIZE */}
        {activeTab === 'customize' && (
          <div>
            {!selectedInfo && (
              <p className="mb-3 border border-[#c9ae86]/20 bg-[#c9ae86]/[0.06] p-2.5 text-xs text-[#afa290]">
                Select any flat in <b className="text-[#dfd0b4]">Explore</b> to
                customize its furnished 3D interior live.
              </p>
            )}

            <h2 className="mb-2 font-serif text-[16.5px] font-semibold text-[#dfd0b4]">
              Furnishing Level
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['none', 'Unfurnished'],
                  ['semi', 'Semi'],
                  ['full', 'Fully Furnished'],
                ] as [FurnishingLevel, string][]
              ).map(([lvl, label]) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setFurnLevel(lvl)}
                  className={pillBtn(furnLevel === lvl)}
                >
                  {label}
                </button>
              ))}
            </div>

            <h2 className="mt-4 mb-2 font-serif text-[16.5px] font-semibold text-[#dfd0b4]">
              Flooring Finish
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {FLOOR_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setFlooring(sw.id)}
                  className={`${pillBtn(flooring === sw.id)} inline-flex items-center gap-2`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/30"
                    style={{ background: sw.color }}
                  />
                  {sw.label}
                </button>
              ))}
            </div>

            <h2 className="mt-4 mb-2 font-serif text-[16.5px] font-semibold text-[#dfd0b4]">
              Sofa &amp; Accent Palette
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {SOFA_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => setSofa(sw.id)}
                  className={`${pillBtn(sofa === sw.id)} inline-flex items-center gap-2`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/30"
                    style={{ background: sw.color }}
                  />
                  {sw.label}
                </button>
              ))}
            </div>

            <p className="mt-4 border-t border-white/[0.06] pt-2.5 text-[11px] leading-relaxed text-[#847766]">
              Finish previews apply live across the demo apartment interiors for
              quick visual comparison.
            </p>
          </div>
        )}

        {/* TAB: FINANCE */}
        {activeTab === 'finance' && (
          <div>
            <p className="mb-3 text-[12.5px] font-bold text-[#dfd0b4]">
              {selectedInfo
                ? `Flat ${selectedInfo.flatNo} (${selectedInfo.T.name}) · ${fmtINR(
                    selectedInfo.totalRupees
                  )}`
                : `Sample: Flat ${finInfo.flatNo} (${finInfo.T.name}, Available) · ${fmtINR(
                    finInfo.totalRupees
                  )}`}
            </p>

            <div className="mb-3">
              <div className="mb-1 flex justify-between text-xs font-semibold">
                <span>Down Payment</span>
                <span className="text-[#dfd0b4]">{dpPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={50}
                step={5}
                value={dpPct}
                onChange={(e) => setDpPct(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="mb-3">
              <div className="mb-1 flex justify-between text-xs font-semibold">
                <span>Interest Rate (p.a.)</span>
                <span className="text-[#dfd0b4]">{rate.toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={7}
                max={12}
                step={0.1}
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="mb-3">
              <div className="mb-1 flex justify-between text-xs font-semibold">
                <span>Loan Tenure</span>
                <span className="text-[#dfd0b4]">{tenure} yrs</span>
              </div>
              <input
                type="range"
                min={5}
                max={30}
                step={1}
                value={tenure}
                onChange={(e) => setTenure(parseInt(e.target.value, 10))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2 border border-[#c9ae86]/35 bg-[#c9ae86]/12 p-3">
                <div className="text-[11px] text-[#afa290]">
                  Estimated Monthly EMI (Sample)
                </div>
                <div className="mt-0.5 text-[21px] font-extrabold text-[#dfd0b4]">
                  {fmtCompact(emi)} / mo
                </div>
              </div>
              <div className="border border-[#c9ae86]/15 bg-[#221c17]/75 p-2.5">
                <div className="text-[10.5px] text-[#847766]">Loan Amount</div>
                <div className="mt-0.5 text-[13.5px] font-bold text-[#fbf7f0]">
                  {fmtINR(loan)}
                </div>
              </div>
              <div className="border border-[#c9ae86]/15 bg-[#221c17]/75 p-2.5">
                <div className="text-[10.5px] text-[#847766]">
                  Total Interest
                </div>
                <div className="mt-0.5 text-[13.5px] font-bold text-[#fbf7f0]">
                  {fmtINR(totalInterest)}
                </div>
              </div>
              <div className="border border-[#c9ae86]/15 bg-[#221c17]/75 p-2.5">
                <div className="text-[10.5px] text-[#847766]">
                  Stamp Duty (6% est.)
                </div>
                <div className="mt-0.5 text-[13.5px] font-bold text-[#fbf7f0]">
                  {fmtINR(finInfo.totalRupees * 0.06)}
                </div>
              </div>
              <div className="border border-[#c9ae86]/15 bg-[#221c17]/75 p-2.5">
                <div className="text-[10.5px] text-[#847766]">
                  Registration (1% est.)
                </div>
                <div className="mt-0.5 text-[13.5px] font-bold text-[#fbf7f0]">
                  {fmtINR(finInfo.totalRupees * 0.01)}
                </div>
              </div>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-[#847766]">
              Illustrative sample estimates only. Actual bank rates, taxes, and
              government charges vary by state and project.
            </p>
            <button
              type="button"
              onClick={() => openEnquire(finInfo)}
              className="btn-gold mt-3 w-full px-4 py-2.5 text-xs"
            >
              Enquire about this flat
            </button>
          </div>
        )}

        {/* TAB: SAVED */}
        {activeTab === 'saved' && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-serif text-[16.5px] font-semibold text-[#dfd0b4]">
                Compare Units
              </h2>
              <span className="text-[11px] font-semibold text-[#847766]">
                {compareList.length}/2
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {compareList.length === 0 ? (
                <p className="text-xs text-[#847766]">
                  Pin up to 2 flats from the unit card in Explore.
                </p>
              ) : (
                compareList.map((k) => {
                  const info = getUnitInfo(...parseUnitKey(k));
                  return (
                    <div
                      key={k}
                      className="flex items-center justify-between gap-2 border border-[#c9ae86]/18 bg-[#221c17]/75 px-3 py-2.5"
                    >
                      <div>
                        <div className="text-[13px] font-bold text-[#fbf7f0]">
                          Flat {info.flatNo} · {info.T.name}
                        </div>
                        <div className="text-[11.5px] text-[#afa290]">
                          {fmtINR(info.totalRupees)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCompare(k)}
                        className="border border-[#c9ae86]/20 px-2.5 py-1 text-[11px] font-semibold text-[#f4eee4] hover:border-[#c9ae86]/50"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })
              )}
            </div>
            <button
              type="button"
              disabled={compareList.length < 2}
              onClick={() => setCompareOpen(true)}
              className="btn-gold mt-2.5 w-full px-4 py-2 text-xs"
            >
              Compare ({compareList.length}/2)
            </button>

            <div className="mt-5 mb-2 flex items-center justify-between">
              <h2 className="font-serif text-[16.5px] font-semibold text-[#dfd0b4]">
                Shortlisted Flats
              </h2>
              <span className="text-[11px] font-semibold text-[#847766]">
                {favorites.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {favorites.length === 0 ? (
                <p className="text-xs text-[#847766]">
                  No shortlisted flats yet.
                </p>
              ) : (
                favorites.map((k) => {
                  const info = getUnitInfo(...parseUnitKey(k));
                  return (
                    <div
                      key={k}
                      className="flex items-center justify-between gap-2 border border-[#c9ae86]/18 bg-[#221c17]/75 px-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          selectFlat(info.f, info.id);
                          setActiveTab('explore');
                        }}
                        className="flex-1 text-left"
                      >
                        <div className="text-[13px] font-bold text-[#fbf7f0]">
                          Flat {info.flatNo} · {info.T.name}
                        </div>
                        <div className="text-[11.5px] text-[#afa290]">
                          {info.T.area} · {fmtINR(info.totalRupees)}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(k)}
                        aria-label="Remove from shortlist"
                        className="border border-[#c9ae86]/20 px-2.5 py-1 text-[11px] font-semibold text-[#f4eee4] hover:border-[#c9ae86]/50"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
