import { ElementDef } from '../catalogs/elements';
import {
  AudioConfig,
  CaptionStyleConfig,
  Clip,
  ColorGradingConfig,
  MaskConfig,
  MediaAsset,
  TextStyleConfig,
  TransformState,
} from '../types/editor';

export function createDefaultTransform(): TransformState {
  return {
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
    opacity: 1,
    flipH: false,
    flipV: false,
    cropTop: 0,
    cropBottom: 0,
    cropLeft: 0,
    cropRight: 0,
    stabilize: 0,
    pipPreset: 'none',
  };
}

export function createDefaultColorGrading(): ColorGradingConfig {
  return {
    presetId: 'none',
    intensity: 100,
    exposure: 0,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    temperature: 0,
    tint: 0,
    highlights: 0,
    shadows: 0,
    whites: 0,
    blacks: 0,
    hslHue: 0,
    hslSaturation: 0,
    hslLightness: 0,
    curveLift: 0,
    curveGamma: 0,
    curveGain: 0,
    shadowWheelColor: '#000000',
    midtoneWheelColor: '#808080',
    highlightWheelColor: '#ffffff',
    vignette: 0,
    grain: 0,
    sharpen: 0,
    fade: 0,
  };
}

export function createDefaultAudio(): AudioConfig {
  return {
    volume: 1,
    muted: false,
    fadeIn: 0,
    fadeOut: 0,
    noiseReduction: 0,
    voiceEnhance: 0,
    eqBass: 0,
    eqMid: 0,
    eqTreble: 0,
    compressor: 0,
    limiter: false,
    reverb: 0,
    echo: 0,
    pitch: 1,
    pan: 0,
    voiceChanger: 'none',
    stereoMode: 'stereo',
    ducking: 0,
  };
}

export function createDefaultMask(): MaskConfig {
  return {
    type: 'none',
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
    feather: 8,
    invert: false,
  };
}

export function createDefaultTextStyle(content = 'POWER EDITOR PRO'): TextStyleConfig {
  return {
    content,
    presetCategory: 'Main Heading',
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 54,
    fontWeight: 700,
    italic: false,
    underline: false,
    strikethrough: false,
    color: '#FFFFFF',
    gradientEnabled: false,
    gradientStart: '#38BDF8',
    gradientEnd: '#F59E0B',
    gradientAngle: 45,
    outlineColor: '#000000',
    outlineWidth: 0,
    shadowColor: 'rgba(0,0,0,0.75)',
    shadowBlur: 10,
    shadowOffsetX: 0,
    shadowOffsetY: 4,
    glowColor: '#38BDF8',
    glowBlur: 0,
    backgroundColor: '#0B0D10',
    backgroundOpacity: 0,
    backgroundPadding: 14,
    letterSpacing: 0,
    wordSpacing: 0,
    lineHeight: 1.2,
    paragraphSpacing: 8,
    boxWidth: 85,
    boxHeight: 40,
    textDirection: 'ltr',
    align: 'center',
    verticalAlign: 'middle',
    curve: 0,
    depth3D: 0,
    inAnimationId: 'fade-in',
    outAnimationId: 'fade-out',
    loopAnimationId: 'none',
    comboAnimationId: 'none',
    animDuration: 0.6,
    animDelay: 0,
    animSpeed: 1,
    animIntensity: 70,
    animRepeat: 1,
    animEasing: 'ease-out',
    animDirection: 'normal',
  };
}

export function createDefaultCaptionStyle(
  presetId: CaptionStyleConfig['presetId'] = 'bold-hinglish'
): CaptionStyleConfig {
  if (presetId === 'karaoke') {
    return {
      presetId: 'karaoke',
      fontFamily: 'Poppins',
      fontSize: 40,
      color: '#F8FAFC',
      highlightColor: '#FACC15',
      backgroundColor: '#0B0D10',
      backgroundOpacity: 0.65,
      positionY: 0.34,
      wordHighlight: true,
      animation: 'pop',
    };
  }
  if (presetId === 'minimal') {
    return {
      presetId: 'minimal',
      fontFamily: 'Inter',
      fontSize: 32,
      color: '#FFFFFF',
      highlightColor: '#38BDF8',
      backgroundColor: '#000000',
      backgroundOpacity: 0.35,
      positionY: 0.36,
      wordHighlight: false,
      animation: 'fade',
    };
  }
  if (presetId === 'cinema-box') {
    return {
      presetId: 'cinema-box',
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 34,
      color: '#F8FAFC',
      highlightColor: '#38BDF8',
      backgroundColor: '#090B0E',
      backgroundOpacity: 0.85,
      positionY: 0.36,
      wordHighlight: false,
      animation: 'slide-up',
    };
  }
  return {
    presetId,
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 38,
    color: '#FFFFFF',
    highlightColor: '#FACC15',
    backgroundColor: '#0B0D10',
    backgroundOpacity: 0.72,
    positionY: 0.34,
    wordHighlight: true,
    animation: 'pop',
  };
}

