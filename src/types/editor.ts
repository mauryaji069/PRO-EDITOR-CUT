export type MediaKind = 'video' | 'audio' | 'image' | 'overlay' | 'sticker';

export type TrackType = 'video' | 'audio' | 'text' | 'overlay' | 'caption' | 'effect';

export type BlendMode =
  | 'source-over'
  | 'screen'
  | 'multiply'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'hard-light'
  | 'soft-light'
  | 'difference';

export type EasingType = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'smooth' | 'bounce' | 'elastic';

export type AnimatableProperty =
  | 'x'
  | 'y'
  | 'scale'
  | 'rotation'
  | 'opacity'
  | 'blur'
  | 'volume'
  | 'exposure'
  | 'saturation'
  | 'effectIntensity'
  | 'filterIntensity';

export interface Keyframe {
  id: string;
  /** Time relative to the start of the clip in seconds */
  time: number;
  easing: EasingType;
  properties: Partial<Record<AnimatableProperty, number>>;
}

export interface TransformState {
  x: number; // normalized offset from canvas center (-1 to 1, where 0 is center)
  y: number; // normalized offset from canvas center (-1 to 1, where 0 is center)
  scale: number; // 1.0 = fit
  rotation: number; // degrees
  opacity: number; // 0 to 1
  flipH: boolean;
  flipV: boolean;
  cropTop: number; // 0 to 0.45
  cropBottom: number;
  cropLeft: number;
  cropRight: number;
  stabilize: number; // 0 to 100
  pipPreset?: 'none' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}

export interface ColorGradingConfig {
  presetId: string;
  intensity: number; // 0 to 100
  exposure: number; // -100 to 100
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  temperature: number; // -100 to 100
  tint: number; // -100 to 100
  highlights: number; // -100 to 100
  shadows: number; // -100 to 100
  whites: number; // -100 to 100
  blacks: number; // -100 to 100
  hslHue: number; // -180 to 180
  hslSaturation: number; // -100 to 100
  hslLightness: number; // -100 to 100
  curveLift: number; // -50 to 50
  curveGamma: number; // -50 to 50
  curveGain: number; // -50 to 50
  shadowWheelColor: string;
  midtoneWheelColor: string;
  highlightWheelColor: string;
  vignette: number; // 0 to 100
  grain: number; // 0 to 100
  sharpen: number; // 0 to 100
  fade: number; // 0 to 100
}

export interface AudioConfig {
  volume: number; // 0 to 2 (1 = 100%)
  muted: boolean;
  fadeIn: number; // seconds
  fadeOut: number; // seconds
  noiseReduction: number; // 0 to 100
  voiceEnhance: number; // 0 to 100
  eqBass: number; // -12 to 12 dB
  eqMid: number; // -12 to 12 dB
  eqTreble: number; // -12 to 12 dB
  compressor: number; // 0 to 100
  limiter: boolean;
  reverb: number; // 0 to 100
  echo: number; // 0 to 100
  pitch: number; // 0.5 to 2.0
  pan: number; // -1 (left) to 1 (right)
  voiceChanger: 'none' | 'deep' | 'chipmunk' | 'radio' | 'robot' | 'studio';
  stereoMode: 'stereo' | 'mono';
  ducking: number; // 0 to 100
}

export interface MaskConfig {
  type: 'none' | 'circle' | 'rectangle' | 'linear' | 'radial' | 'star';
  x: number; // -0.5 to 0.5
  y: number; // -0.5 to 0.5
  scale: number; // 0.1 to 2.0
  rotation: number; // degrees
  feather: number; // 0 to 100
  invert: boolean;
}

export interface ChromaKeyConfig {
  enabled: boolean;
  color: string; // hex
  similarity: number; // 0 to 100
  smoothness: number; // 0 to 100
  spill: number; // 0 to 100
}

export interface TransitionConfig {
  id: string;
  name: string;
  category: string;
  duration: number; // seconds (0.1 to 3.0)
  direction: 'left' | 'right' | 'up' | 'down' | 'in' | 'out';
  speed: number; // 0.5 to 2.5
  easing: EasingType;
  intensity: number; // 0 to 100
  reverse: boolean;
}

export interface EffectInstance {
  instanceId: string;
  effectId: string;
  name: string;
  category: string;
  intensity: number; // 0 to 100
  speed: number; // 0.1 to 3.0
  size: number; // 10 to 200
  direction: number; // 0 to 360 deg
  opacity: number; // 0 to 100
  duration: number; // 0 means full clip
  blurAmount: number;
  colorShift: number;
}

