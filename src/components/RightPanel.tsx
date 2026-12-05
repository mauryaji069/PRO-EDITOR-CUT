import React, { useState } from 'react';
import {
  AudioLines,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Copy,
  Diamond,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Lock,
  Palette,
  Pipette,
  RotateCw,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import {
  TEXT_COMBO_ANIMATIONS,
  TEXT_IN_ANIMATIONS,
  TEXT_LOOP_ANIMATIONS,
  TEXT_OUT_ANIMATIONS,
} from '../catalogs/textAnimations';
import {
  deleteKeyframeAtTime,
  duplicateKeyframe,
  findKeyframeForProperty,
  findNearestKeyframe,
  getNextKeyframeTime,
  getPreviousKeyframeTime,
  upsertKeyframeAtTime,
} from '../engine/keyframeEngine';
import { createDefaultColorGrading } from '../engine/timelineEngine';
import { AnimatableProperty, BlendMode, CaptionStyleConfig, Clip, EasingType, Keyframe } from '../types/editor';

export type RightTabId = 'video' | 'keyframes' | 'animation' | 'effects' | 'color' | 'audio' | 'text';

interface RightPanelProps {
  widthPx: number;
  clip: Clip | null;
  playheadTime: number;
  eyedropperActive: boolean;
  onUpdateClip: (clipId: string, updater: (prev: Clip) => Clip) => void;
  onSeek: (time: number) => void;
  onToggleEyedropper: () => void;
  onDetectBeatsForSelected: () => void;
  onOpenFontBrowser: () => void;
}

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  keyframeActive?: boolean;
  onToggleKeyframe?: () => void;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step = 1, suffix = '', keyframeActive, onToggleKeyframe, onChange }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px] gap-1.5">
      <div className="flex items-center gap-1 min-w-0">
        {onToggleKeyframe && (
          <button
            type="button"
            aria-label={`Toggle keyframe for ${label}`}
            title={keyframeActive ? `Remove/Update ${label} keyframe at playhead` : `Add ${label} keyframe at playhead`}
            onClick={onToggleKeyframe}
            className={`p-0.5 rounded transition-colors shrink-0 ${
              keyframeActive ? 'text-amber-400' : 'text-[#5A6577] hover:text-sky-400'
            }`}
          >
            <Diamond className={`w-2.5 h-2.5 ${keyframeActive ? 'fill-amber-400' : ''}`} />
          </button>
        )}
        <span className="text-[#9AA4B2] truncate">{label}</span>
      </div>
      <span className="font-mono-num text-[#E6E9EF] shrink-0">
        {Number.isInteger(step) ? Math.round(value) : value.toFixed(2)}
        {suffix}
      </span>
    </div>
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full studio-slider"
    />
  </div>
);

