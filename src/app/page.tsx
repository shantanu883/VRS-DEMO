import type { Metadata } from 'next';
import { ExplorerShell } from '@/components/explorer/ExplorerShell';

export const metadata: Metadata = {
  title: 'VRCONSTRUCTS — Skyline Residences (3D Visualization Demo)',
  description:
    'Interactive 3D flat explorer demo by VRCONSTRUCTS. Beyond the blueprint. Rotate the tower, explore furnished 3D flats, check room dimensions, and submit an enquiry.',
};

export default function HomePage() {
  return <ExplorerShell />;
}
