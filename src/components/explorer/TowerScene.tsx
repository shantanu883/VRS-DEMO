'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  FLOOR_HEIGHT,
  getUnitInfo,
  STATUS_COLORS,
  STATUS_MAP,
  TOTAL_FLOORS,
  TYPES,
  UNITS,
  type UnitId,
} from '@/data/skyline';
import { buildProceduralTextures, createCanvasTexture } from '@/lib/textures';
import { TOUR_STOPS } from '@/data/tour';
import {
  useExplorerStore,
  type FlooringOption,
  type SofaOption,
} from '@/store/useExplorerStore';

interface FloorBundle {
  n: number;
  baseY: number;
  targetY: number;
  group: THREE.Group;
  shell: THREE.Group;
  inner: THREE.Group;
  flats: { id: UnitId; group: THREE.Group }[];
}

interface ActiveCamAnim {
  posFrom: THREE.Vector3;
  targetFrom: THREE.Vector3;
  posTo: THREE.Vector3;
  targetTo: THREE.Vector3;
  t: number;
  duration: number;
}

const HERO_POS = new THREE.Vector3(31, 27, 46);
const HERO_TARGET = new THREE.Vector3(-0.8, 9.5, 0);

const SOFA_PALETTES: Record<
  SofaOption,
  { base: number; dark: number; cush: number; throw: number }
> = {
  sage: { base: 0x4d6b5e, dark: 0x3d564b, cush: 0x5c7f70, throw: 0xc99658 },
  terracotta: { base: 0xa65c42, dark: 0x864631, cush: 0xba6c50, throw: 0xd9be93 },
  espresso: { base: 0x564538, dark: 0x3f3228, cush: 0x6c5747, throw: 0xd4af6a },
};

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function lerpColor(a: number | THREE.Color, b: number | THREE.Color, t: number) {
  return new THREE.Color(a).lerp(
    new THREE.Color(b),
    Math.max(0, Math.min(1, t))
  );
}

function createBeveledGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  const s = Math.min(w, h, d);
  const big = Math.max(w, h, d);
  if (s < 0.09 || big > 2.5) return new THREE.BoxGeometry(w, h, d);
  const r = Math.min(0.055, s / 3.2);
  const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2];
  for (let i = 0; i < P.count; i++) {
    const q = [P.getX(i), P.getY(i), P.getZ(i)];
    const c = q.map((v, j) => Math.sign(v) * (half[j] - r));
    const n = new THREE.Vector3(
      ...q.map((v, j) => (Math.abs(v) > half[j] - 1e-4 ? Math.sign(v) : 0))
    ).normalize();
    P.setXYZ(i, c[0] + n.x * r, c[1] + n.y * r, c[2] + n.z * r);
    N.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

export function TowerScene() {
  const { scene, camera, gl } = useThree();
  const ctlRef = useRef<OrbitControlsImpl | null>(null);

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
  const tourIndex = useExplorerStore((s) => s.tourIndex);
  const tourPaused = useExplorerStore((s) => s.tourPaused);
  const quality = useExplorerStore((s) => s.quality);
  const walkMode = useExplorerStore((s) => s.walkMode);
  const camCommand = useExplorerStore((s) => s.camCommand);
  const walkJump = useExplorerStore((s) => s.walkJump);
  const snapshotRequestId = useExplorerStore((s) => s.snapshotRequestId);
  const focusAmenity = useExplorerStore((s) => s.focusAmenity);
  const selectFloor = useExplorerStore((s) => s.selectFloor);
  const hoverSelectFloor = useExplorerStore((s) => s.hoverSelectFloor);
  const selectFlat = useExplorerStore((s) => s.selectFlat);
  const stopTour = useExplorerStore((s) => s.stopTour);
  const focusOnAmenity = useExplorerStore((s) => s.focusOnAmenity);
  const showToast = useExplorerStore((s) => s.showToast);

  const [hoveredFloor, setHoveredFloor] = useState(0);

  const camAnimRef = useRef<ActiveCamAnim | null>(null);
  const pointerDownRef = useRef<[number, number] | null>(null);
  const walkYawRef = useRef(0);
  const walkPitchRef = useRef(-0.05);
  const keysRef = useRef<Record<string, boolean>>({});
  const lastLookRef = useRef<[number, number] | null>(null);
  const envRTRef = useRef<THREE.WebGLRenderTarget | null>(null);
  const lastSkyTexRef = useRef<THREE.CanvasTexture | null>(null);
  const lastCamCmdId = useRef(0);
  const lastWalkJumpId = useRef(0);
  const lastSnapshotId = useRef(0);
  const lastAmenityId = useRef(0);
  const tourElapsedRef = useRef(0);
  const tourStageRef = useRef(0);
  const pmremTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHoverCheckRef = useRef(0);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shadowRefreshFramesRef = useRef(2);

  // Build procedural textures, materials, tower, lobby, roof, landscaping, lights
  const sceneBundle = useMemo(() => {
    const tex = buildProceduralTextures(Math.min(4, gl.capabilities.getMaxAnisotropy()));
    const matsCache = new Map<number, THREE.Material>();
    const boxGeoCache = new Map<string, THREE.BufferGeometry>();
    const cylGeoCache = new Map<string, THREE.CylinderGeometry>();
    const icoGeoCache = new Map<string, THREE.IcosahedronGeometry>();
    const plazaLights: THREE.PointLight[] = [];

    const getBoxGeo = (w: number, h: number, d: number) => {
      const k = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
      let g = boxGeoCache.get(k);
      if (!g) {
        g = createBeveledGeo(w, h, d);
        boxGeoCache.set(k, g);
      }
      return g;
    };
    const getCylGeo = (r2: number, r: number, h: number, seg = 12) => {
      const k = `${r2.toFixed(3)}_${r.toFixed(3)}_${h.toFixed(3)}_${seg}`;
      let g = cylGeoCache.get(k);
      if (!g) {
        g = new THREE.CylinderGeometry(r2, r, h, seg);
        cylGeoCache.set(k, g);
      }
      return g;
    };
    const getIcoGeo = (s: number) => {
      const k = s.toFixed(3);
      let g = icoGeoCache.get(k);
      if (!g) {
        g = new THREE.IcosahedronGeometry(s, 1);
        icoGeoCache.set(k, g);
      }
      return g;
    };

    // Varied dusk window materials (fast MeshStandardMaterial for snappy shader compile & 60 FPS)
    const makeWindowVariant = (tintHex: number, mult: number) => {
      const m = new THREE.MeshStandardMaterial({
        map: tex.windowMap,
        emissiveMap: tex.windowEmissive,
        emissive: tintHex,
        emissiveIntensity: 0,
        metalness: 0.42,
        roughness: 0.14,
        envMapIntensity: 1.35,
      });
      m.userData.glowMult = mult;
      return m;
    };
    const emissiveWindowMat = makeWindowVariant(0xffc677, 1.0);
    const windowVariants = [
      emissiveWindowMat,
      makeWindowVariant(0xffb45f, 0.55),
      makeWindowVariant(0xffe0ad, 0.22),
      makeWindowVariant(0x9ec0df, 0.04),
    ];

    const glassRailMat = new THREE.MeshStandardMaterial({
      color: 0xaad0dc,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.22,
      envMapIntensity: 1.35,
      depthWrite: false,
    });

    const emissiveLobbyMat = new THREE.MeshStandardMaterial({
      color: 0xffe4b8,
      roughness: 0.18,
      metalness: 0.15,
      emissive: 0xffbe68,
      emissiveIntensity: 0.25,
      envMapIntensity: 1.1,
    });

    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff0d0,
      emissive: 0xffcc7c,
      emissiveIntensity: 0.12,
      roughness: 0.2,
    });

    const roofAccentMat = new THREE.MeshStandardMaterial({
      color: 0xf4deb0,
      emissive: 0xd4a455,
      emissiveIntensity: 0.12,
      roughness: 0.28,
    });

    const solarMat = new THREE.MeshPhysicalMaterial({
      map: tex.solarMap,
      metalness: 0.7,
      roughness: 0.18,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.35,
    });

    const louverMat = new THREE.MeshStandardMaterial({
      map: tex.louverMap,
      roughness: 0.72,
      metalness: 0.04,
    });

    const deckMat = new THREE.MeshStandardMaterial({
      map: tex.deckMap,
      roughness: 0.78,
      metalness: 0.02,
    });

    const rugLivingMat = new THREE.MeshStandardMaterial({
      map: tex.rugLivingMap,
      roughness: 0.96,
    });
    const rugBedMat = new THREE.MeshStandardMaterial({
      map: tex.rugBedMap,
      roughness: 0.96,
    });
    const grassMat = new THREE.MeshStandardMaterial({
      map: tex.grassMap,
      roughness: 0.98,
    });
    const plazaMat = new THREE.MeshStandardMaterial({
      map: tex.plazaMap,
      bumpMap: tex.plazaBump,
      bumpScale: 0.028,
      roughness: 0.84,
      envMapIntensity: 0.7,
    });
    const roadMat = new THREE.MeshStandardMaterial({
      map: tex.roadMap,
      roughness: 0.9,
      metalness: 0.03,
    });
    const poolGlowMat = new THREE.MeshBasicMaterial({
      map: tex.glowPoolMap,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xba9659,
      metalness: 0.82,
      roughness: 0.28,
      envMapIntensity: 1.3,
    });

    const customFloorMat = new THREE.MeshStandardMaterial({
      map: tex.woodMap,
      bumpMap: tex.woodBump,
      bumpScale: 0.015,
      color: 0xffffff,
      roughness: 0.54,
    });
    const customSofaBaseMat = new THREE.MeshStandardMaterial({
      color: 0x4d6b5e,
      roughness: 0.9,
    });
    const customSofaDarkMat = new THREE.MeshStandardMaterial({
      color: 0x3d564b,
      roughness: 0.9,
    });
    const customSofaCushionMat = new THREE.MeshStandardMaterial({
      color: 0x5c7f70,
      roughness: 0.9,
    });
    const customThrowMat = new THREE.MeshStandardMaterial({
      color: 0xc99658,
      roughness: 0.9,
    });

    // Non-destructive glowing floor hover outline (keeps windows & textures visible)
    const hoverGroup = new THREE.Group();
    hoverGroup.visible = false;
    const hoverGeo = new THREE.BoxGeometry(18.6, 3.04, 15.1);
    const hoverWash = new THREE.Mesh(
      hoverGeo,
      new THREE.MeshBasicMaterial({
        color: 0xd4af6a,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
      })
    );
    const hoverEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(hoverGeo),
      new THREE.LineBasicMaterial({
        color: 0xe3c386,
        transparent: true,
        opacity: 0.9,
      })
    );
    hoverWash.raycast = () => null;
    hoverEdges.raycast = () => null;
    hoverGroup.add(hoverWash, hoverEdges);
    hoverGroup.position.set(-0.8, 1.5, 0);

    // Toggleable 3D Sun-Path Arc + live Sun Orb
    const sunArcGroup = new THREE.Group();
    sunArcGroup.visible = false;
    const arcPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const hr = 6 + (i / 48) * 14;
      const t = (hr - 6) / 14;
      const elev = Math.sin(
        Math.max(0, Math.min(1, (hr - 5.8) / 13.4)) * Math.PI
      );
      const az = THREE.MathUtils.lerp(0.28, Math.PI - 0.28, t);
      arcPoints.push(
        new THREE.Vector3(
          Math.cos(az) * 34 - 0.8,
          Math.max(2, elev * 36),
          Math.sin(az) * 20
        )
      );
    }
    const arcLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(arcPoints),
      new THREE.LineDashedMaterial({
        color: 0xe3c386,
        dashSize: 1.2,
        gapSize: 0.8,
        transparent: true,
        opacity: 0.72,
      })
    );
    arcLine.computeLineDistances();
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xffdf99 })
    );
    sunArcGroup.add(arcLine, sunOrb);

    const getMat = (c: number): THREE.Material => {
      const cached = matsCache.get(c);
      if (cached) return cached;
      if (c === 0x35586a) {
        matsCache.set(c, emissiveWindowMat);
        return emissiveWindowMat;
      }
      if (c === 0x8fc3d0) {
        matsCache.set(c, glassRailMat);
        return glassRailMat;
      }
      if (c === 0xa4593f) {
        matsCache.set(c, louverMat);
        return louverMat;
      }
      const m = new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.82,
        metalness: 0.02,
      });
      if (c === 0xc5d0d3) {
        m.map = tex.tileMap;
        m.bumpMap = tex.tileBump;
        m.bumpScale = 0.015;
        m.color.setHex(0xffffff);
        m.roughness = 0.3;
        m.metalness = 0.05;
      } else if (c === 0xe9e4dc || c === 0xf8f6f2 || c === 0xf4f2ee) {
        m.map = tex.stuccoMap;
        m.bumpMap = tex.stuccoBump;
        m.bumpScale = 0.016;
        m.color.setHex(c);
        m.roughness = 0.84;
      } else if (c === 0x2b3033 || c === 0x333f45) {
        m.color.setHex(0x2b2520);
        m.metalness = 0.68;
        m.roughness = 0.34;
        m.envMapIntensity = 1.25;
      } else if (c === 0xbcc4c8 || c === 0xd5dadd) {
        m.color.setHex(0xcbc6bd);
        m.metalness = 0.72;
        m.roughness = 0.26;
        m.envMapIntensity = 1.2;
      }
      matsCache.set(c, m);
      return m;
    };

    const addBox = (
      p: THREE.Object3D,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      cOrMat: number | THREE.Material
    ) => {
      const m = new THREE.Mesh(
        getBoxGeo(w, h, d),
        typeof cOrMat === 'number' ? getMat(cOrMat) : cOrMat
      );
      m.position.set(x + w / 2, y + h / 2, z + d / 2);
      const isGlass = cOrMat === 0x8fc3d0 || cOrMat === glassRailMat;
      const isTinyFlat = h < 0.06 || Math.max(w, d) < 0.08;
      m.castShadow = !isGlass && !isTinyFlat;
      m.receiveShadow = !isGlass;
      p.add(m);
      return m;
    };

    const furnish = (
      g: THREE.Group,
      x: number,
      z: number,
      w: number,
      d: number,
      k: string
    ) => {
      const semiGrp = new THREE.Group();
      semiGrp.userData.furn = 'semi';
      const fullGrp = new THREE.Group();
      fullGrp.userData.furn = 'full';
      g.add(semiGrp, fullGrp);

      const bTo = (
        grp: THREE.Group,
        a: number,
        y: number,
        c: number,
        W: number,
        H: number,
        D: number,
        col: number | THREE.Material
      ) => addBox(grp, x + a, y, z + c, W, H, D, col);

      const cylTo = (
        grp: THREE.Group,
        a: number,
        y: number,
        c: number,
        r: number,
        h: number,
        col: number | THREE.Material,
        r2 = r
      ) => {
        const m = new THREE.Mesh(
          getCylGeo(r2, r, h, 12),
          typeof col === 'number' ? getMat(col) : col
        );
        m.position.set(x + a, y + h / 2, z + c);
        m.castShadow = h > 0.25;
        m.receiveShadow = true;
        grp.add(m);
      };

      const plant = (grp: THREE.Group, a: number, c: number) => {
        cylTo(grp, a, 0.15, c, 0.12, 0.3, 0xa8643e, 0.17);
        for (const [i, j, y, s] of [
          [0, 0, 0.68, 0.19],
          [0.11, 0.05, 0.56, 0.14],
          [-0.1, -0.05, 0.59, 0.15],
        ]) {
          const m = new THREE.Mesh(getIcoGeo(s), getMat(0x416c3e));
          m.position.set(x + a + i, y, z + c + j);
          m.castShadow = false;
          grp.add(m);
        }
      };

      const lamp = (grp: THREE.Group, a: number, y: number, c: number) => {
        cylTo(grp, a, y, c, 0.05, 0.03, brassMat);
        cylTo(grp, a, y + 0.02, c, 0.018, 0.23, 0x2b2520);
        cylTo(grp, a, y + 0.22, c, 0.14, 0.18, lampBulbMat, 0.09);
      };

      const legs = (
        grp: THREE.Group,
        a: number,
        c: number,
        W: number,
        D: number,
        h: number
      ) => {
        for (const i of [0, W - 0.06])
          for (const j of [0, D - 0.06])
            bTo(grp, a + i, 0.15, c + j, 0.06, h, 0.06, 0x3a2c22);
      };

      if (k === 'bed') {
        const W = Math.min(1.6, w - 1.2);
        const a = (w - W) / 2;
        bTo(fullGrp, a - 0.32, 0.155, 0.65, W + 0.64, 0.02, 1.85, rugBedMat);
        bTo(fullGrp, a, 0.2, 0.25, W, 0.25, 1.95, 0x7c593f);
        bTo(fullGrp, a + 0.03, 0.45, 0.28, W - 0.06, 0.18, 1.9, 0xf3eee6);
        bTo(fullGrp, a, 0.55, 1, W, 0.12, 1.22, 0x7e8a8d);
        bTo(fullGrp, a, 0.67, 1.72, W, 0.025, 0.34, customThrowMat);
        for (const i of [0.1, W / 2 + 0.05])
          bTo(fullGrp, a + i, 0.63, 0.38, W / 2 - 0.15, 0.12, 0.38, 0xf7f2ea);
        bTo(fullGrp, a - 0.05, 0.15, 0.1, W + 0.1, 0.92, 0.14, 0x4f3b2c);
        bTo(fullGrp, a + W / 2 - 0.38, 0.72, 0.085, 0.76, 0.36, 0.02, brassMat);
        bTo(fullGrp, a + W / 2 - 0.34, 0.76, 0.105, 0.68, 0.28, 0.015, 0xcab08d);
        for (const i of [a - 0.33, a + W + 0.06]) {
          bTo(fullGrp, i, 0.15, 0.2, 0.27, 0.4, 0.35, 0x7c593f);
          lamp(fullGrp, i + 0.135, 0.55, 0.37);
        }
        bTo(semiGrp, 0.1, 0.15, 1.3, 0.4, 1.25, 1.15, 0xd4c7b5);
        for (const j of [1.82, 1.93])
          bTo(semiGrp, 0.5, 0.7, j, 0.03, 0.3, 0.03, brassMat);
      }

      if (k === 'living') {
        bTo(fullGrp, 0.5, 0.155, 0.52, 2.15, 0.02, 2.25, rugLivingMat);
        bTo(fullGrp, 0.2, 0.25, 0.6, 0.85, 0.22, 2, customSofaBaseMat);
        bTo(fullGrp, 0.12, 0.25, 0.6, 0.25, 0.65, 2, customSofaDarkMat);
        for (const j of [0.6, 2.42])
          bTo(fullGrp, 0.2, 0.25, j, 0.85, 0.45, 0.18, customSofaDarkMat);
        for (const j of [0.82, 1.62]) {
          bTo(fullGrp, 0.38, 0.47, j, 0.66, 0.1, 0.76, customSofaCushionMat);
          bTo(fullGrp, 0.38, 0.57, j + 0.15, 0.14, 0.3, 0.4, 0xd4ab6e);
        }
        legs(fullGrp, 1.35, 1.15, 0.65, 0.95, 0.25);
        bTo(fullGrp, 1.32, 0.4, 1.12, 0.71, 0.05, 1.01, 0x7c593f);
        bTo(fullGrp, 1.48, 0.45, 1.38, 0.36, 0.02, 0.44, 0xe8dfd3);
        cylTo(fullGrp, 1.66, 0.47, 1.6, 0.09, 0.1, 0xf3eee6);
        bTo(semiGrp, 0.9, 0.15, 0.1, 1.8, 0.35, 0.35, 0x4f3b2c);
        bTo(fullGrp, 1.08, 0.54, 0.14, 1.44, 0.72, 0.045, 0x171411);
        bTo(fullGrp, 0.085, 0.58, 1.15, 0.02, 0.44, 0.9, brassMat);
        bTo(fullGrp, 0.105, 0.62, 1.19, 0.015, 0.36, 0.82, customThrowMat);
        plant(fullGrp, 0.3, 0.35);
        plant(fullGrp, 4.28, 3.08);
        lamp(fullGrp, 0.35, 0.15, 2.95);
        legs(fullGrp, 3.05, 1, 1, 1.5, 0.55);
        bTo(fullGrp, 3, 0.7, 0.95, 1.1, 0.07, 1.6, 0x99714d);
        cylTo(fullGrp, 3.55, 0.77, 1.75, 0.12, 0.09, 0xc99658, 0.18);
        for (let i = 0; i < 3; i++)
          for (const [a, back] of [
            [2.6, 2.58],
            [4.15, 4.48],
          ]) {
            legs(fullGrp, a, 1.02 + i * 0.52, 0.36, 0.38, 0.3);
            bTo(fullGrp, a, 0.45, 1.02 + i * 0.52, 0.36, 0.07, 0.38, 0x2b2520);
            bTo(
              fullGrp,
              back,
              0.45,
              1.02 + i * 0.52,
              0.05,
              0.5,
              0.38,
              0x2b2520
            );
          }
      }

      if (k === 'kitchen') {
        bTo(semiGrp, 0.1, 0.15, 0.1, w - 0.2, 0.8, 0.6, 0x453d36);
        bTo(semiGrp, 0.1, 0.95, 0.1, w - 0.2, 0.06, 0.64, 0xe9e1d6);
        bTo(semiGrp, 0.1, 0.15, 0.7, 0.6, 0.8, 1.3, 0x453d36);
        bTo(semiGrp, 0.1, 0.95, 0.74, 0.64, 0.06, 1.26, 0xe9e1d6);
        bTo(semiGrp, 1, 1.02, 0.18, 0.65, 0.02, 0.45, 0x171411);
        for (const a of [1.16, 1.48])
          cylTo(semiGrp, a, 1.04, 0.4, 0.1, 0.02, 0x77716a);
        bTo(semiGrp, 0.18, 1.02, 1.1, 0.45, 0.02, 0.6, 0xa8a196);
        cylTo(semiGrp, 0.2, 1.02, 1.4, 0.025, 0.3, brassMat);
        bTo(semiGrp, 1.75, 1.35, 0.1, 0.7, 0.45, 0.32, 0xd4c7b5);
        bTo(fullGrp, w - 0.7, 0.15, 0.9, 0.6, 1.45, 0.6, 0xcbc6bd);
        bTo(fullGrp, w - 0.73, 0.8, 1, 0.03, 0.5, 0.04, 0x2b2520);
      }

      if (k === 'bath') {
        bTo(semiGrp, 0.12, 0.15, 0.12, 0.95, 0.08, 1, 0xe6e2dc);
        bTo(semiGrp, 1.07, 0.15, 0.12, 0.035, 1.48, 1, glassRailMat);
        bTo(semiGrp, 1.06, 1.63, 0.12, 0.055, 0.035, 1.02, brassMat);
        bTo(semiGrp, 1.06, 0.15, 1.11, 0.055, 1.5, 0.035, brassMat);
        cylTo(semiGrp, 0.2, 0.2, 0.2, 0.02, 1.4, brassMat);
        cylTo(semiGrp, 0.3, 1.55, 0.3, 0.12, 0.04, brassMat);
        bTo(semiGrp, w - 0.6, 0.15, 0.2, 0.42, 0.35, 0.5, 0xf7f2ea);
        bTo(semiGrp, w - 0.25, 0.15, 0.2, 0.13, 0.75, 0.5, 0xf7f2ea);
        bTo(semiGrp, w - 0.6, 0.15, 1.45, 0.45, 0.7, 0.7, 0x7c593f);
        bTo(semiGrp, w - 0.63, 0.85, 1.43, 0.5, 0.07, 0.74, 0xf7f2ea);
        cylTo(semiGrp, w - 0.38, 0.92, 1.8, 0.14, 0.08, 0xe6e2dc, 0.18);
        bTo(semiGrp, w - 0.13, 1.15, 1.5, 0.03, 0.6, 0.6, emissiveWindowMat);
        bTo(fullGrp, 0.25, 0.16, 1.4, 0.7, 0.02, 0.45, 0x8b7e6d);
      }
    };

    const makeFlatGroup = (typeCode: 2 | 3, f: number, id: UnitId) => {
      const T = TYPES[typeCode];
      const g = new THREE.Group();
      const status = STATUS_MAP[`${f}${id}`] ?? 'available';
      T.rooms.forEach((rm) => {
        const floorM =
          rm.kind === 'bath' || rm.kind === 'kitchen' ? 0xc5d0d3 : customFloorMat;
        addBox(g, rm.x, 0, rm.z, rm.w, 0.15, rm.d, floorM);
        const h = 1.1;
        addBox(g, rm.x, 0.15, rm.z, rm.w, h, 0.08, 0xf4f2ee);
        addBox(g, rm.x, 0.15, rm.z, 0.08, h, rm.d, 0xf4f2ee);
        addBox(g, rm.x + rm.w - 0.08, 0.15, rm.z, 0.08, h, rm.d - 1, 0xf4f2ee);
        addBox(
          g,
          rm.x,
          0.15,
          rm.z + rm.d - 0.08,
          rm.w - 1.1,
          h,
          0.08,
          0xf4f2ee
        );
        furnish(g, rm.x, rm.z, rm.w, rm.d, rm.kind);
      });

      const statusMat = new THREE.MeshBasicMaterial({
        color: STATUS_COLORS[status],
        transparent: true,
        opacity: 0.78,
      });
      const border = new THREE.Mesh(
        new THREE.BoxGeometry(T.w + 0.12, 0.05, 6.12),
        statusMat
      );
      border.position.set(T.w / 2, 0.03, 3);
      border.userData.isStatusRing = true;
      g.add(border);

      addBox(g, 0, 0, 6, T.w, 0.15, 1.3, deckMat);
      addBox(g, 0, 0.15, 7.22, T.w, 0.86, 0.06, glassRailMat);
      addBox(g, 0, 1.01, 7.2, T.w, 0.05, 0.1, 0x2b2520);
      addBox(g, 0.35, 0.15, 6.32, 0.48, 0.42, 0.42, 0x4b433b);
      const bPlant = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.28, 1),
        getMat(0x416c3e)
      );
      bPlant.position.set(0.59, 0.72, 6.53);
      bPlant.castShadow = true;
      g.add(bPlant);
      addBox(g, T.w - 1.45, 0.15, 6.38, 0.48, 0.4, 0.48, 0x5c4331);
      addBox(g, T.w - 0.82, 0.15, 6.46, 0.32, 0.38, 0.32, 0x2b2520);
      return g;
    };

    // === Root Groups ===
    const envGroup = new THREE.Group();
    const tower = new THREE.Group();
    tower.add(hoverGroup);
    envGroup.add(sunArcGroup);

    // Extended ground skirt
    const skirt = new THREE.Mesh(
      new THREE.CircleGeometry(210, 48),
      new THREE.MeshStandardMaterial({ color: 0x3b4432, roughness: 1 })
    );
    skirt.rotation.x = -Math.PI / 2;
    skirt.position.y = -0.48;
    skirt.receiveShadow = true;
    envGroup.add(skirt);

    // Entrance Monument Sign (SKYLINE RESIDENCES)
    const signGroup = new THREE.Group();
    signGroup.position.set(-7.6, -0.02, 10.65);
    addBox(signGroup, -1.75, 0, -0.35, 3.5, 0.38, 0.7, 0x3a342e);
    addBox(signGroup, -1.55, 0.38, -0.18, 3.1, 1.35, 0.36, 0x24201c);
    addBox(signGroup, -1.58, 1.73, -0.2, 3.16, 0.06, 0.4, brassMat);
    const signFaceMat = new THREE.MeshStandardMaterial({
      map: tex.signMap,
      emissiveMap: tex.signMap,
      emissive: 0xd4af6a,
      emissiveIntensity: 0.14,
      roughness: 0.42,
      metalness: 0.2,
    });
    const signFront = new THREE.Mesh(
      new THREE.PlaneGeometry(2.96, 1.12),
      signFaceMat
    );
    signFront.position.set(0, 1.05, 0.19);
    const signBack = signFront.clone();
    signBack.rotation.y = Math.PI;
    signBack.position.z = -0.19;
    signGroup.add(signFront, signBack);
    envGroup.add(signGroup);

    // Distant context skyline silhouettes
    const ctxMat = new THREE.MeshStandardMaterial({
      color: 0x4d4944,
      roughness: 0.96,
    });
    const ctxRng = makeRng(707);
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (ctxRng() - 0.5) * 0.18;
      const rad = 76 + ctxRng() * 58;
      const bw = 9 + ctxRng() * 14;
      const bd = 9 + ctxRng() * 14;
      const bh = 8 + ctxRng() * 24;
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), ctxMat);
      m.position.set(Math.cos(ang) * rad, bh / 2 - 0.5, Math.sin(ang) * rad);
      m.rotation.y = ctxRng() * 0.5;
      envGroup.add(m);
    }

    // Lawn, plaza, curb, road, stepped entrance
    addBox(envGroup, -38, -1.4, -32, 76, 1, 64, grassMat);
    addBox(envGroup, -13.8, -0.48, -10.8, 26.6, 0.48, 22.1, plazaMat);
    addBox(envGroup, -13.95, -0.42, 11.15, 26.9, 0.44, 0.22, 0x6f665b);
    addBox(envGroup, -40, -0.46, 13, 80, 0.1, 5.4, roadMat);
    // Instanced road center stripes (1 draw call instead of 14)
    const stripeGeo = new THREE.BoxGeometry(2.3, 0.02, 0.18);
    const stripeCount = 14;
    const stripeInst = new THREE.InstancedMesh(
      stripeGeo,
      getMat(0xdcccae),
      stripeCount
    );
    const tmpObj = new THREE.Object3D();
    for (let i = 0; i < stripeCount; i++) {
      tmpObj.position.set(-34 + i * 5 + 1.15, -0.34, 15.69);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.updateMatrix();
      stripeInst.setMatrixAt(i, tmpObj.matrix);
    }
    stripeInst.instanceMatrix.needsUpdate = true;
    envGroup.add(stripeInst);

    // Instanced crosswalk bars (1 draw call instead of 6)
    const crossGeo = new THREE.BoxGeometry(0.42, 0.02, 4.4);
    const crossInst = new THREE.InstancedMesh(crossGeo, getMat(0xd6cbb8), 6);
    for (let i = 0; i < 6; i++) {
      tmpObj.position.set(-2.5 + i * 0.72 + 0.21, -0.34, 15.7);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      crossInst.setMatrixAt(i, tmpObj.matrix);
    }
    crossInst.instanceMatrix.needsUpdate = true;
    envGroup.add(crossInst);
    addBox(envGroup, -3.7, -0.42, 8.2, 6.2, 0.32, 4.9, 0x8b8174);
    addBox(envGroup, -3.4, -0.1, 8.2, 5.6, 0.12, 3.8, 0xa89e90);

    // Contact shadow + compass rose
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(25, 19),
      new THREE.MeshBasicMaterial({
        map: tex.contactShadowMap,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(-0.8, 0.012, 0);
    envGroup.add(contactShadow);

    const compassPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(29, 29),
      new THREE.MeshBasicMaterial({
        map: tex.compassMap,
        transparent: true,
        depthWrite: false,
      })
    );
    compassPlane.rotation.x = -Math.PI / 2;
    compassPlane.position.set(-0.8, 0.02, 0);
    envGroup.add(compassPlane);

    // Instanced architectural landscaping (cuts ~90 tree/pole draw calls down to 7!)
    const broadTrees: [number, number, number][] = [
      [-19.5, -15, 1.12],
      [-18.5, -5.5, 0.95],
      [-19.5, 3, 1.08],
      [-18.8, 10, 0.88],
      [17.8, -15, 1.05],
      [17.2, -5.2, 0.92],
      [18.2, 2.5, 1.1],
      [17.4, 9.8, 0.86],
      [-10.5, -16, 1.15],
      [0, -16.2, 1.0],
      [10.5, -15.8, 1.12],
      [-16.5, 21.2, 1.05],
      [-6.5, 21.8, 0.9],
      [4.5, 21.8, 0.96],
      [14.5, 21.0, 1.06],
    ];
    const cypressTrees: [number, number, number][] = [
      [-5.6, 10.6, 0.95],
      [4.4, 10.6, 0.95],
      [-12.2, 10.3, 1.05],
      [11.2, 10.3, 1.05],
      [-12.4, -9.2, 1.0],
      [11.4, -9.2, 1.0],
    ];
    const treeRng = makeRng(404);
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.22, 2.4, 7);
    const trunkInst = new THREE.InstancedMesh(
      trunkGeo,
      getMat(0x5a402a),
      broadTrees.length
    );
    trunkInst.castShadow = trunkInst.receiveShadow = true;

    const leafGeo = new THREE.IcosahedronGeometry(1, 1);
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
    });
    const leafInst = new THREE.InstancedMesh(
      leafGeo,
      leafMat,
      broadTrees.length * 4
    );
    leafInst.castShadow = leafInst.receiveShadow = true;
    const treePalette = [0x465e39, 0x576d44, 0x3b4f31, 0x62774c];
    const tmpCol = new THREE.Color();

    broadTrees.forEach(([x, z, s], idx) => {
      const trunkH = (2.3 + treeRng() * 0.5) * s;
      tmpObj.position.set(x, -0.4 + trunkH / 2, z);
      tmpObj.scale.set(s, trunkH / 2.4, s);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.updateMatrix();
      trunkInst.setMatrixAt(idx, tmpObj.matrix);

      const blobs: [number, number, number, number, number][] = [
        [0, trunkH + 0.9 * s, 0, 1.55, 0.85],
        [0.85 * s, trunkH + 0.35 * s, 0.4 * s, 1.08, 0.78],
        [-0.78 * s, trunkH + 0.42 * s, -0.45 * s, 1.15, 0.82],
        [0.15 * s, trunkH + 1.85 * s, -0.15 * s, 0.96, 0.8],
      ];
      blobs.forEach(([px, py, pz, r, sy], bIdx) => {
        const instIdx = idx * 4 + bIdx;
        tmpObj.position.set(x + px, -0.4 + py, z + pz);
        tmpObj.scale.set(r * s, r * sy * s, r * s);
        tmpObj.updateMatrix();
        leafInst.setMatrixAt(instIdx, tmpObj.matrix);
        tmpCol.setHex(treePalette[Math.floor(treeRng() * treePalette.length)]);
        leafInst.setColorAt(instIdx, tmpCol);
      });
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    envGroup.add(trunkInst, leafInst);

    const cypressTrunkGeo = new THREE.CylinderGeometry(0.08, 0.13, 0.9, 6);
    const cypressTrunkInst = new THREE.InstancedMesh(
      cypressTrunkGeo,
      getMat(0x5a402a),
      cypressTrees.length
    );
    const cypressGeo = new THREE.ConeGeometry(0.85, 4.2, 8);
    const cypressInst = new THREE.InstancedMesh(
      cypressGeo,
      getMat(0x364d2d),
      cypressTrees.length
    );
    cypressInst.castShadow = cypressInst.receiveShadow = true;
    cypressTrees.forEach(([x, z, s], idx) => {
      tmpObj.position.set(x, -0.4 + 0.45 * s, z);
      tmpObj.scale.set(s, s, s);
      tmpObj.updateMatrix();
      cypressTrunkInst.setMatrixAt(idx, tmpObj.matrix);
      tmpObj.position.set(x, -0.4 + 2.65 * s, z);
      tmpObj.updateMatrix();
      cypressInst.setMatrixAt(idx, tmpObj.matrix);
    });
    cypressTrunkInst.instanceMatrix.needsUpdate = true;
    cypressInst.instanceMatrix.needsUpdate = true;
    envGroup.add(cypressTrunkInst, cypressInst);

    // Hedges
    [
      [-13.5, 10.4, 6.4, 0.72],
      [5.7, 10.4, 6.6, 0.72],
      [-13.5, -10.5, 25.8, 0.7],
      [-13.5, -9.8, 0.7, 19.6],
      [11.6, -9.8, 0.7, 19.6],
    ].forEach(([hx, hz, hw, hd]) => {
      addBox(envGroup, hx, -0.02, hz, hw, 0.42, hd, 0x3b4d31);
    });

    // Instanced street lamps, bollards & glow pools
    const lampXs = [-14, -4, 6, 16];
    const poleGeo = new THREE.CylinderGeometry(0.055, 0.085, 4.4, 10);
    const poleInst = new THREE.InstancedMesh(
      poleGeo,
      getMat(0x2b2520),
      lampXs.length
    );
    poleInst.castShadow = true;
    const poolGeo = new THREE.PlaneGeometry(7.2, 7.2);
    const bollardPoolGeo = new THREE.PlaneGeometry(3.2, 3.2);
    lampXs.forEach((x, idx) => {
      tmpObj.position.set(x, 1.85, 12.2);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.rotation.set(0, 0, 0);
      tmpObj.updateMatrix();
      poleInst.setMatrixAt(idx, tmpObj.matrix);
      addBox(envGroup, x - 0.08, 3.98, 12.2, 0.16, 0.08, 0.85, 0x2b2520);
      addBox(envGroup, x - 0.14, 3.92, 12.55, 0.28, 0.06, 0.28, lampBulbMat);
      const pool = new THREE.Mesh(poolGeo, poolGlowMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(x, -0.34, 12.65);
      envGroup.add(pool);
    });
    poleInst.instanceMatrix.needsUpdate = true;
    envGroup.add(poleInst);

    const bollards: [number, number][] = [
      [-4.2, 9.2],
      [3.0, 9.2],
      [-4.2, 11.4],
      [3.0, 11.4],
    ];
    const bolBodyGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.72, 10);
    const bolLensGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10);
    const bolBodyInst = new THREE.InstancedMesh(
      bolBodyGeo,
      getMat(0x2b2520),
      bollards.length
    );
    const bolLensInst = new THREE.InstancedMesh(
      bolLensGeo,
      lampBulbMat,
      bollards.length
    );
    bolBodyInst.castShadow = true;
    bollards.forEach(([x, z], idx) => {
      tmpObj.position.set(x, 0.36, z);
      tmpObj.updateMatrix();
      bolBodyInst.setMatrixAt(idx, tmpObj.matrix);
      tmpObj.position.set(x, 0.64, z);
      tmpObj.updateMatrix();
      bolLensInst.setMatrixAt(idx, tmpObj.matrix);
      const pool = new THREE.Mesh(bollardPoolGeo, poolGlowMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(x, 0.03, z);
      envGroup.add(pool);
    });
    bolBodyInst.instanceMatrix.needsUpdate = true;
    bolLensInst.instanceMatrix.needsUpdate = true;
    envGroup.add(bolBodyInst, bolLensInst);

    // Cars
    [
      [-9.5, 14.3, 0xbab4aa],
      [8.5, 16.9, 0x3b3532],
    ].forEach(([cx, cz, col]) => {
      const car = new THREE.Group();
      car.position.set(cx, -0.35, cz);
      const bodyM = new THREE.MeshPhysicalMaterial({
        color: col,
        metalness: 0.62,
        roughness: 0.24,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
      });
      addBox(car, -1.75, 0.25, -0.78, 3.5, 0.54, 1.56, bodyM);
      addBox(car, -0.95, 0.79, -0.68, 1.85, 0.46, 1.36, bodyM);
      addBox(car, -0.82, 0.83, -0.7, 1.58, 0.36, 1.4, emissiveWindowMat);
      addBox(car, 1.72, 0.45, -0.64, 0.05, 0.12, 0.3, lampBulbMat);
      addBox(car, 1.72, 0.45, 0.34, 0.05, 0.12, 0.3, lampBulbMat);
      addBox(car, -1.77, 0.45, -0.64, 0.04, 0.11, 0.28, 0xb94a3e);
      addBox(car, -1.77, 0.45, 0.36, 0.04, 0.11, 0.28, 0xb94a3e);
      [
        [-1.08, 0.78],
        [1.08, 0.78],
        [-1.08, -0.78],
        [1.08, -0.78],
      ].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14),
          getMat(0x1f1d1b)
        );
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.28, wz);
        w.castShadow = true;
        car.add(w);
      });
      envGroup.add(car);
    });

    // Lobby podium
    const lobby = new THREE.Group();
    tower.add(lobby);
    addBox(lobby, -3.6, 2.45, 7.2, 6.0, 0.2, 2.05, 0x2b2520);
    addBox(lobby, -3.55, 2.41, 7.25, 5.9, 0.045, 1.95, roofAccentMat);
    addBox(lobby, -3.55, 2.65, 9.21, 5.9, 0.05, 0.04, brassMat);
    addBox(lobby, -3.2, 0.02, 7.0, 5.2, 2.4, 0.16, emissiveLobbyMat);
    addBox(lobby, -0.72, 0.02, 7.02, 0.08, 2.4, 0.2, 0x2b2520);
    addBox(lobby, -2.0, 0.02, 7.02, 0.05, 2.4, 0.18, brassMat);
    addBox(lobby, 0.56, 0.02, 7.02, 0.05, 2.4, 0.18, brassMat);
    [
      [-5.05, 7.42],
      [2.6, 7.42],
    ].forEach(([px, pz]) => {
      addBox(lobby, px, 0, pz, 1.25, 0.5, 0.85, 0x4f473f);
      addBox(lobby, px + 0.12, 0.5, pz + 0.12, 1.01, 0.42, 0.61, 0x3b4f31);
    });
    [-3.35, 2.1].forEach((cx) => {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.085, 2.45, 12),
        getMat(0x2b2520)
      );
      col.position.set(cx, 1.22, 8.98);
      col.castShadow = true;
      lobby.add(col);
    });
    const lobbyGlow = new THREE.PointLight(0xffcb82, 0, 15, 2);
    lobbyGlow.position.set(-0.6, 2.1, 8.4);
    envGroup.add(lobbyGlow);
    plazaLights.push(lobbyGlow);

    // Exterior availability heatmap overlays (toggleable on whole building view)
    const heatmapGroup = new THREE.Group();
    heatmapGroup.visible = false;
    const hmMats: Record<string, THREE.MeshBasicMaterial> = {
      available: new THREE.MeshBasicMaterial({
        color: 0x68c08a,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
      reserved: new THREE.MeshBasicMaterial({
        color: 0xe2ad58,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
      sold: new THREE.MeshBasicMaterial({
        color: 0x6b7280,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    };
    for (let f = 1; f <= TOTAL_FLOORS; f++) {
      const fy = (f - 1) * FLOOR_HEIGHT + 1.38;
      UNITS.forEach((u) => {
        const info = getUnitInfo(f, u.id);
        const hm = hmMats[info.status];
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(info.T.w - 0.18, 2.52, 0.08),
          hm
        );
        band.position.set((u.sx * info.T.w) / 2, fy, u.sz * 7.36);
        band.raycast = () => null;
        heatmapGroup.add(band);
        const sideBand = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 2.52, 5.85),
          hm
        );
        sideBand.position.set(u.sx < 0 ? -9.72 : 8.08, fy, u.sz * 3.0);
        sideBand.raycast = () => null;
        heatmapGroup.add(sideBand);
      });
    }
    tower.add(heatmapGroup);

    // Floors 1..7
    const floors: FloorBundle[] = [];
    for (let f = 1; f <= TOTAL_FLOORS; f++) {
      const group = new THREE.Group();
      const shell = new THREE.Group();
      const inner = new THREE.Group();
      group.position.y = (f - 1) * FLOOR_HEIGHT;
      group.add(shell, inner);
      tower.add(group);

      const flats = UNITS.map((u) => {
        const ug = makeFlatGroup(u.typeCode, f, u.id);
        ug.scale.set(u.sx, 1, u.sz);
        ug.userData = { id: u.id, t: u.typeCode, f };
        inner.add(ug);
        return { id: u.id, group: ug };
      });

      addBox(shell, -9.6, 0, -6, 17.6, 2.75, 12, 0xe9e4dc);
      addBox(shell, -9.95, 2.75, -7.42, 18.3, 0.25, 14.84, 0xf8f6f2);
      addBox(shell, -9.96, 2.75, 7.42, 18.32, 0.06, 0.03, brassMat);
      addBox(shell, -9.96, 2.75, -7.45, 18.32, 0.06, 0.03, brassMat);

      for (const s of [-1, 1]) {
        addBox(shell, -9.6, 0, s < 0 ? -7.32 : 6.0, 17.6, 0.06, 1.32, deckMat);
        let winIdx = 0;
        for (let x = -8.8; x < 7; x += 2.7) {
          const variant =
            windowVariants[(f * 3 + winIdx * 5 + (s > 0 ? 1 : 2)) % windowVariants.length];
          addBox(shell, x, 0.3, s * 6 - 0.06, 1.7, 2.02, 0.12, variant);
          winIdx++;
        }
        addBox(shell, -9.6, 0.12, s * 7.25 - 0.04, 17.6, 0.92, 0.08, 0x8fc3d0);
        let sideIdx = 0;
        for (let z = -4.8; z < 4; z += 3.2) {
          const variant =
            windowVariants[(f * 7 + sideIdx * 3 + (s > 0 ? 0 : 2)) % windowVariants.length];
          addBox(
            shell,
            s < 0 ? -9.66 : 7.94,
            0.45,
            z,
            0.12,
            1.78,
            1.82,
            variant
          );
          sideIdx++;
        }
      }
      for (const s of [-1, 1]) {
        for (let x = -8.8; x < 7; x += 2.7) {
          addBox(shell, x - 0.1, 0.2, s * 6.08 - 0.08, 1.9, 0.1, 0.16, 0xf8f6f2);
          addBox(
            shell,
            x - 0.05,
            2.32,
            s * 6.05 - 0.05,
            1.8,
            0.08,
            0.1,
            0x2b2520
          );
        }
        for (const x of [-9.7, -4.3, 1.2, 7.85])
          addBox(shell, x, 0, s < 0 ? -7.3 : 6, 0.22, 2.75, 1.34, louverMat);
        addBox(shell, -9.6, 1.04, s * 7.25 - 0.06, 17.6, 0.065, 0.12, 0x2b2520);
        for (const x of [-7.8, -1.6, 4.6]) {
          addBox(shell, x, 0, s * 6.7 - 0.25, 1.2, 0.45, 0.5, 0x4f473f);
          addBox(shell, x + 0.1, 0.45, s * 6.7 - 0.2, 1, 0.4, 0.4, 0x3b4f31);
        }
      }
      shell.children.forEach((m) => {
        m.userData.f = f;
        m.userData.origMat = (m as THREE.Mesh).material;
      });

      floors.push({
        n: f,
        baseY: (f - 1) * FLOOR_HEIGHT,
        targetY: (f - 1) * FLOOR_HEIGHT,
        group,
        shell,
        inner,
        flats,
      });
    }

    // Rooftop
    const roof = new THREE.Group();
    roof.position.y = TOTAL_FLOORS * FLOOR_HEIGHT;
    tower.add(roof);
    addBox(roof, -9.95, 0, -7.42, 18.3, 0.58, 0.3, 0xe9e4dc);
    addBox(roof, -9.95, 0, 7.12, 18.3, 0.58, 0.3, 0xe9e4dc);
    addBox(roof, -9.95, 0, -7.12, 0.3, 0.58, 14.24, 0xe9e4dc);
    addBox(roof, 8.05, 0, -7.12, 0.3, 0.58, 14.24, 0xe9e4dc);
    addBox(roof, -9.97, 0.53, 7.38, 18.34, 0.06, 0.06, roofAccentMat);
    addBox(roof, -9.97, 0.53, -7.44, 18.34, 0.06, 0.06, roofAccentMat);
    // Slim glass rooftop balustrade + dark bronze cap rail
    addBox(roof, -9.75, 0.58, 7.22, 17.9, 0.52, 0.05, glassRailMat);
    addBox(roof, -9.75, 0.58, -7.27, 17.9, 0.52, 0.05, glassRailMat);
    addBox(roof, -9.75, 0.58, -7.22, 0.05, 0.52, 14.44, glassRailMat);
    addBox(roof, 8.1, 0.58, -7.22, 0.05, 0.52, 14.44, glassRailMat);
    addBox(roof, -9.77, 1.1, 7.2, 17.94, 0.05, 0.09, 0x2b2520);
    addBox(roof, -9.77, 1.1, -7.29, 17.94, 0.05, 0.09, 0x2b2520);
    addBox(roof, -9.77, 1.1, -7.2, 0.09, 0.05, 14.4, 0x2b2520);
    addBox(roof, 8.08, 1.1, -7.2, 0.09, 0.05, 14.4, 0x2b2520);
    addBox(roof, -3.2, 0, -2.2, 5.4, 2.0, 4.4, 0xc7bfb2);
    addBox(roof, -3.35, 2.0, -2.35, 5.7, 0.18, 4.7, 0x453d36);
    for (let i = 0; i < 4; i++)
      addBox(roof, -2.6, 0.8 + i * 0.24, 2.18, 1.8, 0.1, 0.06, 0x2b2520);
    for (let row = 0; row < 2; row++)
      for (let col = 0; col < 3; col++) {
        const px = -8.4 + col * 1.55;
        const pz = -4.2 + row * 3.1;
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(1.42, 0.06, 2.2),
          solarMat
        );
        panel.position.set(px, 0.62, pz);
        panel.rotation.x = 0.28;
        panel.castShadow = panel.receiveShadow = true;
        roof.add(panel);
        addBox(roof, px - 0.52, 0, pz - 0.35, 0.08, 0.52, 0.08, 0x2b2520);
        addBox(roof, px + 0.44, 0, pz - 0.35, 0.08, 0.52, 0.08, 0x2b2520);
      }
    for (let i = 0; i < 2; i++) {
      addBox(roof, 3.6 + i * 1.75, 0, -4.4, 1.25, 0.9, 0.95, 0xbab4aa);
      const fan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16),
        getMat(0x2b2520)
      );
      fan.position.set(4.22 + i * 1.75, 0.92, -3.92);
      roof.add(fan);
    }
    addBox(roof, 3.0, 0, 2.4, 4.4, 0.08, 3.2, deckMat);
    addBox(roof, 3.1, 0.08, 2.55, 4.2, 0.42, 0.72, 0x4f473f);
    addBox(roof, 3.25, 0.5, 2.68, 3.9, 0.42, 0.46, 0x3b4f31);
    addBox(roof, 3.8, 0.08, 4.15, 2.6, 0.42, 0.72, 0x7c593f);
    for (const px of [3.1, 7.2])
      for (const pz of [2.5, 5.4])
        addBox(roof, px, 0.08, pz, 0.12, 2.25, 0.12, 0x2b2520);
    for (let i = 0; i < 6; i++)
      addBox(roof, 3.0, 2.33, 2.5 + i * 0.58, 4.4, 0.12, 0.14, 0x7c593f);

    // Sky Dome
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(250, 28, 18),
      new THREE.MeshBasicMaterial({
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    );

    // Lights
    const hemiLight = new THREE.HemisphereLight(0xffe9cf, 0x4b4238, 0.56);
    const sun = new THREE.DirectionalLight(0xffead0, 1.45);
    sun.castShadow = true;
    const isMobile = typeof window !== 'undefined' && window.innerWidth <= 820;
    sun.shadow.mapSize.setScalar(isMobile ? 1024 : 2048);
    sun.shadow.radius = 2.4;
    sun.shadow.bias = -0.00045;
    sun.shadow.normalBias = 0.03;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    Object.assign(sun.shadow.camera, {
      left: -30,
      right: 30,
      top: 40,
      bottom: -22,
      near: 6,
      far: 135,
    });
    sun.shadow.camera.updateProjectionMatrix();

    const rimLight = new THREE.DirectionalLight(0x9ec0df, 0.36);
    rimLight.position.set(-28, 22, -26);

    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    return {
      tex,
      envGroup,
      tower,
      lobby,
      roof,
      floors,
      compassPlane,
      contactShadow,
      skyDome,
      hemiLight,
      sun,
      rimLight,
      plazaLights,
      pmrem,
      windowVariants,
      emissiveWindowMat,
      signFaceMat,
      emissiveLobbyMat,
      lampBulbMat,
      roofAccentMat,
      poolGlowMat,
      customFloorMat,
      customSofaBaseMat,
      customSofaDarkMat,
      customSofaCushionMat,
      customThrowMat,
      hoverGroup,
      sunArcGroup,
      sunOrb,
      heatmapGroup,
      dispose: () => {
        tex.dispose();
        pmrem.dispose();
        windowVariants.forEach((m) => m.dispose());
        signFaceMat.dispose();
        Object.values(hmMats).forEach((m) => m.dispose());
        stripeGeo.dispose();
        crossGeo.dispose();
        trunkGeo.dispose();
        leafGeo.dispose();
        leafMat.dispose();
        cypressTrunkGeo.dispose();
        cypressGeo.dispose();
        poleGeo.dispose();
        bolBodyGeo.dispose();
        bolLensGeo.dispose();
        boxGeoCache.forEach((g) => g.dispose());
        cylGeoCache.forEach((g) => g.dispose());
        icoGeoCache.forEach((g) => g.dispose());
      },
    };
  }, [gl]);

  // Initial camera framing + cleanup
  useEffect(() => {
    const aspect = gl.domElement.clientWidth / Math.max(1, gl.domElement.clientHeight);
    const aspFactor = aspect < 0.85 ? Math.min(1.48, 0.9 / aspect) : 1;
    const off = HERO_POS.clone().sub(HERO_TARGET).multiplyScalar(aspFactor);
    camera.position.copy(HERO_TARGET).add(off);
    if (ctlRef.current) {
      ctlRef.current.target.copy(HERO_TARGET);
      ctlRef.current.update();
    }
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (pmremTimerRef.current) clearTimeout(pmremTimerRef.current);
      if (envRTRef.current) envRTRef.current.dispose();
      if (lastSkyTexRef.current) lastSkyTexRef.current.dispose();
      sceneBundle.dispose();
    };
  }, [camera, gl, sceneBundle]);

  // Apply Sun-Path lighting & sky dome
  useEffect(() => {
    const hour = sunHour;
    const t = Math.max(0, Math.min(1, (hour - 6) / 14));
    const elevAngle = Math.sin(
      Math.max(0, Math.min(1, (hour - 5.8) / 13.4)) * Math.PI
    );
    const az = THREE.MathUtils.lerp(0.28, Math.PI - 0.28, t);
    const radius = 50;
    sceneBundle.sun.position.set(
      Math.cos(az) * radius,
      Math.max(5, elevAngle * 46),
      Math.sin(az) * 28
    );

    const golden =
      hour > 15.8 && hour < 19
        ? Math.sin(((hour - 15.8) / 3.2) * Math.PI)
        : hour < 8.5
          ? Math.sin(((8.5 - hour) / 2.5) * Math.PI * 0.5)
          : 0;
    const dusk = Math.max(0, Math.min(1, (hour - 17.5) / 2.2));

    const topCol = lerpColor(
      lerpColor(0x3a648f, 0x2a3d5c, golden),
      0x0d1421,
      dusk
    ).getStyle();
    const midCol = lerpColor(
      lerpColor(0x9fb8cc, 0xc77d57, golden),
      0x1d293e,
      dusk
    ).getStyle();
    const horCol = lerpColor(
      lerpColor(0xe9dfd2, 0xf0b278, golden),
      0x4c3d46,
      dusk
    ).getStyle();
    const groundCol = lerpColor(
      lerpColor(0x4b4338, 0x3b2e25, golden),
      0x0f0d0c,
      dusk
    ).getStyle();

    const skyTex = createCanvasTexture(
      128,
      64,
      (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, topCol);
        g.addColorStop(0.37, midCol);
        g.addColorStop(0.51, horCol);
        g.addColorStop(1, groundCol);
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
        if (dusk < 0.75) {
          x.fillStyle = `rgba(255,244,228,${0.22 * (1 - dusk)})`;
          for (let i = 0; i < 8; i++) {
            x.beginPath();
            x.ellipse(
              i * 18 + 6,
              25 + (i % 3) * 3,
              9 + (i % 2) * 5,
              1.6,
              0,
              0,
              Math.PI * 2
            );
            x.fill();
          }
        }
      },
      { clamp: true }
    );
    skyTex.mapping = THREE.EquirectangularReflectionMapping;

    if (lastSkyTexRef.current) lastSkyTexRef.current.dispose();
    lastSkyTexRef.current = skyTex;
    (sceneBundle.skyDome.material as THREE.MeshBasicMaterial).map = skyTex;
    (sceneBundle.skyDome.material as THREE.MeshBasicMaterial).needsUpdate = true;

    // Build PMREM immediately on first mount, debounce during slider scrubs so it never hangs
    if (!envRTRef.current) {
      envRTRef.current = sceneBundle.pmrem.fromEquirectangular(skyTex);
      scene.environment = envRTRef.current.texture;
    } else {
      if (pmremTimerRef.current) clearTimeout(pmremTimerRef.current);
      pmremTimerRef.current = setTimeout(() => {
        if (!lastSkyTexRef.current) return;
        const nextRT = sceneBundle.pmrem.fromEquirectangular(lastSkyTexRef.current);
        if (envRTRef.current) envRTRef.current.dispose();
        envRTRef.current = nextRT;
        scene.environment = nextRT.texture;
      }, 180);
    }

    gl.shadowMap.needsUpdate = true;

    const fogCol = lerpColor(
      lerpColor(0xd5c9b9, 0xd4a480, golden),
      0x1e222e,
      dusk
    );
    scene.fog = new THREE.Fog(fogCol.getHex(), 72, 215);

    sceneBundle.hemiLight.color.copy(
      lerpColor(lerpColor(0xfff0dc, 0xffc694, golden), 0x5c7298, dusk)
    );
    sceneBundle.hemiLight.groundColor.copy(lerpColor(0x5d5345, 0x1b1918, dusk));
    sceneBundle.hemiLight.intensity = THREE.MathUtils.lerp(0.58, 0.36, dusk);

    sceneBundle.sun.color.copy(
      lerpColor(lerpColor(0xfff0d6, 0xffa459, golden), 0x8eaad9, dusk)
    );
    sceneBundle.sun.intensity = THREE.MathUtils.lerp(
      1.42 + golden * 0.25,
      0.45,
      dusk
    );
    sceneBundle.rimLight.intensity = 0.34 + dusk * 0.14;
    gl.toneMappingExposure = 0.98 + dusk * 0.12;

    const nightGlow = Math.max(dusk, golden * 0.58);
    sceneBundle.windowVariants.forEach((m) => {
      m.emissiveIntensity = nightGlow * 1.25 * (m.userData.glowMult ?? 1);
    });
    sceneBundle.signFaceMat.emissiveIntensity = 0.14 + nightGlow * 0.95;
    sceneBundle.emissiveLobbyMat.emissiveIntensity = 0.22 + nightGlow * 1.3;
    sceneBundle.lampBulbMat.emissiveIntensity = 0.08 + nightGlow * 1.65;
    sceneBundle.roofAccentMat.emissiveIntensity = 0.12 + nightGlow * 1.15;
    sceneBundle.poolGlowMat.opacity = Math.min(0.85, nightGlow * 0.9);
    sceneBundle.plazaLights.forEach((l) => {
      l.intensity = nightGlow * 1.5;
    });

    // Move sun orb along the 3D sun-path arc
    sceneBundle.sunOrb.position.set(
      Math.cos(az) * 34 - 0.8,
      Math.max(2, elevAngle * 36),
      Math.sin(az) * 20
    );
  }, [gl, scene, sceneBundle, sunHour]);

  // Toggle 3D Sun-Path arc, Exterior Heatmap & graphics quality
  useEffect(() => {
    sceneBundle.sunArcGroup.visible = showSunArc && !flat;
  }, [flat, sceneBundle, showSunArc]);

  useEffect(() => {
    sceneBundle.heatmapGroup.visible = showHeatmap && floor === 0 && !flat;
  }, [flat, floor, sceneBundle, showHeatmap]);

  // Watermarked PNG snapshot export
  useEffect(() => {
    if (!snapshotRequestId || snapshotRequestId === lastSnapshotId.current) return;
    lastSnapshotId.current = snapshotRequestId;
    gl.render(scene, camera);
    const srcCanvas = gl.domElement;
    const out = document.createElement('canvas');
    out.width = srcCanvas.width;
    out.height = srcCanvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(srcCanvas, 0, 0);

    // Subtle VRCONSTRUCTS architectural corner watermark
    const pad = Math.round(out.width * 0.025);
    const h = Math.max(42, Math.round(out.height * 0.068));
    ctx.fillStyle = 'rgba(23, 20, 18, 0.78)';
    ctx.fillRect(pad, out.height - h - pad, Math.min(out.width - pad * 2, 410), h);
    ctx.strokeStyle = 'rgba(201, 174, 134, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad, out.height - h - pad, Math.min(out.width - pad * 2, 410), h);
    ctx.fillStyle = '#e4cfa9';
    ctx.font = `600 ${Math.round(h * 0.34)}px sans-serif`;
    ctx.fillText('VRCONSTRUCTS', pad + 16, out.height - pad - h * 0.52);
    ctx.fillStyle = '#f4f1ec';
    ctx.font = `400 ${Math.round(h * 0.25)}px sans-serif`;
    const subtitle =
      floor && flat
        ? `Skyline Residences · Flat ${getUnitInfo(floor, flat).flatNo} (Demo)`
        : floor
          ? `Skyline Residences · Floor ${floor} (Demo)`
          : 'Skyline Residences · 3D Demo Project';
    ctx.fillText(subtitle, pad + 16, out.height - pad - h * 0.2);

    const link = document.createElement('a');
    link.download = `vrconstructs-skyline-${floor || 'tower'}${flat ? '-' + flat : ''}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
    showToast('Snapshot saved as PNG');
  }, [camera, flat, floor, gl, scene, showToast, snapshotRequestId]);

  // Focus camera on selected amenity hotspot
  useEffect(() => {
    if (!focusAmenity || focusAmenity.id === lastAmenityId.current) return;
    lastAmenityId.current = focusAmenity.id;
    const ctl = ctlRef.current;
    if (!ctl) return;
    let posTo = HERO_POS.clone();
    let targetTo = HERO_TARGET.clone();
    if (focusAmenity.key === 'lobby') {
      targetTo = new THREE.Vector3(-0.6, 1.8, 7.6);
      posTo = new THREE.Vector3(6.5, 4.8, 22);
    } else if (focusAmenity.key === 'pergola') {
      targetTo = new THREE.Vector3(5.2, 22.0, 4.0);
      posTo = new THREE.Vector3(16.5, 29.5, 16.0);
    } else if (focusAmenity.key === 'solar') {
      targetTo = new THREE.Vector3(-6.2, 21.8, -2.5);
      posTo = new THREE.Vector3(-18.0, 32.0, 12.0);
    }
    camAnimRef.current = {
      posFrom: camera.position.clone(),
      targetFrom: ctl.target.clone(),
      posTo,
      targetTo,
      t: 0,
      duration: 0.78,
    };
  }, [camera, focusAmenity]);

  // Drive floor, flat, sun mood, and camera from active guided tour stop
  useEffect(() => {
    if (!tourActive) return;
    const stop = TOUR_STOPS[tourIndex];
    if (!stop) return;
    const ctl = ctlRef.current;

    useExplorerStore.setState({
      floor: stop.floor,
      flat: stop.flat,
      ...(stop.sunHour !== undefined ? { sunHour: stop.sunHour } : {}),
    });

    if (ctl) {
      if (stop.mode === 'balcony') ctl.minDistance = 4;
      else if (stop.flat) ctl.minDistance = 9.5;
      else if (stop.floor) ctl.minDistance = 14.5;
      else ctl.minDistance = 19;

      if (stop.mode === 'orbit') {
        tourElapsedRef.current = 0;
        camAnimRef.current = null;
      } else {
        camAnimRef.current = {
          posFrom: camera.position.clone(),
          targetFrom: ctl.target.clone(),
          posTo: new THREE.Vector3(...stop.camPos),
          targetTo: new THREE.Vector3(...stop.camTarget),
          t: 0,
          duration: 1.05,
        };
      }
    }
  }, [camera, tourActive, tourIndex]);

  useEffect(() => {
    sceneBundle.sun.castShadow = quality === 'high';
    gl.shadowMap.enabled = quality === 'high';
    gl.shadowMap.needsUpdate = true;
  }, [gl, quality, sceneBundle]);

  // Floor / flat visibility & filter status rings
  useEffect(() => {
    sceneBundle.floors.forEach((o) => {
      const sel = o.n === floor;
      o.targetY = o.baseY + (floor && o.n > floor ? 14 : 0);
      o.group.visible = !flat || sel;
      o.shell.visible = !sel;
      o.inner.visible = sel;
      o.flats.forEach((u) => {
        u.group.visible = !flat || u.id === flat;
        const info = getUnitInfo(o.n, u.id);
        const matches =
          filterMode === 'all'
            ? true
            : filterMode === 'available'
              ? info.status === 'available'
              : String(info.typeCode) === filterMode;
        u.group.traverse((m) => {
          if (m.userData && m.userData.isStatusRing) {
            m.visible = !flat && matches;
          }
        });
      });
    });
    sceneBundle.lobby.visible = !flat;
    sceneBundle.roof.visible = !flat;
    sceneBundle.compassPlane.visible = !flat;
    sceneBundle.contactShadow.visible = !flat;
    shadowRefreshFramesRef.current = 18;
    gl.shadowMap.needsUpdate = true;
  }, [filterMode, flat, floor, gl, sceneBundle]);

  // Non-destructive floor hover glow frame
  useEffect(() => {
    const hovered = sceneBundle.floors.find((o) => o.n === hoveredFloor);
    if (!hovered || flat) {
      sceneBundle.hoverGroup.visible = false;
      return;
    }
    sceneBundle.hoverGroup.visible = true;
    sceneBundle.hoverGroup.position.set(-0.8, hovered.group.position.y + 1.5, 0);
  }, [flat, hoveredFloor, sceneBundle]);

  // Furnishing visibility
  useEffect(() => {
    sceneBundle.floors.forEach((o) => {
      o.flats.forEach((u) => {
        u.group.traverse((obj) => {
          if (obj.userData.furn === 'semi') obj.visible = furnLevel !== 'none';
          if (obj.userData.furn === 'full') obj.visible = furnLevel === 'full';
        });
      });
    });
    gl.shadowMap.needsUpdate = true;
  }, [furnLevel, gl, sceneBundle]);

  // Flooring customization
  useEffect(() => {
    const map: Record<
      FlooringOption,
      { map: THREE.Texture; bumpMap: THREE.Texture | null; bumpScale: number; roughness: number }
    > = {
      oak: {
        map: sceneBundle.tex.woodMap,
        bumpMap: sceneBundle.tex.woodBump,
        bumpScale: 0.015,
        roughness: 0.54,
      },
      marble: {
        map: sceneBundle.tex.tileMap,
        bumpMap: sceneBundle.tex.tileBump,
        bumpScale: 0.015,
        roughness: 0.28,
      },
      slate: {
        map: sceneBundle.tex.slateMap,
        bumpMap: null,
        bumpScale: 0,
        roughness: 0.72,
      },
    };
    const f = map[flooring];
    sceneBundle.customFloorMat.map = f.map;
    sceneBundle.customFloorMat.bumpMap = f.bumpMap;
    sceneBundle.customFloorMat.bumpScale = f.bumpScale;
    sceneBundle.customFloorMat.roughness = f.roughness;
    sceneBundle.customFloorMat.needsUpdate = true;
  }, [flooring, sceneBundle]);

  // Sofa customization
  useEffect(() => {
    const s = SOFA_PALETTES[sofa];
    sceneBundle.customSofaBaseMat.color.setHex(s.base);
    sceneBundle.customSofaDarkMat.color.setHex(s.dark);
    sceneBundle.customSofaCushionMat.color.setHex(s.cush);
    sceneBundle.customThrowMat.color.setHex(s.throw);
  }, [sofa, sceneBundle]);

  // Dynamic OrbitControls distance bounds & explicit one-shot camera transitions
  useEffect(() => {
    const ctl = ctlRef.current;
    if (!ctl) return;

    if (flat) {
      ctl.minDistance = 9.5;
      ctl.maxDistance = 54;
    } else if (floor) {
      ctl.minDistance = 14.5;
      ctl.maxDistance = 85;
    } else {
      ctl.minDistance = 19;
      ctl.maxDistance = 105;
    }

    if (!camCommand || camCommand.id === lastCamCmdId.current) return;
    lastCamCmdId.current = camCommand.id;

    const aspect =
      gl.domElement.clientWidth / Math.max(1, gl.domElement.clientHeight);
    const aspFactor = aspect < 0.85 ? Math.min(1.48, 0.9 / aspect) : 1;

    const animateTo = (posTo: THREE.Vector3, targetTo: THREE.Vector3, duration = 0.66) => {
      camAnimRef.current = {
        posFrom: camera.position.clone(),
        targetFrom: ctl.target.clone(),
        posTo,
        targetTo,
        t: 0,
        duration,
      };
    };

    if (camCommand.kind === 'building') {
      const off = HERO_POS.clone().sub(HERO_TARGET).multiplyScalar(aspFactor);
      animateTo(HERO_TARGET.clone().add(off), HERO_TARGET.clone(), 0.72);
    } else if (camCommand.kind === 'floor' && floor) {
      const y = (floor - 1) * FLOOR_HEIGHT;
      const target = new THREE.Vector3(-0.8, y + 0.5, 0);
      const dist = 34 * aspFactor;
      const dir = new THREE.Vector3(0.32, 0.72, 0.62).normalize();
      animateTo(target.clone().addScaledVector(dir, dist), target, 0.66);
    } else if (camCommand.kind === 'flat' && floor && flat) {
      const info = getUnitInfo(floor, flat);
      const y = (floor - 1) * FLOOR_HEIGHT;
      const target = new THREE.Vector3(
        (info.sx * info.T.w) / 2,
        y + 0.3,
        info.sz * 3.5
      );
      const dist = 20.5 * aspFactor;
      const dir = new THREE.Vector3(
        info.sx * 0.25,
        0.78,
        info.sz * 0.57
      ).normalize();
      animateTo(target.clone().addScaledVector(dir, dist), target, 0.64);
    } else if (camCommand.kind === 'balcony' && floor && flat) {
      const info = getUnitInfo(floor, flat);
      const y = (floor - 1) * FLOOR_HEIGHT + 1.55;
      ctl.minDistance = 4;
      animateTo(
        new THREE.Vector3(info.sx * (info.T.w * 0.5), y, info.sz * 6.8),
        new THREE.Vector3(info.sx * (info.T.w * 0.5), y - 0.12, info.sz * 24),
        0.7
      );
    } else if (camCommand.kind === 'zoom' && camCommand.factor) {
      const off = camera.position.clone().sub(ctl.target);
      const nextLen = THREE.MathUtils.clamp(
        off.length() * camCommand.factor,
        ctl.minDistance,
        ctl.maxDistance
      );
      off.setLength(nextLen);
      animateTo(ctl.target.clone().add(off), ctl.target.clone(), 0.28);
    }
  }, [camCommand, camera, flat, floor, gl]);

  // First-person walkthrough jump rooms + keyboard/touch look listeners
  useEffect(() => {
    if (!walkJump || walkJump.id === lastWalkJumpId.current || !floor || !flat) {
      return;
    }
    lastWalkJumpId.current = walkJump.id;
    camAnimRef.current = null;
    const info = getUnitInfo(floor, flat);
    const y = (floor - 1) * FLOOR_HEIGHT + 1.55;
    let rx = 2.3;
    let rz = 4.3;
    let lookX = 2.3;
    let lookZ = 1.5;
    if (walkJump.room === 'master') {
      rx = info.T.w - 2.0;
      rz = 4.2;
      lookX = info.T.w - 2.0;
      lookZ = 1.2;
    } else if (walkJump.room === 'kitchen') {
      rx = 1.3;
      rz = 1.3;
      lookX = 0.2;
      lookZ = 0.2;
    } else if (walkJump.room === 'balcony') {
      rx = info.T.w / 2;
      rz = 6.55;
      lookX = info.T.w / 2;
      lookZ = 14;
    }
    camera.position.set(info.sx * rx, y, info.sz * rz);
    walkYawRef.current = Math.atan2(
      info.sx * lookX - camera.position.x,
      info.sz * lookZ - camera.position.z
    );
    walkPitchRef.current = -0.05;
  }, [camera, flat, floor, walkJump]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    const dom = gl.domElement;
    const onPtrDown = (e: PointerEvent) => {
      lastLookRef.current = [e.clientX, e.clientY];
      pointerDownRef.current = [e.clientX, e.clientY];
    };
    const onPtrMove = (e: PointerEvent) => {
      if (
        useExplorerStore.getState().walkMode &&
        lastLookRef.current &&
        (e.buttons === 1 || e.pointerType === 'touch')
      ) {
        const dx = e.clientX - lastLookRef.current[0];
        const dy = e.clientY - lastLookRef.current[1];
        lastLookRef.current = [e.clientX, e.clientY];
        walkYawRef.current -= dx * 0.0055;
        walkPitchRef.current = Math.max(
          -0.6,
          Math.min(0.6, walkPitchRef.current - dy * 0.0045)
        );
      }
    };
    const onPtrUp = () => {
      lastLookRef.current = null;
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    dom.addEventListener('pointerdown', onPtrDown);
    dom.addEventListener('pointermove', onPtrMove);
    dom.addEventListener('pointerup', onPtrUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      dom.removeEventListener('pointerdown', onPtrDown);
      dom.removeEventListener('pointermove', onPtrMove);
      dom.removeEventListener('pointerup', onPtrUp);
    };
  }, [gl]);

  // Cancel animation & guided tour on ANY user orbit/zoom interaction
  useEffect(() => {
    const ctl = ctlRef.current;
    if (!ctl) return;
    const onStart = () => {
      camAnimRef.current = null;
      if (useExplorerStore.getState().tourActive) {
        useExplorerStore.getState().stopTour();
      }
    };
    ctl.addEventListener('start', onStart);
    return () => ctl.removeEventListener('start', onStart);
  }, []);

  // Main animation loop
  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const easeF = 1 - Math.exp(-8.5 * dt);

    // Subtle ambient orbit during the opening chapter of the Guided Tour
    if (tourActive && !tourPaused && tourIndex === 0) {
      tourElapsedRef.current += dt;
      const ctl = ctlRef.current;
      if (ctl) {
        const ang = 0.58 + tourElapsedRef.current * 0.14;
        camera.position.set(
          Math.sin(ang) * 52,
          24 - Math.min(3.5, tourElapsedRef.current * 0.35),
          Math.cos(ang) * 52
        );
        ctl.target.lerp(HERO_TARGET, 0.08);
        ctl.update();
      }
    }

    let anyFloorMoved = false;
    sceneBundle.floors.forEach((o) => {
      const diff = o.targetY - o.group.position.y;
      if (Math.abs(diff) > 0.005) {
        o.group.position.y += diff * easeF;
        anyFloorMoved = true;
      }
    });
    const roofTarget = 21 + (floor && floor < 7 ? 14 : floor === 7 ? 9 : 0);
    const roofDiff = roofTarget - sceneBundle.roof.position.y;
    if (Math.abs(roofDiff) > 0.005) {
      sceneBundle.roof.position.y += roofDiff * easeF;
      anyFloorMoved = true;
    }

    if (anyFloorMoved && quality === 'high') {
      shadowRefreshFramesRef.current -= 1;
      if (shadowRefreshFramesRef.current <= 0) {
        gl.shadowMap.needsUpdate = true;
        shadowRefreshFramesRef.current = 4;
      }
    }

    if (sceneBundle.hoverGroup.visible && hoveredFloor > 0) {
      const hovered = sceneBundle.floors.find((o) => o.n === hoveredFloor);
      if (hovered) {
        sceneBundle.hoverGroup.position.y = hovered.group.position.y + 1.5;
      }
    }

    if (walkMode && flat && floor) {
      const info = getUnitInfo(floor, flat);
      const speed = 3.2 * dt;
      const fwd = new THREE.Vector3(
        Math.sin(walkYawRef.current),
        0,
        Math.cos(walkYawRef.current)
      );
      const left = new THREE.Vector3(
        Math.cos(walkYawRef.current),
        0,
        -Math.sin(walkYawRef.current)
      );
      const k = keysRef.current;
      const pad = useExplorerStore.getState().walkPad;
      if (k['w'] || k['arrowup'] || pad.fwd) camera.position.addScaledVector(fwd, speed);
      if (k['s'] || k['arrowdown'] || pad.back) camera.position.addScaledVector(fwd, -speed);
      if (k['a'] || k['arrowleft'] || pad.left) camera.position.addScaledVector(left, speed);
      if (k['d'] || k['arrowright'] || pad.right) camera.position.addScaledVector(left, -speed);

      const minX = info.sx > 0 ? 0.35 : -info.T.w + 0.35;
      const maxX = info.sx > 0 ? info.T.w - 0.35 : -0.35;
      const minZ = info.sz > 0 ? 0.35 : -7.0;
      const maxZ = info.sz > 0 ? 7.0 : -0.35;
      camera.position.x = Math.max(minX, Math.min(maxX, camera.position.x));
      camera.position.z = Math.max(minZ, Math.min(maxZ, camera.position.z));
      camera.position.y = (floor - 1) * FLOOR_HEIGHT + 1.55;

      const dir = new THREE.Vector3(
        Math.sin(walkYawRef.current) * Math.cos(walkPitchRef.current),
        Math.sin(walkPitchRef.current),
        Math.cos(walkYawRef.current) * Math.cos(walkPitchRef.current)
      );
      camera.lookAt(camera.position.clone().add(dir));
      return;
    }

    const anim = camAnimRef.current;
    const ctl = ctlRef.current;
    if (anim && ctl) {
      anim.t += dt;
      const u = Math.min(1, anim.t / anim.duration);
      const e = 1 - Math.pow(1 - u, 3);
      camera.position.lerpVectors(anim.posFrom, anim.posTo, e);
      ctl.target.lerpVectors(anim.targetFrom, anim.targetTo, e);
      if (u >= 1) camAnimRef.current = null;
    }
    if (ctl) ctl.update();
    if (camera.position.y < 1.15) camera.position.y = 1.15;
  });

  // Resolve hit target (floor or flat) from R3F pointer event
  const findHit = (obj: THREE.Object3D): { f?: number; id?: UnitId } | null => {
    let cur: THREE.Object3D | null = obj;
    let foundFlat: { f: number; id: UnitId } | null = null;
    while (cur) {
      if (!cur.visible) return null;
      if (cur.userData?.id && cur.userData?.f) {
        foundFlat = { f: cur.userData.f, id: cur.userData.id };
      }
      cur = cur.parent;
    }
    if (foundFlat) return foundFlat;
    if (obj.userData?.f) return { f: obj.userData.f };
    return null;
  };

  // Projected room / flat dimension labels
  const labels = useMemo(() => {
    if (walkMode) return [];
    if (flat && floor) {
      const info = getUnitInfo(floor, flat);
      const y = (floor - 1) * FLOOR_HEIGHT;
      const roomLabels = info.T.rooms.map((rm) => ({
        key: rm.name,
        pos: [
          info.sx * (rm.x + rm.w / 2),
          y + 1.32,
          info.sz * (rm.z + rm.d / 2),
        ] as [number, number, number],
        title: rm.name,
        sub: `${rm.w} × ${rm.d} m`,
      }));
      roomLabels.push({
        key: 'balcony',
        pos: [(info.sx * info.T.w) / 2, y + 1.05, info.sz * 6.7],
        title: 'Balcony',
        sub: `${info.T.w} × 1.3 m`,
      });
      return roomLabels;
    }
    if (floor) {
      const y = (floor - 1) * FLOOR_HEIGHT;
      return UNITS.map((u) => {
        const info = getUnitInfo(floor, u.id);
        const stLabel =
          info.status.charAt(0).toUpperCase() + info.status.slice(1);
        return {
          key: `unit-${u.id}`,
          pos: [u.sx * 4.4, y + 1.85, u.sz * 3.5] as [number, number, number],
          title: `Flat ${info.flatNo} (${u.id})`,
          sub: `${TYPES[u.typeCode].name} · ${stLabel}`,
        };
      });
    }
    return [];
  }, [flat, floor, walkMode]);

  return (
    <>
      <primitive object={sceneBundle.skyDome} />
      <primitive object={sceneBundle.hemiLight} />
      <primitive object={sceneBundle.sun} />
      <primitive object={sceneBundle.rimLight} />
      <primitive object={sceneBundle.envGroup} />

      <primitive
        object={sceneBundle.tower}
        onPointerMove={(e: { stopPropagation: () => void; object: THREE.Object3D; pointerType?: string; buttons?: number }) => {
          if (walkMode || tourActive) return;
          if (e.pointerType === 'touch') return;
          if (e.buttons && e.buttons !== 0) return; // skip raycast work while orbiting/dragging
          const now = performance.now();
          if (now - lastHoverCheckRef.current < 45) return;
          lastHoverCheckRef.current = now;
          e.stopPropagation();
          const h = findHit(e.object);
          if (h && !h.id && h.f) {
            const targetFloor = h.f;
            if (hoveredFloor !== targetFloor) {
              setHoveredFloor(targetFloor);
              if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
              hoverTimerRef.current = setTimeout(() => {
                hoverSelectFloor(targetFloor);
              }, 150);
            }
            gl.domElement.style.cursor = 'pointer';
          } else if (h?.id) {
            if (hoverTimerRef.current) {
              clearTimeout(hoverTimerRef.current);
              hoverTimerRef.current = null;
            }
            if (hoveredFloor !== 0) setHoveredFloor(0);
            gl.domElement.style.cursor = 'pointer';
          } else {
            if (hoverTimerRef.current) {
              clearTimeout(hoverTimerRef.current);
              hoverTimerRef.current = null;
            }
            if (hoveredFloor !== 0) setHoveredFloor(0);
            gl.domElement.style.cursor = 'grab';
          }
        }}
        onPointerOut={() => {
          if (hoverTimerRef.current) {
            clearTimeout(hoverTimerRef.current);
            hoverTimerRef.current = null;
          }
          setHoveredFloor(0);
          gl.domElement.style.cursor = 'grab';
        }}
        onClick={(e: { stopPropagation: () => void; object: THREE.Object3D; clientX: number; clientY: number }) => {
          if (walkMode) return;
          if (hoverTimerRef.current) {
            clearTimeout(hoverTimerRef.current);
            hoverTimerRef.current = null;
          }
          e.stopPropagation();
          const down = pointerDownRef.current;
          if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) {
            return;
          }
          const h = findHit(e.object);
          if (!h) return;
          setHoveredFloor(0);
          if (h.id && h.f) selectFlat(h.f, h.id);
          else if (h.f) selectFloor(h.f);
        }}
      />

      <OrbitControls
        ref={ctlRef}
        enabled={!walkMode}
        enableDamping
        dampingFactor={0.085}
        enablePan={false}
        maxPolarAngle={1.49}
        minPolarAngle={0.14}
        rotateSpeed={0.72}
        zoomSpeed={0.85}
        minDistance={19}
        maxDistance={105}
      />

      {labels.map((lbl) => (
        <Html
          key={lbl.key}
          position={lbl.pos}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="room-tag">
            <b>{lbl.title}</b>
            <br />
            {lbl.sub}
          </div>
        </Html>
      ))}

      {/* Toggleable Amenity Hotspot Pins (whole building view) */}
      {showAmenities && !floor && !flat && !walkMode && (
        <>
          {(
            [
              { key: 'lobby', pos: [-0.6, 3.6, 9.2], label: 'Grand Lobby' },
              { key: 'pergola', pos: [5.2, 24.4, 4.0], label: 'Rooftop Pergola' },
              { key: 'solar', pos: [-6.2, 22.8, -2.5], label: 'Solar Array' },
            ] as const
          ).map((pin) => (
            <Html key={pin.key} position={pin.pos} center zIndexRange={[12, 0]}>
              <button
                type="button"
                onClick={() => focusOnAmenity(pin.key)}
                className="flex items-center gap-1.5 whitespace-nowrap border border-[#c9ae86]/70 bg-[#171412]/90 px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.04em] text-[#dfd0b4] shadow-lg backdrop-blur-md transition-colors hover:bg-[#c9ae86] hover:text-[#171412]"
              >
                <span className="h-1.5 w-1.5 bg-[#c9ae86]" />
                {pin.label}
              </button>
            </Html>
          ))}
        </>
      )}
    </>
  );
}
