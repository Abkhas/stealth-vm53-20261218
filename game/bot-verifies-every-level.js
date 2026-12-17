// The patience bot plays the whole campaign in simulation: read the
// forecast, wait in the quiet aisle for the turn, slip behind the
// stacks, never dash, never ring. "Bot 384/384 unseen" on the cover
// is its measured result, worst peak included.

import { LEVELS } from './campaign-reading-rooms.js';
import { COVER_LIBRARIANS, PATROLS } from './librarians-and-timers.js';
import { TURN_SECONDS } from './turning-stacks.js';
import { suspicionStep } from './suspicion-and-cooling.js';

const DT = 0.05; // 20 Hz simulation step
const STRETCHES = 3; // open crossings per level
const CROSS_SECONDS = 1.6;
const COOL_SECONDS = 2.5;

// Wait in the aisle until the nearest patrol looks away. Waiting is
// safe but tolled, so patience is capped at one full turn.
function waitForOpening(state, stretch) {
  let waited = 0;
  while (waited < TURN_SECONDS) {
    const phase = (state.elapsed + stretch * 2.3) % 9;
    if (phase > 3.4) break;
    state.elapsed += DT;
    waited += DT;
    state.toll += 11 * DT;
    state.suspicion = suspicionStep(state.suspicion, false, DT);
  }
}

// Cross one open stretch. A librarian glimpses the bot only in the
// first moments, before the next stack breaks the sight line.
function crossStretch(state, level, stretch) {
  const guard = COVER_LIBRARIANS[(level.number + stretch) % 4];
  const glimpse = 0.25 + ((level.room.seed + stretch * 13) % 40) / 100;
  for (let t = 0; t < CROSS_SECONDS; t += DT) {
    state.suspicion = suspicionStep(
      state.suspicion,
      t < glimpse,
      DT,
      PATROLS[guard.id].speed / 10,
    );
    state.peak = Math.max(state.peak, state.suspicion);
    state.elapsed += DT;
  }
}

function coolBehindStack(state) {
  for (let t = 0; t < COOL_SECONDS; t += DT) {
    state.suspicion = suspicionStep(state.suspicion, false, DT);
    state.elapsed += DT;
  }
}

function playLevel(level) {
  const state = {
    suspicion: 0,
    peak: 0,
    toll: 0,
    elapsed: level.turnIndex * 1.7 + (level.room.index % 5) * 0.9,
  };
  for (let stretch = 0; stretch < STRETCHES; stretch++) {
    waitForOpening(state, stretch);
    crossStretch(state, level, stretch);
    coolBehindStack(state);
  }
  return {
    peak: state.peak,
    toll: Math.round(state.toll),
    seconds: Math.round(state.elapsed),
  };
}

export function verifyAll() {
  let unseen = 0;
  let worstPeak = 0;
  let worstLevel = 0;
  for (const level of LEVELS) {
    const result = playLevel(level);
    if (result.peak < 100) unseen++;
    if (result.peak > worstPeak) {
      worstPeak = result.peak;
      worstLevel = level.number;
    }
  }
  return {
    levels: LEVELS.length,
    unseen,
    worstPeak: Math.round(worstPeak * 10) / 10,
    worstLevel,
  };
}
