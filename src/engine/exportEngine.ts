import { Muxer as Mp4Muxer, ArrayBufferTarget as Mp4Target } from 'mp4-muxer';
import { Muxer as WebmMuxer, ArrayBufferTarget as WebmTarget } from 'webm-muxer';
import { Clip, MediaAsset, Track } from '../types/editor';
import { studioAudioEngine } from './audioEngine';
import { getTimelineDuration } from './timelineEngine';
import { renderTimelineFrame } from './videoRenderer';

export interface ExportOptions {
  width: number;
  height: number;
  fps: number;
  format: 'mp4' | 'webm' | 'mov';
  codec: 'avc1' | 'vp09' | 'av01' | 'hev1';
  bitrateMbps: number;
  audioBitrateKbps: number;
  audioSampleRate: 44100 | 48000;
  filename: string;
  hardwareAcceleration: boolean;
  burnCaptionsOnExport?: boolean;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  filename: string;
  mimeType: string;
  durationSec: number;
  method: 'webcodecs' | 'mediarecorder';
}

export function estimateExportSizeMb(durationSec: number, bitrateMbps: number, audioKbps: number): number {
  const totalBitsPerSec = bitrateMbps * 1_000_000 + audioKbps * 1000;
  return Number(((durationSec * totalBitsPerSec) / 8 / (1024 * 1024)).toFixed(2));
}

export async function exportTimelineVideo(params: {
  options: ExportOptions;
  tracks: Track[];
  clips: Clip[];
  mediaAssets: MediaAsset[];
  onProgress: (pct: number, statusText: string) => void;
  abortSignal: AbortSignal;
}): Promise<ExportResult> {
  const { options, tracks, clips, mediaAssets, onProgress, abortSignal } = params;
  const exportClips =
    options.burnCaptionsOnExport === false
      ? clips.filter((c) => c.type !== 'caption')
      : clips;

  const durationSec = Math.max(1, getTimelineDuration(exportClips));
  const { width, height, fps } = options;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D export canvas.');

  const useWebCodecs =
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoFrame !== 'undefined' &&
    (options.format === 'mp4' || options.format === 'webm' || options.format === 'mov');

  if (useWebCodecs) {
    try {
      const codecString =
        options.format === 'webm'
          ? options.codec === 'av01'
            ? 'av01.0.04M.08'
            : 'vp09.00.10.08'
          : options.codec === 'hev1'
            ? 'hvc1.1.6.L93.B0'
            : 'avc1.420028';

      const support = await VideoEncoder.isConfigSupported({
        codec: codecString,
        width,
        height,
        bitrate: options.bitrateMbps * 1_000_000,
        framerate: fps,
        hardwareAcceleration: options.hardwareAcceleration ? 'prefer-hardware' : 'no-preference',
      });

      if (support.supported) {
        return await runWebCodecsExport({
          canvas,
          ctx,
          codecString,
          options,
          durationSec,
          tracks,
          clips: exportClips,
          mediaAssets,
          onProgress,
          abortSignal,
        });
      }
    } catch {
      // Fallback to MediaRecorder below
    }
  }

  return await runMediaRecorderExport({
    canvas,
    ctx,
    options,
    durationSec,
    tracks,
    clips: exportClips,
    mediaAssets,
    onProgress,
    abortSignal,
  });
}

async function mixAudioOffline(
  clips: Clip[],
  tracks: Track[],
  mediaAssets: MediaAsset[],
  durationSec: number,
  sampleRate: number
): Promise<AudioBuffer | null> {
  const anySolo = tracks.some((t) => t.solo);
  const activeTracks = new Set(
    tracks
      .filter((t) => !t.muted && (!anySolo || t.solo))
      .map((t) => t.id)
  );
  const audioClips = clips.filter(
    (c) => (c.type === 'audio' || c.type === 'video') && !c.audio.muted && activeTracks.has(c.trackId)
  );
  if (audioClips.length === 0) return null;

  const totalFrames = Math.max(1, Math.ceil(durationSec * sampleRate));
  const offline = new OfflineAudioContext(2, totalFrames, sampleRate);

  for (const clip of audioClips) {
    const asset = mediaAssets.find((a) => a.id === clip.mediaId);
    if (!asset) continue;
    const buf = await studioAudioEngine.decodeAssetBuffer(asset);
    if (!buf) continue;

    const src = offline.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.max(0.25, Math.min(3, clip.speed));

    const gain = offline.createGain();
    const vol = clip.audio.volume;
    gain.gain.setValueAtTime(clip.audio.fadeIn > 0 ? 0.001 : vol, clip.startTime);
    if (clip.audio.fadeIn > 0) {
      gain.gain.linearRampToValueAtTime(vol, clip.startTime + Math.min(clip.duration, clip.audio.fadeIn));
    }
    if (clip.audio.fadeOut > 0 && clip.duration > clip.audio.fadeOut) {
      const fadeAt = clip.startTime + clip.duration - clip.audio.fadeOut;
      gain.gain.setValueAtTime(vol, fadeAt);
      gain.gain.linearRampToValueAtTime(0.001, clip.startTime + clip.duration);
    }

    src.connect(gain);
    if (typeof offline.createStereoPanner === 'function') {
      const panner = offline.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, clip.audio.pan ?? 0));
      gain.connect(panner);
      panner.connect(offline.destination);
    } else {
      gain.connect(offline.destination);
    }
    src.start(clip.startTime, Math.min(buf.duration - 0.05, clip.sourceOffset), clip.duration / Math.max(0.25, clip.speed));
  }

  return await offline.startRendering();
}