export function createClipFromMedia(
  asset: MediaAsset,
  trackId: string,
  startTime: number
): Clip {
  const clipType: Clip['type'] =
    asset.kind === 'audio'
      ? 'audio'
      : asset.kind === 'image'
        ? 'image'
        : asset.kind === 'overlay'
          ? 'overlay'
          : asset.kind === 'sticker'
            ? 'sticker'
            : 'video';

  const duration = asset.duration > 0 ? Math.min(asset.duration, 12) : 5;
  return {
    id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    trackId,
    type: clipType,
    name: asset.name,
    mediaId: asset.id,
    startTime: Number(startTime.toFixed(3)),
    duration: Number(duration.toFixed(3)),
    sourceOffset: 0,
    sourceDuration: asset.duration || 30,
    speed: 1,
    reversed: false,
    freezeFrame: false,
    locked: false,
    hidden: false,
    blendMode: asset.kind === 'overlay' ? 'screen' : 'source-over',
    transform: createDefaultTransform(),
    colorGrading: createDefaultColorGrading(),
    audio: createDefaultAudio(),
    mask: createDefaultMask(),
    chromaKey: {
      enabled: false,
      color: '#00b140',
      similarity: 35,
      smoothness: 15,
      spill: 20,
    },
    effects: [],
    keyframes: [],
  };
}

export function createClipFromElement(
  el: ElementDef,
  trackId: string,
  startTime: number
): Clip {
  return {
    id: `clip-el-${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    trackId,
    type: 'sticker',
    name: el.name,
    startTime: Number(startTime.toFixed(3)),
    duration: 4.0,
    sourceOffset: 0,
    sourceDuration: 15,
    speed: 1,
    reversed: false,
    freezeFrame: false,
    locked: false,
    hidden: false,
    blendMode: el.category === 'Video Overlays' ? 'screen' : 'source-over',
    transform: createDefaultTransform(),
    colorGrading: createDefaultColorGrading(),
    audio: createDefaultAudio(),
    mask: createDefaultMask(),
    chromaKey: {
      enabled: false,
      color: '#00b140',
      similarity: 35,
      smoothness: 15,
      spill: 20,
    },
    effects: [],
    keyframes: [],
    stickerData: { ...el.data },
  };
}

export function splitClipAtTime(clips: Clip[], clipId: string, splitTime: number): Clip[] {
  const idx = clips.findIndex((c) => c.id === clipId);
  if (idx === -1) return clips;
  const clip = clips[idx];
  if (clip.locked) return clips;

  const minSegment = 0.2;
  if (splitTime <= clip.startTime + minSegment || splitTime >= clip.startTime + clip.duration - minSegment) {
    return clips;
  }

  const leftDur = Number((splitTime - clip.startTime).toFixed(3));
  const rightDur = Number((clip.duration - leftDur).toFixed(3));

  const leftClip: Clip = {
    ...clip,
    duration: leftDur,
    transitionOut: undefined,
    keyframes: clip.keyframes
      .filter((k) => k.time <= leftDur)
      .map((k) => ({ ...k, properties: { ...k.properties } })),
  };

  const rightClip: Clip = {
    ...clip,
    id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    startTime: Number(splitTime.toFixed(3)),
    duration: rightDur,
    sourceOffset: Number((clip.sourceOffset + leftDur * clip.speed).toFixed(3)),
    transitionIn: undefined,
    keyframes: clip.keyframes
      .filter((k) => k.time >= leftDur)
      .map((k) => ({
        ...k,
        id: `kf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        time: Number((k.time - leftDur).toFixed(3)),
        properties: { ...k.properties },
      })),
  };

  const next = [...clips];
  next.splice(idx, 1, leftClip, rightClip);
  return next;
}

