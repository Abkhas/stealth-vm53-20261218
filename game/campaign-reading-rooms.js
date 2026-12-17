// The campaign, counted from data: 48 reading rooms, each played
// under 8 stack turns. Every number printed on the cover is summed
// from these tables by tools/verify.mjs, never typed by hand twice.

const WINGS = ['Vellum', 'Atlas', 'Marginalia', 'Index', 'Errata', 'Colophon'];
const ROOM_KINDS = [
  'Reading Room', 'Map Vault', 'Poetry Stack', 'Law Alcove',
  'Botany Bay', 'Music Loft', 'Astronomy Nook', 'Children\'s Corner',
];

// Twenty kinds of cover a player can actually hide behind or inside.
// Each one is drawn on the floor and blocks a librarian's cone.
export const COVER_KINDS = [
  'turning stack', 'quiet aisle', 'atlas table', 'card catalogue',
  'reading carrel', 'book trolley', 'globe stand', 'ladder rail',
  'curtain nook', 'return bin', 'folio press', 'ink cabinet',
  'scroll rack', 'dictionary plinth', 'newspaper frame', 'coat stand',
  'potted fern', 'fireplace screen', 'window seat', 'archive crate',
];

// Eight stack turns: which aisle is quiet, and how the shelves sit.
// The forecast prints the next turn before it happens, so the moving
// hazard is plannable at a glance instead of a surprise.
export const STACK_TURNS = [
  { name: 'North Aisle', aisle: 0.16, shelfShift: 0 },
  { name: 'East Aisle', aisle: 0.30, shelfShift: 1 },
  { name: 'Reading Aisle', aisle: 0.44, shelfShift: 2 },
  { name: 'Quiet Aisle', aisle: 0.56, shelfShift: 3 },
  { name: 'South Aisle', aisle: 0.68, shelfShift: 2 },
  { name: 'West Aisle', aisle: 0.80, shelfShift: 1 },
  { name: 'Return Aisle', aisle: 0.62, shelfShift: 0 },
  { name: 'Closing Aisle', aisle: 0.38, shelfShift: 3 },
];

export const ROOMS = [];
for (let wing = 0; wing < WINGS.length; wing++) {
  for (let kind = 0; kind < ROOM_KINDS.length; kind++) {
    const index = wing * ROOM_KINDS.length + kind;
    ROOMS.push({
      index,
      name: `${WINGS[wing]} ${ROOM_KINDS[kind]}`,
      // Deterministic per-room dressing: hides and shifts grow with
      // the room, folio value is priced off the room's rarity.
      hides: 8 + ((index * 7) % 9),
      shifts: 3 + (index % 4),
      folioDollars: 720 + index * 15,
      seed: 1000 + index * 37,
    });
  }
}

export const LEVELS = [];
for (const room of ROOMS) {
  for (let turn = 0; turn < STACK_TURNS.length; turn++) {
    LEVELS.push({
      number: room.index * STACK_TURNS.length + turn + 1,
      room,
      turn: STACK_TURNS[turn],
      turnIndex: turn,
      // Three medals a level: unseen, under par, folio kept whole.
      medals: 3,
      parSeconds: 46 + ((room.index + turn * 3) % 18),
    });
  }
}

export const TOTALS = {
  rooms: ROOMS.length,
  turns: STACK_TURNS.length,
  levels: LEVELS.length,
  medals: LEVELS.reduce((sum, level) => sum + level.medals, 0),
  coverKinds: COVER_KINDS.length,
  hides: ROOMS.reduce((sum, room) => sum + room.hides, 0)
    * STACK_TURNS.length,
  shifts: ROOMS.reduce((sum, room) => sum + room.shifts, 0)
    * STACK_TURNS.length,
  folioDollars: ROOMS.reduce((sum, room) => sum + room.folioDollars, 0)
    * STACK_TURNS.length,
};

export function levelAt(number) {
  const clamped = Math.max(1, Math.min(TOTALS.levels, number));
  return LEVELS[clamped - 1];
}
