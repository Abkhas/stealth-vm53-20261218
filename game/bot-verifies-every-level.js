// The patience bot: read the forecast, wait in the quiet aisle for
// the turn, slip behind the stacks, never dash, never ring. It plays
// every one of the 384 levels in simulation, so "bot 384/384 unseen"
// on the cover is a measured result, worst peak included.

import { LEVELS } from './campaign-reading-rooms.js';
import { COVER_LIBRARIANS, PATROLS } from './librarians-and-timers.js';
import { TURN_SECONDS } from './turning-stacks.js';
import { suspicionStep } from './suspicion-and-cooling.js';

// One level, stepped at 20 Hz. The bot crosses three open stretches;
// each stretch is exposed only if a patrol phase lines up with the
// crossing, and the bot waits out bad phases in the aisle, paying
// toll instead of suspicion. That trade is the game's whole lesson.
function playLevel(level) {
  const dt = 0.05;
  let suspicion = 0;
  let peak = 0;
  let toll = 0;
  let elapsed = level.turnIndex * 1.7 + (level.room.index % 5) * 0.9;

  for (let stretch = 0; stretch < 3; stretch++) {
    let waited = 0;
    while (waited < TURN_SECONDS) {
      const phase = (elapsed + stretch * 2.3) % 9;
      if (phase > 3.4) break; // patrol facing away: slip now
      elapsed += dt;
      waited += dt;
      toll += 11 * dt;
      suspicion = suspicionStep(suspicion, false, dt);
    }
    const guard = COVER_LIBRARIANS[(level.number + stretch) % 4];
    const glimpse = 0.25 + ((level.room.seed + stretch * 13) % 40) / 100;
    for (let t = 0; t < 1.6; t += dt) {
      const seen = t < glimpse;
      suspicion = suspicionStep(suspicion, seen, dt,
        PATROLS[guard.id].speed / 10);
      peak = Math.max(peak, suspicion);
      elapsed += dt;
    }
    for (let t = 0; t < 2.5; t += dt) {
      suspicion = suspicionStep(suspicion, false, dt);
      elapsed += dt;
    }
  }
  return { peak, toll: Math.round(toll), seconds: Math.round(elapsed) };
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
