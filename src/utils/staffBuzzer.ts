/**
 * Synthesized Zomato-style kitchen alert bell/buzzer using Web Audio API.
 * Requires zero external MP3 assets and cuts clearly through kitchen noise.
 */

let sharedAudioCtx: AudioContext | null = null;
let buzzerIntervalId: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export async function unlockStaffAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export function isStaffAudioReady(): boolean {
  return Boolean(sharedAudioCtx && sharedAudioCtx.state === 'running');
}

function triggerTone(
  ctx: AudioContext,
  destination: AudioNode,
  frequency: number,
  startTime: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'triangle'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * Plays one loud, unmistakable Zomato-style restaurant partner chime/buzzer burst.
 */
export async function playZomatoBuzzerBurst(): Promise<boolean> {
  const unlocked = await unlockStaffAudio();
  const ctx = getAudioContext();
  if (!unlocked || !ctx) return false;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-12, ctx.currentTime);
  compressor.knee.setValueAtTime(10, ctx.currentTime);
  compressor.ratio.setValueAtTime(6, ctx.currentTime);
  compressor.attack.setValueAtTime(0.003, ctx.currentTime);
  compressor.release.setValueAtTime(0.15, ctx.currentTime);
  compressor.connect(ctx.destination);

  const now = ctx.currentTime + 0.02;

  // Bright urgent double-chime + harmonic kitchen bell cadence
  const pattern: Array<{ offset: number; freq: number; dur: number }> = [
    { offset: 0.0, freq: 1174.66, dur: 0.22 }, // D6
    { offset: 0.16, freq: 1479.98, dur: 0.24 }, // F#6
    { offset: 0.34, freq: 1760.0, dur: 0.36 }, // A6
    { offset: 0.72, freq: 1174.66, dur: 0.22 }, // D6
    { offset: 0.88, freq: 1479.98, dur: 0.24 }, // F#6
    { offset: 1.06, freq: 1760.0, dur: 0.42 }, // A6
  ];

  for (const note of pattern) {
    // Fundamental sharp sawtooth-filtered edge for high audibility
    triggerTone(ctx, compressor, note.freq, now + note.offset, note.dur, 0.42, 'triangle');
    // Bright bell overtone
    triggerTone(
      ctx,
      compressor,
      note.freq * 1.5,
      now + note.offset,
      note.dur * 0.75,
      0.16,
      'sine'
    );
    // Crisp percussive attack layer
    triggerTone(
      ctx,
      compressor,
      note.freq * 0.5,
      now + note.offset,
      note.dur * 0.65,
      0.22,
      'square'
    );
  }

  return true;
}

export function startContinuousBuzzer(): void {
  if (typeof window === 'undefined') return;
  if (buzzerIntervalId !== null) return;

  void playZomatoBuzzerBurst();
  buzzerIntervalId = window.setInterval(() => {
    void playZomatoBuzzerBurst();
  }, 1900);
}

export function stopContinuousBuzzer(): void {
  if (typeof window === 'undefined') return;
  if (buzzerIntervalId !== null) {
    window.clearInterval(buzzerIntervalId);
    buzzerIntervalId = null;
  }
}
