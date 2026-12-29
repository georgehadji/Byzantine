// Makes the sound off the main thread, one stretch per request, so a long piece never fills the memory.
import { perform } from '../src/engine.ts';
import type { Score } from '../src/neumes.ts';
import { renderChunks } from '../src/synth.ts';
import type { InstrumentName } from '../src/synth.ts';

export interface Job { score: Score; attractions: boolean; ison: boolean; instrument: InstrumentName }
/** A request with a job starts it; one without asks for the next stretch. */
export interface Request { id: number; job?: Job }
/** No samples means the piece is over. */
export interface Reply { id: number; samples?: Float32Array<ArrayBuffer> }

let chunks: Generator<Float32Array<ArrayBuffer>> | undefined;

self.onmessage = ({ data: { id, job } }: MessageEvent<Request>) => {
  if (job) chunks = renderChunks(perform(job.score, { attractions: job.attractions }), job);
  const samples: Float32Array<ArrayBuffer> | undefined = chunks?.next().value;
  self.postMessage({ id, samples } satisfies Reply, { transfer: samples ? [samples.buffer] : [] });
};
