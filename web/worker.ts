// Makes the sound off the main thread, so the screen stays responsive.
import { perform } from './engine.ts';
import type { Score } from './neumes.ts';
import { render } from './synth.ts';
import type { InstrumentName } from './synth.ts';

export interface Job { id: number; score: Score; attractions: boolean; ison: boolean; instrument: InstrumentName }

self.onmessage = ({ data }: MessageEvent<Job>) => {
  const samples = render(perform(data.score, { attractions: data.attractions }), data);
  let peak = 1e-9;
  for (const x of samples) peak = Math.max(peak, Math.abs(x));
  for (let i = 0; i < samples.length; i++) samples[i] *= 0.9 / peak;
  self.postMessage({ id: data.id, samples }, { transfer: [samples.buffer] });
};
