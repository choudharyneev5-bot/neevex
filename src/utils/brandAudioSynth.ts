export type MusicalScale = 'pentatonic' | 'major' | 'minor' | 'dorian';
export type SynthMood = 'Warm Pad' | 'Tech Pluck' | 'Deep Pulse';

const SCALE_INTERVALS: Record<MusicalScale, number[]> = {
  pentatonic: [0, 2, 4, 7, 9, 12, 14, 16],
  major: [0, 2, 4, 5, 7, 9, 11, 12],
  minor: [0, 2, 3, 5, 7, 8, 10, 12],
  dorian: [0, 2, 3, 5, 7, 9, 10, 12],
};

export function stepNoteFrequency(scale: MusicalScale, degreeIndex: number, baseMidi = 60): number {
  const intervals = SCALE_INTERVALS[scale] || SCALE_INTERVALS.pentatonic;
  const clamped = Math.abs(degreeIndex) % intervals.length;
  const midi = baseMidi + intervals[clamped];
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function triggerSynthStep(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  freq: number,
  durationSec: number,
  mood: SynthMood
): void {
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  if (mood === 'Warm Pad') {
    osc.type = 'triangle';
    sub.type = 'sine';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, when);
  } else if (mood === 'Tech Pluck') {
    osc.type = 'sawtooth';
    sub.type = 'triangle';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3400, when);
    filter.frequency.exponentialRampToValueAtTime(420, when + durationSec);
  } else {
    osc.type = 'square';
    sub.type = 'sine';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, when);
  }

  osc.frequency.setValueAtTime(freq, when);
  sub.frequency.setValueAtTime(freq * 0.5, when);

  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(0.18, when + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);

  osc.connect(filter);
  sub.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(when);
  sub.start(when);
  osc.stop(when + durationSec + 0.02);
  sub.stop(when + durationSec + 0.02);
}

function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, length, true);

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export async function renderPatternToWav(
  pattern: number[],
  bpm: number,
  scale: MusicalScale,
  mood: SynthMood,
  loops = 2
): Promise<Blob> {
  const sampleRate = 44100;
  const stepSec = 60 / bpm / 2;
  const totalSteps = pattern.length * loops;
  const totalDuration = totalSteps * stepSec + 0.5;
  const offline = new OfflineAudioContext(1, Math.ceil(totalDuration * sampleRate), sampleRate);

  for (let loop = 0; loop < loops; loop++) {
    pattern.forEach((deg, idx) => {
      if (deg <= 0) return;
      const when = (loop * pattern.length + idx) * stepSec;
      const freq = stepNoteFrequency(scale, deg - 1, 57);
      triggerSynthStep(offline, offline.destination, when, freq, stepSec * 0.9, mood);
    });
  }

  const rendered = await offline.startRendering();
  return audioBufferToWavBlob(rendered);
}
