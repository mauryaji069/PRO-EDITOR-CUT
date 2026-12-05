import { Clip, MediaAsset, MediaKind, ProjectData, ShortcutMap, Track } from '../types/editor';
import {
  createClipFromMedia,
  createDefaultAudio,
  createDefaultCaptionStyle,
  createDefaultColorGrading,
  createDefaultMask,
  createDefaultTextStyle,
  createDefaultTransform,
} from './timelineEngine';

const imageCache = new Map<string, HTMLImageElement>();
const videoCache = new Map<string, HTMLVideoElement>();
const audioBufferCache = new Map<string, AudioBuffer>();
const mediaLoadListeners = new Set<() => void>();

export function subscribeMediaLoad(cb: () => void): () => void {
  mediaLoadListeners.add(cb);
  return () => mediaLoadListeners.delete(cb);
}

function notifyMediaLoaded() {
  mediaLoadListeners.forEach((cb) => cb());
}

export const SUPPORTED_VIDEO_EXTS = ['mp4', 'webm', 'mov', 'mkv'] as const;
export const SUPPORTED_AUDIO_EXTS = ['mp3', 'wav', 'aac', 'm4a', 'ogg'] as const;
export const SUPPORTED_IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] as const;

export function validateMediaFileDescriptor(
  name: string,
  mimeType: string,
  size: number
): { valid: boolean; kind?: MediaKind; reason?: string } {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (size <= 0) {
    return { valid: false, reason: `File "${name}" is empty (0 bytes) and cannot be imported.` };
  }

  const isVideo =
    (SUPPORTED_VIDEO_EXTS as readonly string[]).includes(ext) ||
    mimeType.startsWith('video/');
  const isAudio =
    (SUPPORTED_AUDIO_EXTS as readonly string[]).includes(ext) ||
    mimeType.startsWith('audio/');
  const isImage =
    (SUPPORTED_IMAGE_EXTS as readonly string[]).includes(ext) ||
    mimeType.startsWith('image/');

  if (isVideo && !mimeType.startsWith('text/') && !mimeType.startsWith('application/pdf')) {
    return { valid: true, kind: 'video' };
  }
  if (isAudio) {
    return { valid: true, kind: 'audio' };
  }
  if (isImage) {
    return { valid: true, kind: 'image' };
  }

  return {
    valid: false,
    reason: `Unsupported file format "${ext ? `.${ext}` : mimeType || name}". Supported: MP4, WebM, MOV, MKV, MP3, WAV, AAC, M4A, OGG, PNG, JPG, JPEG, WebP, GIF, SVG.`,
  };
}

export const DEFAULT_SHORTCUTS: ShortcutMap = {
  playPause: 'Space',
  undo: 'Ctrl+Z',
  redo: 'Ctrl+Y',
  save: 'Ctrl+S',
  importMedia: 'Ctrl+I',
  copy: 'Ctrl+C',
  paste: 'Ctrl+V',
  cut: 'Ctrl+X',
  duplicate: 'Ctrl+D',
  deleteClip: 'Delete',
  split: 'S',
  prevFrame: 'ArrowLeft',
  nextFrame: 'ArrowRight',
  timelineStart: 'Home',
  timelineEnd: 'End',
  zoomIn: '=',
  zoomOut: '-',
};

export function getCachedImage(src: string): HTMLImageElement | null {
  if (!src) return null;
  const existing = imageCache.get(src);
  if (existing) return existing;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => notifyMediaLoaded();
  img.src = src;
  imageCache.set(src, img);
  return img;
}

export function getCachedVideo(src: string): HTMLVideoElement | null {
  if (!src) return null;
  const existing = videoCache.get(src);
  if (existing) return existing;
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.preload = 'auto';
  video.muted = true;
  video.playsInline = true;
  video.onloadeddata = () => notifyMediaLoaded();
  video.onseeked = () => notifyMediaLoaded();
  video.src = src;
  videoCache.set(src, video);
  return video;
}

export function getCachedAudioBuffer(id: string): AudioBuffer | undefined {
  return audioBufferCache.get(id);
}

export function setCachedAudioBuffer(id: string, buf: AudioBuffer) {
  audioBufferCache.set(id, buf);
}

