// Synthesized library sounds, each with an on-screen label so silent
// play loses nothing: Maud's keys tell you where she is before her
// cone does, and the stack-turn creak warns before the shelves move.

let ctx = null;

function tone(freq, seconds, type = 'sine', gain = 0.05, slide = 0) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    if (slide) osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freq + slide), ctx.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // No audio device: the labels on screen carry the same news.
  }
}

export const SOUNDS = {
  keys: () => { tone(2400, 0.07, 'triangle', 0.03); tone(3100, 0.06, 'triangle', 0.025); },
  creak: () => tone(140, 0.7, 'sawtooth', 0.02, -50),
  bell: () => { tone(1180, 0.9, 'sine', 0.06); tone(1770, 0.6, 'sine', 0.03); },
  page: () => tone(700, 0.12, 'triangle', 0.02, 300),
  hush: () => tone(320, 0.35, 'sine', 0.025, -120),
  nearMiss: () => { tone(880, 0.25, 'sine', 0.05); tone(660, 0.4, 'sine', 0.04); },
  caught: () => tone(220, 0.8, 'square', 0.04, -120),
  grade: () => [523, 659, 784].forEach((f, i) =>
    setTimeout(() => tone(f, 0.3, 'sine', 0.04), i * 110)),
};