export function trimClipEdge(
  clip: Clip,
  edge: 'left' | 'right',
  deltaSec: number,
  minDuration = 0.25
): Clip {
  if (clip.locked) return clip;
  if (edge === 'left') {
    const maxShift = clip.duration - minDuration;
    const clampedDelta = Math.max(-clip.startTime, Math.min(maxShift, deltaSec));
    const newStart = Number((clip.startTime + clampedDelta).toFixed(3));
    const newDuration = Number((clip.duration - clampedDelta).toFixed(3));
    const newOffset = Math.max(0, Number((clip.sourceOffset + clampedDelta * clip.speed).toFixed(3)));
    return {
      ...clip,
      startTime: newStart,
      duration: newDuration,
      sourceOffset: newOffset,
      keyframes: clip.keyframes
        .map((k) => ({ ...k, time: Number((k.time - clampedDelta).toFixed(3)) }))
        .filter((k) => k.time >= 0 && k.time <= newDuration),
    };
  }
  const newDuration = Math.max(minDuration, Number((clip.duration + deltaSec).toFixed(3)));
  return {
    ...clip,
    duration: newDuration,
    keyframes: clip.keyframes.filter((k) => k.time <= newDuration),
  };
}

export function rippleDeleteClip(clips: Clip[], clipId: string): Clip[] {
  const target = clips.find((c) => c.id === clipId);
  if (!target || target.locked) return clips;
  const gap = target.duration;
  const targetEnd = target.startTime + target.duration;

  return clips
    .filter((c) => c.id !== clipId)
    .map((c) => {
      if (c.trackId === target.trackId && c.startTime >= targetEnd - 0.001) {
        return { ...c, startTime: Number(Math.max(0, c.startTime - gap).toFixed(3)) };
      }
      return c;
    });
}

export function magneticPackTrack(clips: Clip[], trackId: string): Clip[] {
  const trackClips = clips
    .filter((c) => c.trackId === trackId)
    .sort((a, b) => a.startTime - b.startTime);

  let cursor = 0;
  const updated = new Map<string, number>();
  for (const c of trackClips) {
    updated.set(c.id, Number(cursor.toFixed(3)));
    cursor += c.duration;
  }

  return clips.map((c) => (updated.has(c.id) ? { ...c, startTime: updated.get(c.id)! } : c));
}

export function snapTimelineTime(
  candidateTime: number,
  clips: Clip[],
  ignoreClipId: string | null,
  playheadTime: number,
  thresholdSec = 0.14
): number {
  const targets = [0, playheadTime];
  for (const c of clips) {
    if (c.id === ignoreClipId) continue;
    targets.push(c.startTime, c.startTime + c.duration);
  }
  let best = candidateTime;
  let bestDist = thresholdSec;
  for (const t of targets) {
    const dist = Math.abs(t - candidateTime);
    if (dist < bestDist) {
      bestDist = dist;
      best = t;
    }
  }
  return Number(Math.max(0, best).toFixed(3));
}

export function duplicateClip(clips: Clip[], clipId: string): { clips: Clip[]; newClipId: string | null } {
  const source = clips.find((c) => c.id === clipId);
  if (!source) return { clips, newClipId: null };
  const newId = `clip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const copy: Clip = {
    ...structuredClone(source),
    id: newId,
    name: `${source.name} Copy`,
    startTime: Number((source.startTime + source.duration).toFixed(3)),
  };
  return { clips: [...clips, copy], newClipId: newId };
}

export function createFreezeFrame(clips: Clip[], clipId: string, atTime: number): Clip[] {
  const source = clips.find((c) => c.id === clipId);
  if (!source) return clips;
  const freezeClip: Clip = {
    ...structuredClone(source),
    id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: `${source.name} (Freeze)`,
    startTime: Number((source.startTime + source.duration).toFixed(3)),
    duration: 2.5,
    sourceOffset: Number(Math.max(0, atTime - source.startTime + source.sourceOffset).toFixed(3)),
    freezeFrame: true,
    keyframes: [],
  };
  return [...clips, freezeClip];
}

export function mergeAdjacentClips(clips: Clip[], clipIds: string[]): Clip[] {
  const selected = clips
    .filter((c) => clipIds.includes(c.id))
    .sort((a, b) => a.startTime - b.startTime);
  if (selected.length < 2) return clips;

  const first = selected[0];
  const last = selected[selected.length - 1];
  const mergedDuration = Number((last.startTime + last.duration - first.startTime).toFixed(3));
  const merged: Clip = {
    ...structuredClone(first),
    name: `${first.name} (Merged)`,
    duration: mergedDuration,
  };

  const removeSet = new Set(selected.slice(1).map((c) => c.id));
  return clips
    .filter((c) => !removeSet.has(c.id))
    .map((c) => (c.id === first.id ? merged : c));
}

export function getTimelineDuration(clips: Clip[]): number {
  if (clips.length === 0) return 15;
  return Math.max(10, ...clips.map((c) => c.startTime + c.duration));
}

export function formatTimecode(seconds: number, fps = 30): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe - Math.floor(safe)) * fps);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
}
