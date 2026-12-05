import React, { useRef, useState } from 'react';
import {
  Captions,
  Clipboard,
  Copy,
  Eye,
  EyeOff,
  Film,
  Flag,
  Layers,
  Link2,
  Lock,
  Magnet,
  Merge,
  Music,
  Plus,
  Scissors,
  Snowflake,
  Sparkles,
  Trash2,
  Type,
  Unlock,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatTimecode } from '../engine/timelineEngine';
import { Clip, MediaAsset, TimelineMarker, Track, TrackType } from '../types/editor';

interface TimelineProps {
  heightPx?: number;
  tracks: Track[];
  clips: Clip[];
  mediaAssets: MediaAsset[];
  markers: TimelineMarker[];
  selectedClipId: string | null;
  selectedClipIds: string[];
  playheadTime: number;
  totalDuration: number;
  fps: number;
  pixelsPerSecond: number;
  snapEnabled: boolean;
  magneticTimeline: boolean;
  hasClipboard: boolean;
  onSelectClip: (clipId: string | null, multi?: boolean) => void;
  onSeek: (time: number) => void;
  onZoomChange: (pps: number) => void;
  onToggleSnap: () => void;
  onToggleMagnetic: () => void;
  onSplitAtPlayhead: () => void;
  onDeleteClip: (ripple: boolean) => void;
  onDuplicateClip: () => void;
  onFreezeFrame: () => void;
  onCopyClip: () => void;
  onPasteClip: () => void;
  onMergeSelected: () => void;
  onGroupSelected: () => void;
  onAddMarker: (label: string) => void;
  onDeleteMarker: (id: string) => void;
  onMoveClip: (clipId: string, newStartTime: number, newTrackId?: string) => void;
  onTrimClip: (clipId: string, edge: 'left' | 'right', deltaSec: number) => void;
  onMoveKeyframe: (clipId: string, keyframeId: string, newLocalTime: number) => void;
  onToggleTrackFlag: (trackId: string, flag: 'muted' | 'solo' | 'hidden' | 'locked') => void;
  onResizeTrackHeight: (trackId: string, height: number) => void;
  onMagneticPackTrack: (trackId: string) => void;
  onAddTrack: (type: TrackType) => void;
  onDropAssetOnTrack: (payload: string, trackId: string, startTime: number) => void;
  onDropEffectOrTransitionOnClip: (payload: string, clipId: string) => void;
}

