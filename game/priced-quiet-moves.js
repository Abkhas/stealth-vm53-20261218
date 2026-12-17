// No free safe move. Waiting tolls the folio by the second, the
// return bell buys stillness with silence, and a folio carried
// through a red cone bleeds value while it is seen. The strip under
// the scene prints all three prices side by side.

export const PRICES = {
  // Inside the quiet aisle before the turn: free of eyes, briefly.
  slipSeen: 0,
  // The folio's buyer cools by the second while you wait.
  waitTollPerSecond: 11,
  waitSeconds: 4,
  // Ringing pauses the stacks and turns every head toward you.
  bellSeen: 84,
  bellNoiseTiles: 5,
  bellPauseSeconds: 6,
  // Dashing across open floor is fast, loud and priced in suspicion.
  dashSeenPerSecond: 38,
  // Two bookmarks a level; each turns one librarian away.
  bookmarks: 2,
  // A folio seen in a cone is "handled": value bleeds while exposed.
  handledLossPerSecond: 18,
};

export function waitToll(seconds = PRICES.waitSeconds) {
  return Math.round(PRICES.waitTollPerSecond * seconds);
}

export function nextMoves(folioDollars) {
  return [
    {
      key: '1',
      name: 'SLIP NOW',
      line: `seen +${PRICES.slipSeen}% · keep $${folioDollars.toLocaleString()}`,
      note: 'aisle holds 2.6 s',
    },
    {
      key: '2',
      name: 'WAIT A TURN',
      line: `toll −$${waitToll()} · Maud resets`,
      note: 'next aisle east',
    },
    {
      key: '3',
      name: 'RING THE BELL',
      line: `seen +${PRICES.bellSeen}% · noise ${PRICES.bellNoiseTiles}`,
      note: `stacks pause ${PRICES.bellPauseSeconds}.0 s`,
    },
  ];
}

export const TRICKS = [
  ['E', 'lift the folio', 'hands full, slower'],
  ['Q', 'throw a bookmark ×2', 'one head turns'],
  [
    'F',
    'ring return bell',
    `seen +${PRICES.bellSeen}% · noise ${PRICES.bellNoiseTiles}`,
  ],
  ['Shift', 'dash', `seen +${PRICES.dashSeenPerSecond}%/s`],
  ['Space', 'wait', `toll −$${PRICES.waitTollPerSecond}/s`],
];
