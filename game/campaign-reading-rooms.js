// Campaign data for THE TURNING STACKS. Forty-eight reading rooms,
// each visited under eight different stack turns, gives the 384
// levels printed on the cover. Every headline count is summed from
// the tables below by tools/verify.mjs rather than typed twice.

const WINGS = [
  'Vellum',
  'Atlas',
  'Marginalia',
  'Index',
  'Errata',
  'Colophon',
];
const ROOM_KINDS = [
  'Reading Room',
  'Map Vault',
  'Poetry Stack',
  'Law Alcove',
  'Botany Bay',
  'Music Loft',
  'Astronomy Nook',
  'Children\'s Corner',
];

// Cover the cat can hide behind or inside: twenty kinds, each drawn
// on the floor and each able to break a librarian's sight line.
export const COVER_KINDS = [
  'turning stack',
  'quiet aisle',
  'atlas table',
  'card catalogue',
  'reading carrel',
  'book trolley',
  'globe stand',
  'ladder rail',
  'curtain nook',
  'return bin',
  'folio press',
  'ink cabinet',
  'scroll rack',
  'dictionary plinth',
  'newspaper frame',
  'coat stand',
  'potted fern',
  'fireplace screen',
  'window seat',
  'archive crate',
];

// The eight turns in order. `aisle` is where the safe teal band sits
// as a fraction of the room; `shelfShift` nudges the stacks. The
// forecast prints the next turn before it happens, so the moving
// hazard stays plannable instead of surprising.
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
      // Deterministic dressing per room: richer rooms hide more
      // folio value and give the watch more shifts to learn.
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
      medals: 3, // unseen, under par, folio kept whole
      parSeconds: 46 + ((room.index + turn * 3) % 18),
    });
  }
}

const sumRooms = (pick) =>
  ROOMS.reduce((sum, room) => sum + pick(room), 0) * STACK_TURNS.length;

export const TOTALS = {
  rooms: ROOMS.length,
  turns: STACK_TURNS.length,
  levels: LEVELS.length,
  medals: LEVELS.reduce((sum, level) => sum + level.medals, 0),
  coverKinds: COVER_KINDS.length,
  hides: sumRooms((room) => room.hides),
  shifts: sumRooms((room) => room.shifts),
  folioDollars: sumRooms((room) => room.folioDollars),
};

export function levelAt(number) {
  const clamped = Math.max(1, Math.min(TOTALS.levels, number));
  return LEVELS[clamped - 1];
}
