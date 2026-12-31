import type { UnitId } from './skyline';

export interface TourStop {
  id: string;
  label: string;
  caption: string;
  narration: string;
  floor: number;
  flat: UnitId | null;
  sunHour?: number;
  mode: 'orbit' | 'static' | 'balcony';
  camPos: [number, number, number];
  camTarget: [number, number, number];
  minDurationMs: number;
}

export const TOUR_STOPS: TourStop[] = [
  {
    id: 'overview',
    label: 'Exterior Overview',
    caption:
      'Skyline Residences — 7 floors, 28 sample homes with travertine facades & bronze glazing.',
    narration:
      'Welcome to Skyline Residences, an interactive 3D demo by VR Constructs. This seven-floor residential tower features twenty-eight sample apartments, travertine facades, warm bronze glazing, and landscaped podium grounds.',
    floor: 0,
    flat: null,
    sunHour: 17.2,
    mode: 'orbit',
    camPos: [31, 26, 46],
    camTarget: [-0.8, 9.5, 0],
    minDurationMs: 4200,
  },
  {
    id: 'floor-plate',
    label: 'Floor 4 Cutaway',
    caption:
      'Exploded floor view — two 3 BHK corner homes and two 2 BHK layouts with status rings.',
    narration:
      'Lifting the upper floors reveals the fourth-floor plate. Each level holds four homes—two spacious three BHK corner residences and two two BHK layouts—outlined by their sample availability status.',
    floor: 4,
    flat: null,
    sunHour: 15.5,
    mode: 'static',
    camPos: [10, 32, 22],
    camTarget: [-0.8, 9.5, 0],
    minDurationMs: 4200,
  },
  {
    id: 'unit-401',
    label: 'Flat 401 · 3 BHK',
    caption:
      '1,240 sq ft sample layout with open living & dining, master suite, and room dimensions.',
    narration:
      'Stepping into Flat 401, a 1,240 square foot three BHK demo layout. Notice the open living and dining zone, master bedroom, kitchen, and projected room dimensions right on the 3D floor plan.',
    floor: 4,
    flat: 'A',
    sunHour: 15.5,
    mode: 'static',
    camPos: [-10, 25, 15.5],
    camTarget: [-4.8, 9.3, 3.5],
    minDurationMs: 4200,
  },
  {
    id: 'balcony',
    label: 'Balcony & Golden Hour',
    caption:
      'South-facing balcony sightline overlooking the plaza under warm golden-hour sunlight.',
    narration:
      'From the south-facing balcony, residents overlook the landscaped entrance plaza. Switch between morning, daylight, golden hour, and dusk anytime to study natural daylight across the tower.',
    floor: 4,
    flat: 'A',
    sunHour: 17.4,
    mode: 'balcony',
    camPos: [-4.8, 10.6, 6.8],
    camTarget: [-4.8, 10.4, 24],
    minDurationMs: 4200,
  },
  {
    id: 'wrap',
    label: 'Explore Freely',
    caption:
      'Tour complete — rotate freely, customize finishes, view blueprints, or enquire about any flat.',
    narration:
      'Your guided tour is complete. Feel free to rotate the building, swap interior finishes, open the two-D blueprint, or send an enquiry pre-filled with any unit.',
    floor: 0,
    flat: null,
    sunHour: 17.2,
    mode: 'static',
    camPos: [31, 27, 46],
    camTarget: [-0.8, 9.5, 0],
    minDurationMs: 3600,
  },
];
