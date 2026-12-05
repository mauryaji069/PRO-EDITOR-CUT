import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Diamond,
  Maximize2,
  Minimize2,
  Pause,
  Pipette,
  Play,
  RotateCw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { evaluateClipStateAtTime, findNearestKeyframe } from '../engine/keyframeEngine';
import { subscribeMediaLoad } from '../engine/mediaManager';
import { formatTimecode } from '../engine/timelineEngine';
import { renderTimelineFrame } from '../engine/videoRenderer';
import { Clip, MediaAsset, Track } from '../types/editor';

interface PreviewPlayerProps {
  projectWidth: number;
  projectHeight: number;
  fps: number;
  aspectRatio: string;
  previewQuality: 'full' | 'half' | 'quarter';
  timelineTime: number;
  totalDuration: number;
  isPlaying: boolean;
  tracks: Track[];
  clips: Clip[];
  mediaAssets: MediaAsset[];
  selectedClip: Clip | null;
  eyedropperActive: boolean;
  onTogglePlay: () => void;
  onSeek: (t: number) => void;
  onChangeQuality: (q: 'full' | 'half' | 'quarter') => void;
  onChangeAspectRatio: (ratio: string) => void;
  onVisualTransformDrag: (clipId: string, updates: { x?: number; y?: number; scale?: number; rotation?: number }) => void;
  onToggleKeyframeAtPlayhead: () => void;
  onPickChromaColor: (hex: string) => void;
}

const ASPECT_OPTIONS = ['16:9', '9:16', '1:1', '4:5', '3:4', '21:9'];

