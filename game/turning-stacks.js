// The moving second hazard: the stacks themselves turn. Every twelve
// seconds the shelves swing to their next arrangement and the quiet
// aisle (the teal band where you are hidden) slides with them. The
// forecast is always printed, and the next shelf positions are drawn
// as dashed ghosts, so the hazard is plannable at a glance.

import { STACK_TURNS } from './campaign-reading-rooms.js';

export const TURN_SECONDS = 12;
export const AISLE_HALF_WIDTH = 34;

export function turnAt(elapsed, startTurn = 3) {
  const step = Math.floor(elapsed / TURN_SECONDS);
  const index = (startTurn + step) % STACK_TURNS.length;
  const nextIndex = (index + 1) % STACK_TURNS.length;
  return {
    index,
    nextIndex,
    current: STACK_TURNS[index],
    next: STACK_TURNS[nextIndex],
    // Seconds until the stacks turn: the number on the red pill.
    inSeconds: TURN_SECONDS - (elapsed % TURN_SECONDS),
    // 0..1 through this turn, for the forecast progress bar.
    progress: (elapsed % TURN_SECONDS) / TURN_SECONDS,
  };
}

// The quiet aisle is a diagonal teal band. Its centre line crosses the
// room at the turn's aisle fraction; inside the band you are hidden
// unless a librarian is close enough to hear your page turn.
export function aisleCentreX(turn, bounds, y) {
  const t = (y - bounds.y) / bounds.h;
  return bounds.x + (turn.aisle + (t - 0.5) * 0.22) * bounds.w;
}

export function inQuietAisle(turn, bounds, x, y) {
  return Math.abs(x - aisleCentreX(turn, bounds, y)) <= AISLE_HALF_WIDTH;
}

// Shelf blocks for a turn: eight large stacks, nothing else cluttering
// the floor. Positions shift with the turn so routes open and seal.
export function shelfBlocks(turn, bounds) {
  const shift = turn.shelfShift * 14;
  const raw = [
    [0.06, 0.10, 0.20, 0.09], [0.34, 0.10, 0.20, 0.09],
    [0.62, 0.10, 0.20, 0.09], [0.06, 0.42, 0.20, 0.09],
    [0.62, 0.42, 0.20, 0.09], [0.06, 0.74, 0.20, 0.09],
    [0.34, 0.74, 0.20, 0.09], [0.62, 0.74, 0.20, 0.09],
  ];
  return raw.map(([fx, fy, fw, fh], i) => ({
    x: bounds.x + fx * bounds.w + (i % 2 ? shift : -shift),
    y: bounds.y + fy * bounds.h,
    w: fw * bounds.w,
    h: fh * bounds.h,
    kind: i,
  }));
}

export function insideBlock(blocks, x, y, pad = 0) {
  return blocks.some((b) => x >= b.x - pad && x <= b.x + b.w + pad
    && y >= b.y - pad && y <= b.y + b.h + pad);
}

// Line of sight: sample the segment; a shelf between eyes and player
// means hidden, however red the cone looks on the floor.
export function sightBlocked(blocks, x1, y1, x2, y2) {
  const steps = 24;
  for (let i = 2; i < steps - 1; i++) {
    const t = i / steps;
    if (insideBlock(blocks, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) {
      return true;
    }
  }
  return false;
}
