'use client';

import { X } from 'lucide-react';
import { fmtCompact, fmtINR, getUnitInfo, parseUnitKey } from '@/data/skyline';
import { useExplorerStore } from '@/store/useExplorerStore';

export function CompareModal() {
  const open = useExplorerStore((s) => s.compareOpen);
  const compareList = useExplorerStore((s) => s.compareList);
  const setOpen = useExplorerStore((s) => s.setCompareOpen);

  if (!open || compareList.length < 2) return null;

  const [a, b] = compareList.map((k) => getUnitInfo(...parseUnitKey(k)));
  const rows: [string, string, string][] = [
    ['Configuration', a.T.name, b.T.name],
    ['Floor', `Floor ${a.f}`, `Floor ${b.f}`],
    ['Carpet Area', a.T.area, b.T.area],
    ['Sample Price', fmtINR(a.totalRupees), fmtINR(b.totalRupees)],
    ['Price / sq ft', fmtCompact(a.pricePerSqFt), fmtCompact(b.pricePerSqFt)],
    ['Aspect', a.facing, b.facing],
    ['Balcony Size', `${a.T.w} × 1.3 m`, `${b.T.w} × 1.3 m`],
    ['Demo Status', a.status.toUpperCase(), b.status.toUpperCase()],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080705]/75 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-[680px] max-h-[90dvh] overflow-auto rounded-2xl border border-[#d4af6a]/35 bg-[#1b1713] p-5 sm:p-6 shadow-[0_28px_72px_rgba(0,0,0,0.62)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#d4af6a]/15 pb-3">
          <div>
            <h3 className="font-serif text-[26px] font-semibold leading-tight text-[#fbf7f0]">
              Side-by-Side Comparison
            </h3>
            <p className="mt-1 text-xs text-[#847766]">
              Skyline Residences · Demo project sample specifications
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d4af6a]/20 px-3 py-1.5 text-xs font-semibold text-[#f4eee4] hover:border-[#d4af6a]/50 hover:bg-[#d4af6a]/10"
          >
            <X className="h-3.5 w-3.5" />
            Close
          </button>
        </div>

        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-[#d4af6a]/20 text-left">
              <th className="w-[32%] py-2.5 pr-3" />
              <th className="py-2.5 pr-3 font-serif text-[18px] text-[#e3c386]">
                Flat {a.flatNo} ({a.id})
              </th>
              <th className="py-2.5 font-serif text-[18px] text-[#e3c386]">
                Flat {b.flatNo} ({b.id})
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, v1, v2]) => (
              <tr key={label} className="border-b border-[#d4af6a]/12">
                <th className="py-2.5 pr-3 text-left font-semibold text-[#afa290]">
                  {label}
                </th>
                <td className="py-2.5 pr-3 text-[#f4eee4]">{v1}</td>
                <td className="py-2.5 text-[#f4eee4]">{v2}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
