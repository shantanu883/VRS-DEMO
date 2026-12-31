/**
 * Production WebGL ArchViz asset pipeline config for VRCONSTRUCTS.
 * Ready for real client projects exported from Blender / 3ds Max / Revit:
 *   - Geometry compression: Draco or Meshopt (via `gltf-transform optimize`)
 *   - GPU-compressed textures: KTX2 / Basis Universal (ETC1S albedo, UASTC normal/roughness)
 *   - Baked lighting: UV2 lightmap textures (Day / Night cross-fade ready)
 *   - Material finishes: `KHR_materials_variants` packed inside a single `.glb`
 *   - Lazy interiors: load exterior tower shell first, fetch unit `.glb` on click
 *
 * Example CLI optimization command:
 *   npx @gltf-transform/cli optimize input.glb output.glb --compress meshopt --texture-compress ktx2
 */
export const DRACO_DECODER_PATH =
  'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';

export const BASIS_TRANSCODER_PATH =
  'https://www.gstatic.com/basis-universal/versioned/2021-04-15-ba1c3e4/';

export interface BakedLightmapConfig {
  dayMapUrl?: string;
  nightMapUrl?: string;
  intensity?: number;
  channel?: 1; // secondary UV channel (TEXCOORD_1 / uv1 in modern Three.js)
}

export interface LazyUnitAsset {
  unitId: string;
  interiorGlbUrl: string;
  materialVariants?: string[]; // KHR_materials_variants names inside the GLB
}

export interface ClientProjectAssetConfig {
  slug: string;
  name: string;
  exteriorGlbUrl?: string;
  hdriUrl?: string;
  splatUrl?: string; // Optional compressed .spz Gaussian Splat surroundings
  compression?: 'draco' | 'meshopt' | 'none';
  bakedLightmaps?: BakedLightmapConfig;
  floorNodePrefix?: string; // e.g. "Floor_"
  unitNodePrefix?: string;  // e.g. "Unit_"
  lazyUnits?: LazyUnitAsset[];
  isDemo: boolean;
}

export const SKYLINE_ASSET_CONFIG: ClientProjectAssetConfig = {
  slug: 'skyline-residences',
  name: 'Skyline Residences',
  compression: 'meshopt',
  floorNodePrefix: 'Floor_',
  unitNodePrefix: 'Unit_',
  isDemo: true,
};
