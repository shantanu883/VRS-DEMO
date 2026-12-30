'use client';

import { Printer, X } from 'lucide-react';
import { getUnitInfo } from '@/data/skyline';
import { openPrintableUnitSheet } from '@/lib/unitSheet';
import { useExplorerStore } from '@/store/useExplorerStore';

export function BlueprintModal() {
  const open = useExplorerStore((s) => s.blueprintOpen);
  const floor = useExplorerStore((s) => s.floor);
  const flat = useExplorerStore((s) => s.flat);
  const setOpen = useExplorerStore((s) => s.setBlueprintOpen);
  const showToast = useExplorerStore((s) => s.showToast);

  if (!open || !floor || !flat) return null;

  const info = getUnitInfo(floor, flat);
  const { T } = info;
  const scale = 54;
  const pad = 44;
  const W = T.w * scale + pad * 2;
  const H = 7.45 * scale + pad * 2;
  const isNorthBalcony = info.sz < 0;

  const mapZ = (zVal: number, hVal: number) =>
    isNorthBalcony ? pad + (7.3 - (zVal + hVal)) * scale : pad + zVal * scale;
  const mapX = (xVal: number, wVal: number) =>
    info.sx < 0 ? pad + (T.w - (xVal + wVal)) * scale : pad + xVal * scale;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080705]/75 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-[740px] max-h-[90dvh] overflow-auto rounded-2xl border border-[#d4af6a]/35 bg-[#1b1713] p-5 sm:p-6 shadow-[0_28px_72px_rgba(0,0,0,0.62)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#d4af6a]/15 pb-3">
          <div>
            <h3 className="font-serif text-[26px] font-semibold leading-tight text-[#fbf7f0]">
              Flat {info.flatNo} ({info.id}) · {T.name} Blueprint
            </h3>
            <p className="mt-1 text-xs text-[#847766]">
              Sample architectural layout · Dimensions in metres &amp; sq ft
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!openPrintableUnitSheet(info)) {
                  showToast('Allow pop-ups to open the printable unit sheet');
                }
              }}
              className="btn-gold inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              Unit Sheet / PDF
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d4af6a]/20 px-3 py-1.5 text-xs font-semibold text-[#f4eee4] hover:border-[#d4af6a]/50 hover:bg-[#d4af6a]/10"
            >
              <X className="h-3.5 w-3.5" />
              Close
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center overflow-auto rounded-xl border border-[#d4af6a]/15 bg-[#14110e] p-3">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            width={W}
            height={H}
            className="h-auto max-w-full font-sans"
          >
            <rect x="0" y="0" width={W} height={H} fill="#14110e" />
            {T.rooms.map((rm) => {
              const px = mapX(rm.x, rm.w);
              const py = mapZ(rm.z, rm.d);
              const pw = rm.w * scale;
              const ph = rm.d * scale;
              const fill =
                rm.kind === 'bath' || rm.kind === 'kitchen'
                  ? '#241e19'
                  : '#1b1612';
              const sqft = Math.round(rm.w * rm.d * 10.7639);
              return (
                <g key={rm.name}>
                  <rect
                    x={px}
                    y={py}
                    width={pw}
                    height={ph}
                    fill={fill}
                    stroke="#d4af6a"
                    strokeWidth="2.5"
                  />
                  <text
                    x={px + pw / 2}
                    y={py + ph / 2 - 7}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="700"
                    fill="#f4eee4"
                  >
                    {rm.name}
                  </text>
                  <text
                    x={px + pw / 2}
                    y={py + ph / 2 + 10}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="#b8a890"
                  >
                    {rm.w} × {rm.d} m ({sqft} sq ft)
                  </text>
                </g>
              );
            })}

            <rect
              x={pad}
              y={mapZ(6, 1.3)}
              width={T.w * scale}
              height={1.3 * scale}
              fill="rgba(212,175,106,0.1)"
              stroke="#d4af6a"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <text
              x={pad + (T.w * scale) / 2}
              y={mapZ(6, 1.3) + (1.3 * scale) / 2 + 4}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill="#e3c386"
            >
              Balcony · {T.w} × 1.3 m
            </text>

            {/* True North arrow */}
            <g transform={`translate(${W - 24}, 26)`}>
              <line
                x1="0"
                y1="14"
                x2="0"
                y2="-10"
                stroke="#e3c386"
                strokeWidth="2.2"
              />
              <polygon points="0,-16 -5,-6 5,-6" fill="#e3c386" />
              <text
                x="0"
                y="26"
                textAnchor="middle"
                fontSize="10"
                fontWeight="800"
                fill="#e3c386"
              >
                N
              </text>
            </g>

            <text
              x={pad}
              y={H - 12}
              fontSize="11"
              fontWeight="600"
              fill="#afa290"
            >
              Sample Carpet Area: {T.area} · {info.facing}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