export function extractWaveformAndBeats(buffer: AudioBuffer, buckets = 120): {
  waveform: number[];
  beatMarkers: number[];
} {
  const channel = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(channel.length / buckets));
  const waveform: number[] = [];
  for (let i = 0; i < buckets; i++) {
    let peak = 0;
    const start = i * blockSize;
    const end = Math.min(channel.length, start + blockSize);
    for (let j = start; j < end; j += 8) {
      const abs = Math.abs(channel[j]);
      if (abs > peak) peak = abs;
    }
    waveform.push(Number(Math.min(1, peak).toFixed(3)));
  }

  const beatMarkers: number[] = [];
  const winSec = 0.25;
  const winSamples = Math.floor(buffer.sampleRate * winSec);
  const energies: number[] = [];
  for (let i = 0; i + winSamples < channel.length; i += winSamples) {
    let sum = 0;
    for (let j = 0; j < winSamples; j += 16) {
      sum += channel[i + j] * channel[i + j];
    }
    energies.push(sum / (winSamples / 16));
  }
  const avgEnergy = energies.reduce((a, b) => a + b, 0) / Math.max(1, energies.length);
  for (let i = 1; i < energies.length; i++) {
    if (energies[i] > avgEnergy * 1.45 && energies[i] > energies[i - 1] * 1.25) {
      beatMarkers.push(Number((i * winSec).toFixed(2)));
    }
  }

  return { waveform, beatMarkers };
}

