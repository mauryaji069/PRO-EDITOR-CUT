import {
  AnimatableProperty,
  Clip,
  EasingType,
  EvaluatedClipState,
  Keyframe,
} from '../types/editor';

export function applyEasing(t: number, easing: EasingType): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'linear':
      return x;
    case 'ease-in':
      return x * x * x;
    case 'ease-out':
      return 1 - Math.pow(1 - x, 3);
    case 'ease-in-out':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'smooth':
      return x * x * x * (x * (x * 6 - 15) + 10);
    case 'bounce': {
      const n1 = 7.5625;
      const d1 = 2.75;
      if (x < 1 / d1) return n1 * x * x;
      if (x < 2 / d1) {
        const y = x - 1.5 / d1;
        return n1 * y * y + 0.75;
      }
      if (x < 2.5 / d1) {
        const y = x - 2.25 / d1;
        return n1 * y * y + 0.9375;
      }
      const y = x - 2.625 / d1;
      return n1 * y * y + 0.984375;
    }
    case 'elastic': {
      if (x === 0 || x === 1) return x;
      const c4 = (2 * Math.PI) / 3;
      return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
    }
    default:
      return x;
  }
}

export function getClipBaseState(clip: Clip): EvaluatedClipState {
  return {
    x: clip.transform.x,
    y: clip.transform.y,
    scale: clip.transform.scale,
    rotation: clip.transform.rotation,
    opacity: clip.transform.opacity,
    blur: clip.effects.reduce((acc, ef) => acc + (ef.blurAmount || 0) * (ef.intensity / 100), 0),
    volume: clip.audio.volume,
    exposure: clip.colorGrading.exposure,
    saturation: clip.colorGrading.saturation,
    effectIntensity: clip.effects[0]?.intensity ?? 100,
    filterIntensity: clip.colorGrading.intensity ?? 100,
  };
}

export function evaluatePropertyAtTime(
  keyframes: Keyframe[],
  prop: AnimatableProperty,
  localTime: number,
  fallback: number
): number {
  const relevant = keyframes
    .filter((k) => k.properties[prop] !== undefined)
    .sort((a, b) => a.time - b.time);

  if (relevant.length === 0) return fallback;
  if (localTime <= relevant[0].time) return relevant[0].properties[prop] ?? fallback;
  if (localTime >= relevant[relevant.length - 1].time) {
    return relevant[relevant.length - 1].properties[prop] ?? fallback;
  }

  for (let i = 0; i < relevant.length - 1; i++) {
    const k1 = relevant[i];
    const k2 = relevant[i + 1];
    if (localTime >= k1.time && localTime <= k2.time) {
      const span = Math.max(0.0001, k2.time - k1.time);
      const rawT = (localTime - k1.time) / span;
      const easedT = applyEasing(rawT, k2.easing || 'ease-in-out');
      const v1 = k1.properties[prop] ?? fallback;
      const v2 = k2.properties[prop] ?? fallback;
      return v1 + (v2 - v1) * easedT;
    }
  }
  return fallback;
}

export function evaluateClipStateAtTime(clip: Clip, timelineTime: number): EvaluatedClipState {
  const localTime = Math.max(0, Math.min(clip.duration, timelineTime - clip.startTime));
  const base = getClipBaseState(clip);
  if (!clip.keyframes || clip.keyframes.length === 0) return base;

  return {
    x: evaluatePropertyAtTime(clip.keyframes, 'x', localTime, base.x),
    y: evaluatePropertyAtTime(clip.keyframes, 'y', localTime, base.y),
    scale: evaluatePropertyAtTime(clip.keyframes, 'scale', localTime, base.scale),
    rotation: evaluatePropertyAtTime(clip.keyframes, 'rotation', localTime, base.rotation),
    opacity: evaluatePropertyAtTime(clip.keyframes, 'opacity', localTime, base.opacity),
    blur: evaluatePropertyAtTime(clip.keyframes, 'blur', localTime, base.blur),
    volume: evaluatePropertyAtTime(clip.keyframes, 'volume', localTime, base.volume),
    exposure: evaluatePropertyAtTime(clip.keyframes, 'exposure', localTime, base.exposure),
    saturation: evaluatePropertyAtTime(clip.keyframes, 'saturation', localTime, base.saturation),
    effectIntensity: evaluatePropertyAtTime(clip.keyframes, 'effectIntensity', localTime, base.effectIntensity),
    filterIntensity: evaluatePropertyAtTime(clip.keyframes, 'filterIntensity', localTime, base.filterIntensity),
  };
}

