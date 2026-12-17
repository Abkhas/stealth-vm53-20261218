// The watch. Sixteen librarian kinds staff the campaign; four of
// them patrol the cover room, each with a silhouette, a hat, a tool
// and a printed timer, so the player learns people, not cones.

export const LIBRARIAN_KINDS = [
  'Head Librarian',
  'Returns Clerk',
  'Atlas Keeper',
  'Night Porter',
  'Cataloguer',
  'Binder',
  'Map Curator',
  'Poetry Warden',
  'Law Clerk',
  'Botanist',
  'Music Keeper',
  'Astronomer',
  'Storyteller',
  'Archivist',
  'Ink Master',
  'Closing Bell Ringer',
];

// Cover-room four. `state` plus `timer` is the live readout printed
// beside each name: what she is doing and when that changes.
export const COVER_LIBRARIANS = [
  {
    id: 'maud',
    name: 'Maud Vellum',
    role: 'Head Librarian',
    hat: 'tall',
    coat: '#7a1f2b',
    skin: '#f2c49b',
    tool: 'keys',
    state: 'losing interest',
    wary: 76,
    timer: 2.6,
    cue: 'keys jingle',
    x: 0.68,
    y: 0.30,
    angle: 2.55,
  },
  {
    id: 'otto',
    name: 'Otto Fenn',
    role: 'Returns Clerk',
    hat: 'flat',
    coat: '#20504a',
    skin: '#c98a5e',
    tool: 'trolley',
    state: 'dozing',
    wary: 12,
    timer: 0.8,
    cue: 'trolley wheel squeaks',
    x: 0.24,
    y: 0.72,
    angle: -0.5,
  },
  {
    id: 'priya',
    name: 'Priya Quill',
    role: 'Cataloguer',
    hat: 'scarf',
    coat: '#274690',
    skin: '#8a5a3b',
    tool: 'cards',
    state: 'looks away',
    wary: 34,
    timer: 1.4,
    cue: 'cards riffle',
    x: 0.44,
    y: 0.20,
    angle: 0.55,
  },
  {
    id: 'silas',
    name: 'Silas Rook',
    role: 'Night Porter',
    hat: 'cap',
    coat: '#4a3566',
    skin: '#e8b48c',
    tool: 'bell',
    state: 'turns',
    wary: 48,
    timer: 1.4,
    cue: 'bell rope creaks',
    x: 0.84,
    y: 0.70,
    angle: -2.2,
  },
];

// Patrol rectangles a player can memorise, with cone reach and
// spread per librarian. Maud is fast and patient; Otto is neither.
export const PATROLS = {
  maud: { speed: 34, pause: 1.8, cone: 128, spread: 0.52 },
  otto: { speed: 20, pause: 3.2, cone: 104, spread: 0.48 },
  priya: { speed: 27, pause: 2.2, cone: 112, spread: 0.50 },
  silas: { speed: 30, pause: 1.4, cone: 120, spread: 0.50 },
};

const LOOPS = {
  maud: [[0.58, 0.22], [0.86, 0.22], [0.86, 0.48], [0.58, 0.48]],
  otto: [[0.14, 0.62], [0.38, 0.62], [0.38, 0.86], [0.14, 0.86]],
  priya: [[0.30, 0.14], [0.52, 0.14], [0.52, 0.38], [0.30, 0.38]],
  silas: [[0.66, 0.60], [0.90, 0.60], [0.90, 0.88], [0.66, 0.88]],
};

export function patrolLoop(id, bounds) {
  return LOOPS[id].map(([fx, fy]) => [
    bounds.x + fx * bounds.w,
    bounds.y + fy * bounds.h,
  ]);
}
