export type UnitId = 'A' | 'B' | 'C' | 'D';
export type UnitTypeCode = 2 | 3;
export type UnitStatus = 'available' | 'reserved' | 'sold';
export type RoomKind = 'living' | 'bed' | 'kitchen' | 'bath';

export interface RoomSpec {
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  kind: RoomKind;
}

export interface UnitTypeSpec {
  name: string;
  w: number;
  areaNum: number;
  area: string;
  basePriceLakhs: number;
  rooms: RoomSpec[];
}

export interface UnitMeta {
  id: UnitId;
  typeCode: UnitTypeCode;
  sx: 1 | -1;
  sz: 1 | -1;
  facing: string;
  vastu: string;
}

export interface UnitInfo {
  f: number;
  id: UnitId;
  flatNo: string;
  typeCode: UnitTypeCode;
  T: UnitTypeSpec;
  sx: 1 | -1;
  sz: 1 | -1;
  facing: string;
  vastu: string;
  totalLakhs: number;
  totalRupees: number;
  pricePerSqFt: number;
  status: UnitStatus;
}

export const PROJECT_NAME = 'Skyline Residences';
export const TOTAL_FLOORS = 7;
export const FLOOR_HEIGHT = 3;
export const FLOOR_RISE_LAKHS = 1.5;

export const TYPES: Record<UnitTypeCode, UnitTypeSpec> = {
  3: {
    name: '3 BHK',
    w: 9.6,
    areaNum: 1240,
    area: '1,240 sq ft',
    basePriceLakhs: 135,
    rooms: [
      { name: 'Living & Dining', x: 0, z: 2.6, w: 4.6, d: 3.4, kind: 'living' },
      { name: 'Master Bedroom', x: 4.6, z: 2.6, w: 5, d: 3.4, kind: 'bed' },
      { name: 'Kitchen', x: 0, z: 0, w: 2.6, d: 2.6, kind: 'kitchen' },
      { name: 'Bathroom', x: 2.6, z: 0, w: 2, d: 2.6, kind: 'bath' },
      { name: 'Bedroom 2', x: 4.6, z: 0, w: 2.5, d: 2.6, kind: 'bed' },
      { name: 'Bedroom 3', x: 7.1, z: 0, w: 2.5, d: 2.6, kind: 'bed' },
    ],
  },
  2: {
    name: '2 BHK',
    w: 8,
    areaNum: 980,
    area: '980 sq ft',
    basePriceLakhs: 98,
    rooms: [
      { name: 'Living & Dining', x: 0, z: 2.6, w: 4.6, d: 3.4, kind: 'living' },
      { name: 'Master Bedroom', x: 4.6, z: 2.6, w: 3.4, d: 3.4, kind: 'bed' },
      { name: 'Kitchen', x: 0, z: 0, w: 2.6, d: 2.6, kind: 'kitchen' },
      { name: 'Bathroom', x: 2.6, z: 0, w: 2, d: 2.6, kind: 'bath' },
      { name: 'Bedroom 2', x: 4.6, z: 0, w: 3.4, d: 2.6, kind: 'bed' },
    ],
  },
};

export const UNITS: UnitMeta[] = [
  {
    id: 'A',
    typeCode: 3,
    sx: -1,
    sz: 1,
    facing: 'South balcony (West wing)',
    vastu: 'South-facing balcony invites warm afternoon daylight into the living area.',
  },
  {
    id: 'B',
    typeCode: 2,
    sx: 1,
    sz: 1,
    facing: 'South balcony (East wing)',
    vastu: 'Morning light corner with balanced cross-ventilation and park aspect.',
  },
  {
    id: 'C',
    typeCode: 3,
    sx: -1,
    sz: -1,
    facing: 'North balcony (West wing)',
    vastu: 'Cooler north-facing balcony overlooking the rear garden lawn.',
  },
  {
    id: 'D',
    typeCode: 2,
    sx: 1,
    sz: -1,
    facing: 'North balcony (East wing)',
    vastu: 'Quiet rear aspect with soft indirect light throughout the day.',
  },
];

// Illustrative demo availability for Skyline Residences (28 sample units)
export const STATUS_MAP: Record<string, UnitStatus> = {
  '1A': 'sold',
  '1B': 'available',
  '1C': 'reserved',
  '1D': 'available',
  '2A': 'available',
  '2B': 'available',
  '2C': 'sold',
  '2D': 'reserved',
  '3A': 'reserved',
  '3B': 'sold',
  '3C': 'available',
  '3D': 'available',
  '4A': 'available',
  '4B': 'reserved',
  '4C': 'available',
  '4D': 'sold',
  '5A': 'sold',
  '5B': 'available',
  '5C': 'reserved',
  '5D': 'available',
  '6A': 'available',
  '6B': 'sold',
  '6C': 'available',
  '6D': 'reserved',
  '7A': 'reserved',
  '7B': 'available',
  '7C': 'sold',
  '7D': 'available',
};

export const STATUS_COLORS: Record<UnitStatus, number> = {
  available: 0x68c08a,
  reserved: 0xe2ad58,
  sold: 0x8d969d,
};

export function getUnitInfo(f: number, id: UnitId): UnitInfo {
  const meta = UNITS.find((u) => u.id === id) ?? UNITS[0];
  const T = TYPES[meta.typeCode];
  const totalLakhs = T.basePriceLakhs + (f - 1) * FLOOR_RISE_LAKHS;
  const totalRupees = totalLakhs * 100000;
  const pricePerSqFt = Math.round(totalRupees / T.areaNum);
  const flatNo = `${f}0${['A', 'B', 'C', 'D'].indexOf(id) + 1}`;
  const status: UnitStatus = STATUS_MAP[`${f}${id}`] ?? 'available';
  return {
    f,
    id,
    flatNo,
    typeCode: meta.typeCode,
    T,
    sx: meta.sx,
    sz: meta.sz,
    facing: meta.facing,
    vastu: meta.vastu,
    totalLakhs,
    totalRupees,
    pricePerSqFt,
    status,
  };
}

export function fmtINR(rupees: number): string {
  const cr = rupees / 10000000;
  if (cr >= 1) return `₹${cr.toFixed(2)} crore`;
  return `₹${(rupees / 100000).toFixed(2)} lakh`;
}

export function fmtCompact(rupees: number): string {
  return '₹' + Math.round(rupees).toLocaleString('en-IN');
}

export function formatHour(h: number): string {
  const hr = Math.floor(h);
  const mn = Math.round((h - hr) * 60);
  const ampm = hr >= 12 ? 'PM' : 'AM';
  const h12 = hr % 12 || 12;
  return `${h12}:${String(mn).padStart(2, '0')} ${ampm}`;
}

export function parseUnitKey(key: string): [number, UnitId] {
  const [f, id] = key.split('-');
  return [parseInt(f, 10), id as UnitId];
}
