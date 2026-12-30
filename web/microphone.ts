// Hears the singer. The sound is measured on the phone and kept nowhere.
import { pitchOf, windowFor } from '../src/pitch.ts';
import { audio } from './audio.ts';

let stream: MediaStream | undefined;
let ear: AnalyserNode | undefined;
let sound = new Float32Array(0);

/** Asks for the microphone. False if the user, or the phone, says no. */
export async function openMicrophone(): Promise<boolean> {
  if (stream) return true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // These are made for speech: they bend a held note, and on a phone they turn music into a call.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    return true;
  } catch { return false; }
}

export function closeMicrophone() {
  for (const track of stream?.getTracks() ?? []) track.stop();
  stream = undefined;
  ear = undefined;
}

/** The pitch that is sung now, in Hz. */
export function sungNow(): number | undefined {
  if (!stream) return undefined;
  const context = audio();
  if (!ear) {
    ear = new AnalyserNode(context, { fftSize: 2048 });
    new MediaStreamAudioSourceNode(context, { mediaStream: stream }).connect(ear); // and to nothing else, so it is not heard
    sound = new Float32Array(Math.min(ear.fftSize, windowFor(context.sampleRate)));
  }
  ear.getFloatTimeDomainData(sound);
  return pitchOf(sound, context.sampleRate);
}
