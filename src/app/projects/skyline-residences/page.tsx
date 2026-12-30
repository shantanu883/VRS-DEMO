import type { Metadata } from 'next';
import { ExplorerShell } from '@/components/explorer/ExplorerShell';

export const metadata: Metadata = {
  title: 'VRCONSTRUCTS — Skyline Residences (3D Visualization Demo)',
  description:
    'Interactive 3D flat explorer demo project by VRCONSTRUCTS featuring sample layouts, floor cutaways, furnished interiors, and unit enquiries.',
};

export default function SkylineResidencesPage() {
  return <ExplorerShell />;
}
