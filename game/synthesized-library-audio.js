// Synthesized library sounds, each paired with an on-screen label
// so silent play loses nothing. Maud's keys announce her before her
// cone arrives; the stack creak warns before the shelves move.

let audioCtx = null;

function tone({ freq, seconds, type = 'sine', gain = 0.05, slide = 0 }) {
  try {
    audioCtx = audioCtx
      || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freq + slide),
        audioCtx.currentTime + seconds,
      );
    }
    amp.gain.setValueAtTime(gain, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(
      0.0001, audioCtx.currentTime + seconds);
    osc.connect(amp);
    amp.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + seconds);
  } catch {
    // No audio device: the labels on screen carry the same news.
  }
}

export const SOUNDS = {
  keys() {
    tone({ freq: 2400, seconds: 0.07, type: 'triangle', gain: 0.03 });
    tone({ freq: 3100, seconds: 0.06, type: 'triangle', gain: 0.025 });
  },
  creak() {
    tone({ freq: 140, seconds: 0.7, type: 'sawtooth', gain: 0.02, slide: -50 });
  },
  bell() {
    tone({ freq: 1180, seconds: 0.9, gain: 0.06 });
    tone({ freq: 1770, seconds: 0.6, gain: 0.03 });
  },
  page() {
    tone({ freq: 700, seconds: 0.12, type: 'triangle', gain: 0.02, slide: 300 });
  },
  hush() {
    tone({ freq: 320, seconds: 0.35, gain: 0.025, slide: -120 });
  },
  nearMiss() {
    tone({ freq: 880, seconds: 0.25, gain: 0.05 });
    tone({ freq: 660, seconds: 0.4, gain: 0.04 });
  },
  caught() {
    tone({ freq: 220, seconds: 0.8, type: 'square', gain: 0.04, slide: -120 });
  },
  grade() {
    [523, 659, 784].forEach((freq, i) => {
      setTimeout(() => tone({ freq, seconds: 0.3, gain: 0.04 }), i * 110);
    });
  },
};
