// Detection the player can recover from. Suspicion climbs inside a
// cone — faster dashing or ringing — and cools at a measured rate
// while hidden. A peak of 70–99% is a near miss: the watch goes
// WARY, Maud hunts the wrong aisle, and the real cat cools behind
// the stacks. That recovery is the game's central promise.

export const COOL_PER_SECOND = 29 / 3; // 76% down to 18% in six seconds
export const NEAR_MISS_LOW = 70;
const SEEN_RATE = 26; // suspicion per second inside a cone

export function suspicionStep(state, seen, dt, loud = 0) {
  if (seen) {
    return Math.min(100, state + (SEEN_RATE + loud) * dt);
  }
  return Math.max(0, state - COOL_PER_SECOND * dt);
}

export function isNearMiss(peak) {
  return peak >= NEAR_MISS_LOW && peak < 100;
}

// The printed curve, measured by running the step function itself,
// so the cover claim and the code cannot drift apart.
export function recoveryCurve(from = 76, seconds = 6) {
  let value = from;
  const stepSeconds = 0.05;
  for (let t = 0; t < seconds; t += stepSeconds) {
    value = suspicionStep(value, false, stepSeconds);
  }
  return {
    from,
    to: Math.round(value),
    seconds,
  };
}

export function gradeFor({ peak, seconds, par, toll, caught }) {
  if (caught) {
    return 'CAUGHT';
  }
  if (peak < 30 && seconds <= par && toll === 0) {
    return 'S · UNSEEN';
  }
  if (peak < 55 && seconds <= par * 1.3) {
    return 'A · QUIET';
  }
  if (peak < NEAR_MISS_LOW) {
    return 'B · NOTICED';
  }
  return 'C · NEAR MISS';
}
