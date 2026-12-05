import { applyEasing } from '../engine/keyframeEngine';
import { EasingType } from '../types/editor';

export type TextAnimGroup = 'in' | 'out' | 'loop' | 'combo';

export interface TextAnimationDef {
  id: string;
  name: string;
  group: TextAnimGroup;
  mode: string;
}

const IN_NAMES = [
  'Fade In', 'Fade Up', 'Fade Down', 'Slide In Left', 'Slide In Right',
  'Slide In Up', 'Slide In Down', 'Zoom In', 'Zoom Out', 'Pop In',
  'Bounce In', 'Elastic In', 'Rotate In', 'Flip In', 'Swing In',
  'Roll In', 'Light Reveal', 'Mask Reveal', 'Wipe In', 'Typewriter',
  'Character Reveal', 'Word Reveal', 'Line Reveal', 'Tracking Reveal', 'Blur In',
  'Focus In', 'Glitch In', 'RGB In', 'Neon In', 'Scale In',
];

const OUT_NAMES = [
  'Fade Out', 'Fade Down', 'Fade Up', 'Slide Out Left', 'Slide Out Right',
  'Slide Out Up', 'Slide Out Down', 'Zoom Out', 'Pop Out', 'Bounce Out',
  'Elastic Out', 'Rotate Out', 'Flip Out', 'Swing Out', 'Roll Out',
  'Mask Hide', 'Wipe Out', 'Blur Out', 'Focus Out', 'Glitch Out',
  'RGB Out', 'Neon Out', 'Scale Out', 'Shrink Out', 'Spin Out',
  'Drop Out', 'Stretch Out', 'Dissolve Out', 'Particle Out', 'Flash Out',
];

const LOOP_NAMES = [
  'Pulse', 'Bounce', 'Shake', 'Swing', 'Wave',
  'Float', 'Flicker', 'Neon Flicker', 'Glow Pulse', 'Color Cycle',
  'RGB Shift', 'Typewriter Loop', 'Heartbeat', 'Pendulum', 'Rotate Loop',
  'Spin Loop', 'Breathing', 'Jitter', 'Hover', 'Wobble',
];

const COMBO_NAMES = [
  'Fade + Zoom', 'Slide + Fade', 'Bounce + Fade', 'Rotate + Fade', 'Blur + Fade',
  'Glitch + RGB', 'Zoom + Blur', 'Pop + Bounce', 'Elastic + Scale', 'Spin + Zoom',
  'Flash + Zoom', 'Typewriter + Fade', 'Mask + Slide', 'Glow + Pulse', 'Shake + RGB',
  '3D Flip + Fade', 'Perspective Reveal', 'Kinetic Typography', 'Word-by-Word Motion', 'Character-by-Character Motion',
];