function encodeWavFromFloat32(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

export type AudioSynthStyle =
  | 'pulse'
  | 'ambient'
  | 'whoosh'
  | 'impact'
  | 'riser'
  | 'drop'
  | 'click'
  | 'ui'
  | 'drum'
  | 'nature'
  | 'lofi'
  | 'suspense';

export interface AudioLibraryItem {
  id: string;
  name: string;
  category: string;
  bpm: number;
  durationSec: number;
  style: AudioSynthStyle;
  baseFreq: number;
}

export const AUDIO_LIBRARY_CATEGORIES = [
  'All',
  'Cinematic Music',
  'Motivational Music',
  'Emotional Music',
  'Documentary Music',
  'Ambient Music',
  'Corporate Music',
  'Suspense Music',
  'Inspirational Music',
  'Lo-fi Music',
  'Electronic Music',
  'Percussion',
  'Drum hits',
  'Whoosh',
  'Impact',
  'Transition sound effects',
  'Risers',
  'Drops',
  'Clicks',
  'UI sounds',
  'Nature sounds',
  'Background ambience',
] as const;

export const AUDIO_LIBRARY_CATALOG: AudioLibraryItem[] = [
  { id: 'aud-cine-1', name: 'Horizon Cinema Theme', category: 'Cinematic Music', bpm: 92, durationSec: 12, style: 'pulse', baseFreq: 196 },
  { id: 'aud-cine-2', name: 'Anamorphic Brass Pad', category: 'Cinematic Music', bpm: 84, durationSec: 12, style: 'ambient', baseFreq: 146.8 },
  { id: 'aud-mot-1', name: 'Summit Ascent Drive', category: 'Motivational Music', bpm: 120, durationSec: 12, style: 'pulse', baseFreq: 261.6 },
  { id: 'aud-mot-2', name: 'Momentum Forward', category: 'Motivational Music', bpm: 124, durationSec: 10, style: 'pulse', baseFreq: 293.6 },
  { id: 'aud-emo-1', name: 'Quiet Reflection Keys', category: 'Emotional Music', bpm: 72, durationSec: 12, style: 'ambient', baseFreq: 220 },
  { id: 'aud-emo-2', name: 'Golden Memory Strings', category: 'Emotional Music', bpm: 76, durationSec: 12, style: 'ambient', baseFreq: 174.6 },
  { id: 'aud-doc-1', name: 'Field Journal Pulse', category: 'Documentary Music', bpm: 96, durationSec: 12, style: 'lofi', baseFreq: 196 },
  { id: 'aud-doc-2', name: 'Editorial Investigation', category: 'Documentary Music', bpm: 100, durationSec: 10, style: 'suspense', baseFreq: 164.8 },
  { id: 'aud-amb-1', name: 'Horizon Pad Score', category: 'Ambient Music', bpm: 80, durationSec: 12, style: 'ambient', baseFreq: 110 },
  { id: 'aud-amb-2', name: 'Cloud Drift Texture', category: 'Ambient Music', bpm: 68, durationSec: 12, style: 'ambient', baseFreq: 130.8 },
  { id: 'aud-corp-1', name: 'Modern Launch Bed', category: 'Corporate Music', bpm: 114, durationSec: 10, style: 'pulse', baseFreq: 246.9 },
  { id: 'aud-corp-2', name: 'Clean Tech Keynote', category: 'Corporate Music', bpm: 110, durationSec: 10, style: 'lofi', baseFreq: 220 },
  { id: 'aud-susp-1', name: 'Dark Tension Drone', category: 'Suspense Music', bpm: 85, durationSec: 10, style: 'suspense', baseFreq: 73.4 },
  { id: 'aud-susp-2', name: 'Countdown Heartbeat', category: 'Suspense Music', bpm: 105, durationSec: 8, style: 'suspense', baseFreq: 98 },
  { id: 'aud-insp-1', name: 'New Dawn Uplift', category: 'Inspirational Music', bpm: 116, durationSec: 12, style: 'pulse', baseFreq: 261.6 },
  { id: 'aud-insp-2', name: 'Bright Skyline', category: 'Inspirational Music', bpm: 112, durationSec: 12, style: 'ambient', baseFreq: 293.6 },
  { id: 'aud-lofi-1', name: 'Midnight Study Beat', category: 'Lo-fi Music', bpm: 86, durationSec: 12, style: 'lofi', baseFreq: 174.6 },
  { id: 'aud-lofi-2', name: 'Rainy Cafe Vinyl', category: 'Lo-fi Music', bpm: 82, durationSec: 12, style: 'lofi', baseFreq: 196 },
  { id: 'aud-elec-1', name: 'Neon Synth Pulse', category: 'Electronic Music', bpm: 128, durationSec: 12, style: 'pulse', baseFreq: 220 },
  { id: 'aud-elec-2', name: 'Cyber Future Bass', category: 'Electronic Music', bpm: 132, durationSec: 10, style: 'pulse', baseFreq: 146.8 },
  { id: 'aud-perc-1', name: 'Studio Shaker Groove', category: 'Percussion', bpm: 118, durationSec: 8, style: 'drum', baseFreq: 160 },
  { id: 'aud-perc-2', name: 'Rimshot Snap Loop', category: 'Percussion', bpm: 120, durationSec: 8, style: 'drum', baseFreq: 240 },
  { id: 'aud-drum-1', name: 'Punchy Kick & Snare', category: 'Drum hits', bpm: 120, durationSec: 4, style: 'drum', baseFreq: 90 },
  { id: 'aud-drum-2', name: 'Cinema Tom Slam', category: 'Drum hits', bpm: 100, durationSec: 3, style: 'impact', baseFreq: 75 },
  { id: 'aud-whoosh-1', name: 'Fast Air Whoosh', category: 'Whoosh', bpm: 120, durationSec: 1.4, style: 'whoosh', baseFreq: 380 },
  { id: 'aud-whoosh-2', name: 'Deep Whip Swoosh', category: 'Whoosh', bpm: 120, durationSec: 1.8, style: 'whoosh', baseFreq: 240 },
  { id: 'aud-imp-1', name: 'Trailer Sub Impact', category: 'Impact', bpm: 100, durationSec: 2.5, style: 'impact', baseFreq: 58 },
  { id: 'aud-imp-2', name: 'Metal Boom Hit', category: 'Impact', bpm: 100, durationSec: 2.2, style: 'impact', baseFreq: 85 },
  { id: 'aud-trfx-1', name: 'Glitch Transition Sweep', category: 'Transition sound effects', bpm: 120, durationSec: 1.5, style: 'whoosh', baseFreq: 480 },
  { id: 'aud-trfx-2', name: 'Reverse Cymbal Transition', category: 'Transition sound effects', bpm: 120, durationSec: 2.0, style: 'riser', baseFreq: 520 },
  { id: 'aud-riser-1', name: 'Tension Synth Riser', category: 'Risers', bpm: 120, durationSec: 3.5, style: 'riser', baseFreq: 160 },
  { id: 'aud-riser-2', name: 'White Noise Build', category: 'Risers', bpm: 120, durationSec: 3.0, style: 'riser', baseFreq: 260 },
  { id: 'aud-drop-1', name: 'Sub Bass Drop 808', category: 'Drops', bpm: 120, durationSec: 2.8, style: 'drop', baseFreq: 110 },
  { id: 'aud-drop-2', name: 'Power Down Tape Stop', category: 'Drops', bpm: 120, durationSec: 2.2, style: 'drop', baseFreq: 220 },
  { id: 'aud-clk-1', name: 'Camera Shutter Click', category: 'Clicks', bpm: 120, durationSec: 0.8, style: 'click', baseFreq: 950 },
  { id: 'aud-clk-2', name: 'Mechanical Switch Tap', category: 'Clicks', bpm: 120, durationSec: 0.6, style: 'click', baseFreq: 1200 },
  { id: 'aud-ui-1', name: 'Clean Notification Chime', category: 'UI sounds', bpm: 120, durationSec: 1.0, style: 'ui', baseFreq: 587.3 },
  { id: 'aud-ui-2', name: 'Soft Pop Bubble', category: 'UI sounds', bpm: 120, durationSec: 0.7, style: 'ui', baseFreq: 440 },
  { id: 'aud-nat-1', name: 'Gentle Forest Rain', category: 'Nature sounds', bpm: 60, durationSec: 10, style: 'nature', baseFreq: 220 },
  { id: 'aud-nat-2', name: 'Coastal Ocean Surf', category: 'Nature sounds', bpm: 60, durationSec: 10, style: 'nature', baseFreq: 140 },
  { id: 'aud-bg-1', name: 'Studio Room Tone Soft', category: 'Background ambience', bpm: 60, durationSec: 10, style: 'nature', baseFreq: 95 },
  { id: 'aud-bg-2', name: 'City Dusk Hum', category: 'Background ambience', bpm: 60, durationSec: 10, style: 'ambient', baseFreq: 82 },
];

export function generateProceduralAudioAsset(
  id: string,
  name: string,
  bpm: number,
  durationSec: number,
  style: AudioSynthStyle,
  baseFreq = 220
): MediaAsset {
  const sampleRate = 22050;
  const totalSamples = Math.max(2048, Math.floor(sampleRate * durationSec));
  const samples = new Float32Array(totalSamples);
  const beatInterval = 60 / Math.max(40, bpm);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const progress = t / durationSec;
    const beatPhase = (t % beatInterval) / beatInterval;
    const noise = Math.sin(i * 12.9898) * 43758.5453;
    const pseudoRand = (noise - Math.floor(noise)) * 2 - 1;

    if (style === 'pulse' || style === 'lofi') {
      const kickEnv = Math.exp(-beatPhase * 12);
      const kick = Math.sin(2 * Math.PI * (55 + 90 * kickEnv) * t) * kickEnv * 0.42;
      const chordFreq = Math.floor(t / (beatInterval * 4)) % 2 === 0 ? baseFreq : baseFreq * 1.25;
      const pad =
        (Math.sin(2 * Math.PI * chordFreq * t) +
          0.5 * Math.sin(2 * Math.PI * (chordFreq * 1.5) * t)) *
        (style === 'lofi' ? 0.14 : 0.18);
      const hihat = beatPhase > 0.48 && beatPhase < 0.56 ? pseudoRand * 0.1 : 0;
      samples[i] = Math.max(-0.95, Math.min(0.95, kick + pad + hihat));
    } else if (style === 'whoosh') {
      const env = Math.sin(Math.PI * progress);
      const sweep = Math.sin(2 * Math.PI * (baseFreq * (0.4 + 1.4 * env)) * t);
      samples[i] = Math.max(-0.95, Math.min(0.95, (pseudoRand * 0.55 + sweep * 0.3) * env));
    } else if (style === 'impact') {
      const env = Math.exp(-progress * 5.5);
      const sub = Math.sin(2 * Math.PI * (baseFreq * (1 + 1.5 * Math.exp(-progress * 18))) * t);
      samples[i] = Math.max(-0.95, Math.min(0.95, (sub * 0.8 + pseudoRand * 0.2 * Math.exp(-progress * 20)) * env));
    } else if (style === 'riser') {
      const env = Math.pow(progress, 1.6);
      const freq = baseFreq + progress * baseFreq * 3.2;
      samples[i] = Math.max(-0.95, Math.min(0.95, (Math.sin(2 * Math.PI * freq * t) * 0.5 + pseudoRand * 0.3) * env));
    } else if (style === 'drop') {
      const env = 1 - progress * 0.7;
      const freq = Math.max(32, baseFreq * (1 - progress * 0.82));
      samples[i] = Math.max(-0.95, Math.min(0.95, Math.sin(2 * Math.PI * freq * t) * 0.75 * env));
    } else if (style === 'click') {
      const burst = t < 0.03 ? Math.exp(-t * 140) : 0;
      samples[i] = Math.max(-0.95, Math.min(0.95, (Math.sin(2 * Math.PI * baseFreq * t) * 0.6 + pseudoRand * 0.4) * burst));
    } else if (style === 'ui') {
      const env = Math.exp(-progress * 6);
      const chime = Math.sin(2 * Math.PI * baseFreq * t) + 0.5 * Math.sin(2 * Math.PI * baseFreq * 1.5 * t);
      samples[i] = Math.max(-0.95, Math.min(0.95, chime * 0.4 * env));
    } else if (style === 'drum') {
      const kickEnv = Math.exp(-beatPhase * 16);
      const snareEnv = beatPhase > 0.49 ? Math.exp(-(beatPhase - 0.5) * 24) : 0;
      samples[i] = Math.max(-0.95, Math.min(0.95, Math.sin(2 * Math.PI * baseFreq * t) * kickEnv * 0.6 + pseudoRand * snareEnv * 0.4));
    } else if (style === 'nature') {
      const swell = 0.35 + 0.35 * Math.sin(2 * Math.PI * 0.2 * t);
      samples[i] = Math.max(-0.95, Math.min(0.95, pseudoRand * 0.22 * swell + Math.sin(2 * Math.PI * baseFreq * t) * 0.05));
    } else if (style === 'suspense') {
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (bpm / 60) * t), 4);
      samples[i] = Math.max(-0.95, Math.min(0.95, (Math.sin(2 * Math.PI * baseFreq * t) * 0.38 + Math.sin(2 * Math.PI * (baseFreq * 1.06) * t) * 0.22) * (0.4 + 0.6 * pulse)));
    } else {
      const env = Math.sin(Math.PI * Math.min(1, progress));
      const drone =
        Math.sin(2 * Math.PI * baseFreq * t) * 0.24 +
        Math.sin(2 * Math.PI * (baseFreq * 1.5) * t) * 0.16 +
        Math.sin(2 * Math.PI * (baseFreq * 2) * t) * 0.11 * (0.5 + 0.5 * Math.sin(t * 0.8));
      samples[i] = drone * (0.4 + 0.6 * env);
    }
  }

  const blob = encodeWavFromFloat32(samples, sampleRate);
  const url = URL.createObjectURL(blob);

  const waveform: number[] = [];
  const buckets = 100;
  const step = Math.max(1, Math.floor(samples.length / buckets));
  for (let b = 0; b < buckets; b++) {
    let peak = 0;
    for (let j = b * step; j < Math.min(samples.length, (b + 1) * step); j += 8) {
      peak = Math.max(peak, Math.abs(samples[j] || 0));
    }
    waveform.push(Number(peak.toFixed(3)));
  }

  const beatMarkers: number[] = [];
  if (durationSec >= 4) {
    for (let t = 0; t < durationSec; t += beatInterval) {
      beatMarkers.push(Number(t.toFixed(2)));
    }
  }

  return {
    id,
    name,
    kind: 'audio',
    src: url,
    duration: durationSec,
    width: 0,
    height: 0,
    fileSize: blob.size,
    audioChannels: 1,
    audioSampleRate: sampleRate,
    folder: 'Audio',
    importedAt: Date.now(),
    waveform,
    beatMarkers,
    isSample: true,
    mimeType: 'audio/wav',
  };
}