const TRACK_COLORS: Record<TrackType, { bg: string; border: string; icon: React.ReactNode }> = {
  caption: { bg: 'bg-teal-950/75', border: 'border-teal-500/50', icon: <Captions className="w-3.5 h-3.5 text-teal-400" /> },
  video: { bg: 'bg-sky-950/75', border: 'border-sky-500/50', icon: <Film className="w-3.5 h-3.5 text-sky-400" /> },
  overlay: { bg: 'bg-indigo-950/75', border: 'border-indigo-500/50', icon: <Layers className="w-3.5 h-3.5 text-indigo-400" /> },
  text: { bg: 'bg-amber-950/65', border: 'border-amber-500/50', icon: <Type className="w-3.5 h-3.5 text-amber-400" /> },
  effect: { bg: 'bg-fuchsia-950/65', border: 'border-fuchsia-500/50', icon: <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" /> },
  audio: { bg: 'bg-emerald-950/70', border: 'border-emerald-500/50', icon: <Music className="w-3.5 h-3.5 text-emerald-400" /> },
};

export const Timeline: React.FC<TimelineProps> = ({
  heightPx = 288,
  tracks,
  clips,
  mediaAssets,
  markers,
  selectedClipId,
  selectedClipIds,
  playheadTime,
  totalDuration,
  fps,
  pixelsPerSecond,
  snapEnabled,
  magneticTimeline,
  hasClipboard,
  onSelectClip,
  onSeek,
  onZoomChange,
  onToggleSnap,
  onToggleMagnetic,
  onSplitAtPlayhead,
  onDeleteClip,
  onDuplicateClip,
  onFreezeFrame,
  onCopyClip,
  onPasteClip,
  onMergeSelected,
  onGroupSelected,
  onAddMarker,
  onDeleteMarker,
  onMoveClip,
  onTrimClip,
  onMoveKeyframe,
  onToggleTrackFlag,
  onResizeTrackHeight,
  onMagneticPackTrack,
  onAddTrack,
  onDropAssetOnTrack,
  onDropEffectOrTransitionOnClip,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [draggingState, setDraggingState] = useState<{
    clipId: string;
    mode: 'move' | 'trim-left' | 'trim-right';
    startX: number;
    origStart: number;
  } | null>(null);

  const sortedTracks = [...tracks].sort((a, b) => a.order - b.order);
  const timelineWidth = Math.max(1200, Math.ceil((totalDuration + 8) * pixelsPerSecond));

  const seekFromClientX = (clientX: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left + el.scrollLeft;
    const time = Math.max(0, x / pixelsPerSecond);
    onSeek(Number(time.toFixed(3)));
  };

  const handleRulerMouseDown = (e: React.MouseEvent) => {
    seekFromClientX(e.clientX);
    const onMove = (ev: MouseEvent) => seekFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleClipMouseDown = (
    e: React.MouseEvent,
    clip: Clip,
    mode: 'move' | 'trim-left' | 'trim-right'
  ) => {
    e.stopPropagation();
    onSelectClip(clip.id, e.shiftKey || e.ctrlKey || e.metaKey);
    if (clip.locked) return;

    const startX = e.clientX;
    const origStart = clip.startTime;
    let lastClientX = startX;
    setDraggingState({ clipId: clip.id, mode, startX, origStart });

    const onMove = (ev: MouseEvent) => {
      const dxPx = ev.clientX - lastClientX;
      const totalDxSec = (ev.clientX - startX) / pixelsPerSecond;
      const stepDxSec = dxPx / pixelsPerSecond;
      lastClientX = ev.clientX;

      if (mode === 'move') {
        const hoveredEl = document.elementFromPoint(ev.clientX, ev.clientY);
        const trackRow = hoveredEl?.closest('[data-track-id]') as HTMLElement | null;
        const targetTrackId = trackRow?.dataset.trackId;
        onMoveClip(clip.id, Math.max(0, origStart + totalDxSec), targetTrackId);
      } else if (mode === 'trim-left') {
        onTrimClip(clip.id, 'left', stepDxSec);
      } else if (mode === 'trim-right') {
        onTrimClip(clip.id, 'right', stepDxSec);
      }
    };

    const onUp = () => {
      setDraggingState(null);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleKeyframeDrag = (e: React.MouseEvent, clip: Clip, kfId: string, origTime: number) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    const startX = e.clientX;
    onSeek(Number((clip.startTime + origTime).toFixed(3)));

    const onMove = (ev: MouseEvent) => {
      const dt = (ev.clientX - startX) / pixelsPerSecond;
      const nextLocal = Math.max(0, Math.min(clip.duration, origTime + dt));
      onMoveKeyframe(clip.id, kfId, Number(nextLocal.toFixed(3)));
      onSeek(Number((clip.startTime + nextLocal).toFixed(3)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleStartTrackHeightResize = (e: React.MouseEvent, trackId: string, currentH: number) => {
    e.stopPropagation();
    const startY = e.clientY;
    const onMove = (ev: MouseEvent) => {
      const nextH = Math.max(38, Math.min(116, currentH + (ev.clientY - startY)));
      onResizeTrackHeight(trackId, Math.round(nextH));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const tickInterval = pixelsPerSecond >= 110 ? 1 : pixelsPerSecond >= 50 ? 2 : 5;
  const ticks: number[] = [];
  for (let t = 0; t <= totalDuration + 8; t += tickInterval) {
    ticks.push(t);
  }

  return (
    <section
      aria-label="Multitrack Timeline"
      style={{ height: `${heightPx}px` }}
      className="bg-[#0E1116] border-t border-[#222834] flex flex-col shrink-0 select-none"
    >
      {/* Timeline Action Bar */}
      <div className="h-9 px-3 bg-[#12161D] border-b border-[#222834] flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onSplitAtPlayhead}
            disabled={!selectedClipId}
            title="Split clip at playhead (S)"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#D2D7E0] hover:bg-[#1E242E] disabled:opacity-35 whitespace-nowrap"
          >
            <Scissors className="w-3.5 h-3.5 text-sky-400" />
            <span>Split</span>
          </button>
          <button
            type="button"
            onClick={() => onDeleteClip(false)}
            disabled={!selectedClipId}
            title="Delete selected clip (Delete)"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#D2D7E0] hover:bg-[#1E242E] disabled:opacity-35 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>Delete</span>
          </button>
          <button
            type="button"
            onClick={() => onDeleteClip(true)}
            disabled={!selectedClipId}
            title="Ripple Delete (closes gap)"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#D2D7E0] hover:bg-[#1E242E] disabled:opacity-35 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Ripple Del</span>
          </button>
          <button
            type="button"
            onClick={onDuplicateClip}
            disabled={!selectedClipId}
            title="Duplicate clip (Ctrl+D)"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#D2D7E0] hover:bg-[#1E242E] disabled:opacity-35 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            onClick={onFreezeFrame}
            disabled={!selectedClipId}
            title="Create Freeze Frame at playhead"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#D2D7E0] hover:bg-[#1E242E] disabled:opacity-35 whitespace-nowrap"
          >
            <Snowflake className="w-3.5 h-3.5 text-cyan-300" />
            <span>Freeze</span>
          </button>
          <button
            type="button"
            onClick={onCopyClip}
            disabled={!selectedClipId}
            title="Copy clip (Ctrl+C)"
            className="p-1.5 rounded text-[#B4BDCB] hover:bg-[#1E242E] disabled:opacity-35"
            aria-label="Copy clip"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onPasteClip}
            disabled={!hasClipboard}
            title="Paste clip at playhead (Ctrl+V)"
            className="p-1.5 rounded text-[#B4BDCB] hover:bg-[#1E242E] disabled:opacity-35"
            aria-label="Paste clip"
          >
            <Clipboard className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAddMarker(`Marker ${markers.length + 1}`)}
            title="Add Timeline Marker at Playhead (M)"
            className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#D2D7E0] hover:bg-[#1E242E] whitespace-nowrap"
          >
            <Flag className="w-3.5 h-3.5 text-amber-400" />
            <span>Marker</span>
          </button>
          {selectedClipIds.length >= 2 && (
            <>
              <button
                type="button"
                onClick={onMergeSelected}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-sky-500/15 text-sky-300 border border-sky-500/40 whitespace-nowrap"
              >
                <Merge className="w-3.5 h-3.5" />
                <span>Merge ({selectedClipIds.length})</span>
              </button>
              <button
                type="button"
                onClick={onGroupSelected}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-indigo-500/15 text-indigo-300 border border-indigo-500/40 whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Group</span>
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 border-r border-[#252C38] pr-2">
            <span className="text-[11px] text-[#7D8796] whitespace-nowrap">Add Track:</span>
            {(['video', 'overlay', 'text', 'caption', 'effect', 'audio'] as TrackType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onAddTrack(t)}
                className="px-1.5 py-0.5 rounded bg-[#171B22] hover:bg-[#1F2530] border border-[#28303D] text-[11px] text-[#C5CCD7] capitalize whitespace-nowrap"
              >
                +{t}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleSnap}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs border whitespace-nowrap transition-colors ${
              snapEnabled
                ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                : 'bg-[#171B22] border-[#28303D] text-[#8B95A5]'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>Snap</span>
          </button>

          <button
            type="button"
            onClick={onToggleMagnetic}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs border whitespace-nowrap transition-colors ${
              magneticTimeline
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                : 'bg-[#171B22] border-[#28303D] text-[#8B95A5]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Magnetic</span>
          </button>

          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              aria-label="Zoom out timeline"
              onClick={() => onZoomChange(Math.max(20, pixelsPerSecond - 15))}
              className="p-1 rounded text-[#9AA4B2] hover:text-white hover:bg-[#1E242E]"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              aria-label="Timeline zoom"
              min={20}
              max={180}
              value={pixelsPerSecond}
              onChange={(e) => onZoomChange(Number(e.target.value))}
              className="w-20 studio-slider"
            />
            <button
              type="button"
              aria-label="Zoom in timeline"
              onClick={() => onZoomChange(Math.min(180, pixelsPerSecond + 15))}
              className="p-1 rounded text-[#9AA4B2] hover:text-white hover:bg-[#1E242E]"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Track Headers + Scrollable Lanes */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Track Headers (w-56 so Overlay 1 / Caption 1 never truncate) */}
        <div className="w-56 shrink-0 bg-[#111419] border-r border-[#222834] flex flex-col">
          <div className="h-6 px-2.5 border-b border-[#222834] flex items-center justify-between text-[11px] font-mono-num text-[#8B95A5]">
            <span>TRACKS ({sortedTracks.length})</span>
            <span>{formatTimecode(playheadTime, fps)}</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {sortedTracks.map((track) => {
              const rowH = track.height || 46;
              return (
                <div
                  key={track.id}
                  style={{ height: `${rowH}px` }}
                  className="px-2 border-b border-[#1B202A] flex items-center justify-between gap-1 text-xs relative"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {TRACK_COLORS[track.type]?.icon}
                    <span className="truncate text-[#D2D7E0] font-medium">{track.name}</span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Pack gaps on ${track.name}`}
                      title="Magnetic Pack Track"
                      onClick={() => onMagneticPackTrack(track.id)}
                      className="p-1 rounded text-[#6F7A8A] hover:text-amber-300 hover:bg-[#1C222D]"
                    >
                      <Plus className="w-3 h-3 rotate-45" />
                    </button>
                    <button
                      type="button"
                      aria-label={track.solo ? `Unsolo ${track.name}` : `Solo ${track.name}`}
                      title="Solo Audio Track"
                      onClick={() => onToggleTrackFlag(track.id, 'solo')}
                      className={`px-1 py-0.5 rounded text-[10px] font-bold ${
                        track.solo ? 'text-amber-300 bg-amber-500/15' : 'text-[#6F7A8A] hover:text-white'
                      }`}
                    >
                      S
                    </button>
                    <button
                      type="button"
                      aria-label={track.muted ? `Unmute ${track.name}` : `Mute ${track.name}`}
                      onClick={() => onToggleTrackFlag(track.id, 'muted')}
                      className={`p-1 rounded ${track.muted ? 'text-rose-400 bg-rose-500/10' : 'text-[#6F7A8A] hover:text-white'}`}
                    >
                      {track.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      aria-label={track.hidden ? `Show ${track.name}` : `Hide ${track.name}`}
                      onClick={() => onToggleTrackFlag(track.id, 'hidden')}
                      className={`p-1 rounded ${track.hidden ? 'text-amber-400 bg-amber-500/10' : 'text-[#6F7A8A] hover:text-white'}`}
                    >
                      {track.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      aria-label={track.locked ? `Unlock ${track.name}` : `Lock ${track.name}`}
                      onClick={() => onToggleTrackFlag(track.id, 'locked')}
                      className={`p-1 rounded ${track.locked ? 'text-sky-400 bg-sky-500/10' : 'text-[#6F7A8A] hover:text-white'}`}
                    >
                      {track.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    </button>
                  </div>
                  <div
                    role="separator"
                    aria-label={`Resize height of ${track.name}`}
                    onMouseDown={(e) => handleStartTrackHeightResize(e, track.id, rowH)}
                    className="absolute left-0 right-0 bottom-0 h-1 cursor-ns-resize hover:bg-sky-500/40"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Scrollable Ruler & Track Lanes */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-auto relative bg-[#0B0D10]"
          onClick={(e) => {
            if (e.target === e.currentTarget) onSelectClip(null);
          }}
        >
          <div style={{ width: `${timelineWidth}px` }} className="relative min-h-full">
            {/* Time Ruler + Markers */}
            <div
              role="slider"
              aria-label="Timeline playhead ruler"
              aria-valuemin={0}
              aria-valuemax={totalDuration}
              aria-valuenow={playheadTime}
              tabIndex={0}
              onMouseDown={handleRulerMouseDown}
              className="h-6 bg-[#111419] border-b border-[#222834] sticky top-0 z-20 cursor-pointer"
            >
              {ticks.map((t) => (
                <div
                  key={t}
                  style={{ left: `${t * pixelsPerSecond}px` }}
                  className="absolute top-0 bottom-0 border-l border-[#2B3342] pl-1 text-[10px] font-mono-num text-[#7D8796] flex items-center pointer-events-none"
                >
                  {t}s
                </div>
              ))}

              {markers.map((mk) => (
                <div
                  key={mk.id}
                  style={{ left: `${mk.time * pixelsPerSecond}px` }}
                  className="absolute top-0 bottom-0 flex items-center z-30"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    onSeek(mk.time);
                  }}
                >
                  <div
                    title={`${mk.label} (${mk.time.toFixed(2)}s)`}
                    className="px-1 py-0.5 -ml-1 rounded-xs bg-amber-500 text-slate-950 text-[9px] font-bold flex items-center gap-0.5 shadow"
                  >
                    <Flag className="w-2.5 h-2.5" />
                    <span className="max-w-16 truncate">{mk.label}</span>
                    <button
                      type="button"
                      aria-label={`Delete marker ${mk.label}`}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        onDeleteMarker(mk.id);
                      }}
                      className="hover:text-rose-900"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Track Rows */}
            <div className="relative">
              {sortedTracks.map((track) => {
                const trackClips = clips.filter((c) => c.trackId === track.id);
                const styleInfo = TRACK_COLORS[track.type] || TRACK_COLORS.video;
                const rowH = track.height || 46;

                return (
                  <div
                    key={track.id}
                    data-track-id={track.id}
                    style={{ height: `${rowH}px` }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'copy';
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const payload = e.dataTransfer.getData('application/x-power-editor');
                      if (!payload || !scrollRef.current) return;
                      const rect = scrollRef.current.getBoundingClientRect();
                      const dropSec = Math.max(0, (e.clientX - rect.left + scrollRef.current.scrollLeft) / pixelsPerSecond);
                      onDropAssetOnTrack(payload, track.id, Number(dropSec.toFixed(2)));
                    }}
                    className={`border-b border-[#1B202A] relative ${
                      track.locked ? 'opacity-65 bg-[#0D1015]' : ''
                    }`}
                  >
                    {trackClips.map((clip) => {
                      const isSelected = clip.id === selectedClipId || selectedClipIds.includes(clip.id);
                      const leftPx = clip.startTime * pixelsPerSecond;
                      const widthPx = Math.max(24, clip.duration * pixelsPerSecond);
                      const asset = mediaAssets.find((a) => a.id === clip.mediaId);
                      const thumbUrl =
                        asset?.thumbnailSrc || (asset?.kind === 'image' ? asset.src : undefined);

                      return (
                        <div
                          key={clip.id}
                          data-testid={`timeline-clip-${clip.id}`}
                          onMouseDown={(e) => handleClipMouseDown(e, clip, 'move')}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const payload = e.dataTransfer.getData('application/x-power-editor');
                            if (payload) onDropEffectOrTransitionOnClip(payload, clip.id);
                          }}
                          style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                          className={`absolute top-1 bottom-1 rounded border overflow-hidden cursor-grab active:cursor-grabbing flex flex-col justify-between transition-shadow ${
                            styleInfo.bg
                          } ${
                            isSelected
                              ? 'border-sky-400 ring-1 ring-sky-400/70 z-10'
                              : `${styleInfo.border} hover:border-slate-400/70`
                          } ${draggingState?.clipId === clip.id ? 'opacity-90' : ''}`}
                        >
                          {/* Video/Image Mini Thumbnail */}
                          {thumbUrl && widthPx >= 56 && (
                            <img
                              src={thumbUrl}
                              alt=""
                              className="absolute left-0 top-0 bottom-0 w-10 object-cover opacity-50 pointer-events-none"
                            />
                          )}

                          {/* Audio Waveform Visualization */}
                          {clip.type === 'audio' && asset?.waveform && (
                            <div className="absolute inset-0 flex items-center gap-px px-1 opacity-45 pointer-events-none">
                              {asset.waveform.slice(0, Math.min(80, Math.floor(widthPx / 3))).map((amp, idx) => (
                                <div
                                  key={idx}
                                  style={{ height: `${Math.max(12, amp * 90)}%` }}
                                  className="flex-1 bg-emerald-400 rounded-xs"
                                />
                              ))}
                              {asset.beatMarkers?.map((bm, i) =>
                                bm <= clip.duration ? (
                                  <div
                                    key={i}
                                    style={{ left: `${(bm / clip.duration) * 100}%` }}
                                    className="absolute top-0 bottom-0 w-px bg-amber-400/70"
                                  />
                                ) : null
                              )}
                            </div>
                          )}

                          {/* Transition In/Out Ribbons */}
                          {clip.transitionIn && (
                            <div
                              title={`In: ${clip.transitionIn.name}`}
                              style={{ width: `${Math.min(widthPx * 0.4, clip.transitionIn.duration * pixelsPerSecond)}px` }}
                              className="absolute left-0 top-0 bottom-0 bg-sky-400/25 border-r border-sky-300/60 pointer-events-none"
                            />
                          )}
                          {clip.transitionOut && (
                            <div
                              title={`Out: ${clip.transitionOut.name}`}
                              style={{ width: `${Math.min(widthPx * 0.4, clip.transitionOut.duration * pixelsPerSecond)}px` }}
                              className="absolute right-0 top-0 bottom-0 bg-amber-400/25 border-l border-amber-300/60 pointer-events-none"
                            />
                          )}

                          {/* Clip Header Label */}
                          <div className="relative z-10 px-2 pt-0.5 flex items-center justify-between gap-1 text-[11px] leading-tight pointer-events-none">
                            <span className="truncate font-medium text-white">
                              {clip.type === 'text'
                                ? clip.textStyle?.content || clip.name
                                : clip.type === 'caption'
                                ? clip.captionText || clip.name
                                : clip.name}
                            </span>
                            <div className="flex items-center gap-1 shrink-0 text-[10px] font-mono-num text-slate-300">
                              {clip.effects.length > 0 && <span>FX:{clip.effects.length}</span>}
                              {clip.locked && <Lock className="w-2.5 h-2.5 text-sky-300" />}
                              {clip.hidden && <EyeOff className="w-2.5 h-2.5 text-amber-300" />}
                              {clip.groupId && <Link2 className="w-2.5 h-2.5 text-indigo-300" />}
                            </div>
                          </div>

                          {/* Draggable Diamond Keyframe Markers on Timeline */}
                          {clip.keyframes.length > 0 && (
                            <div className="relative z-20 h-3 pointer-events-none">
                              {clip.keyframes.map((kf) => {
                                const kfPx = Math.max(4, Math.min(widthPx - 6, kf.time * pixelsPerSecond));
                                const isActiveKf = Math.abs(clip.startTime + kf.time - playheadTime) < 0.08;
                                return (
                                  <button
                                    key={kf.id}
                                    type="button"
                                    title={`Keyframe @ ${(clip.startTime + kf.time).toFixed(2)}s (drag to move)`}
                                    onMouseDown={(e) => handleKeyframeDrag(e, clip, kf.id, kf.time)}
                                    style={{ left: `${kfPx}px` }}
                                    className={`pointer-events-auto absolute bottom-0.5 -translate-x-1/2 w-2.5 h-2.5 rotate-45 border cursor-ew-resize transition-transform ${
                                      isActiveKf
                                        ? 'bg-amber-400 border-white scale-125'
                                        : 'bg-sky-300 border-slate-950 hover:scale-110'
                                    }`}
                                  />
                                );
                              })}
                            </div>
                          )}

                          {/* Left & Right Trim Handles */}
                          {!clip.locked && (
                            <>
                              <div
                                role="separator"
                                aria-label="Trim clip start"
                                onMouseDown={(e) => handleClipMouseDown(e, clip, 'trim-left')}
                                className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-sky-400/70 z-20"
                              />
                              <div
                                role="separator"
                                aria-label="Trim clip end"
                                onMouseDown={(e) => handleClipMouseDown(e, clip, 'trim-right')}
                                className="absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-sky-400/70 z-20"
                              />
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Playhead Needle */}
            <div
              style={{ left: `${playheadTime * pixelsPerSecond}px` }}
              className="absolute top-0 bottom-0 w-0.5 bg-sky-400 z-30 pointer-events-none"
            >
              <div className="w-3 h-3 -ml-[5px] bg-sky-400 rotate-45 -mt-1 rounded-xs shadow" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