export const RightPanel: React.FC<RightPanelProps> = ({
  widthPx,
  clip,
  playheadTime,
  eyedropperActive,
  onUpdateClip,
  onSeek,
  onToggleEyedropper,
  onDetectBeatsForSelected,
  onOpenFontBrowser,
}) => {
  const [activeTab, setActiveTab] = useState<RightTabId>('video');
  const [kfClipboard, setKfClipboard] = useState<Keyframe | null>(null);
  const [kfEasing, setKfEasing] = useState<EasingType>('ease-in-out');

  const tabs: Array<{ id: RightTabId; label: string; title: string; icon: React.ReactNode }> = [
    { id: 'video', label: 'Video', title: 'Video & Transform', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'keyframes', label: 'Keys', title: 'Keyframes', icon: <Diamond className="w-3.5 h-3.5" /> },
    { id: 'animation', label: 'Animate', title: 'Animations & Transitions', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'effects', label: 'FX', title: 'Video Effects', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'color', label: 'Color', title: 'Color Grading', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'audio', label: 'Audio', title: 'Audio Studio', icon: <AudioLines className="w-3.5 h-3.5" /> },
    { id: 'text', label: 'Text', title: 'Text & Element Properties', icon: <Type className="w-3.5 h-3.5" /> },
  ];

  if (!clip) {
    return (
      <aside aria-label="Inspector Panel" style={{ width: `${widthPx}px` }} className="shrink-0 bg-[#101318] flex flex-col">
        <div className="h-9 px-3 border-b border-[#1E242E] flex items-center text-xs font-display font-semibold text-[#E6E9EF]">
          Inspector
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-[#7D8796] space-y-2">
          <Sliders className="w-7 h-7 text-[#3A4556]" />
          <p className="text-[#CBD2DC] font-medium">No Clip Selected</p>
          <p>Select any video, audio, text, caption, element, or overlay clip on the timeline to inspect and animate it.</p>
        </div>
      </aside>
    );
  }

  const localTime = Math.max(0, Math.min(clip.duration, playheadTime - clip.startTime));
  const nearestKf = findNearestKeyframe(clip.keyframes, localTime);
  const prevKfTime = getPreviousKeyframeTime(clip, playheadTime);
  const nextKfTime = getNextKeyframeTime(clip, playheadTime);

  const togglePropKeyframe = (prop: AnimatableProperty, val: number) => {
    onUpdateClip(clip.id, (prev) => ({
      ...prev,
      keyframes: upsertKeyframeAtTime(prev, localTime, { [prop]: val }, kfEasing),
    }));
  };

  const isPropKfActive = (prop: AnimatableProperty) =>
    Boolean(findKeyframeForProperty(clip.keyframes, prop, localTime));

  const handleAddOrUpdateKeyframe = () => {
    onUpdateClip(clip.id, (prev) => ({
      ...prev,
      keyframes: upsertKeyframeAtTime(
        prev,
        localTime,
        {
          x: prev.transform.x,
          y: prev.transform.y,
          scale: prev.transform.scale,
          rotation: prev.transform.rotation,
          opacity: prev.transform.opacity,
          volume: prev.audio.volume,
          exposure: prev.colorGrading.exposure,
          saturation: prev.colorGrading.saturation,
          effectIntensity: prev.effects[0]?.intensity ?? 100,
          filterIntensity: prev.colorGrading.intensity ?? 100,
        },
        kfEasing
      ),
    }));
  };

  return (
    <aside
      aria-label="Inspector Panel"
      style={{ width: `${widthPx}px` }}
      className="shrink-0 bg-[#101318] flex flex-col overflow-hidden"
    >
      {/* Header with Clip Quick Flags */}
      <div className="h-9 px-3 border-b border-[#1E242E] flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-semibold text-[#E6E9EF] truncate">{clip.name}</span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={clip.hidden ? 'Show clip' : 'Hide clip'}
            onClick={() => onUpdateClip(clip.id, (p) => ({ ...p, hidden: !p.hidden }))}
            className={`p-1 rounded ${clip.hidden ? 'text-amber-400 bg-amber-500/10' : 'text-[#8B95A5] hover:text-white'}`}
          >
            {clip.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title={clip.locked ? 'Unlock clip' : 'Lock clip'}
            onClick={() => onUpdateClip(clip.id, (p) => ({ ...p, locked: !p.locked }))}
            className={`p-1 rounded ${clip.locked ? 'text-sky-400 bg-sky-500/10' : 'text-[#8B95A5] hover:text-white'}`}
          >
            {clip.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Tab Strip */}
      <div className="grid grid-cols-7 border-b border-[#1E242E] bg-[#0D1015] shrink-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            title={t.title}
            className={`py-2 flex flex-col items-center gap-0.5 text-[10px] border-b-2 transition-colors ${
              activeTab === t.id
                ? 'text-sky-400 border-sky-400 bg-[#151A22]'
                : 'text-[#7D8796] border-transparent hover:text-[#CBD2DC]'
            }`}
          >
            {t.icon}
            <span className="truncate max-w-full">{t.label}</span>
          </button>
        ))}
      </div>

      {/* Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* 1. VIDEO / TRANSFORM / MASK / CHROMA */}
        {activeTab === 'video' && (
          <>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#E6E9EF]">Transform & Properties</h3>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Rotate 90 degrees"
                    onClick={() =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        transform: { ...p.transform, rotation: (p.transform.rotation + 90) % 360 },
                      }))
                    }
                    className="p-1 rounded bg-[#171B22] hover:bg-[#1E242E] text-[#CBD2DC]"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Flip horizontal"
                    onClick={() =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        transform: { ...p.transform, flipH: !p.transform.flipH },
                      }))
                    }
                    className={`p-1 rounded ${
                      clip.transform.flipH ? 'bg-sky-500/20 text-sky-300' : 'bg-[#171B22] text-[#CBD2DC]'
                    }`}
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Flip vertical"
                    onClick={() =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        transform: { ...p.transform, flipV: !p.transform.flipV },
                      }))
                    }
                    className={`p-1 rounded ${
                      clip.transform.flipV ? 'bg-sky-500/20 text-sky-300' : 'bg-[#171B22] text-[#CBD2DC]'
                    }`}
                  >
                    <FlipVertical className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <SliderRow
                label="Scale (Zoom)"
                value={clip.transform.scale}
                min={0.1}
                max={3.5}
                step={0.05}
                suffix="x"
                keyframeActive={isPropKfActive('scale')}
                onToggleKeyframe={() => togglePropKeyframe('scale', clip.transform.scale)}
                onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, transform: { ...p.transform, scale: v } }))}
              />
              <SliderRow
                label="Position X"
                value={clip.transform.x * 100}
                min={-100}
                max={100}
                suffix="%"
                keyframeActive={isPropKfActive('x')}
                onToggleKeyframe={() => togglePropKeyframe('x', clip.transform.x)}
                onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, transform: { ...p.transform, x: v / 100 } }))}
              />
              <SliderRow
                label="Position Y"
                value={clip.transform.y * 100}
                min={-100}
                max={100}
                suffix="%"
                keyframeActive={isPropKfActive('y')}
                onToggleKeyframe={() => togglePropKeyframe('y', clip.transform.y)}
                onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, transform: { ...p.transform, y: v / 100 } }))}
              />
              <SliderRow
                label="Rotation"
                value={clip.transform.rotation}
                min={-180}
                max={180}
                suffix="°"
                keyframeActive={isPropKfActive('rotation')}
                onToggleKeyframe={() => togglePropKeyframe('rotation', clip.transform.rotation)}
                onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, transform: { ...p.transform, rotation: v } }))}
              />
              <SliderRow
                label="Opacity"
                value={clip.transform.opacity * 100}
                min={0}
                max={100}
                suffix="%"
                keyframeActive={isPropKfActive('opacity')}
                onToggleKeyframe={() => togglePropKeyframe('opacity', clip.transform.opacity)}
                onChange={(v) =>
                  onUpdateClip(clip.id, (p) => ({ ...p, transform: { ...p.transform, opacity: v / 100 } }))
                }
              />
              <SliderRow
                label="Playback Speed"
                value={clip.speed}
                min={0.25}
                max={4}
                step={0.25}
                suffix="x"
                onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, speed: v }))}
              />
              <SliderRow
                label="Stabilization"
                value={clip.transform.stabilize}
                min={0}
                max={100}
                suffix="%"
                onChange={(v) =>
                  onUpdateClip(clip.id, (p) => ({ ...p, transform: { ...p.transform, stabilize: v } }))
                }
              />

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="flex items-center gap-1.5 text-[#CBD2DC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clip.reversed}
                    onChange={(e) => onUpdateClip(clip.id, (p) => ({ ...p, reversed: e.target.checked }))}
                  />
                  <span>Reverse Clip</span>
                </label>
                <select
                  aria-label="Picture in picture preset"
                  value={clip.transform.pipPreset || 'none'}
                  onChange={(e) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      transform: { ...p.transform, pipPreset: e.target.value as Clip['transform']['pipPreset'] },
                    }))
                  }
                  className="px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                >
                  <option value="none">PiP: Off</option>
                  <option value="top-left">PiP: Top Left</option>
                  <option value="top-right">PiP: Top Right</option>
                  <option value="bottom-left">PiP: Bottom Left</option>
                  <option value="bottom-right">PiP: Bottom Right</option>
                </select>
              </div>
            </div>

            {/* Blend Mode & Crop */}
            <div className="border-t border-[#1E242E] pt-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9AA4B2]">Blend Mode</span>
                <select
                  aria-label="Blend mode"
                  value={clip.blendMode}
                  onChange={(e) => onUpdateClip(clip.id, (p) => ({ ...p, blendMode: e.target.value as BlendMode }))}
                  className="px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                >
                  {['source-over', 'screen', 'multiply', 'overlay', 'darken', 'lighten', 'color-dodge', 'hard-light', 'soft-light', 'difference'].map(
                    (b) => (
                      <option key={b} value={b}>{b}</option>
                    )
                  )}
                </select>
              </div>
              <SliderRow
                label="Crop Left / Right"
                value={clip.transform.cropLeft * 100}
                min={0}
                max={40}
                suffix="%"
                onChange={(v) =>
                  onUpdateClip(clip.id, (p) => ({
                    ...p,
                    transform: { ...p.transform, cropLeft: v / 100, cropRight: v / 100 },
                  }))
                }
              />
              <SliderRow
                label="Crop Top / Bottom"
                value={clip.transform.cropTop * 100}
                min={0}
                max={40}
                suffix="%"
                onChange={(v) =>
                  onUpdateClip(clip.id, (p) => ({
                    ...p,
                    transform: { ...p.transform, cropTop: v / 100, cropBottom: v / 100 },
                  }))
                }
              />
            </div>

            {/* Masking */}
            <div className="border-t border-[#1E242E] pt-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#E6E9EF]">Masking</span>
                <select
                  aria-label="Mask shape"
                  value={clip.mask.type}
                  onChange={(e) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      mask: { ...p.mask, type: e.target.value as Clip['mask']['type'] },
                    }))
                  }
                  className="px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                >
                  <option value="none">None</option>
                  <option value="circle">Circle Mask</option>
                  <option value="rectangle">Rectangle Mask</option>
                  <option value="linear">Linear Split Mask</option>
                  <option value="radial">Radial Mask</option>
                  <option value="star">Star Custom Mask</option>
                </select>
              </div>
              {clip.mask.type !== 'none' && (
                <>
                  <SliderRow
                    label="Mask Scale"
                    value={clip.mask.scale}
                    min={0.2}
                    max={2}
                    step={0.05}
                    onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, mask: { ...p.mask, scale: v } }))}
                  />
                  <label className="flex items-center gap-2 text-xs text-[#CBD2DC] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clip.mask.invert}
                      onChange={(e) =>
                        onUpdateClip(clip.id, (p) => ({ ...p, mask: { ...p.mask, invert: e.target.checked } }))
                      }
                    />
                    <span>Invert Mask</span>
                  </label>
                </>
              )}
            </div>

            {/* Chroma Key / Green Screen */}
            <div className="border-t border-[#1E242E] pt-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#E6E9EF] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clip.chromaKey.enabled}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({ ...p, chromaKey: { ...p.chromaKey, enabled: e.target.checked } }))
                    }
                  />
                  <span>Green Screen / Chroma Key</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    aria-label="Chroma key color"
                    value={clip.chromaKey.color}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({ ...p, chromaKey: { ...p.chromaKey, color: e.target.value } }))
                    }
                    className="w-6 h-5 rounded border border-[#28303D] bg-transparent cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={onToggleEyedropper}
                    title="Pick color from video preview"
                    className={`p-1 rounded border ${
                      eyedropperActive
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-[#171B22] border-[#28303D] text-[#CBD2DC]'
                    }`}
                  >
                    <Pipette className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {clip.chromaKey.enabled && (
                <>
                  <SliderRow
                    label="Similarity"
                    value={clip.chromaKey.similarity}
                    min={5}
                    max={95}
                    suffix="%"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({ ...p, chromaKey: { ...p.chromaKey, similarity: v } }))
                    }
                  />
                  <SliderRow
                    label="Smoothness"
                    value={clip.chromaKey.smoothness}
                    min={1}
                    max={80}
                    suffix="%"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({ ...p, chromaKey: { ...p.chromaKey, smoothness: v } }))
                    }
                  />
                </>
              )}
            </div>

            {/* Clip Properties Summary */}
            <div className="border-t border-[#1E242E] pt-3 space-y-1 text-[11px] text-[#8B95A5] font-mono-num">
              <div className="font-sans font-semibold text-xs text-[#CBD2DC]">Clip Properties</div>
              <div>Type: {clip.type.toUpperCase()}</div>
              <div>In / Out: {clip.startTime.toFixed(2)}s → {(clip.startTime + clip.duration).toFixed(2)}s ({clip.duration.toFixed(2)}s)</div>
              <div>Keyframes: {clip.keyframes.length} · Effects: {clip.effects.length}</div>
            </div>
          </>
        )}

        {/* 2. KEYFRAMES */}
        {activeTab === 'keyframes' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded border border-[#222834] bg-[#141921] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#E6E9EF]">Keyframe Control</span>
                <span className="text-[11px] font-mono-num text-amber-300">
                  {localTime.toFixed(2)}s / {clip.duration.toFixed(2)}s
                </span>
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  disabled={prevKfTime === null}
                  onClick={() => prevKfTime !== null && onSeek(prevKfTime)}
                  className="px-2 py-1.5 rounded bg-[#1B212C] hover:bg-[#232B39] disabled:opacity-35 text-xs text-[#E6E9EF] flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddOrUpdateKeyframe}
                  className={`flex-1 py-1.5 px-2.5 rounded font-semibold text-xs flex items-center justify-center gap-1.5 border transition-colors ${
                    nearestKf
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-sky-500/20 text-sky-300 border-sky-500/50 hover:bg-sky-500 hover:text-slate-950'
                  }`}
                >
                  <Diamond className="w-3.5 h-3.5 fill-current" />
                  <span>{nearestKf ? 'Update ◆' : '+ Keyframe'}</span>
                </button>

                <button
                  type="button"
                  disabled={nextKfTime === null}
                  onClick={() => nextKfTime !== null && onSeek(nextKfTime)}
                  className="px-2 py-1.5 rounded bg-[#1B212C] hover:bg-[#232B39] disabled:opacity-35 text-xs text-[#E6E9EF] flex items-center gap-1"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <select
                  aria-label="Keyframe easing curve"
                  value={nearestKf?.easing || kfEasing}
                  onChange={(e) => {
                    const nextE = e.target.value as EasingType;
                    setKfEasing(nextE);
                    if (nearestKf) {
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        keyframes: p.keyframes.map((k) => (k.id === nearestKf.id ? { ...k, easing: nextE } : k)),
                      }));
                    }
                  }}
                  className="flex-1 px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-xs text-[#E6E9EF]"
                >
                  <option value="linear">Linear</option>
                  <option value="ease-in">Ease In</option>
                  <option value="ease-out">Ease Out</option>
                  <option value="ease-in-out">Ease In-Out</option>
                  <option value="smooth">Smooth</option>
                  <option value="bounce">Bounce</option>
                  <option value="elastic">Elastic</option>
                </select>

                {nearestKf && (
                  <>
                    <button
                      type="button"
                      title="Copy Keyframe"
                      onClick={() => setKfClipboard(nearestKf)}
                      className="p-1.5 rounded bg-[#1B212C] hover:bg-[#232B39] text-[#CBD2DC]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete Keyframe"
                      onClick={() =>
                        onUpdateClip(clip.id, (p) => ({ ...p, keyframes: deleteKeyframeAtTime(p, localTime) }))
                      }
                      className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {kfClipboard && (
                  <button
                    type="button"
                    title="Paste Keyframe at Playhead"
                    onClick={() =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        keyframes: upsertKeyframeAtTime(p, localTime, kfClipboard.properties, kfClipboard.easing),
                      }))
                    }
                    className="p-1.5 rounded bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300"
                  >
                    <Clipboard className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="h-16 rounded bg-[#0B0D10] border border-[#222834] p-1">
                <svg viewBox="0 0 200 50" className="w-full h-full">
                  <path
                    d={
                      (nearestKf?.easing || kfEasing) === 'linear'
                        ? 'M 8 42 L 192 8'
                        : (nearestKf?.easing || kfEasing) === 'ease-in'
                          ? 'M 8 42 Q 140 42 192 8'
                          : (nearestKf?.easing || kfEasing) === 'ease-out'
                            ? 'M 8 42 Q 60 8 192 8'
                            : 'M 8 42 C 75 42 125 8 192 8'
                    }
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2"
                  />
                  <circle cx="8" cy="42" r="3" fill="#F59E0B" />
                  <circle cx="192" cy="8" r="3" fill="#F59E0B" />
                </svg>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-[#9AA4B2]">Timeline Keyframes ({clip.keyframes.length})</div>
              {clip.keyframes.length === 0 ? (
                <p className="text-[11px] text-[#6F7A8A]">
                  Click any ◆ diamond next to Scale, Position, Rotation, Opacity, Volume, or Color sliders to animate over time.
                </p>
              ) : (
                clip.keyframes.map((kf) => (
                  <div
                    key={kf.id}
                    className="p-2 rounded border border-[#222834] bg-[#141921] flex items-center justify-between gap-2 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => onSeek(Number((clip.startTime + kf.time).toFixed(3)))}
                      className="text-left min-w-0 flex-1"
                    >
                      <span className="font-mono-num text-amber-300 font-semibold">{kf.time.toFixed(2)}s</span>
                      <span className="text-[#8B95A5] ml-2">{kf.easing}</span>
                    </button>
                    <button
                      type="button"
                      title="Duplicate +0.5s"
                      onClick={() =>
                        onUpdateClip(clip.id, (p) => ({
                          ...p,
                          keyframes: duplicateKeyframe(p.keyframes, kf.id, 0.5),
                        }))
                      }
                      className="text-sky-400 hover:underline"
                    >
                      Dup
                    </button>
                    <button
                      type="button"
                      title="Remove keyframe"
                      onClick={() =>
                        onUpdateClip(clip.id, (p) => ({
                          ...p,
                          keyframes: p.keyframes.filter((item) => item.id !== kf.id),
                        }))
                      }
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 3. ANIMATION TAB */}
        {activeTab === 'animation' && (
          <div className="space-y-3">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#E6E9EF]">Clip Transitions</h3>
              {clip.transitionIn ? (
                <div className="p-2 rounded border border-sky-500/40 bg-sky-500/10 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-sky-300 font-medium">In: {clip.transitionIn.name}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateClip(clip.id, (p) => ({ ...p, transitionIn: undefined }))}
                      className="text-rose-300 text-[11px]"
                    >
                      Remove
                    </button>
                  </div>
                  <SliderRow
                    label="In Duration"
                    value={clip.transitionIn.duration}
                    min={0.2}
                    max={2.5}
                    step={0.1}
                    suffix="s"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        transitionIn: p.transitionIn ? { ...p.transitionIn, duration: v } : undefined,
                      }))
                    }
                  />
                  <SliderRow
                    label="In Speed"
                    value={clip.transitionIn.speed ?? 1}
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    suffix="x"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        transitionIn: p.transitionIn ? { ...p.transitionIn, speed: v } : undefined,
                      }))
                    }
                  />
                </div>
              ) : (
                <p className="text-[11px] text-[#7D8796]">Apply an In transition from the 200 Transitions library.</p>
              )}

              {clip.transitionOut && (
                <div className="p-2 rounded border border-amber-500/40 bg-amber-500/10 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-300 font-medium">Out: {clip.transitionOut.name}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateClip(clip.id, (p) => ({ ...p, transitionOut: undefined }))}
                      className="text-rose-300 text-[11px]"
                    >
                      Remove
                    </button>
                  </div>
                  <SliderRow
                    label="Out Duration"
                    value={clip.transitionOut.duration}
                    min={0.2}
                    max={2.5}
                    step={0.1}
                    suffix="s"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        transitionOut: p.transitionOut ? { ...p.transitionOut, duration: v } : undefined,
                      }))
                    }
                  />
                </div>
              )}
            </div>

            {clip.type === 'text' && clip.textStyle && (
              <div className="border-t border-[#1E242E] pt-3 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#E6E9EF]">Text Animations (100 Presets)</h3>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#9AA4B2]">In Animation (30)</label>
                  <select
                    aria-label="Text In Animation"
                    value={clip.textStyle.inAnimationId}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        textStyle: p.textStyle ? { ...p.textStyle, inAnimationId: e.target.value } : undefined,
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                  >
                    <option value="none">None</option>
                    {TEXT_IN_ANIMATIONS.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[#9AA4B2]">Out Animation (30)</label>
                  <select
                    aria-label="Text Out Animation"
                    value={clip.textStyle.outAnimationId}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        textStyle: p.textStyle ? { ...p.textStyle, outAnimationId: e.target.value } : undefined,
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                  >
                    <option value="none">None</option>
                    {TEXT_OUT_ANIMATIONS.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[#9AA4B2]">Loop Animation (20)</label>
                  <select
                    aria-label="Text Loop Animation"
                    value={clip.textStyle.loopAnimationId}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        textStyle: p.textStyle ? { ...p.textStyle, loopAnimationId: e.target.value } : undefined,
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                  >
                    <option value="none">None</option>
                    {TEXT_LOOP_ANIMATIONS.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[#9AA4B2]">Combination Animation (20)</label>
                  <select
                    aria-label="Text Combination Animation"
                    value={clip.textStyle.comboAnimationId}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        textStyle: p.textStyle ? { ...p.textStyle, comboAnimationId: e.target.value } : undefined,
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                  >
                    <option value="none">None</option>
                    {TEXT_COMBO_ANIMATIONS.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>

                <SliderRow
                  label="Animation Duration"
                  value={clip.textStyle.animDuration}
                  min={0.15}
                  max={2.5}
                  step={0.05}
                  suffix="s"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, animDuration: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="Animation Speed"
                  value={clip.textStyle.animSpeed}
                  min={0.3}
                  max={3}
                  step={0.1}
                  suffix="x"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, animSpeed: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="Animation Intensity"
                  value={clip.textStyle.animIntensity}
                  min={10}
                  max={100}
                  suffix="%"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, animIntensity: v } : undefined,
                    }))
                  }
                />
              </div>
            )}
          </div>
        )}

        {/* 4. STACKED VIDEO EFFECTS */}
        {activeTab === 'effects' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E6E9EF]">Stacked Effects ({clip.effects.length})</h3>
            </div>
            {clip.effects.length === 0 ? (
              <p className="text-[11px] text-[#7D8796]">
                No effects stacked on this clip yet. Choose from 200 effects in the left Effects panel to apply.
              </p>
            ) : (
              clip.effects.map((ef, idx) => (
                <div key={ef.instanceId} className="p-2.5 rounded border border-[#222834] bg-[#141921] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-sky-300">{ef.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateClip(clip.id, (p) => ({
                          ...p,
                          effects: p.effects.filter((item) => item.instanceId !== ef.instanceId),
                        }))
                      }
                      className="text-rose-400 hover:text-rose-300 text-[11px]"
                    >
                      Remove
                    </button>
                  </div>
                  <SliderRow
                    label="Intensity"
                    value={ef.intensity}
                    min={0}
                    max={100}
                    suffix="%"
                    keyframeActive={idx === 0 && isPropKfActive('effectIntensity')}
                    onToggleKeyframe={idx === 0 ? () => togglePropKeyframe('effectIntensity', ef.intensity) : undefined}
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        effects: p.effects.map((item) =>
                          item.instanceId === ef.instanceId ? { ...item, intensity: v } : item
                        ),
                      }))
                    }
                  />
                  <SliderRow
                    label="Speed"
                    value={ef.speed}
                    min={0.2}
                    max={3}
                    step={0.1}
                    suffix="x"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        effects: p.effects.map((item) =>
                          item.instanceId === ef.instanceId ? { ...item, speed: v } : item
                        ),
                      }))
                    }
                  />
                  <SliderRow
                    label="Size / Scale"
                    value={ef.size ?? 100}
                    min={20}
                    max={200}
                    suffix="%"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        effects: p.effects.map((item) =>
                          item.instanceId === ef.instanceId ? { ...item, size: v } : item
                        ),
                      }))
                    }
                  />
                  <SliderRow
                    label="Direction"
                    value={ef.direction ?? 0}
                    min={0}
                    max={360}
                    suffix="°"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        effects: p.effects.map((item) =>
                          item.instanceId === ef.instanceId ? { ...item, direction: v } : item
                        ),
                      }))
                    }
                  />
                  <SliderRow
                    label="Opacity"
                    value={ef.opacity}
                    min={0}
                    max={100}
                    suffix="%"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        effects: p.effects.map((item) =>
                          item.instanceId === ef.instanceId ? { ...item, opacity: v } : item
                        ),
                      }))
                    }
                  />
                  <SliderRow
                    label="Duration (0=Full)"
                    value={ef.duration ?? 0}
                    min={0}
                    max={15}
                    step={0.2}
                    suffix="s"
                    onChange={(v) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        effects: p.effects.map((item) =>
                          item.instanceId === ef.instanceId ? { ...item, duration: v } : item
                        ),
                      }))
                    }
                  />
                </div>
              ))
            )}
          </div>
        )}

        {/* 5. COLOR GRADING */}
        {activeTab === 'color' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E6E9EF]">Color Grading & Filter</h3>
              <button
                type="button"
                onClick={() => onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: createDefaultColorGrading() }))}
                className="text-[11px] text-sky-400 hover:underline"
              >
                Reset
              </button>
            </div>
            <SliderRow
              label="Filter Intensity"
              value={clip.colorGrading.intensity ?? 100}
              min={0}
              max={150}
              suffix="%"
              keyframeActive={isPropKfActive('filterIntensity')}
              onToggleKeyframe={() => togglePropKeyframe('filterIntensity', clip.colorGrading.intensity ?? 100)}
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, intensity: v } }))}
            />
            <SliderRow
              label="Exposure"
              value={clip.colorGrading.exposure}
              min={-100}
              max={100}
              keyframeActive={isPropKfActive('exposure')}
              onToggleKeyframe={() => togglePropKeyframe('exposure', clip.colorGrading.exposure)}
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, exposure: v } }))}
            />
            <SliderRow
              label="Brightness"
              value={clip.colorGrading.brightness}
              min={-100}
              max={100}
              onChange={(v) =>
                onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, brightness: v } }))
              }
            />
            <SliderRow
              label="Contrast"
              value={clip.colorGrading.contrast}
              min={-100}
              max={100}
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, contrast: v } }))}
            />
            <SliderRow
              label="Saturation"
              value={clip.colorGrading.saturation}
              min={-100}
              max={100}
              keyframeActive={isPropKfActive('saturation')}
              onToggleKeyframe={() => togglePropKeyframe('saturation', clip.colorGrading.saturation)}
              onChange={(v) =>
                onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, saturation: v } }))
              }
            />
            <SliderRow
              label="Temperature"
              value={clip.colorGrading.temperature}
              min={-100}
              max={100}
              onChange={(v) =>
                onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, temperature: v } }))
              }
            />
            <SliderRow
              label="Tint"
              value={clip.colorGrading.tint}
              min={-100}
              max={100}
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, tint: v } }))}
            />
            <SliderRow
              label="HSL Hue"
              value={clip.colorGrading.hslHue}
              min={-180}
              max={180}
              suffix="°"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, hslHue: v } }))}
            />
            <SliderRow
              label="Vignette"
              value={clip.colorGrading.vignette}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, vignette: v } }))}
            />
            <SliderRow
              label="Film Grain"
              value={clip.colorGrading.grain}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, grain: v } }))}
            />
            <SliderRow
              label="Fade"
              value={clip.colorGrading.fade}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, colorGrading: { ...p.colorGrading, fade: v } }))}
            />
          </div>
        )}

        {/* 6. AUDIO STUDIO */}
        {activeTab === 'audio' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#E6E9EF]">Audio Studio</h3>
              <label className="flex items-center gap-1.5 text-xs text-[#CBD2DC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={clip.audio.muted}
                  onChange={(e) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, muted: e.target.checked } }))}
                />
                <span>Mute</span>
              </label>
            </div>
            <SliderRow
              label="Volume"
              value={clip.audio.volume * 100}
              min={0}
              max={200}
              suffix="%"
              keyframeActive={isPropKfActive('volume')}
              onToggleKeyframe={() => togglePropKeyframe('volume', clip.audio.volume)}
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, volume: v / 100 } }))}
            />
            <SliderRow
              label="Stereo Pan"
              value={(clip.audio.pan ?? 0) * 100}
              min={-100}
              max={100}
              suffix="%"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, pan: v / 100 } }))}
            />
            <SliderRow
              label="Fade In"
              value={clip.audio.fadeIn}
              min={0}
              max={5}
              step={0.1}
              suffix="s"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, fadeIn: v } }))}
            />
            <SliderRow
              label="Fade Out"
              value={clip.audio.fadeOut}
              min={0}
              max={5}
              step={0.1}
              suffix="s"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, fadeOut: v } }))}
            />
            <SliderRow
              label="Compressor"
              value={clip.audio.compressor ?? 0}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, compressor: v } }))}
            />
            <label className="flex items-center gap-2 text-xs text-[#CBD2DC] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(clip.audio.limiter)}
                onChange={(e) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, limiter: e.target.checked } }))}
              />
              <span>Broadcast Limiter (-3 dBFS)</span>
            </label>
            <SliderRow
              label="Noise Reduction"
              value={clip.audio.noiseReduction}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, noiseReduction: v } }))}
            />
            <SliderRow
              label="EQ Bass (120Hz)"
              value={clip.audio.eqBass}
              min={-12}
              max={12}
              suffix="dB"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, eqBass: v } }))}
            />
            <SliderRow
              label="EQ Mid (1kHz)"
              value={clip.audio.eqMid}
              min={-12}
              max={12}
              suffix="dB"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, eqMid: v } }))}
            />
            <SliderRow
              label="EQ Treble (6kHz)"
              value={clip.audio.eqTreble}
              min={-12}
              max={12}
              suffix="dB"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, eqTreble: v } }))}
            />
            <SliderRow
              label="Reverb"
              value={clip.audio.reverb}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, reverb: v } }))}
            />
            <SliderRow
              label="Echo"
              value={clip.audio.echo}
              min={0}
              max={100}
              suffix="%"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, echo: v } }))}
            />
            <SliderRow
              label="Pitch"
              value={clip.audio.pitch}
              min={0.5}
              max={2}
              step={0.05}
              suffix="x"
              onChange={(v) => onUpdateClip(clip.id, (p) => ({ ...p, audio: { ...p.audio, pitch: v } }))}
            />
            <div className="flex items-center justify-between gap-2 text-xs">
              <select
                aria-label="Voice changer"
                value={clip.audio.voiceChanger}
                onChange={(e) =>
                  onUpdateClip(clip.id, (p) => ({
                    ...p,
                    audio: { ...p.audio, voiceChanger: e.target.value as Clip['audio']['voiceChanger'] },
                  }))
                }
                className="flex-1 px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
              >
                <option value="none">Voice: Normal</option>
                <option value="deep">Deep Cinema</option>
                <option value="chipmunk">High / Chipmunk</option>
                <option value="radio">Vintage Radio</option>
                <option value="robot">Synth Robot</option>
                <option value="studio">Podcast Studio</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  onUpdateClip(clip.id, (p) => ({
                    ...p,
                    audio: { ...p.audio, stereoMode: p.audio.stereoMode === 'stereo' ? 'mono' : 'stereo' },
                  }))
                }
                className="px-2.5 py-1 rounded bg-[#171B22] border border-[#28303D] text-xs text-[#E6E9EF] capitalize"
              >
                {clip.audio.stereoMode}
              </button>
            </div>
            <button
              type="button"
              onClick={onDetectBeatsForSelected}
              className="w-full py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold"
            >
              Detect Audio Beat Markers
            </button>
          </div>
        )}

        {/* 7. TEXT / CAPTION / ELEMENT PROPERTIES */}
        {activeTab === 'text' && (
          <div className="space-y-3">
            {clip.type === 'sticker' && clip.stickerData ? (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-[#E6E9EF]">Element Properties</h3>
                {clip.stickerData.label !== undefined && (
                  <input
                    type="text"
                    aria-label="Element label"
                    value={clip.stickerData.label}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        stickerData: p.stickerData ? { ...p.stickerData, label: e.target.value } : undefined,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                  />
                )}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9AA4B2]">Fill & Stroke Colors</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Element fill color"
                      value={clip.stickerData.fill}
                      onChange={(e) =>
                        onUpdateClip(clip.id, (p) => ({
                          ...p,
                          stickerData: p.stickerData ? { ...p.stickerData, fill: e.target.value } : undefined,
                        }))
                      }
                      className="w-6 h-5 bg-transparent cursor-pointer"
                    />
                    <input
                      type="color"
                      aria-label="Element stroke color"
                      value={clip.stickerData.stroke}
                      onChange={(e) =>
                        onUpdateClip(clip.id, (p) => ({
                          ...p,
                          stickerData: p.stickerData ? { ...p.stickerData, stroke: e.target.value } : undefined,
                        }))
                      }
                      className="w-6 h-5 bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
                <select
                  aria-label="Element animation style"
                  value={clip.stickerData.animationStyle}
                  onChange={(e) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      stickerData: p.stickerData
                        ? { ...p.stickerData, animationStyle: e.target.value as Clip['stickerData'] extends infer T ? T extends { animationStyle: infer A } ? A : never : never }
                        : undefined,
                    }))
                  }
                  className="w-full px-2 py-1.5 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                >
                  <option value="none">Animation: None</option>
                  <option value="pulse">Animation: Pulse</option>
                  <option value="spin">Animation: Spin</option>
                  <option value="bounce">Animation: Bounce</option>
                  <option value="float">Animation: Float</option>
                </select>
              </div>
            ) : clip.type === 'caption' && clip.captionStyle ? (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-[#E6E9EF]">Caption Styling</h3>
                <textarea
                  rows={2}
                  aria-label="Caption cue text"
                  value={clip.captionText || ''}
                  onChange={(e) => onUpdateClip(clip.id, (p) => ({ ...p, captionText: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded bg-[#151A22] border border-[#28303D] text-xs text-white"
                />
                <SliderRow
                  label="Caption Size"
                  value={clip.captionStyle.fontSize}
                  min={18}
                  max={84}
                  suffix="px"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      captionStyle: p.captionStyle ? { ...p.captionStyle, fontSize: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="Vertical Position"
                  value={clip.captionStyle.positionY * 100}
                  min={-45}
                  max={45}
                  suffix="%"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      captionStyle: p.captionStyle ? { ...p.captionStyle, positionY: v / 100 } : undefined,
                    }))
                  }
                />
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-1.5 text-[#CBD2DC] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clip.captionStyle.wordHighlight}
                      onChange={(e) =>
                        onUpdateClip(clip.id, (p) => ({
                          ...p,
                          captionStyle: p.captionStyle ? { ...p.captionStyle, wordHighlight: e.target.checked } : undefined,
                        }))
                      }
                    />
                    <span>Word Highlight</span>
                  </label>
                  <select
                    aria-label="Caption animation"
                    value={clip.captionStyle.animation}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        captionStyle: p.captionStyle
                          ? { ...p.captionStyle, animation: e.target.value as CaptionStyleConfig['animation'] }
                          : undefined,
                      }))
                    }
                    className="px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                  >
                    <option value="pop">Pop</option>
                    <option value="fade">Fade</option>
                    <option value="slide-up">Slide Up</option>
                    <option value="none">None</option>
                  </select>
                </div>
              </div>
            ) : clip.type !== 'text' || !clip.textStyle ? (
              <p className="text-[11px] text-[#7D8796]">Select a Text, Caption, or Element clip on the timeline to edit its styling.</p>
            ) : (
              <>
                <textarea
                  rows={2}
                  aria-label="Text layer content"
                  value={clip.textStyle.content}
                  onChange={(e) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, content: e.target.value } : undefined,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                />

                <button
                  type="button"
                  onClick={onOpenFontBrowser}
                  className="w-full py-1.5 px-2.5 rounded bg-[#151A22] border border-[#28303D] hover:border-sky-400 flex items-center justify-between text-xs text-[#E6E9EF]"
                >
                  <span className="truncate">Font: {clip.textStyle.fontFamily}</span>
                  <span className="text-sky-400">Browse 300+</span>
                </button>

                <div className="flex items-center gap-1">
                  {(['B', 'I', 'U', 'S'] as const).map((flag) => {
                    const active =
                      (flag === 'B' && clip.textStyle!.fontWeight >= 700) ||
                      (flag === 'I' && clip.textStyle!.italic) ||
                      (flag === 'U' && clip.textStyle!.underline) ||
                      (flag === 'S' && clip.textStyle!.strikethrough);
                    return (
                      <button
                        key={flag}
                        type="button"
                        onClick={() =>
                          onUpdateClip(clip.id, (p) => {
                            if (!p.textStyle) return p;
                            if (flag === 'B')
                              return { ...p, textStyle: { ...p.textStyle, fontWeight: p.textStyle.fontWeight >= 700 ? 400 : 700 } };
                            if (flag === 'I') return { ...p, textStyle: { ...p.textStyle, italic: !p.textStyle.italic } };
                            if (flag === 'U') return { ...p, textStyle: { ...p.textStyle, underline: !p.textStyle.underline } };
                            return { ...p, textStyle: { ...p.textStyle, strikethrough: !p.textStyle.strikethrough } };
                          })
                        }
                        className={`flex-1 py-1 rounded text-xs font-semibold border ${
                          active ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-[#151A22] text-[#CBD2DC] border-[#28303D]'
                        }`}
                      >
                        {flag}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <select
                    aria-label="Text horizontal alignment"
                    value={clip.textStyle.align}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        textStyle: p.textStyle ? { ...p.textStyle, align: e.target.value as 'left' | 'center' | 'right' } : undefined,
                      }))
                    }
                    className="px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-[#E6E9EF]"
                  >
                    <option value="left">Align: Left</option>
                    <option value="center">Align: Center</option>
                    <option value="right">Align: Right</option>
                  </select>
                  <select
                    aria-label="Text direction"
                    value={clip.textStyle.textDirection || 'ltr'}
                    onChange={(e) =>
                      onUpdateClip(clip.id, (p) => ({
                        ...p,
                        textStyle: p.textStyle ? { ...p.textStyle, textDirection: e.target.value as 'ltr' | 'rtl' } : undefined,
                      }))
                    }
                    className="px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-[#E6E9EF]"
                  >
                    <option value="ltr">Dir: LTR</option>
                    <option value="rtl">Dir: RTL</option>
                  </select>
                </div>

                <SliderRow
                  label="Font Size"
                  value={clip.textStyle.fontSize}
                  min={16}
                  max={160}
                  suffix="px"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, fontSize: v } : undefined,
                    }))
                  }
                />

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9AA4B2]">Fill Color & Gradient</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      aria-label="Text color"
                      value={clip.textStyle.color}
                      onChange={(e) =>
                        onUpdateClip(clip.id, (p) => ({
                          ...p,
                          textStyle: p.textStyle ? { ...p.textStyle, color: e.target.value } : undefined,
                        }))
                      }
                      className="w-6 h-5 bg-transparent cursor-pointer"
                    />
                    <label className="flex items-center gap-1 text-[11px] text-[#CBD2DC]">
                      <input
                        type="checkbox"
                        checked={clip.textStyle.gradientEnabled}
                        onChange={(e) =>
                          onUpdateClip(clip.id, (p) => ({
                            ...p,
                            textStyle: p.textStyle ? { ...p.textStyle, gradientEnabled: e.target.checked } : undefined,
                          }))
                        }
                      />
                      <span>Grad</span>
                    </label>
                  </div>
                </div>

                <SliderRow
                  label="Outline Width"
                  value={clip.textStyle.outlineWidth}
                  min={0}
                  max={16}
                  suffix="px"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, outlineWidth: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="Glow Blur"
                  value={clip.textStyle.glowBlur}
                  min={0}
                  max={40}
                  suffix="px"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, glowBlur: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="Letter Spacing"
                  value={clip.textStyle.letterSpacing}
                  min={-5}
                  max={30}
                  suffix="px"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, letterSpacing: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="Word Spacing"
                  value={clip.textStyle.wordSpacing ?? 0}
                  min={-5}
                  max={30}
                  suffix="px"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, wordSpacing: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="Paragraph Spacing"
                  value={clip.textStyle.paragraphSpacing ?? 8}
                  min={0}
                  max={48}
                  suffix="px"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, paragraphSpacing: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="Text Box Width"
                  value={clip.textStyle.boxWidth ?? 85}
                  min={25}
                  max={100}
                  suffix="%"
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, boxWidth: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="Text Curve"
                  value={clip.textStyle.curve}
                  min={-100}
                  max={100}
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, curve: v } : undefined,
                    }))
                  }
                />
                <SliderRow
                  label="3D Depth"
                  value={clip.textStyle.depth3D}
                  min={0}
                  max={16}
                  onChange={(v) =>
                    onUpdateClip(clip.id, (p) => ({
                      ...p,
                      textStyle: p.textStyle ? { ...p.textStyle, depth3D: v } : undefined,
                    }))
                  }
                />
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