export function createAudioAssetFromLibrary(item: AudioLibraryItem): MediaAsset {
  return generateProceduralAudioAsset(
    `${item.id}_${Date.now()}`,
    `${item.name}.wav`,
    item.bpm,
    item.durationSec,
    item.style,
    item.baseFreq
  );
}

export async function importMediaFile(file: File, audioCtx?: AudioContext): Promise<MediaAsset> {
  const validation = validateMediaFileDescriptor(file.name, file.type, file.size);
  if (!validation.valid || !validation.kind) {
    throw new Error(validation.reason || `Unsupported file "${file.name}".`);
  }

  const url = URL.createObjectURL(file);
  const id = `media_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const kind = validation.kind;

  if (kind === 'video') {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.src = url;
    try {
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error(`Timed out reading video metadata for "${file.name}".`)), 6000);
        video.onloadedmetadata = () => {
          clearTimeout(timeout);
          resolve();
        };
        video.onerror = () => {
          clearTimeout(timeout);
          reject(new Error(`Cannot decode video "${file.name}". Format or codec is not supported by this browser.`));
        };
      });
    } catch (err) {
      URL.revokeObjectURL(url);
      throw err;
    }

    const width = video.videoWidth || 1920;
    const height = video.videoHeight || 1080;
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;

    let thumbUrl = '';
    try {
      video.currentTime = Math.min(0.5, duration * 0.1);
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve();
        setTimeout(resolve, 600);
      });
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 180;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, c.width, c.height);
        thumbUrl = c.toDataURL('image/jpeg', 0.75);
      }
    } catch {
      thumbUrl = '';
    }

    videoCache.set(url, video);
    return {
      id,
      name: file.name,
      kind: 'video',
      src: url,
      thumbnailSrc: thumbUrl || undefined,
      duration,
      width,
      height,
      fps: 30,
      fileSize: file.size,
      folder: 'Imported',
      importedAt: Date.now(),
      mimeType: file.type || 'video/mp4',
    };
  }

  if (kind === 'audio') {
    try {
      const ctx = audioCtx ?? new AudioContext();
      const arrayBuf = await file.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      audioBufferCache.set(id, decoded);
      const { waveform, beatMarkers } = extractWaveformAndBeats(decoded);
      return {
        id,
        name: file.name,
        kind: 'audio',
        src: url,
        duration: decoded.duration,
        width: 0,
        height: 0,
        fileSize: file.size,
        audioChannels: decoded.numberOfChannels,
        audioSampleRate: decoded.sampleRate,
        folder: 'Audio',
        importedAt: Date.now(),
        waveform,
        beatMarkers,
        mimeType: file.type || 'audio/mpeg',
      };
    } catch {
      URL.revokeObjectURL(url);
      throw new Error(`Cannot decode audio file "${file.name}". Please ensure it is a valid MP3, WAV, AAC, M4A, or OGG file.`);
    }
  }

  // Image / GIF / PNG / SVG
  const img = new Image();
  img.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error(`Cannot decode image "${file.name}". File may be damaged or unsupported.`));
    });
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
  imageCache.set(url, img);

  return {
    id,
    name: file.name,
    kind: 'image',
    src: url,
    thumbnailSrc: url,
    duration: 6,
    width: img.naturalWidth || 1920,
    height: img.naturalHeight || 1080,
    fileSize: file.size,
    folder: 'Imported',
    importedAt: Date.now(),
    mimeType: file.type || 'image/png',
  };
}

export function createSeedDemoProject(): ProjectData {
  const now = Date.now();
  const sampleMedia: MediaAsset[] = [
    {
      id: 'sample-mountain',
      name: 'Alpine_Sunrise_4K.jpg',
      kind: 'image',
      src: '/src/assets/images/sample_mountain_cinema_1796403730948.jpg',
      thumbnailSrc: '/src/assets/images/sample_mountain_cinema_1796403730948.jpg',
      duration: 5,
      width: 1920,
      height: 1080,
      fps: 30,
      fileSize: 412000,
      folder: 'Footage',
      importedAt: now - 50000,
      isSample: true,
    },
    {
      id: 'sample-tokyo',
      name: 'Tokyo_Rain_Dusk.jpg',
      kind: 'image',
      src: '/src/assets/images/sample_urban_night_1796403731829.jpg',
      thumbnailSrc: '/src/assets/images/sample_urban_night_1796403731829.jpg',
      duration: 5,
      width: 1920,
      height: 1080,
      fps: 30,
      fileSize: 388000,
      folder: 'Footage',
      importedAt: now - 40000,
      isSample: true,
    },
    {
      id: 'sample-ocean',
      name: 'Coastal_Cliffs_Aerial.jpg',
      kind: 'image',
      src: '/src/assets/images/sample_ocean_cliff_1796403731288.jpg',
      thumbnailSrc: '/src/assets/images/sample_ocean_cliff_1796403731288.jpg',
      duration: 5,
      width: 1920,
      height: 1080,
      fps: 30,
      fileSize: 425000,
      folder: 'Footage',
      importedAt: now - 30000,
      isSample: true,
    },
    {
      id: 'sample-studio',
      name: 'Director_Camera_Rig.jpg',
      kind: 'image',
      src: '/src/assets/images/sample_studio_portrait_1796403733165.jpg',
      thumbnailSrc: '/src/assets/images/sample_studio_portrait_1796403733165.jpg',
      duration: 5,
      width: 1920,
      height: 1080,
      fps: 30,
      fileSize: 364000,
      folder: 'Footage',
      importedAt: now - 20000,
      isSample: true,
    },
    {
      id: 'sample-lightleak',
      name: '35mm_Amber_Light_Leak.jpg',
      kind: 'overlay',
      src: '/src/assets/images/overlay_film_leak_1796403732155.jpg',
      thumbnailSrc: '/src/assets/images/overlay_film_leak_1796403732155.jpg',
      duration: 6,
      width: 1920,
      height: 1080,
      fps: 30,
      fileSize: 294000,
      folder: 'Overlays',
      importedAt: now - 10000,
      isSample: true,
    },
    generateProceduralAudioAsset('sample-audio-pulse', 'Cinema_Pulse_118BPM.wav', 118, 15, 'pulse', 220),
    generateProceduralAudioAsset('sample-audio-ambient', 'Horizon_Pad_Score.wav', 80, 15, 'ambient', 110),
  ];

  const tracks: Track[] = [
    { id: 'track-caption-1', name: 'Caption 1', type: 'caption', muted: false, solo: false, hidden: false, locked: false, height: 44, order: 0 },
    { id: 'track-text-1', name: 'Text 1', type: 'text', muted: false, solo: false, hidden: false, locked: false, height: 44, order: 1 },
    { id: 'track-overlay-1', name: 'Overlay 1', type: 'overlay', muted: false, solo: false, hidden: false, locked: false, height: 44, order: 2 },
    { id: 'track-effect-1', name: 'FX Track', type: 'effect', muted: false, solo: false, hidden: false, locked: false, height: 44, order: 3 },
    { id: 'track-video-1', name: 'Video 1', type: 'video', muted: false, solo: false, hidden: false, locked: false, height: 52, order: 4 },
    { id: 'track-audio-1', name: 'Audio 1', type: 'audio', muted: false, solo: false, hidden: false, locked: false, height: 48, order: 5 },
  ];

  const c1 = createClipFromMedia(sampleMedia[0], 'track-video-1', 0);
  c1.duration = 4.5;
  c1.keyframes = [
    { id: 'kf-init-1', time: 0, easing: 'ease-in-out', properties: { scale: 1.0, x: 0, y: 0, rotation: 0, opacity: 1 } },
    { id: 'kf-init-2', time: 4.5, easing: 'ease-in-out', properties: { scale: 1.12, x: 0, y: -0.02, rotation: 0, opacity: 1 } },
  ];
  c1.transitionOut = {
    id: 'tr-3-cross-dissolve',
    name: 'Cross Dissolve',
    category: 'Basic',
    duration: 0.8,
    direction: 'in',
    speed: 1,
    easing: 'ease-in-out',
    intensity: 80,
    reverse: false,
  };

  const c2 = createClipFromMedia(sampleMedia[1], 'track-video-1', 4.5);
  c2.duration = 4.5;
  c2.transitionIn = {
    id: 'tr-21-zoom-in',
    name: 'Zoom In',
    category: 'Zoom',
    duration: 0.7,
    direction: 'in',
    speed: 1,
    easing: 'ease-out',
    intensity: 75,
    reverse: false,
  };

  const c3 = createClipFromMedia(sampleMedia[2], 'track-video-1', 9.0);
  c3.duration = 4.5;
  c3.transitionIn = {
    id: 'tr-41-slide-left',
    name: 'Slide Left',
    category: 'Slide',
    duration: 0.7,
    direction: 'left',
    speed: 1,
    easing: 'ease-out',
    intensity: 85,
    reverse: false,
  };

  const overlayClip = createClipFromMedia(sampleMedia[4], 'track-overlay-1', 3.5);
  overlayClip.duration = 5.5;
  overlayClip.blendMode = 'screen';
  overlayClip.transform.opacity = 0.65;

  const textClip: Clip = {
    id: 'clip-title-demo',
    trackId: 'track-text-1',
    type: 'text',
    name: 'Title: HORIZON',
    startTime: 0.4,
    duration: 4.2,
    sourceOffset: 0,
    sourceDuration: 10,
    speed: 1,
    reversed: false,
    freezeFrame: false,
    locked: false,
    hidden: false,
    blendMode: 'source-over',
    transform: { ...createDefaultTransform(), y: -0.22 },
    colorGrading: createDefaultColorGrading(),
    audio: createDefaultAudio(),
    mask: createDefaultMask(),
    chromaKey: { enabled: false, color: '#00b140', similarity: 35, smoothness: 15, spill: 20 },
    effects: [],
    keyframes: [
      { id: 'kf-txt-1', time: 0, easing: 'ease-out', properties: { y: -0.16, opacity: 0.2, scale: 0.92 } },
      { id: 'kf-txt-2', time: 1.0, easing: 'ease-out', properties: { y: -0.22, opacity: 1, scale: 1 } },
    ],
    textStyle: {
      ...createDefaultTextStyle('HORIZON UNBOUND'),
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 64,
      letterSpacing: 4,
      glowBlur: 12,
      glowColor: '#38BDF8',
      inAnimationId: 'in-fade-up',
      outAnimationId: 'out-fade-down',
    },
  };

  const captionClip: Clip = {
    id: 'clip-cap-demo',
    trackId: 'track-caption-1',
    type: 'caption',
    name: 'Hinglish Caption 1',
    startTime: 0.5,
    duration: 4.0,
    sourceOffset: 0,
    sourceDuration: 10,
    speed: 1,
    reversed: false,
    freezeFrame: false,
    locked: false,
    hidden: false,
    blendMode: 'source-over',
    transform: createDefaultTransform(),
    colorGrading: createDefaultColorGrading(),
    audio: createDefaultAudio(),
    mask: createDefaultMask(),
    chromaKey: { enabled: false, color: '#00b140', similarity: 35, smoothness: 15, spill: 20 },
    effects: [],
    keyframes: [],
    captionText: 'Aaj hum dekhenge cinematic sunrise pahadon ke upar',
    captionStyle: createDefaultCaptionStyle('bold-hinglish'),
  };

  const audioClip = createClipFromMedia(sampleMedia[5], 'track-audio-1', 0);
  audioClip.duration = 13.5;
  audioClip.audio.volume = 0.75;
  audioClip.audio.fadeIn = 0.8;
  audioClip.audio.fadeOut = 1.2;

  return {
    id: 'proj_demo_cinema',
    name: 'Horizon Showreel Edit',
    createdAt: now,
    updatedAt: now,
    width: 1920,
    height: 1080,
    fps: 30,
    aspectRatio: '16:9',
    tracks,
    clips: [c1, c2, c3, overlayClip, textClip, captionClip, audioClip],
    mediaAssets: sampleMedia,
    mediaFolders: ['All Media', 'Footage', 'Overlays', 'Audio', 'Imported'],
    markers: [
      { id: 'mk-1', time: 0.4, label: 'Intro Title', color: '#38BDF8' },
      { id: 'mk-2', time: 4.5, label: 'Tokyo Cut', color: '#F59E0B' },
      { id: 'mk-3', time: 9.0, label: 'Coast Finale', color: '#34D399' },
    ],
    transcript: [
      {
        id: 'seg-1',
        startSec: 0.5,
        endSec: 4.5,
        speaker: 'Speaker 1',
        text: 'आज हम देखेंगे पहाड़ों के ऊपर का शानदार सनराइज।',
        hinglishText: 'Aaj hum dekhenge pahadon ke upar ka shandaar sunrise.',
      },
      {
        id: 'seg-2',
        startSec: 4.6,
        endSec: 9.0,
        speaker: 'Speaker 1',
        text: 'शहर की रोशनी और बारिश का जादू हर फ्रेम में दिखता है।',
        hinglishText: 'Shahar ki roshni aur baarish ka jaadu har frame mein dikhta hai.',
      },
    ],
    captionMode: 'hinglish',
    captionLanguage: 'hinglish',
    settings: {
      theme: 'dark',
      uiLanguage: 'en',
      previewQuality: 'full',
      proxyEnabled: false,
      snapEnabled: true,
      magneticTimeline: false,
      hardwareAcceleration: true,
      autoSaveIntervalSec: 15,
      burnCaptionsOnExport: true,
    },
    shortcuts: { ...DEFAULT_SHORTCUTS },
  };
}