function slugify(prefix: string, name: string) {
  return `${prefix}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

export const TEXT_IN_ANIMATIONS: TextAnimationDef[] = IN_NAMES.map((name, i) => ({
  id: i === 0 ? 'fade-in' : slugify('in', name),
  name,
  group: 'in',
  mode: name.toLowerCase(),
}));

export const TEXT_OUT_ANIMATIONS: TextAnimationDef[] = OUT_NAMES.map((name, i) => ({
  id: i === 0 ? 'fade-out' : slugify('out', name),
  name,
  group: 'out',
  mode: name.toLowerCase(),
}));

export const TEXT_LOOP_ANIMATIONS: TextAnimationDef[] = LOOP_NAMES.map((name) => ({
  id: slugify('loop', name),
  name,
  group: 'loop',
  mode: name.toLowerCase(),
}));

export const TEXT_COMBO_ANIMATIONS: TextAnimationDef[] = COMBO_NAMES.map((name) => ({
  id: slugify('combo', name),
  name,
  group: 'combo',
  mode: name.toLowerCase(),
}));

export const ALL_TEXT_ANIMATIONS: TextAnimationDef[] = [
  ...TEXT_IN_ANIMATIONS,
  ...TEXT_OUT_ANIMATIONS,
  ...TEXT_LOOP_ANIMATIONS,
  ...TEXT_COMBO_ANIMATIONS,
];

export interface EvaluatedTextAnim {
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  opacity: number;
  blur: number;
  rgbSplit: number;
  letterSpacingDelta: number;
  visibleCharRatio: number;
  clipProgress: number; // 0..1 wipe
  glowBoost: number;
  hueShift: number;
}

export function evaluateTextAnimation(params: {
  inId: string;
  outId: string;
  loopId: string;
  comboId: string;
  localTime: number;
  duration: number;
  animDuration: number;
  animDelay: number;
  animSpeed: number;
  animIntensity: number;
  animEasing: EasingType;
  animDirection: 'normal' | 'reverse';
}): EvaluatedTextAnim {
  const {
    inId,
    outId,
    loopId,
    comboId,
    localTime,
    duration,
    animDuration,
    animDelay,
    animSpeed,
    animIntensity,
    animEasing,
    animDirection,
  } = params;

  const res: EvaluatedTextAnim = {
    dx: 0,
    dy: 0,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    opacity: 1,
    blur: 0,
    rgbSplit: 0,
    letterSpacingDelta: 0,
    visibleCharRatio: 1,
    clipProgress: 1,
    glowBoost: 0,
    hueShift: 0,
  };

  const intensity = animIntensity / 100;
  const effDur = Math.max(0.15, animDuration / Math.max(0.2, animSpeed));
  const tAfterDelay = localTime - animDelay;

  // IN PHASE
  if (inId !== 'none' && tAfterDelay < effDur) {
    const raw = Math.max(0, Math.min(1, tAfterDelay / effDur));
    const p = applyEasing(animDirection === 'reverse' ? 1 - raw : raw, animEasing);
    const inv = 1 - p;
    const def = TEXT_IN_ANIMATIONS.find((a) => a.id === inId);
    const mode = def?.mode || 'fade in';

    res.opacity *= p;
    if (mode.includes('up')) res.dy += 60 * inv * intensity;
    if (mode.includes('down')) res.dy -= 60 * inv * intensity;
    if (mode.includes('left')) res.dx -= 120 * inv * intensity;
    if (mode.includes('right')) res.dx += 120 * inv * intensity;
    if (mode.includes('zoom in') || mode.includes('scale in') || mode.includes('pop')) {
      const s = mode.includes('pop') ? 0.3 + p * 0.7 + Math.sin(p * Math.PI) * 0.15 : 0.4 + 0.6 * p;
      res.scaleX *= s;
      res.scaleY *= s;
    }
    if (mode.includes('zoom out')) {
      const s = 1 + 0.8 * inv * intensity;
      res.scaleX *= s;
      res.scaleY *= s;
    }
    if (mode.includes('bounce')) {
      const b = applyEasing(raw, 'bounce');
      res.scaleX *= 0.5 + 0.5 * b;
      res.scaleY *= 0.5 + 0.5 * b;
      res.opacity = Math.min(1, raw * 3);
    }
    if (mode.includes('elastic')) {
      const el = applyEasing(raw, 'elastic');
      res.scaleX *= el;
      res.scaleY *= el;
    }
    if (mode.includes('rotate') || mode.includes('roll') || mode.includes('swing')) {
      res.rotation += (mode.includes('roll') ? -180 : -45) * inv * intensity;
    }
    if (mode.includes('flip')) {
      res.scaleY *= Math.max(0.05, p);
    }
    if (mode.includes('blur') || mode.includes('focus')) {
      res.blur += 14 * inv * intensity;
    }
    if (mode.includes('glitch') || mode.includes('rgb')) {
      res.rgbSplit += 18 * inv * intensity;
      res.dx += Math.sin(raw * 45) * 14 * inv * intensity;
    }
    if (mode.includes('neon') || mode.includes('light')) {
      res.glowBoost += 22 * (1 - Math.abs(p - 0.5) * 2) * intensity;
    }
    if (mode.includes('tracking')) {
      res.letterSpacingDelta += 24 * inv * intensity;
    }
    if (mode.includes('typewriter') || mode.includes('character') || mode.includes('word') || mode.includes('line')) {
      res.visibleCharRatio = Math.max(0.05, raw);
      res.opacity = 1;
    }
    if (mode.includes('mask') || mode.includes('wipe')) {
      res.clipProgress = p;
      res.opacity = 1;
    }
  }

  // OUT PHASE
  const outStart = duration - effDur;
  if (outId !== 'none' && localTime > outStart) {
    const raw = Math.max(0, Math.min(1, (localTime - outStart) / effDur));
    const p = applyEasing(raw, animEasing);
    const def = TEXT_OUT_ANIMATIONS.find((a) => a.id === outId);
    const mode = def?.mode || 'fade out';

    res.opacity *= 1 - p;
    if (mode.includes('up')) res.dy -= 60 * p * intensity;
    if (mode.includes('down') || mode.includes('drop')) res.dy += 70 * p * intensity;
    if (mode.includes('left')) res.dx -= 120 * p * intensity;
    if (mode.includes('right')) res.dx += 120 * p * intensity;
    if (mode.includes('zoom out') || mode.includes('shrink') || mode.includes('scale out')) {
      const s = Math.max(0.1, 1 - 0.8 * p * intensity);
      res.scaleX *= s;
      res.scaleY *= s;
    }
    if (mode.includes('pop')) {
      const s = 1 + 0.4 * Math.sin(p * Math.PI) * intensity;
      res.scaleX *= s;
      res.scaleY *= s;
    }
    if (mode.includes('spin') || mode.includes('rotate') || mode.includes('roll') || mode.includes('swing')) {
      res.rotation += 90 * p * intensity;
    }
    if (mode.includes('flip')) {
      res.scaleY *= Math.max(0.05, 1 - p);
    }
    if (mode.includes('stretch')) {
      res.scaleX *= 1 + 1.4 * p * intensity;
      res.scaleY *= Math.max(0.1, 1 - 0.7 * p);
    }
    if (mode.includes('blur') || mode.includes('focus')) {
      res.blur += 16 * p * intensity;
    }
    if (mode.includes('glitch') || mode.includes('rgb')) {
      res.rgbSplit += 20 * p * intensity;
      res.dx += Math.cos(raw * 50) * 16 * p * intensity;
    }
    if (mode.includes('wipe') || mode.includes('mask')) {
      res.clipProgress = Math.min(res.clipProgress, 1 - p);
      res.opacity = 1;
    }
    if (mode.includes('flash') || mode.includes('neon')) {
      res.glowBoost += 26 * p * intensity;
    }
  }

  // LOOP PHASE
  if (loopId !== 'none') {
    const def = TEXT_LOOP_ANIMATIONS.find((a) => a.id === loopId);
    const mode = def?.mode || 'pulse';
    const phase = localTime * animSpeed * Math.PI * 2;
    if (mode === 'pulse' || mode === 'breathing') {
      const s = 1 + Math.sin(phase) * 0.08 * intensity;
      res.scaleX *= s;
      res.scaleY *= s;
    } else if (mode === 'heartbeat') {
      const beat = Math.pow(Math.max(0, Math.sin(phase * 1.3)), 4);
      res.scaleX *= 1 + beat * 0.16 * intensity;
      res.scaleY *= 1 + beat * 0.16 * intensity;
    } else if (mode === 'bounce' || mode === 'float' || mode === 'hover') {
      res.dy += Math.sin(phase) * (mode === 'bounce' ? 18 : 10) * intensity;
    } else if (mode === 'shake' || mode === 'jitter') {
      res.dx += Math.sin(phase * 6) * 8 * intensity;
      res.dy += Math.cos(phase * 7) * 5 * intensity;
    } else if (mode === 'swing' || mode === 'pendulum' || mode === 'wobble') {
      res.rotation += Math.sin(phase) * 10 * intensity;
    } else if (mode === 'rotate loop' || mode === 'spin loop') {
      res.rotation += (localTime * animSpeed * 90) % 360;
    } else if (mode === 'wave') {
      res.dy += Math.sin(phase) * 8 * intensity;
      res.rotation += Math.cos(phase) * 4 * intensity;
    } else if (mode.includes('flicker')) {
      res.opacity *= 0.65 + 0.35 * Math.abs(Math.sin(phase * 5));
      if (mode.includes('neon')) res.glowBoost += 14 * intensity;
    } else if (mode === 'glow pulse') {
      res.glowBoost += (10 + 14 * Math.sin(phase)) * intensity;
    } else if (mode === 'color cycle') {
      res.hueShift = (localTime * animSpeed * 120) % 360;
    } else if (mode === 'rgb shift') {
      res.rgbSplit += (4 + 8 * Math.abs(Math.sin(phase * 2))) * intensity;
    } else if (mode === 'typewriter loop') {
      const cycle = (localTime * animSpeed * 0.5) % 1;
      res.visibleCharRatio = Math.min(1, cycle * 1.3);
    }
  }

  // COMBO PHASE
  if (comboId !== 'none') {
    const def = TEXT_COMBO_ANIMATIONS.find((a) => a.id === comboId);
    const mode = def?.mode || '';
    const p = applyEasing(Math.min(1, localTime / Math.max(0.2, effDur)), animEasing);
    const inv = 1 - p;
    if (mode.includes('zoom')) {
      res.scaleX *= 0.65 + 0.35 * p;
      res.scaleY *= 0.65 + 0.35 * p;
    }
    if (mode.includes('rgb') || mode.includes('glitch')) {
      res.rgbSplit += 12 * inv * intensity + 3 * Math.abs(Math.sin(localTime * 12)) * intensity;
    }
    if (mode.includes('blur')) {
      res.blur += 10 * inv * intensity;
    }
    if (mode.includes('kinetic') || mode.includes('word') || mode.includes('character')) {
      res.visibleCharRatio = Math.min(1, localTime / Math.max(0.3, effDur));
      res.dy += Math.sin(localTime * 8) * 3 * intensity;
    }
    if (mode.includes('glow')) {
      res.glowBoost += 12 * intensity;
    }
    if (mode.includes('3d') || mode.includes('perspective')) {
      res.scaleY *= 0.3 + 0.7 * p;
      res.rotation += -15 * inv * intensity;
    }
  }

  return res;
}