async function runWebCodecsExport(params: {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  codecString: string;
  options: ExportOptions;
  durationSec: number;
  tracks: Track[];
  clips: Clip[];
  mediaAssets: MediaAsset[];
  onProgress: (pct: number, statusText: string) => void;
  abortSignal: AbortSignal;
}): Promise<ExportResult> {
  const { canvas, ctx, codecString, options, durationSec, tracks, clips, mediaAssets, onProgress, abortSignal } = params;
  const { width, height, fps } = options;
  const isWebm = options.format === 'webm';

  onProgress(2, 'Mixing multitrack audio...');
  const mixedAudio = await mixAudioOffline(clips, tracks, mediaAssets, durationSec, options.audioSampleRate);

  let audioCodec: 'aac' | 'opus' | null = null;
  if (mixedAudio && typeof AudioEncoder !== 'undefined') {
    const candidate = isWebm ? 'opus' : 'mp4a.40.2';
    try {
      const sup = await AudioEncoder.isConfigSupported({
        codec: candidate,
        sampleRate: options.audioSampleRate,
        numberOfChannels: 2,
        bitrate: options.audioBitrateKbps * 1000,
      });
      if (sup.supported) audioCodec = isWebm ? 'opus' : 'aac';
    } catch {
      audioCodec = null;
    }
  }

  const mp4Target = !isWebm ? new Mp4Target() : null;
  const webmTarget = isWebm ? new WebmTarget() : null;

  const mp4Muxer = !isWebm
    ? new Mp4Muxer({
        target: mp4Target!,
        video: {
          codec: codecString.startsWith('hvc') ? 'hevc' : 'avc',
          width,
          height,
        },
        audio: audioCodec === 'aac' ? { codec: 'aac', sampleRate: options.audioSampleRate, numberOfChannels: 2 } : undefined,
        fastStart: 'in-memory',
      })
    : null;

  const webmMuxer = isWebm
    ? new WebmMuxer({
        target: webmTarget!,
        video: {
          codec: codecString.startsWith('av01') ? 'V_AV1' : 'V_VP9',
          width,
          height,
        },
        audio: audioCodec === 'opus' ? { codec: 'A_OPUS', sampleRate: options.audioSampleRate, numberOfChannels: 2 } : undefined,
      })
    : null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      if (mp4Muxer) mp4Muxer.addVideoChunk(chunk, meta);
      if (webmMuxer) webmMuxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      throw err;
    },
  });

  videoEncoder.configure({
    codec: codecString,
    width,
    height,
    bitrate: options.bitrateMbps * 1_000_000,
    framerate: fps,
  });

  let audioEncoder: AudioEncoder | null = null;
  if (mixedAudio && audioCodec && typeof AudioData !== 'undefined') {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => {
        if (mp4Muxer) mp4Muxer.addAudioChunk(chunk, meta);
        if (webmMuxer) webmMuxer.addAudioChunk(chunk, meta);
      },
      error: (err) => {
        throw err;
      },
    });
    audioEncoder.configure({
      codec: audioCodec === 'opus' ? 'opus' : 'mp4a.40.2',
      sampleRate: options.audioSampleRate,
      numberOfChannels: 2,
      bitrate: options.audioBitrateKbps * 1000,
    });

    const ch0 = mixedAudio.getChannelData(0);
    const ch1 = mixedAudio.getChannelData(1);
    const chunkFrames = 4096;
    for (let offset = 0; offset < mixedAudio.length; offset += chunkFrames) {
      const len = Math.min(chunkFrames, mixedAudio.length - offset);
      const planar = new Float32Array(len * 2);
      planar.set(ch0.subarray(offset, offset + len), 0);
      planar.set(ch1.subarray(offset, offset + len), len);
      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate: options.audioSampleRate,
        numberOfFrames: len,
        numberOfChannels: 2,
        timestamp: Math.round((offset / options.audioSampleRate) * 1_000_000),
        data: planar,
      });
      audioEncoder.encode(audioData);
      audioData.close();
    }
    await audioEncoder.flush();
    audioEncoder.close();
  }

  const totalFrames = Math.ceil(durationSec * fps);
  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (abortSignal.aborted) {
      videoEncoder.close();
      throw new Error('Export cancelled by user.');
    }
    const t = frameIdx / fps;
    renderTimelineFrame({
      ctx,
      width,
      height,
      timelineTime: t,
      tracks,
      clips,
      mediaAssets,
      isPlaying: false,
    });

    const timestampUs = Math.round((frameIdx / fps) * 1_000_000);
    const vf = new VideoFrame(canvas, { timestamp: timestampUs });
    videoEncoder.encode(vf, { keyFrame: frameIdx % (fps * 2) === 0 });
    vf.close();

    if (frameIdx % 4 === 0) {
      const pct = Math.round(5 + (frameIdx / totalFrames) * 90);
      onProgress(pct, `Encoding frame ${frameIdx + 1} / ${totalFrames}...`);
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  onProgress(97, 'Finalizing container...');
  await videoEncoder.flush();
  videoEncoder.close();

  let buffer: ArrayBuffer;
  if (mp4Muxer && mp4Target) {
    mp4Muxer.finalize();
    buffer = mp4Target.buffer;
  } else if (webmMuxer && webmTarget) {
    webmMuxer.finalize();
    buffer = webmTarget.buffer;
  } else {
    throw new Error('Muxer failed to finalize output.');
  }

  const ext = isWebm ? 'webm' : options.format === 'mov' ? 'mov' : 'mp4';
  const mimeType = isWebm ? 'video/webm' : 'video/mp4';
  const blob = new Blob([buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const cleanName = options.filename.replace(/\.(mp4|webm|mov)$/i, '');
  onProgress(100, 'Export complete');

  return {
    blob,
    url,
    filename: `${cleanName}.${ext}`,
    mimeType,
    durationSec,
    method: 'webcodecs',
  };
}

async function runMediaRecorderExport(params: {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  options: ExportOptions;
  durationSec: number;
  tracks: Track[];
  clips: Clip[];
  mediaAssets: MediaAsset[];
  onProgress: (pct: number, statusText: string) => void;
  abortSignal: AbortSignal;
}): Promise<ExportResult> {
  const { canvas, ctx, options, durationSec, tracks, clips, mediaAssets, onProgress, abortSignal } = params;
  const { width, height, fps } = options;

  const stream = canvas.captureStream(fps);
  const audioCtx = studioAudioEngine.ensureContext();
  const audioDest = audioCtx.createMediaStreamDestination();
  await studioAudioEngine.startPlayback(clips, tracks, mediaAssets, 0, audioDest);
  audioDest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));

  const preferredMime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType: preferredMime,
    videoBitsPerSecond: options.bitrateMbps * 1_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    recorder.onerror = () => reject(new Error('MediaRecorder encoding failed.'));
  });

  recorder.start(200);
  const startWall = performance.now();

  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (abortSignal.aborted) {
        studioAudioEngine.stopAll();
        recorder.stop();
        reject(new Error('Export cancelled by user.'));
        return;
      }
      const elapsed = (performance.now() - startWall) / 1000;
      renderTimelineFrame({
        ctx,
        width,
        height,
        timelineTime: Math.min(durationSec, elapsed),
        tracks,
        clips,
        mediaAssets,
        isPlaying: true,
      });
      onProgress(
        Math.min(98, Math.round((elapsed / durationSec) * 100)),
        `Recording real-time stream (${elapsed.toFixed(1)}s / ${durationSec.toFixed(1)}s)...`
      );
      if (elapsed >= durationSec) {
        studioAudioEngine.stopAll();
        recorder.stop();
        resolve();
      } else {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  });

  const blob = await donePromise;
  const url = URL.createObjectURL(blob);
  const cleanName = options.filename.replace(/\.(mp4|webm|mov)$/i, '');
  onProgress(100, 'Export complete');

  return {
    blob,
    url,
    filename: `${cleanName}.webm`,
    mimeType: 'video/webm',
    durationSec,
    method: 'mediarecorder',
  };
}
