import { Clip, MediaAsset, Track } from '../types/editor';
import { evaluateClipStateAtTime } from './keyframeEngine';
import { getCachedAudioBuffer, setCachedAudioBuffer } from './mediaManager';

interface ActiveAudioNode {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: ActiveAudioNode[] = [];
  private previewNode: AudioBufferSourceNode | null = null;
  private isPlaying = false;

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  async decodeAssetBuffer(asset: MediaAsset): Promise<AudioBuffer | null> {
    const cached = getCachedAudioBuffer(asset.id);
    if (cached) return cached;
    try {
      const ctx = this.ensureContext();
      const resp = await fetch(asset.src);
      const arr = await resp.arrayBuffer();
      const buf = await ctx.decodeAudioData(arr);
      setCachedAudioBuffer(asset.id, buf);
      return buf;
    } catch {
      return null;
    }
  }

  stopPreview() {
    if (this.previewNode) {
      try {
        this.previewNode.stop();
        this.previewNode.disconnect();
      } catch {
        // ignore
      }
      this.previewNode = null;
    }
  }

  async previewAsset(asset: MediaAsset): Promise<void> {
    this.stopPreview();
    const ctx = this.ensureContext();
    const buf = await this.decodeAssetBuffer(asset);
    if (!buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.masterGain!);
    src.start(0, 0, Math.min(4.5, buf.duration));
    this.previewNode = src;
    src.onended = () => {
      if (this.previewNode === src) this.previewNode = null;
    };
  }

  stopAll() {
    this.stopPreview();
    for (const node of this.activeNodes) {
      try {
        node.source.stop();
        node.source.disconnect();
        node.gain.disconnect();
      } catch {
        // ignore stopped nodes
      }
    }
    this.activeNodes = [];
    this.isPlaying = false;
  }

  async startPlayback(
    clips: Clip[],
    tracks: Track[],
    assets: MediaAsset[],
    playheadTime: number,
    destination?: AudioNode
  ) {
    this.stopAll();
    const ctx = this.ensureContext();
    const targetNode = destination ?? this.masterGain!;
    this.isPlaying = true;

    const anySolo = tracks.some((t) => t.solo);
    const activeTrackIds = new Set(
      tracks
        .filter((t) => !t.muted && (!anySolo || t.solo))
        .map((t) => t.id)
    );

    const audioClips = clips.filter(
      (c) =>
        (c.type === 'audio' || c.type === 'video') &&
        !c.audio.muted &&
        activeTrackIds.has(c.trackId) &&
        c.startTime + c.duration > playheadTime
    );

    const hasDuckingSource = audioClips.some((c) => c.audio.ducking > 0);

    for (const clip of audioClips) {
      const asset = assets.find((a) => a.id === clip.mediaId);
      if (!asset) continue;
      const buffer = await this.decodeAssetBuffer(asset);
      if (!buffer || !this.isPlaying) continue;

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const pitchShift =
        clip.audio.voiceChanger === 'deep'
          ? 0.78
          : clip.audio.voiceChanger === 'chipmunk'
            ? 1.45
            : clip.audio.pitch;
      src.playbackRate.value = Math.max(0.25, Math.min(3, clip.speed * pitchShift));

      const bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf';
      bass.frequency.value = 120;
      bass.gain.value = clip.audio.eqBass + (clip.audio.voiceChanger === 'radio' ? -6 : 0);

      const mid = ctx.createBiquadFilter();
      mid.type = 'peaking';
      mid.frequency.value = 1000;
      mid.gain.value = clip.audio.eqMid + (clip.audio.voiceEnhance > 0 ? clip.audio.voiceEnhance * 0.04 : 0);

      const treble = ctx.createBiquadFilter();
      treble.type = 'highshelf';
      treble.frequency.value = 6000;
      treble.gain.value = clip.audio.eqTreble + (clip.audio.voiceChanger === 'studio' ? 3 : 0);

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = clip.audio.noiseReduction > 0 ? 80 + clip.audio.noiseReduction * 1.4 : 20;

      // Compressor / Limiter
      const compressor = ctx.createDynamicsCompressor();
      if (clip.audio.compressor > 0 || clip.audio.limiter) {
        compressor.threshold.value = clip.audio.limiter ? -3 : -10 - (clip.audio.compressor / 100) * 26;
        compressor.ratio.value = clip.audio.limiter ? 20 : 2 + (clip.audio.compressor / 100) * 10;
      } else {
        compressor.threshold.value = 0;
        compressor.ratio.value = 1;
      }

      const gain = ctx.createGain();
      const evaluated = evaluateClipStateAtTime(clip, Math.max(playheadTime, clip.startTime));
      let vol = evaluated.volume;
      if (hasDuckingSource && clip.audio.ducking === 0) {
        vol *= 0.55;
      }

      const whenDelay = Math.max(0, clip.startTime - playheadTime);
      const offsetInClip = Math.max(0, playheadTime - clip.startTime);
      const offsetInSource = Math.min(
        Math.max(0, buffer.duration - 0.05),
        clip.sourceOffset + offsetInClip * clip.speed
      );
      const remaining = Math.max(0.05, clip.duration - offsetInClip);

      const startAt = ctx.currentTime + whenDelay;
      gain.gain.setValueAtTime(clip.audio.fadeIn > 0 && offsetInClip < clip.audio.fadeIn ? 0.001 : vol, startAt);
      if (clip.audio.fadeIn > 0 && offsetInClip < clip.audio.fadeIn) {
        gain.gain.linearRampToValueAtTime(vol, startAt + (clip.audio.fadeIn - offsetInClip));
      }
      if (clip.audio.fadeOut > 0 && remaining > clip.audio.fadeOut) {
        const fadeStart = startAt + remaining - clip.audio.fadeOut;
        gain.gain.setValueAtTime(vol, fadeStart);
        gain.gain.linearRampToValueAtTime(0.001, startAt + remaining);
      }

      src.connect(hp);
      hp.connect(bass);
      bass.connect(mid);
      mid.connect(treble);
      treble.connect(compressor);
      compressor.connect(gain);

      // Stereo Panning
      let outNode: AudioNode = gain;
      if (typeof ctx.createStereoPanner === 'function' && clip.audio.stereoMode !== 'mono') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-1, Math.min(1, clip.audio.pan ?? 0));
        gain.connect(panner);
        outNode = panner;
      }

      if (clip.audio.echo > 0 || clip.audio.reverb > 0) {
        const delay = ctx.createDelay();
        delay.delayTime.value = clip.audio.echo > 0 ? 0.28 : 0.09;
        const fb = ctx.createGain();
        const fxAmt = Math.max(clip.audio.echo, clip.audio.reverb * 0.7);
        fb.gain.value = Math.min(0.65, fxAmt / 140);
        outNode.connect(delay);
        delay.connect(fb);
        fb.connect(delay);
        delay.connect(targetNode);
      }

      if (clip.audio.stereoMode === 'mono') {
        const merger = ctx.createChannelMerger(2);
        gain.connect(merger, 0, 0);
        gain.connect(merger, 0, 1);
        merger.connect(targetNode);
      } else {
        outNode.connect(targetNode);
      }

      src.start(startAt, offsetInSource, remaining / Math.max(0.25, clip.speed));
      this.activeNodes.push({ source: src, gain });
    }
  }
}

export const studioAudioEngine = new StudioAudioEngine();
