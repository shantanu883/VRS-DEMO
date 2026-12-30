import * as THREE from 'three';

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function createCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  opts: {
    repeat?: [number, number];
    srgb?: boolean;
    clamp?: boolean;
    maxAnisotropy?: number;
  } = {}
): THREE.CanvasTexture {
  const { repeat = [1, 1], srgb = true, clamp = false, maxAnisotropy = 4 } = opts;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!clamp) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = Math.min(8, maxAnisotropy);
  return t;
}

export interface ProceduralTextureSet {
  stuccoMap: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  windowMap: THREE.CanvasTexture;
  windowEmissive: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  tileMap: THREE.CanvasTexture;
  tileBump: THREE.CanvasTexture;
  slateMap: THREE.CanvasTexture;
  louverMap: THREE.CanvasTexture;
  deckMap: THREE.CanvasTexture;
  plazaMap: THREE.CanvasTexture;
  plazaBump: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  roadMap: THREE.CanvasTexture;
  solarMap: THREE.CanvasTexture;
  glowPoolMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  rugLivingMap: THREE.CanvasTexture;
  rugBedMap: THREE.CanvasTexture;
  compassMap: THREE.CanvasTexture;
  signMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function buildProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, maxAnisotropy || 4);

  // Warm travertine / architectural stucco
  const rStucco = makeRng(11);
  const stuccoMap = createCanvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#e6ddd1';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 3800; i++) {
      const v = 208 + Math.floor(rStucco() * 32);
      x.fillStyle = `rgba(${v},${v - 7},${v - 17},0.22)`;
      x.fillRect(rStucco() * w, rStucco() * h, 2 + rStucco() * 4, 2 + rStucco() * 3);
    }
    for (let y = 0; y < h; y += 6) {
      x.fillStyle = `rgba(148,132,114,${0.02 + rStucco() * 0.04})`;
      x.fillRect(0, y, w, 1 + rStucco() * 2);
    }
    x.strokeStyle = 'rgba(116,102,88,0.1)';
    x.lineWidth = 1;
    for (let y = 0; y < h; y += 64) {
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(w, y);
      x.stroke();
    }
  }, { repeat: [2, 1], maxAnisotropy: aniso });

  const stuccoBump = createCanvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#808080';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const v = 96 + Math.floor(rStucco() * 62);
      x.fillStyle = `rgba(${v},${v},${v},0.35)`;
      x.fillRect(rStucco() * w, rStucco() * h, 2 + rStucco() * 3, 2 + rStucco() * 2);
    }
  }, { repeat: [2, 1], srgb: false, maxAnisotropy: aniso });

  // Architectural window glazing + matching warm dusk emissive map
  const windowMap = createCanvasTexture(256, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w * 0.35, h);
    g.addColorStop(0, '#5a788b');
    g.addColorStop(0.42, '#2d4454');
    g.addColorStop(0.55, '#1d2b35');
    g.addColorStop(1, '#363b3f');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);

    const leftC = x.createLinearGradient(0, 0, 52, 0);
    leftC.addColorStop(0, 'rgba(218,205,184,0.34)');
    leftC.addColorStop(0.7, 'rgba(182,168,148,0.1)');
    leftC.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = leftC;
    x.fillRect(0, 0, 52, h);

    const rightC = x.createLinearGradient(w, 0, w - 48, 0);
    rightC.addColorStop(0, 'rgba(218,205,184,0.3)');
    rightC.addColorStop(0.7, 'rgba(182,168,148,0.08)');
    rightC.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = rightC;
    x.fillRect(w - 48, 0, 48, h);

    const sheen = x.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0.18, 'rgba(255,248,235,0)');
    sheen.addColorStop(0.28, 'rgba(255,248,235,0.16)');
    sheen.addColorStop(0.36, 'rgba(255,248,235,0)');
    sheen.addColorStop(0.65, 'rgba(255,248,235,0.07)');
    sheen.addColorStop(0.74, 'rgba(255,248,235,0)');
    x.fillStyle = sheen;
    x.fillRect(0, 0, w, h);

    x.fillStyle = 'rgba(255,220,165,0.08)';
    x.fillRect(0, 0, w, 26);

    x.strokeStyle = '#1f1b17';
    x.lineWidth = 8;
    x.strokeRect(4, 4, w - 8, h - 8);
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(w / 2, 0);
    x.lineTo(w / 2, h);
    x.stroke();
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(0, h * 0.24);
    x.lineTo(w, h * 0.24);
    x.stroke();
  }, { clamp: true, maxAnisotropy: aniso });

  const windowEmissive = createCanvasTexture(256, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffd494');
    g.addColorStop(0.45, '#f1b266');
    g.addColorStop(1, '#684524');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.45)';
    x.fillRect(0, 0, 26, h);
    x.fillRect(w - 24, 0, 24, h);
    x.strokeStyle = '#000000';
    x.lineWidth = 10;
    x.strokeRect(5, 5, w - 10, h - 10);
    x.lineWidth = 7;
    x.beginPath();
    x.moveTo(w / 2, 0);
    x.lineTo(w / 2, h);
    x.stroke();
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(0, h * 0.24);
    x.lineTo(w, h * 0.24);
    x.stroke();
  }, { clamp: true, maxAnisotropy: aniso });

  // Warm oak planks
  const rWood = makeRng(42);
  const woodMap = createCanvasTexture(512, 512, (x, w, h) => {
    const rows = 12;
    const rh = h / rows;
    for (let i = 0; i < rows; i++) {
      x.fillStyle = `hsl(30, ${34 + rWood() * 11}%, ${52 + rWood() * 12}%)`;
      x.fillRect(0, i * rh, w, rh - 1);
      for (let g = 0; g < 18; g++) {
        x.fillStyle = rWood() > 0.5 ? 'rgba(72,44,24,0.14)' : 'rgba(255,232,196,0.11)';
        x.fillRect(0, i * rh + rWood() * (rh - 2), w, 1 + rWood() * 1.5);
      }
      x.fillStyle = 'rgba(56,36,20,0.5)';
      x.fillRect(0, (i + 1) * rh - 1, w, 1.5);
      for (let j = 0; j < 2; j++) {
        x.fillRect(Math.floor(((j + 0.25 + rWood() * 0.5) / 2) * w), i * rh, 1.5, rh);
      }
    }
  }, { repeat: [1.5, 1.5], maxAnisotropy: aniso });

  const woodBump = createCanvasTexture(512, 512, (x, w, h) => {
    x.fillStyle = '#909090';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#303030';
    for (let i = 0; i < 12; i++) x.fillRect(0, (i + 1) * (h / 12) - 1, w, 2);
  }, { repeat: [1.5, 1.5], srgb: false, maxAnisotropy: aniso });

  // Calacatta marble tile
  const rTile = makeRng(77);
  const tileMap = createCanvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#dfd9cf';
    x.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    for (let iy = 0; iy < n; iy++) {
      for (let ix = 0; ix < n; ix++) {
        const sh = 216 + Math.floor(rTile() * 16);
        x.fillStyle = `rgb(${sh + 4},${sh + 1},${sh - 3})`;
        x.fillRect(ix * s + 1, iy * s + 1, s - 2, s - 2);
        x.strokeStyle = 'rgba(155,146,132,0.28)';
        x.lineWidth = 1.4;
        x.beginPath();
        x.moveTo(ix * s + rTile() * s, iy * s);
        x.quadraticCurveTo(ix * s + s * 0.5, iy * s + s * 0.5, ix * s + rTile() * s, (iy + 1) * s);
        x.stroke();
      }
    }
    x.strokeStyle = '#afa697';
    x.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      x.beginPath();
      x.moveTo(i * s, 0);
      x.lineTo(i * s, h);
      x.stroke();
      x.beginPath();
      x.moveTo(0, i * s);
      x.lineTo(w, i * s);
      x.stroke();
    }
  }, { repeat: [1.5, 1.5], maxAnisotropy: aniso });

  const tileBump = createCanvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#b4b4b4';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#383838';
    x.lineWidth = 3;
    const n = 4;
    const s = w / n;
    for (let i = 0; i <= n; i++) {
      x.beginPath();
      x.moveTo(i * s, 0);
      x.lineTo(i * s, h);
      x.stroke();
      x.beginPath();
      x.moveTo(0, i * s);
      x.lineTo(w, i * s);
      x.stroke();
    }
  }, { repeat: [1.5, 1.5], srgb: false, maxAnisotropy: aniso });

  // Slate tile
  const rSlate = makeRng(88);
  const slateMap = createCanvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#484d52';
    x.fillRect(0, 0, w, h);
    const n = 4;
    const s = w / n;
    for (let iy = 0; iy < n; iy++) {
      for (let ix = 0; ix < n; ix++) {
        const sh = 64 + Math.floor(rSlate() * 20);
        x.fillStyle = `rgb(${sh + 3},${sh + 4},${sh + 6})`;
        x.fillRect(ix * s + 1, iy * s + 1, s - 2, s - 2);
      }
    }
    x.strokeStyle = '#2d3135';
    x.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      x.beginPath();
      x.moveTo(i * s, 0);
      x.lineTo(i * s, h);
      x.stroke();
      x.beginPath();
      x.moveTo(0, i * s);
      x.lineTo(w, i * s);
      x.stroke();
    }
  }, { repeat: [1.5, 1.5], maxAnisotropy: aniso });

  // Facade slatted louvers
  const louverMap = createCanvasTexture(128, 256, (x, w, h) => {
    x.fillStyle = '#8b5134';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      x.fillStyle = i % 2 ? '#9e5d3c' : '#734128';
      x.fillRect(0, i * (h / 16), w, h / 16 - 2);
      x.fillStyle = 'rgba(30,16,8,0.4)';
      x.fillRect(0, (i + 1) * (h / 16) - 2, w, 2);
    }
  }, { maxAnisotropy: aniso });

  // Balcony timber deck
  const rDeck = makeRng(212);
  const deckMap = createCanvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#8e6c4d';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      const sh = Math.floor(rDeck() * 14);
      x.fillStyle = `rgb(${136 + sh},${102 + sh},${72 + sh})`;
      x.fillRect(0, i * 16, w, 14);
      x.fillStyle = '#513a26';
      x.fillRect(0, i * 16 + 14, w, 2);
    }
  }, { repeat: [3, 1], maxAnisotropy: aniso });

  // Stone plaza pavers
  const rPlaza = makeRng(99);
  const plazaMap = createCanvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#9c9282';
    x.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 8;
    const cw = w / cols;
    const rh = h / rows;
    for (let iy = 0; iy < rows; iy++) {
      const off = (iy % 2) * (cw / 2);
      for (let ix = -1; ix <= cols; ix++) {
        const sh = 148 + Math.floor(rPlaza() * 28);
        x.fillStyle = `rgb(${sh + 8},${sh + 2},${sh - 8})`;
        x.fillRect(ix * cw + off + 1.5, iy * rh + 1.5, cw - 3, rh - 3);
      }
    }
  }, { repeat: [6, 5], maxAnisotropy: aniso });

  const plazaBump = createCanvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#a0a0a0';
    x.fillRect(0, 0, w, h);
    const cols = 4;
    const rows = 8;
    const cw = w / cols;
    const rh = h / rows;
    x.strokeStyle = '#303030';
    x.lineWidth = 3;
    for (let iy = 0; iy <= rows; iy++) {
      x.beginPath();
      x.moveTo(0, iy * rh);
      x.lineTo(w, iy * rh);
      x.stroke();
    }
    for (let iy = 0; iy < rows; iy++) {
      const off = (iy % 2) * (cw / 2);
      for (let ix = 0; ix <= cols; ix++) {
        x.beginPath();
        x.moveTo(ix * cw + off, iy * rh);
        x.lineTo(ix * cw + off, (iy + 1) * rh);
        x.stroke();
      }
    }
  }, { repeat: [6, 5], srgb: false, maxAnisotropy: aniso });

  // Lawn grass
  const rGrass = makeRng(303);
  const grassMap = createCanvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#50643d';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      x.fillStyle = `rgba(${68 + Math.floor(rGrass() * 34)},${92 + Math.floor(rGrass() * 38)},${46 + Math.floor(rGrass() * 20)},0.38)`;
      x.fillRect(rGrass() * w, rGrass() * h, 2 + rGrass() * 3, 2 + rGrass() * 4);
    }
  }, { repeat: [10, 10], maxAnisotropy: aniso });

  // Road asphalt
  const rRoad = makeRng(505);
  const roadMap = createCanvasTexture(512, 128, (x, w, h) => {
    x.fillStyle = '#302e2c';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      const v = 38 + Math.floor(rRoad() * 34);
      x.fillStyle = `rgba(${v + 2},${v},${v - 1},0.35)`;
      x.fillRect(rRoad() * w, rRoad() * h, 2, 2);
    }
    x.fillStyle = 'rgba(220,204,174,0.48)';
    x.fillRect(0, 5, w, 3);
    x.fillRect(0, h - 8, w, 3);
  }, { repeat: [4, 1], maxAnisotropy: aniso });

  // Solar panels
  const solarMap = createCanvasTexture(256, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#16293d');
    g.addColorStop(0.5, '#213f5e');
    g.addColorStop(1, '#112132');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(184,208,228,0.42)';
    x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      x.beginPath();
      x.moveTo((i * w) / 4, 0);
      x.lineTo((i * w) / 4, h);
      x.stroke();
    }
    for (let j = 0; j <= 8; j++) {
      x.beginPath();
      x.moveTo(0, (j * h) / 8);
      x.lineTo(w, (j * h) / 8);
      x.stroke();
    }
  }, { maxAnisotropy: aniso });

  const glowPoolMap = createCanvasTexture(128, 128, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,212,135,0.68)');
    g.addColorStop(0.42, 'rgba(255,188,100,0.22)');
    g.addColorStop(1, 'rgba(255,180,85,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  }, { clamp: true, maxAnisotropy: aniso });

  const contactShadowMap = createCanvasTexture(256, 256, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 24, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(12,10,8,0.52)');
    g.addColorStop(0.62, 'rgba(12,10,8,0.22)');
    g.addColorStop(1, 'rgba(12,10,8,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  }, { clamp: true, maxAnisotropy: aniso });

  const makeRug = (base: string, stripe: string) =>
    createCanvasTexture(256, 256, (x, w, h) => {
      x.fillStyle = base;
      x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(0,0,0,0.05)';
      for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1, h);
      x.fillStyle = 'rgba(255,255,255,0.06)';
      for (let j = 0; j < h; j += 4) x.fillRect(0, j, w, 1);
      x.strokeStyle = stripe;
      x.lineWidth = 8;
      x.strokeRect(18, 18, w - 36, h - 36);
      x.lineWidth = 3;
      x.strokeRect(32, 32, w - 64, h - 64);
    }, { maxAnisotropy: aniso });

  const rugLivingMap = makeRug('#c2b29b', 'rgba(92,70,54,0.3)');
  const rugBedMap = makeRug('#cfc3b2', 'rgba(122,104,80,0.32)');

  const compassMap = createCanvasTexture(512, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.strokeStyle = 'rgba(212,175,106,0.48)';
    x.lineWidth = 3;
    x.beginPath();
    x.arc(256, 256, 232, 0, Math.PI * 2);
    x.stroke();
    x.strokeStyle = 'rgba(244,238,228,0.22)';
    x.lineWidth = 1.5;
    x.beginPath();
    x.arc(256, 256, 214, 0, Math.PI * 2);
    x.stroke();
    x.font = '700 30px Manrope, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#e3c386';
    x.fillText('N', 256, 36);
    x.fillStyle = 'rgba(244,238,228,0.7)';
    x.fillText('S', 256, 476);
    x.fillText('E', 476, 256);
    x.fillText('W', 36, 256);
  }, { clamp: true, maxAnisotropy: aniso });

  const signMap = createCanvasTexture(512, 192, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#231e1a');
    g.addColorStop(1, '#14110e');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(212,175,106,0.72)';
    x.lineWidth = 4;
    x.strokeRect(12, 12, w - 24, h - 24);
    x.fillStyle = '#e3c386';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = '600 44px Georgia, serif';
    x.fillText('SKYLINE', w / 2, 74);
    x.fillStyle = '#f4eee4';
    x.font = '500 22px sans-serif';
    x.fillText('RESIDENCES', w / 2, 124);
    x.fillStyle = 'rgba(212,175,106,0.85)';
    x.font = '600 13px sans-serif';
    x.fillText('VRconstructS · DEMO PROJECT', w / 2, 156);
  }, { clamp: true, maxAnisotropy: aniso });

  const all = [
    stuccoMap,
    stuccoBump,
    windowMap,
    windowEmissive,
    woodMap,
    woodBump,
    tileMap,
    tileBump,
    slateMap,
    louverMap,
    deckMap,
    plazaMap,
    plazaBump,
    grassMap,
    roadMap,
    solarMap,
    glowPoolMap,
    contactShadowMap,
    rugLivingMap,
    rugBedMap,
    compassMap,
    signMap,
  ];

  return {
    stuccoMap,
    stuccoBump,
    windowMap,
    windowEmissive,
    woodMap,
    woodBump,
    tileMap,
    tileBump,
    slateMap,
    louverMap,
    deckMap,
    plazaMap,
    plazaBump,
    grassMap,
    roadMap,
    solarMap,
    glowPoolMap,
    contactShadowMap,
    rugLivingMap,
    rugBedMap,
    compassMap,
    signMap,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
