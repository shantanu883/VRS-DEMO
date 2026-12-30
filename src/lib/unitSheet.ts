import {
  FLOOR_RISE_LAKHS,
  fmtCompact,
  fmtINR,
  PROJECT_NAME,
  type UnitInfo,
} from '@/data/skyline';

/**
 * Opens a clean print / Save-as-PDF brochure sheet for the selected flat.
 */
export function openPrintableUnitSheet(info: UnitInfo): boolean {
  const win = window.open('', '_blank', 'width=880,height=1000');
  if (!win) return false;

  const { T } = info;
  const scale = 54;
  const pad = 40;
  const W = T.w * scale + pad * 2;
  const H = 7.45 * scale + pad * 2;
  const isNorthBalcony = info.sz < 0;
  const mapZ = (zVal: number, hVal: number) =>
    isNorthBalcony ? pad + (7.3 - (zVal + hVal)) * scale : pad + zVal * scale;
  const mapX = (xVal: number, wVal: number) =>
    info.sx < 0 ? pad + (T.w - (xVal + wVal)) * scale : pad + xVal * scale;

  const roomSvg = T.rooms
    .map((rm) => {
      const px = mapX(rm.x, rm.w);
      const py = mapZ(rm.z, rm.d);
      const pw = rm.w * scale;
      const ph = rm.d * scale;
      const sqft = Math.round(rm.w * rm.d * 10.7639);
      const fill = rm.kind === 'bath' || rm.kind === 'kitchen' ? '#f3efe8' : '#ffffff';
      return `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${fill}" stroke="#1c1814" stroke-width="2.5"/>
        <text x="${px + pw / 2}" y="${py + ph / 2 - 7}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1c1814">${rm.name}</text>
        <text x="${px + pw / 2}" y="${py + ph / 2 + 10}" text-anchor="middle" font-size="10.5" fill="#5b5247">${rm.w} × ${rm.d} m (${sqft} sq ft)</text>`;
    })
    .join('');

  const balconyY = mapZ(6, 1.3);
  const roomRows = T.rooms
    .map(
      (rm) => `<tr>
        <td>${rm.name}</td>
        <td>${rm.w} × ${rm.d} m</td>
        <td>${Math.round(rm.w * rm.d * 10.7639)} sq ft</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>VRconstructS — Flat ${info.flatNo} Unit Sheet</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 36px;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    color: #1c1814;
    background: #ffffff;
  }
  .sheet { max-width: 780px; margin: 0 auto; }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    border-bottom: 2px solid #b8914b;
    padding-bottom: 14px;
    margin-bottom: 22px;
  }
  .brand { font-family: Georgia, serif; font-size: 28px; font-weight: 700; letter-spacing: 0.02em; }
  .brand .gold { color: #a77e36; }
  .brand .mid { font-family: sans-serif; font-size: 15px; font-weight: 500; color: #1c1814; margin: 0 1px; }
  .tag { font-family: Georgia, serif; font-style: italic; font-size: 13px; color: #6c6255; margin-top: 2px; }
  .badge {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #7c5c22;
    border: 1px solid #c9a45f;
    background: #f8f2e4;
    padding: 5px 10px;
    border-radius: 99px;
  }
  h1 { font-family: Georgia, serif; font-size: 32px; margin: 0 0 4px; }
  .sub { font-size: 13px; color: #5b5247; margin: 0 0 20px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 22px; }
  .box { border: 1px solid #dfd7ca; background: #faf7f2; border-radius: 8px; padding: 10px 12px; }
  .box .k { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #786d5f; }
  .box .v { font-size: 15px; font-weight: 700; margin-top: 3px; }
  .bp { border: 1px solid #dfd7ca; border-radius: 10px; padding: 14px; text-align: center; background: #fcfaf6; margin-bottom: 22px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 18px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e7e0d4; }
  th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #786d5f; }
  .note { font-size: 11px; color: #6c6255; border-top: 1px solid #e7e0d4; padding-top: 12px; line-height: 1.5; }
  .print-btn {
    position: fixed;
    top: 16px;
    right: 16px;
    background: #1c1814;
    color: #e3c386;
    border: 1px solid #b8914b;
    padding: 9px 14px;
    border-radius: 8px;
    font-weight: 700;
    font-size: 12px;
    cursor: pointer;
  }
  @media print {
    body { padding: 18px; }
    .print-btn { display: none; }
  }
</style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  <div class="sheet">
    <div class="head">
      <div>
        <div class="brand"><span class="gold">VR</span><span class="mid">construct</span><span class="gold">S</span></div>
        <div class="tag">Beyond the blueprint.</div>
      </div>
      <div class="badge">Demo Project · Sample Data</div>
    </div>

    <h1>${PROJECT_NAME} — Flat ${info.flatNo} (${info.id})</h1>
    <p class="sub">${T.name} · Floor ${info.f} · ${info.facing} · Demo Status: ${info.status.toUpperCase()}</p>

    <div class="grid">
      <div class="box"><div class="k">Carpet Area</div><div class="v">${T.area}</div></div>
      <div class="box"><div class="k">Sample Price</div><div class="v">${fmtINR(info.totalRupees)}</div></div>
      <div class="box"><div class="k">Rate / sq ft</div><div class="v">${fmtCompact(info.pricePerSqFt)}</div></div>
      <div class="box"><div class="k">Floor Rise</div><div class="v">${fmtINR((info.f - 1) * FLOOR_RISE_LAKHS * 100000)}</div></div>
    </div>

    <div class="bp">
      <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="max-width:100%;height:auto">
        ${roomSvg}
        <rect x="${pad}" y="${balconyY}" width="${T.w * scale}" height="${1.3 * scale}" fill="#f1ece1" stroke="#a77e36" stroke-width="2" stroke-dasharray="6 4"/>
        <text x="${pad + (T.w * scale) / 2}" y="${balconyY + (1.3 * scale) / 2 + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#7c5c22">Balcony · ${T.w} × 1.3 m</text>
        <g transform="translate(${W - 24},26)">
          <line x1="0" y1="14" x2="0" y2="-10" stroke="#a77e36" stroke-width="2.2"/>
          <polygon points="0,-16 -5,-6 5,-6" fill="#a77e36"/>
          <text x="0" y="26" text-anchor="middle" font-size="10" font-weight="800" fill="#a77e36">N</text>
        </g>
      </svg>
    </div>

    <table>
      <thead><tr><th>Space</th><th>Dimensions (m)</th><th>Approx. Area</th></tr></thead>
      <tbody>
        ${roomRows}
        <tr><td>Balcony</td><td>${T.w} × 1.3 m</td><td>${Math.round(T.w * 1.3 * 10.7639)} sq ft</td></tr>
      </tbody>
    </table>

    <p class="note">
      <b>Aspect Note:</b> ${info.vastu}<br>
      <b>Disclaimer:</b> Prepared using the interactive VRconstructS demo project. All layouts, dimensions, availability statuses, floor-rise charges, and prices shown for Skyline Residences are illustrative sample data only.
    </p>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
