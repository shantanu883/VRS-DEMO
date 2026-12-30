/**
 * Ready-to-use pipeline definition for future client projects exported from
 * Blender as Draco-compressed `.glb` assets.
 *
 * Usage with `@react-three/drei`:
 *   import { useGLTF } from '@react-three/drei';
 *   const { scene } = useGLTF(project.modelUrl, DRACO_DECODER_PATH);
 */
export const DRACO_DECODER_PATH =
  'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';

export interface ClientProjectAssetConfig {
  slug: string;
  name: string;
  modelUrl?: string;
  hdriUrl?: string;
  floorNodePrefix?: string; // e.g. "Floor_"
  unitNodePrefix?: string;  // e.g. "Unit_"
  isDemo: boolean;
}

export const SKYLINE_ASSET_CONFIG: ClientProjectAssetConfig = {
  slug: 'skyline-residences',
  name: 'Skyline Residences',
  floorNodePrefix: 'Floor_',
  unitNodePrefix: 'Unit_',
  isDemo: true,
};
