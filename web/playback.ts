// Plays one sound at a time: a melody or an ἴσον. It knows beats and nothing of the page.
import { SAMPLE_RATE } from '../src/synth.ts';
import { sounding } from './phone.ts';
import type { Job, Reply, Request } from './worker.ts';

/** Choir, ίσον and echo together reach about 2.4 before this. */
const LEVEL = 0.4;
/** Each is about two seconds long. */
const CHUNKS_AHEAD = 3;
const FADE_SECONDS = 0.03;

export interface Listener {
  /** The beat that is heard now, about sixty times a second. */
  at?: (beat: number, context: AudioContext) => void;
  /** The sound is over, or could not be made. A call of `end` does not come here. */
  over: (failed: boolean) => void;
}
interface Playback { id: number; audio: AudioContext; out: GainNode; tempo: number; listener: Listener; startsAt: number; until: number; paused: boolean; complete: boolean }

let context: AudioContext | undefined;
let current: Playback | undefined;
let lastId = 0;
const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
const ask = (request: Request) => worker.postMessage(request);

export const state = (): 'none' | 'playing' | 'paused' => (!current ? 'none' : current.paused ? 'paused' : 'playing');

/** Must be called inside a tap, or the phone keeps it silent. */
export function start(job: Job, listener: Listener, loudness = 1) {
  end();
  context ??= new AudioContext({ sampleRate: SAMPLE_RATE }); // the same rate, so stretches join without a click
  void context.resume();
  const out = new GainNode(context, { gain: LEVEL * loudness });
  out.connect(context.destination);
  current = { id: ++lastId, audio: context, out, tempo: job.performance.tempo, listener, startsAt: 0, until: 0, paused: false, complete: false };
  ask({ id: current.id, job });
  for (let i = 1; i < CHUNKS_AHEAD; i++) ask({ id: current.id });
  sounding(true);
}

/** Holds the sound exactly where it is. */
export function pause() {
  if (!current || current.paused) return;
  current.paused = true;
  void current.audio.suspend();
  sounding(false);
}

export function resume() {
  if (!current?.paused) return;
  current.paused = false;
  void current.audio.resume();
  sounding(true);
  if (current.until) follow(current);
}

export function end() {
  if (!current) return;
  const { out, audio, paused } = current;
  current = undefined;
  sounding(false);
  if (paused) { out.disconnect(); return; }
  out.gain.setTargetAtTime(0, audio.currentTime, FADE_SECONDS / 4);
  setTimeout(() => out.disconnect(), FADE_SECONDS * 1000 * 3);
}

function finish(playback: Playback, failed: boolean) {
  end();
  playback.listener.over(failed);
}

function follow(playback: Playback) {
  if (playback !== current || playback.paused) return;
  const { audio, startsAt, tempo, listener } = playback;
  listener.at?.(Math.max(0, ((audio.currentTime - startsAt - (audio.outputLatency || 0)) * tempo) / 60), audio);
  requestAnimationFrame(() => follow(playback));
}

worker.onmessage = ({ data: { id, samples } }: MessageEvent<Reply>) => {
  const playback = current;
  if (!playback || id !== playback.id) return; // ended meanwhile
  if (!samples) { playback.complete = true; return; }
  const { audio, out } = playback;
  const buffer = audio.createBuffer(1, samples.length, SAMPLE_RATE);
  buffer.copyToChannel(samples, 0);
  const source = new AudioBufferSourceNode(audio, { buffer });
  source.connect(out);
  const first = playback.until === 0;
  const soonest = Math.ceil((audio.currentTime + (first ? 0.05 : 0)) * SAMPLE_RATE) / SAMPLE_RATE;
  const at = Math.max(playback.until, soonest);
  // If the phone was too slow there is a gap, and the playhead waits with the sound.
  playback.startsAt += at - playback.until;
  playback.until = at + buffer.duration;
  const last = playback.until;
  source.onended = () => {
    if (playback !== current) return;
    if (!playback.complete) ask({ id });
    else if (last === playback.until) finish(playback, false);
  };
  source.start(at);
  if (first) follow(playback);
};
worker.onerror = () => { if (current) finish(current, true); };