export const PreviewPlayer: React.FC<PreviewPlayerProps> = ({
  projectWidth,
  projectHeight,
  fps,
  aspectRatio,
  previewQuality,
  timelineTime,
  totalDuration,
  isPlaying,
  tracks,
  clips,
  mediaAssets,
  selectedClip,
  eyedropperActive,
  onTogglePlay,
  onSeek,
  onChangeQuality,
  onChangeAspectRatio,
  onVisualTransformDrag,
  onToggleKeyframeAtPlayhead,
  onPickChromaColor,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | 0.5 | 0.75 | 1 | 1.5>('fit');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mediaReadyTick, setMediaReadyTick] = useState(0);

  useEffect(() => {
    return subscribeMediaLoad(() => setMediaReadyTick((t) => t + 1));
  }, []);

  const dragStateRef = useRef<{
    mode: 'move' | 'scale' | 'rotate';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origScale: number;
    origRot: number;
    centerX: number;
    centerY: number;
  } | null>(null);

  const scaleFactor = previewQuality === 'full' ? 1 : previewQuality === 'half' ? 0.5 : 0.35;
  const renderW = Math.max(320, Math.round(projectWidth * scaleFactor));
  const renderH = Math.max(180, Math.round(projectHeight * scaleFactor));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderTimelineFrame({
      ctx,
      width: renderW,
      height: renderH,
      timelineTime,
      tracks,
      clips,
      mediaAssets,
      isPlaying,
    });
  }, [renderW, renderH, timelineTime, tracks, clips, mediaAssets, isPlaying, mediaReadyTick]);

  const handleToggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      void document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Visual mobile-style transform bounding box when selectedClip is active under playhead
  const isSelectedVisible =
    selectedClip &&
    selectedClip.type !== 'audio' &&
    selectedClip.type !== 'effect' &&
    !selectedClip.hidden &&
    timelineTime >= selectedClip.startTime &&
    timelineTime <= selectedClip.startTime + selectedClip.duration;

  const evaluatedSelected = isSelectedVisible ? evaluateClipStateAtTime(selectedClip, timelineTime) : null;
  const hasKfAtPlayhead =
    selectedClip &&
    Boolean(findNearestKeyframe(selectedClip.keyframes, timelineTime - selectedClip.startTime));

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      const ds = dragStateRef.current;
      const canvas = canvasRef.current;
      if (!ds || !canvas || !selectedClip) return;
      const rect = canvas.getBoundingClientRect();

      if (ds.mode === 'move') {
        const dx = (e.clientX - ds.startX) / rect.width;
        const dy = (e.clientY - ds.startY) / rect.height;
        onVisualTransformDrag(selectedClip.id, {
          x: Number((ds.origX + dx).toFixed(3)),
          y: Number((ds.origY + dy).toFixed(3)),
        });
      } else if (ds.mode === 'scale') {
        const prevDist = Math.hypot(ds.startX - ds.centerX, ds.startY - ds.centerY);
        const curDist = Math.hypot(e.clientX - ds.centerX, e.clientY - ds.centerY);
        const ratio = prevDist > 8 ? curDist / prevDist : 1;
        onVisualTransformDrag(selectedClip.id, {
          scale: Number(Math.max(0.15, Math.min(4, ds.origScale * ratio)).toFixed(3)),
        });
      } else if (ds.mode === 'rotate') {
        const startAng = Math.atan2(ds.startY - ds.centerY, ds.startX - ds.centerX);
        const curAng = Math.atan2(e.clientY - ds.centerY, e.clientX - ds.centerX);
        const deg = ((curAng - startAng) * 180) / Math.PI;
        onVisualTransformDrag(selectedClip.id, {
          rotation: Math.round(ds.origRot + deg),
        });
      }
    };

    const onMouseUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [selectedClip, onVisualTransformDrag]);

  const startHandleDrag = (
    e: React.MouseEvent,
    mode: 'move' | 'scale' | 'rotate'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (!evaluatedSelected || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width * (0.5 + evaluatedSelected.x);
    const cy = rect.top + rect.height * (0.5 + evaluatedSelected.y);

    dragStateRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: evaluatedSelected.x,
      origY: evaluatedSelected.y,
      origScale: evaluatedSelected.scale,
      origRot: evaluatedSelected.rotation,
      centerX: cx,
      centerY: cy,
    };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!eyedropperActive || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = Math.floor(((e.clientX - rect.left) / rect.width) * canvasRef.current.width);
    const cy = Math.floor(((e.clientY - rect.top) / rect.height) * canvasRef.current.height);
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const px = ctx.getImageData(cx, cy, 1, 1).data;
    const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    onPickChromaColor(hex);
  };

  const frameStep = 1 / Math.max(1, fps);

  return (
    <section
      ref={containerRef}
      aria-label="Video Preview"
      className="flex-1 min-w-0 flex flex-col bg-[#0B0D10] border-x border-[#222834] overflow-hidden"
    >
      {/* Top Preview Utility Bar */}
      <div className="h-9 px-2.5 border-b border-[#1E242E] bg-[#101318] flex items-center justify-between gap-1.5 text-xs shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1.5 shrink-0">
          <label className="text-[#8B95A5] whitespace-nowrap hidden xl:inline" htmlFor="aspect-select">
            Ratio
          </label>
          <select
            id="aspect-select"
            aria-label="Ratio"
            value={aspectRatio}
            onChange={(e) => onChangeAspectRatio(e.target.value)}
            className="bg-[#171B22] border border-[#28303D] rounded px-1.5 py-0.5 text-xs text-[#E6E9EF] focus:outline-none focus:border-sky-500"
          >
            {ASPECT_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <label className="text-[#8B95A5] whitespace-nowrap ml-0.5 hidden xl:inline" htmlFor="quality-select">
            Quality
          </label>
          <select
            id="quality-select"
            aria-label="Quality"
            value={previewQuality}
            onChange={(e) => onChangeQuality(e.target.value as 'full' | 'half' | 'quarter')}
            className="bg-[#171B22] border border-[#28303D] rounded px-1.5 py-0.5 text-xs text-[#E6E9EF] focus:outline-none focus:border-sky-500"
          >
            <option value="full">Full (100%)</option>
            <option value="half">1/2 Proxy</option>
            <option value="quarter">1/4 Fast</option>
          </select>

          <label className="text-[#8B95A5] whitespace-nowrap ml-0.5 hidden xl:inline" htmlFor="zoom-select">
            Zoom
          </label>
          <select
            id="zoom-select"
            aria-label="Zoom"
            value={String(zoomMode)}
            onChange={(e) => setZoomMode(e.target.value === 'fit' ? 'fit' : Number(e.target.value) as 0.5 | 0.75 | 1 | 1.5)}
            className="bg-[#171B22] border border-[#28303D] rounded px-1.5 py-0.5 text-xs text-[#E6E9EF] focus:outline-none focus:border-sky-500"
          >
            <option value="fit">Fit</option>
            <option value="0.5">50%</option>
            <option value="0.75">75%</option>
            <option value="1">100%</option>
            <option value="1.5">150%</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {eyedropperActive && (
            <span className="flex items-center gap-1 text-emerald-400 text-xs whitespace-nowrap">
              <Pipette className="w-3.5 h-3.5" />
              Click preview to pick key color
            </span>
          )}
          {selectedClip && selectedClip.type !== 'audio' && (
            <button
              type="button"
              onClick={onToggleKeyframeAtPlayhead}
              title="Add or update visual keyframe at playhead"
              className={`flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium whitespace-nowrap transition-colors ${
                hasKfAtPlayhead
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-[#171B22] border-[#2C3442] text-[#D2D7E0] hover:border-amber-400/70'
              }`}
            >
              <Diamond className={`w-3 h-3 ${hasKfAtPlayhead ? 'fill-amber-400 text-amber-400' : ''}`} />
              <span>{hasKfAtPlayhead ? 'Keyframe Active' : 'Add Keyframe'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Center Canvas Stage */}
      <div
        data-testid="preview-stage"
        className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-auto relative bg-[#07090C]"
      >
        <div
          className="relative flex items-center justify-center shadow-2xl border border-[#222834] bg-black overflow-hidden"
          style={{
            aspectRatio: `${projectWidth} / ${projectHeight}`,
            width: zoomMode === 'fit' ? '100%' : `${Math.round(640 * zoomMode)}px`,
            maxWidth: zoomMode === 'fit' ? '100%' : 'none',
            maxHeight: zoomMode === 'fit' ? '100%' : 'none',
          }}
        >
          <canvas
            ref={canvasRef}
            data-testid="preview-canvas"
            width={renderW}
            height={renderH}
            onClick={handleCanvasClick}
            className={`w-full h-full object-contain block ${eyedropperActive ? 'cursor-crosshair' : ''}`}
          />

          {/* Interactive Mobile-Style Visual Transform Handles */}
          {!eyedropperActive && isSelectedVisible && evaluatedSelected && (
            <div
              role="region"
              aria-label="Visual Transform Handles"
              onMouseDown={(e) => startHandleDrag(e, 'move')}
              className="absolute border border-sky-400/90 cursor-move"
              style={{
                left: `${50 + evaluatedSelected.x * 100}%`,
                top: `${50 + evaluatedSelected.y * 100}%`,
                width:
                  selectedClip.type === 'text'
                    ? `${Math.min(86, 52 * evaluatedSelected.scale)}%`
                    : selectedClip.type === 'caption'
                    ? `${Math.min(88, 76 * evaluatedSelected.scale)}%`
                    : selectedClip.type === 'sticker'
                    ? `${Math.min(72, 36 * evaluatedSelected.scale)}%`
                    : `${Math.min(94, 88 * evaluatedSelected.scale)}%`,
                height:
                  selectedClip.type === 'text'
                    ? `${Math.min(40, 18 * evaluatedSelected.scale)}%`
                    : selectedClip.type === 'caption'
                    ? `${Math.min(30, 16 * evaluatedSelected.scale)}%`
                    : selectedClip.type === 'sticker'
                    ? `${Math.min(72, 36 * evaluatedSelected.scale)}%`
                    : `${Math.min(94, 88 * evaluatedSelected.scale)}%`,
                transform: `translate(-50%, -50%) rotate(${evaluatedSelected.rotation}deg)`,
                boxShadow: '0 0 0 1px rgba(11,13,16,0.6)',
              }}
            >
              {/* Rotation Handle */}
              <button
                type="button"
                aria-label="Rotate clip handle"
                onMouseDown={(e) => startHandleDrag(e, 'rotate')}
                className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-sky-500 text-slate-950 flex items-center justify-center shadow cursor-grab active:cursor-grabbing"
              >
                <RotateCw className="w-3 h-3" />
              </button>
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-px h-2.5 bg-sky-400" />

              {/* 4 Corner Resize Handles */}
              {(['-top-1.5 -left-1.5', '-top-1.5 -right-1.5', '-bottom-1.5 -left-1.5', '-bottom-1.5 -right-1.5'] as const).map(
                (pos, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Resize handle ${idx + 1}`}
                    onMouseDown={(e) => startHandleDrag(e, 'scale')}
                    className={`absolute ${pos} w-3 h-3 bg-white border-2 border-sky-500 rounded-xs cursor-nwse-resize`}
                  />
                )
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Transport Controls */}
      <div className="h-10 px-2.5 border-t border-[#1E242E] bg-[#101318] flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1 font-mono-num text-[11px] shrink-0">
          <span className="text-sky-400 font-semibold" data-testid="playhead-timecode">
            {formatTimecode(timelineTime, fps)}
          </span>
          <span className="text-[#596475]">/</span>
          <span className="text-[#8B95A5]">{formatTimecode(totalDuration, fps)}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label="Jump to start"
            onClick={() => onSeek(0)}
            className="p-1.5 rounded text-[#9AA4B2] hover:text-white hover:bg-[#1C222D] transition-colors"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Previous frame"
            onClick={() => onSeek(Math.max(0, timelineTime - frameStep))}
            className="p-1.5 rounded text-[#9AA4B2] hover:text-white hover:bg-[#1C222D] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={onTogglePlay}
            className="w-8 h-8 rounded-full bg-sky-500 hover:bg-sky-400 text-slate-950 flex items-center justify-center transition-colors"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>
          <button
            type="button"
            aria-label="Next frame"
            onClick={() => onSeek(Math.min(totalDuration, timelineTime + frameStep))}
            className="p-1.5 rounded text-[#9AA4B2] hover:text-white hover:bg-[#1C222D] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Jump to end"
            onClick={() => onSeek(totalDuration)}
            className="p-1.5 rounded text-[#9AA4B2] hover:text-white hover:bg-[#1C222D] transition-colors"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono-num text-[#8B95A5] whitespace-nowrap">
            {projectWidth}×{projectHeight} · {fps}fps
          </span>
          <button
            type="button"
            aria-label="Toggle fullscreen preview"
            onClick={handleToggleFullscreen}
            className="p-1.5 rounded text-[#9AA4B2] hover:text-white hover:bg-[#1C222D] transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </section>
  );
};
