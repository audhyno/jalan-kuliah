import { create } from 'zustand';

let ctx: AudioContext | null = null;
const getCtx = () => {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};

/** Bunyi lonceng singkat (tiga nada naik) */
export function playChime() {
  try {
    const c = getCtx();
    const t0 = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = t0 + i * 0.16;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + 1);
    });
  } catch {
    /* audio tidak tersedia */
  }
}

export type NoiseType = 'white' | 'pink' | 'brown' | 'rain';

export const NOISE_LABELS: Record<NoiseType, string> = {
  white: 'White noise',
  pink: 'Pink noise',
  brown: 'Brown noise',
  rain: 'Hujan',
};

function makeNoiseBuffer(c: AudioContext, type: NoiseType) {
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'white') data[i] = white * 0.3;
      else if (type === 'pink' || type === 'rain') {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        data[i] = pink * 0.08;
        if (type === 'rain' && Math.random() < 0.0009) data[i] += (Math.random() * 2 - 1) * 0.5;
      } else {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 2.5;
      }
    }
  }
  return buf;
}

let source: AudioBufferSourceNode | null = null;
let gainNode: GainNode | null = null;

interface AmbientState {
  playing: NoiseType | null;
  volume: number;
  play: (type: NoiseType) => void;
  stop: () => void;
  setVolume: (v: number) => void;
}

export const useAmbient = create<AmbientState>((set, get) => ({
  playing: null,
  volume: 0.5,
  play: (type) => {
    const c = getCtx();
    source?.stop();
    source = c.createBufferSource();
    source.buffer = makeNoiseBuffer(c, type);
    source.loop = true;
    gainNode = c.createGain();
    gainNode.gain.value = get().volume;
    if (type === 'rain') {
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2400;
      source.connect(filter).connect(gainNode).connect(c.destination);
    } else {
      source.connect(gainNode).connect(c.destination);
    }
    source.start();
    set({ playing: type });
  },
  stop: () => {
    source?.stop();
    source = null;
    set({ playing: null });
  },
  setVolume: (v) => {
    if (gainNode) gainNode.gain.value = v;
    set({ volume: v });
  },
}));
