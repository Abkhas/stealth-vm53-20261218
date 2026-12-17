// The second hazard is the room itself. Every twelve seconds the
// stacks swing to their next arrangement and the quiet aisle — the
// teal band where the cat is hidden — slides with them. The next
// positions are drawn dashed, so the turn is forecast, not sprung.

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
    inSeconds: TURN_SECONDS - (elapsed % TURN_SECONDS),
    progress: (elapsed % TURN_SECONDS) / TURN_SECONDS,
  };
}

// The aisle is a diagonal band; its centre crosses the room at the
// turn's aisle fraction. Inside the band the cat is hidden unless a
// librarian stands close enough to hear a page turn.
export function aisleCentreX(turn, bounds, y) {
  const t = (y - bounds.y) / bounds.h;
  return bounds.x + (turn.aisle + (t - 0.5) * 0.22) * bounds.w;
}

export function inQuietAisle(turn, bounds, x, y) {
  return Math.abs(x - aisleCentreX(turn, bounds, y)) <= AISLE_HALF_WIDTH;
}

// Eight large stacks per turn and nothing else cluttering the floor.
// Their shift per turn opens some routes and seals others.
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

// Sight is sampled along the segment: a shelf between eyes and cat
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
