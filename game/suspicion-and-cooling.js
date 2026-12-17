// Detection you can recover from. Suspicion rises inside a cone,
// faster when you dash or ring, and cools at a measured rate while
// you are hidden. Peaking at 70-99% is a near miss: the watch goes
// WARY and a ghost marks where Maud thinks you are, wrong aisle and
// all, while the real you cools down behind the stacks.

export const COOL_PER_SECOND = 29 / 3; // 76% -> 18% in six seconds
export const NEAR_MISS_LOW = 70;

export function suspicionStep(state, seen, dt, loud = 0) {
  if (seen) {
    const rate = 26 + loud;
    return Math.min(100, state + rate * dt);
  }
  return Math.max(0, state - COOL_PER_SECOND * dt);
}

export function isNearMiss(peak) {
  return peak >= NEAR_MISS_LOW && peak < 100;
}

// The curve printed on the cover, measured by running the step
// function, so the claim and the code cannot drift apart.
export function recoveryCurve(from = 76, seconds = 6) {
  let value = from;
  const dt = 0.05;
  for (let t = 0; t < seconds; t += dt) {
    value = suspicionStep(value, false, dt);
  }
  return { from, to: Math.round(value), seconds };
}

export function gradeFor({ peak, seconds, par, toll, caught }) {
  if (caught) return 'CAUGHT';
  if (peak < 30 && seconds <= par && toll === 0) return 'S · UNSEEN';
  if (peak < 55 && seconds <= par * 1.3) return 'A · QUIET';
  if (peak < NEAR_MISS_LOW) return 'B · NOTICED';
  return 'C · NEAR MISS';
}