export function upsertKeyframeAtTime(
  clip: Clip,
  localTime: number,
  updates: Partial<Record<AnimatableProperty, number>>,
  easing: EasingType = 'ease-in-out',
  tolerance = 0.05
): Keyframe[] {
  const clampedTime = Number(Math.max(0, Math.min(clip.duration, localTime)).toFixed(3));
  const existingIdx = clip.keyframes.findIndex((k) => Math.abs(k.time - clampedTime) <= tolerance);
  const currentEvaluated = evaluateClipStateAtTime(clip, clip.startTime + clampedTime);

  if (existingIdx >= 0) {
    const next = [...clip.keyframes];
    next[existingIdx] = {
      ...next[existingIdx],
      easing,
      properties: {
        ...next[existingIdx].properties,
        ...updates,
      },
    };
    return next.sort((a, b) => a.time - b.time);
  }

  const newKf: Keyframe = {
    id: `kf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    time: clampedTime,
    easing,
    properties: {
      x: currentEvaluated.x,
      y: currentEvaluated.y,
      scale: currentEvaluated.scale,
      rotation: currentEvaluated.rotation,
      opacity: currentEvaluated.opacity,
      ...updates,
    },
  };
  return [...clip.keyframes, newKf].sort((a, b) => a.time - b.time);
}

export function findNearestKeyframe(
  keyframes: Keyframe[],
  localTime: number,
  tolerance = 0.08
): Keyframe | undefined {
  return keyframes.find((k) => Math.abs(k.time - localTime) <= tolerance);
}

export function findKeyframeForProperty(
  keyframes: Keyframe[],
  prop: AnimatableProperty,
  localTime: number,
  tolerance = 0.08
): Keyframe | undefined {
  return keyframes.find((k) => k.properties[prop] !== undefined && Math.abs(k.time - localTime) <= tolerance);
}

export function getPreviousKeyframeTime(clip: Clip, currentTimelineTime: number): number | null {
  const local = currentTimelineTime - clip.startTime;
  const sorted = [...clip.keyframes].sort((a, b) => a.time - b.time);
  const prev = [...sorted].reverse().find((k) => k.time < local - 0.04);
  return prev ? clip.startTime + prev.time : null;
}

export function getNextKeyframeTime(clip: Clip, currentTimelineTime: number): number | null {
  const local = currentTimelineTime - clip.startTime;
  const sorted = [...clip.keyframes].sort((a, b) => a.time - b.time);
  const next = sorted.find((k) => k.time > local + 0.04);
  return next ? clip.startTime + next.time : null;
}

export function deleteKeyframeAtTime(clip: Clip, localTime: number, tolerance = 0.08): Keyframe[] {
  return clip.keyframes.filter((k) => Math.abs(k.time - localTime) > tolerance);
}

export function duplicateKeyframe(keyframes: Keyframe[], keyframeId: string, offsetSec = 0.5): Keyframe[] {
  const target = keyframes.find((k) => k.id === keyframeId);
  if (!target) return keyframes;
  const copy: Keyframe = {
    id: `kf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    time: Number((target.time + offsetSec).toFixed(3)),
    easing: target.easing,
    properties: { ...target.properties },
  };
  return [...keyframes, copy].sort((a, b) => a.time - b.time);
}
