// Plays one sound at a time: a melody or an ἴσον. It knows beats and nothing of the page, and whoever uses it learns
// nothing of the browser, so a phone's own player can take its place behind the same functions.
import { SAMPLE_RATE } from '../src/sound.ts';
import { audio } from './audio.ts';
import { sounding } from './phone.ts';
import type { Job, Reply, Request } from './worker.ts';

/** Choir, ίσον and echo together reach about 2.4 before this. */
const LEVEL = 0.4;
/** Each is about two seconds long. */
const CHUNKS_AHEAD = 3;
const FADE_SECONDS = 0.03;

export interface Listener {
  /** The beat that is heard now, about sixty times a second. */
  at?: (beat: number) => void;
  /** The sound is over, or could not be made. A call of `end` does not come here. */
  over: (failed: boolean) => void;
}
interface Playback { id: number; out: GainNode; tempo: number; listener: Listener; startsAt: number; until: number; paused: boolean; complete: boolean }

let current: Playback | undefined;
let lastId = 0;
const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
const ask = (request: Request) => worker.postMessage(request);

export const state = (): 'none' | 'playing' | 'paused' => (!current ? 'none' : current.paused ? 'paused' : 'playing');

/** Must be called inside a tap, or the phone keeps it silent. */
export function start(job: Job, listener: Listener, loudness = 1) {
  end();
  void audio().resume();
  const out = new GainNode(audio(), { gain: LEVEL * loudness });
  out.connect(audio().destination);
  current = { id: ++lastId, out, tempo: job.performance.tempo, listener, startsAt: 0, until: 0, paused: false, complete: false };
  ask({ id: current.id, job });
  for (let i = 1; i < CHUNKS_AHEAD; i++) ask({ id: current.id });
  sounding(true);
}

/** Holds the sound exactly where it is. */
export function pause() {
  if (!current || current.paused) return;
  current.paused = true;
  void audio().suspend();
  sounding(false);
}

export function resume() {
  if (!current?.paused) return;
  current.paused = false;
  void audio().resume();
  sounding(true);
  if (current.until) follow(current);
}

export function end() {
  if (!current) return;
  const { out, paused } = current;
  current = undefined;
  sounding(false);
  if (paused) { out.disconnect(); return; }
  out.gain.setTargetAtTime(0, audio().currentTime, FADE_SECONDS / 4);
  setTimeout(() => out.disconnect(), FADE_SECONDS * 1000 * 3);
}

function finish(playback: Playback, failed: boolean) {
  end();
  playback.listener.over(failed);
}

function follow(playback: Playback) {
  if (playback !== current || playback.paused) return;
  const { startsAt, tempo, listener } = playback, { currentTime, outputLatency = 0 } = audio();
  listener.at?.(Math.max(0, ((currentTime - startsAt - outputLatency) * tempo) / 60));
  requestAnimationFrame(() => follow(playback));
}

worker.onmessage = ({ data: { id, samples } }: MessageEvent<Reply>) => {
  const playback = current;
  if (!playback || id !== playback.id) return; // ended meanwhile
  if (!samples) {
    playback.complete = true;
    // On a slow phone the last stretch may have ended before this was known.
    if (audio().currentTime >= playback.until) finish(playback, false);
    return;
  }
  const { out } = playback, context = audio();
  const buffer = context.createBuffer(1, samples.length, SAMPLE_RATE);
  buffer.copyToChannel(samples, 0);
  const source = new AudioBufferSourceNode(context, { buffer });
  source.connect(out);
  const first = playback.until === 0;
  const soonest = Math.ceil((context.currentTime + (first ? 0.05 : 0)) * SAMPLE_RATE) / SAMPLE_RATE;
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
