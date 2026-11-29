/** Small sensory feedback: vibration where supported (Android) and soft synthesized sounds. */
let ctx: AudioContext | null = null;
let soundOn = true;
export const setSound = (on: boolean) => { soundOn = on; };

export const buzz = (pattern: number | number[] = 12) => {
  try { navigator.vibrate?.(pattern); } catch { /* not supported (e.g. iPhone) */ }
};

function tone(freq: number, start: number, dur: number, gain = 0.08, type: OscillatorType = 'sine') {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime + start);
  g.gain.setValueAtTime(0, ctx.currentTime + start);
  g.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.05);
}

function ready(): boolean {
  if (!soundOn) return false;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return true;
  } catch { return false; }
}

export const sound = {
  pop() { if (ready()) tone(520, 0, 0.12, 0.06, 'triangle'); },
  done() { if (ready()) { tone(660, 0, 0.18); tone(880, 0.09, 0.22); tone(1320, 0.18, 0.3, 0.05); } },
  whoosh() { if (ready()) { tone(300, 0, 0.15, 0.04, 'triangle'); tone(220, 0.06, 0.18, 0.03, 'triangle'); } },
  soft() { if (ready()) tone(392, 0, 0.25, 0.04); },
};
