let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(on: boolean) {
  enabled = on;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  if (!enabled) return;
  try {
    ctx ??= new AudioContext();
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    /* audio unavailable */
  }
}

export const sfx = {
  click: () => tone(660, 0, 0.06, 'triangle', 0.06),
  run: () => tone(520, 0, 0.08, 'triangle', 0.07),
  pass: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle', 0.1)),
  fail: () => {
    tone(330, 0, 0.14, 'sine', 0.1);
    tone(262, 0.12, 0.2, 'sine', 0.1);
  },
  star: (i: number) => tone(880 + i * 220, 0, 0.18, 'triangle', 0.08),
  unlock: () => [392, 523, 659].forEach((f, i) => tone(f, i * 0.07, 0.18, 'square', 0.04)),
};