export interface TextStyleConfig {
  content: string;
  presetCategory?: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  color: string;
  gradientEnabled: boolean;
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number;
  outlineColor: string;
  outlineWidth: number;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  glowColor: string;
  glowBlur: number;
  backgroundColor: string;
  backgroundOpacity: number;
  backgroundPadding: number;
  letterSpacing: number;
  wordSpacing: number;
  lineHeight: number;
  paragraphSpacing: number;
  boxWidth: number; // percentage of canvas width (20..100)
  boxHeight: number; // percentage of canvas height (10..100)
  textDirection: 'ltr' | 'rtl';
  align: 'left' | 'center' | 'right';
  verticalAlign: 'top' | 'middle' | 'bottom';
  curve: number; // -100 to 100
  depth3D: number; // 0 to 20
  inAnimationId: string;
  outAnimationId: string;
  loopAnimationId: string;
  comboAnimationId: string;
  animDuration: number;
  animDelay: number;
  animSpeed: number;
  animIntensity: number;
  animRepeat: number;
  animEasing: EasingType;
  animDirection: 'normal' | 'reverse';
}

export interface ElementRenderData {
  elementId: string;
  category: string;
  shapeType: string;
  label?: string;
  fill: string;
  stroke: string;
  accent: string;
  strokeWidth: number;
  cornerRadius: number;
  sides?: number;
  variant: number;
  animationStyle: 'none' | 'pulse' | 'spin' | 'bounce' | 'float';
}

export type CaptionMode = 'hinglish' | 'hindi' | 'english' | 'mixed';

export interface CaptionStyleConfig {
  presetId: 'classic' | 'bold-hinglish' | 'karaoke' | 'minimal' | 'cinema-box';
  fontFamily: string;
  fontSize: number;
  color: string;
  highlightColor: string;
  backgroundColor: string;
  backgroundOpacity: number;
  positionY: number; // normalized offset (0.35 = lower third)
  wordHighlight: boolean;
  animation: 'none' | 'pop' | 'fade' | 'slide-up';
}

export interface TranscriptSegment {
  id: string;
  startSec: number;
  endSec: number;
  speaker?: string;
  text: string;
  hinglishText?: string;
  translatedText?: string;
}

export interface TimelineMarker {
  id: string;
  time: number;
  label: string;
  color: string;
}

export interface Clip {
  id: string;
  trackId: string;
  type: 'video' | 'audio' | 'image' | 'text' | 'sticker' | 'overlay' | 'caption' | 'effect';
  name: string;
  mediaId?: string;
  startTime: number; // seconds on timeline
  duration: number; // seconds on timeline
  sourceOffset: number; // seconds into source media
  sourceDuration: number; // total available source duration
  speed: number; // 0.25 to 4.0
  reversed: boolean;
  freezeFrame: boolean;
  locked: boolean;
  hidden: boolean;
  groupId?: string;
  blendMode: BlendMode;
  transform: TransformState;
  colorGrading: ColorGradingConfig;
  audio: AudioConfig;
  mask: MaskConfig;
  chromaKey: ChromaKeyConfig;
  effects: EffectInstance[];
  transitionIn?: TransitionConfig;
  transitionOut?: TransitionConfig;
  keyframes: Keyframe[];
  textStyle?: TextStyleConfig;
  stickerData?: ElementRenderData;
  captionText?: string;
  captionStyle?: CaptionStyleConfig;
  motionTrackTarget?: { x: number; y: number; active: boolean };
}

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  muted: boolean;
  solo?: boolean;
  hidden: boolean;
  locked: boolean;
  height?: number; // px (44..120)
  order: number;
}

export interface MediaAsset {
  id: string;
  name: string;
  kind: MediaKind;
  src: string;
  thumbnailSrc?: string;
  duration: number;
  width: number;
  height: number;
  fps?: number;
  fileSize?: number;
  audioChannels?: number;
  audioSampleRate?: number;
  folder?: string;
  favorite?: boolean;
  importedAt?: number;
  waveform?: number[];
  beatMarkers?: number[];
  isSample?: boolean;
  mimeType?: string;
}

export interface ProjectSettings {
  theme: 'dark' | 'light';
  uiLanguage: string;
  previewQuality: 'full' | 'half' | 'quarter';
  proxyEnabled: boolean;
  snapEnabled: boolean;
  magneticTimeline: boolean;
  hardwareAcceleration: boolean;
  autoSaveIntervalSec: number;
  burnCaptionsOnExport: boolean;
}

export interface ShortcutMap {
  playPause: string;
  undo: string;
  redo: string;
  save: string;
  importMedia: string;
  copy: string;
  paste: string;
  cut: string;
  duplicate: string;
  deleteClip: string;
  split: string;
  prevFrame: string;
  nextFrame: string;
  timelineStart: string;
  timelineEnd: string;
  zoomIn: string;
  zoomOut: string;
}

export interface ProjectData {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  width: number;
  height: number;
  fps: number;
  aspectRatio: string;
  tracks: Track[];
  clips: Clip[];
  mediaAssets: MediaAsset[];
  mediaFolders?: string[];
  markers?: TimelineMarker[];
  transcript?: TranscriptSegment[];
  captionMode?: CaptionMode;
  captionLanguage?: string;
  settings: ProjectSettings;
  shortcuts: ShortcutMap;
}

export interface EvaluatedClipState {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  blur: number;
  volume: number;
  exposure: number;
  saturation: number;
  effectIntensity: number;
  filterIntensity: number;
}
