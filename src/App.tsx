import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EFFECTS_CATALOG, VideoEffectDef } from './catalogs/effects';
import { ELEMENTS_CATALOG, ElementDef } from './catalogs/elements';
import { FILTER_PRESETS, ProjectTemplateDef, TextCategoryPreset } from './catalogs/filtersAndAssets';
import { FontDef } from './catalogs/fonts';
import { TRANSITIONS_CATALOG, TransitionDef } from './catalogs/transitions';
import { LeftPanel, LeftTabId } from './components/LeftPanel';
import { PreviewPlayer } from './components/PreviewPlayer';
import { RightPanel } from './components/RightPanel';
import { ExportModal, HelpModal, ProjectsModal, SettingsModal, ShortcutsModal } from './components/StudioModals';
import { Timeline } from './components/Timeline';
import { TopBar } from './components/TopBar';
import { studioAudioEngine } from './engine/audioEngine';
import { upsertKeyframeAtTime } from './engine/keyframeEngine';
import { createSeedDemoProject, extractWaveformAndBeats, importMediaFile } from './engine/mediaManager';
import {
  clearAutoRecovery,
  deleteProjectFromDb,
  exportProjectJsonFile,
  listSavedProjects,
  loadAutoRecovery,
  saveAutoRecovery,
  saveProjectToDb,
} from './engine/projectStorage';
import {
  createClipFromElement,
  createClipFromMedia,
  createDefaultAudio,
  createDefaultCaptionStyle,
  createDefaultColorGrading,
  createDefaultMask,
  createDefaultTextStyle,
  createDefaultTransform,
  createFreezeFrame,
  duplicateClip,
  getTimelineDuration,
  magneticPackTrack,
  mergeAdjacentClips,
  rippleDeleteClip,
  snapTimelineTime,
  splitClipAtTime,
  trimClipEdge,
} from './engine/timelineEngine';
import {
  CaptionMode,
  CaptionStyleConfig,
  Clip,
  MediaAsset,
  ProjectData,
  TimelineMarker,
  Track,
  TrackType,
  TranscriptSegment,
  TransitionConfig,
} from './types/editor';

const ASPECT_DIMENSIONS: Record<string, [number, number]> = {
  '16:9': [1920, 1080],
  '9:16': [1080, 1920],
  '1:1': [1080, 1080],
  '4:5': [1080, 1350],
  '3:4': [1080, 1440],
  '21:9': [2560, 1080],
};

export default function App() {
  const [project, setProject] = useState<ProjectData>(() => createSeedDemoProject());
  const [past, setPast] = useState<ProjectData[]>([]);
  const [future, setFuture] = useState<ProjectData[]>([]);

  const [leftTab, setLeftTab] = useState<LeftTabId>('media');
  const [selectedClipId, setSelectedClipId] = useState<string | null>(() => project.clips[0]?.id ?? null);
  const [selectedClipIds, setSelectedClipIds] = useState<string[]>([]);
  const [clipboardClip, setClipboardClip] = useState<Clip | null>(null);

  const [playheadTime, setPlayheadTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [pixelsPerSecond, setPixelsPerSecond] = useState<number>(75);
  const [eyedropperActive, setEyedropperActive] = useState<boolean>(false);

  const [leftWidth, setLeftWidth] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth < 1200 ? 290 : 356
  );
  const [rightWidth, setRightWidth] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth < 1200 ? 276 : 336
  );
  const [timelineHeight, setTimelineHeight] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerHeight < 820 ? 236 : 290
  );
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const effectiveLeftWidth = viewportWidth < 1200 ? Math.min(leftWidth, 292) : leftWidth;
  const effectiveRightWidth = viewportWidth < 1200 ? Math.min(rightWidth, 276) : rightWidth;

  const [customFonts, setCustomFonts] = useState<FontDef[]>([]);
  const [favoriteFonts, setFavoriteFonts] = useState<string[]>(['Plus Jakarta Sans', 'Bebas Neue', 'Playfair Display']);

  const [lastSavedText, setLastSavedText] = useState<string>('');
  const [recoveryCandidate, setRecoveryCandidate] = useState<ProjectData | null>(null);
  const [savedProjects, setSavedProjects] = useState<ProjectData[]>([]);

  const [modalOpen, setModalOpen] = useState<'none' | 'export' | 'projects' | 'settings' | 'shortcuts' | 'help'>('none');
  const [toastError, setToastError] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const playStartWallRef = useRef<number>(0);
  const playStartTimeRef = useRef<number>(0);

  const totalDuration = getTimelineDuration(project.clips);
  const selectedClip = project.clips.find((c) => c.id === selectedClipId) || null;

  const commitProject = useCallback((updater: (prev: ProjectData) => ProjectData, recordHistory = true) => {
    setProject((prev) => {
      const next = updater(prev);
      if (recordHistory) {
        setPast((h) => [...h.slice(-39), prev]);
        setFuture([]);
      }
      return { ...next, updatedAt: Date.now() };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [project, ...f]);
      setProject(previous);
      return h.slice(0, -1);
    });
  }, [project]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((h) => [...h, project]);
      setProject(next);
      return f.slice(1);
    });
  }, [project]);

  useEffect(() => {
    void listSavedProjects().then(setSavedProjects);
    void loadAutoRecovery().then((rec) => {
      if (rec && rec.clips && rec.clips.length > 0 && Date.now() - rec.updatedAt < 1000 * 60 * 60 * 24) {
        if (rec.id !== 'proj_demo_cinema' || rec.clips.length !== 7) {
          setRecoveryCandidate(rec);
        }
      }
    });
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void saveAutoRecovery(project).then(() => {
        setLastSavedText(`Auto-saved ${new Date().toLocaleTimeString()}`);
      });
    }, (project.settings.autoSaveIntervalSec || 15) * 1000);
    return () => window.clearInterval(timer);
  }, [project]);

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    studioAudioEngine.stopAll();
    setIsPlaying(false);
  }, []);

  const startPlayback = useCallback(() => {
    const startT = playheadTime >= totalDuration - 0.05 ? 0 : playheadTime;
    setPlayheadTime(startT);
    setIsPlaying(true);
    playStartWallRef.current = performance.now();
    playStartTimeRef.current = startT;

    void studioAudioEngine.startPlayback(project.clips, project.tracks, project.mediaAssets, startT);

    const tick = (now: number) => {
      const elapsed = (now - playStartWallRef.current) / 1000;
      const cur = playStartTimeRef.current + elapsed;
      if (cur >= totalDuration) {
        setPlayheadTime(totalDuration);
        stopPlayback();
        return;
      }
      setPlayheadTime(cur);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [playheadTime, totalDuration, project.clips, project.tracks, project.mediaAssets, stopPlayback]);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) stopPlayback();
    else startPlayback();
  }, [isPlaying, startPlayback, stopPlayback]);

  const handleSeek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(totalDuration + 5, time));
      if (isPlaying) stopPlayback();
      setPlayheadTime(clamped);
    },
    [isPlaying, stopPlayback, totalDuration]
  );

  const handleSelectClip = (clipId: string | null, multi = false) => {
    if (!clipId) {
      setSelectedClipId(null);
      setSelectedClipIds([]);
      return;
    }
    setSelectedClipId(clipId);
    if (multi) {
      setSelectedClipIds((prev) => (prev.includes(clipId) ? prev : [...prev, clipId]));
    } else {
      setSelectedClipIds([clipId]);
    }
  };

  const handleUpdateClip = useCallback(
    (clipId: string, updater: (prev: Clip) => Clip) => {
      commitProject((prev) => ({
        ...prev,
        clips: prev.clips.map((c) => (c.id === clipId ? updater(c) : c)),
      }));
    },
    [commitProject]
  );

  const handleSplitAtPlayhead = useCallback(() => {
    if (!selectedClipId) return;
    commitProject((prev) => ({
      ...prev,
      clips: splitClipAtTime(prev.clips, selectedClipId, playheadTime),
    }));
  }, [commitProject, playheadTime, selectedClipId]);

  const handleDeleteClip = useCallback(
    (ripple: boolean) => {
      if (!selectedClipId) return;
      commitProject((prev) => {
        const target = prev.clips.find((c) => c.id === selectedClipId);
        if (!target || target.locked) return prev;
        const nextClips = ripple
          ? rippleDeleteClip(prev.clips, selectedClipId)
          : prev.clips.filter((c) => c.id !== selectedClipId);
        return { ...prev, clips: nextClips };
      });
      setSelectedClipId(null);
      setSelectedClipIds([]);
    },
    [commitProject, selectedClipId]
  );

  const handleDuplicateClip = useCallback(() => {
    if (!selectedClipId) return;
    commitProject((prev) => {
      const { clips: nextClips, newClipId } = duplicateClip(prev.clips, selectedClipId);
      if (newClipId) setSelectedClipId(newClipId);
      return { ...prev, clips: nextClips };
    });
  }, [commitProject, selectedClipId]);

  const handleFreezeFrame = useCallback(() => {
    if (!selectedClipId) return;
    commitProject((prev) => ({
      ...prev,
      clips: createFreezeFrame(prev.clips, selectedClipId, playheadTime),
    }));
  }, [commitProject, playheadTime, selectedClipId]);

  const handleCopyClip = useCallback(() => {
    if (selectedClip) setClipboardClip(structuredClone(selectedClip));
  }, [selectedClip]);

  const handleCutClip = useCallback(() => {
    if (!selectedClip || selectedClip.locked) return;
    setClipboardClip(structuredClone(selectedClip));
    handleDeleteClip(false);
  }, [selectedClip, handleDeleteClip]);

  const handlePasteClip = useCallback(() => {
    if (!clipboardClip) return;
    const pasted: Clip = {
      ...structuredClone(clipboardClip),
      id: `clip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      startTime: Number(playheadTime.toFixed(3)),
    };
    commitProject((prev) => ({ ...prev, clips: [...prev.clips, pasted] }));
    setSelectedClipId(pasted.id);
  }, [clipboardClip, commitProject, playheadTime]);

  const handleSaveProject = useCallback(async () => {
    try {
      await saveProjectToDb(project);
      await saveAutoRecovery(project);
      const list = await listSavedProjects();
      setSavedProjects(list);
      setLastSavedText(`Saved ${new Date().toLocaleTimeString()}`);
    } catch (err) {
      setToastError(err instanceof Error ? err.message : 'Failed to save project.');
    }
  }, [project]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const sc = project.shortcuts;
      const combo = `${e.ctrlKey || e.metaKey ? 'Ctrl+' : ''}${e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key}`;
      const match = (binding: string) => binding.toLowerCase() === combo.toLowerCase();

      if (match(sc.playPause)) {
        e.preventDefault();
        handleTogglePlay();
      } else if (match(sc.undo)) {
        e.preventDefault();
        handleUndo();
      } else if (match(sc.redo)) {
        e.preventDefault();
        handleRedo();
      } else if (match(sc.save)) {
        e.preventDefault();
        void handleSaveProject();
      } else if (match(sc.split)) {
        e.preventDefault();
        handleSplitAtPlayhead();
      } else if (match(sc.deleteClip) || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteClip(false);
      } else if (match(sc.duplicate)) {
        e.preventDefault();
        handleDuplicateClip();
      } else if (match(sc.copy)) {
        e.preventDefault();
        handleCopyClip();
      } else if (match(sc.cut)) {
        e.preventDefault();
        handleCutClip();
      } else if (match(sc.paste)) {
        e.preventDefault();
        handlePasteClip();
      } else if (match(sc.prevFrame)) {
        e.preventDefault();
        handleSeek(playheadTime - 1 / project.fps);
      } else if (match(sc.nextFrame)) {
        e.preventDefault();
        handleSeek(playheadTime + 1 / project.fps);
      } else if (match(sc.timelineStart)) {
        e.preventDefault();
        handleSeek(0);
      } else if (match(sc.timelineEnd)) {
        e.preventDefault();
        handleSeek(totalDuration);
      } else if (e.key === '=' || e.key === '+') {
        setPixelsPerSecond((p) => Math.min(180, p + 15));
      } else if (e.key === '-') {
        setPixelsPerSecond((p) => Math.max(20, p - 15));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    project.shortcuts,
    project.fps,
    playheadTime,
    totalDuration,
    handleTogglePlay,
    handleUndo,
    handleRedo,
    handleSaveProject,
    handleSplitAtPlayhead,
    handleDeleteClip,
    handleDuplicateClip,
    handleCopyClip,
    handleCutClip,
    handlePasteClip,
    handleSeek,
  ]);

  const handleImportFiles = async (files: FileList | File[]) => {
    try {
      const ctx = studioAudioEngine.ensureContext();
      const imported: MediaAsset[] = [];
      for (const file of Array.from(files)) {
        imported.push(await importMediaFile(file, ctx));
      }
      commitProject((prev) => ({
        ...prev,
        mediaAssets: [...imported, ...prev.mediaAssets],
      }));
    } catch (err) {
      setToastError(err instanceof Error ? err.message : 'Failed to import media file.');
    }
  };

  const handleRenameMediaAsset = (assetId: string, newName: string) => {
    commitProject((prev) => ({
      ...prev,
      mediaAssets: prev.mediaAssets.map((a) => (a.id === assetId ? { ...a, name: newName } : a)),
    }));
  };

  const handleDeleteMediaAsset = (assetId: string) => {
    commitProject((prev) => ({
      ...prev,
      mediaAssets: prev.mediaAssets.filter((a) => a.id !== assetId),
    }));
  };

  const handleToggleFavoriteMedia = (assetId: string) => {
    commitProject((prev) => ({
      ...prev,
      mediaAssets: prev.mediaAssets.map((a) => (a.id === assetId ? { ...a, favorite: !a.favorite } : a)),
    }));
  };

  const handleAssignMediaFolder = (assetId: string, folder: string) => {
    commitProject((prev) => ({
      ...prev,
      mediaAssets: prev.mediaAssets.map((a) => (a.id === assetId ? { ...a, folder } : a)),
    }));
  };

  const handleCreateMediaFolder = (folderName: string) => {
    commitProject((prev) => ({
      ...prev,
      mediaFolders: prev.mediaFolders?.includes(folderName)
        ? prev.mediaFolders
        : [...(prev.mediaFolders || ['All Media']), folderName],
    }));
  };

  const handleAddMediaToTimeline = (asset: MediaAsset, targetTrackId?: string, startAt?: number) => {
    commitProject((prev) => {
      const preferredType: TrackType =
        asset.kind === 'audio' ? 'audio' : asset.kind === 'overlay' ? 'overlay' : 'video';
      let track = prev.tracks.find((t) => (targetTrackId ? t.id === targetTrackId : t.type === preferredType));
      let nextTracks = prev.tracks;
      if (!track) {
        track = {
          id: `track-${preferredType}-${Date.now()}`,
          name: `${preferredType.charAt(0).toUpperCase() + preferredType.slice(1)} 1`,
          type: preferredType,
          muted: false,
          hidden: false,
          locked: false,
          order: prev.tracks.length,
        };
        nextTracks = [...prev.tracks, track];
      }
      const existingEnd = prev.clips
        .filter((c) => c.trackId === track!.id)
        .reduce((max, c) => Math.max(max, c.startTime + c.duration), 0);
      const newClip = createClipFromMedia(asset, track.id, startAt ?? existingEnd);
      setSelectedClipId(newClip.id);
      return {
        ...prev,
        tracks: nextTracks,
        clips: [...prev.clips, newClip],
      };
    });
  };

  const handleAddElementClip = (el: ElementDef, targetTrackId?: string, startAt?: number) => {
    commitProject((prev) => {
      let track =
        (targetTrackId ? prev.tracks.find((t) => t.id === targetTrackId) : undefined) ||
        prev.tracks.find((t) => t.type === 'overlay') ||
        prev.tracks.find((t) => t.type === 'text') ||
        prev.tracks[0];
      let nextTracks = prev.tracks;
      if (!track) {
        track = { id: `track-overlay-${Date.now()}`, name: 'Overlay 1', type: 'overlay', muted: false, hidden: false, locked: false, order: 0 };
        nextTracks = [track, ...prev.tracks];
      }
      const newClip = createClipFromElement(el, track.id, startAt ?? Number(playheadTime.toFixed(3)));
      setSelectedClipId(newClip.id);
      return { ...prev, tracks: nextTracks, clips: [...prev.clips, newClip] };
    });
  };

  const handleAddTextClip = (
    content = 'HEADLINE TITLE',
    fontFamily = 'Plus Jakarta Sans',
    duration = 4,
    startTime?: number,
    presetStyle?: Partial<TextCategoryPreset['style']>
  ) => {
    commitProject((prev) => {
      let textTrack = prev.tracks.find((t) => t.type === 'text');
      let nextTracks = prev.tracks;
      if (!textTrack) {
        textTrack = { id: `track-text-${Date.now()}`, name: 'Text 1', type: 'text', muted: false, hidden: false, locked: false, order: 0 };
        nextTracks = [textTrack, ...prev.tracks];
      }
      const baseStyle = createDefaultTextStyle(content);
      const newClip: Clip = {
        id: `clip-txt-${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        trackId: textTrack.id,
        type: 'text',
        name: content.slice(0, 18),
        startTime: Number((startTime ?? playheadTime).toFixed(3)),
        duration,
        sourceOffset: 0,
        sourceDuration: 30,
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
        textStyle: { ...baseStyle, ...presetStyle, fontFamily, content },
      };
      setSelectedClipId(newClip.id);
      return { ...prev, tracks: nextTracks, clips: [...prev.clips, newClip] };
    });
  };

  const handleAddCaptionClip = (
    text: string,
    startSec?: number,
    durationSec = 2.8,
    stylePreset: CaptionStyleConfig['presetId'] = 'bold-hinglish'
  ) => {
    commitProject((prev) => {
      let capTrack = prev.tracks.find((t) => t.type === 'caption');
      let nextTracks = prev.tracks;
      if (!capTrack) {
        capTrack = {
          id: `track-cap-${Date.now()}`,
          name: 'Caption 1',
          type: 'caption',
          muted: false,
          hidden: false,
          locked: false,
          order: 0,
        };
        nextTracks = [capTrack, ...prev.tracks.map((t) => ({ ...t, order: t.order + 1 }))];
      }
      const startTime = Number((startSec ?? playheadTime).toFixed(3));
      const newClip: Clip = {
        id: `clip-cap-${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        trackId: capTrack.id,
        type: 'caption',
        name: text.slice(0, 22),
        captionText: text,
        captionStyle: createDefaultCaptionStyle(stylePreset),
        startTime,
        duration: Math.max(0.5, Number(durationSec.toFixed(2))),
        sourceOffset: 0,
        sourceDuration: 30,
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
      };
      setSelectedClipId(newClip.id);
      return { ...prev, tracks: nextTracks, clips: [...prev.clips, newClip] };
    });
  };

  const handleMergeCaptionWithNext = (clipId: string) => {
    commitProject((prev) => {
      const capClips = prev.clips
        .filter((c) => c.type === 'caption')
        .sort((a, b) => a.startTime - b.startTime);
      const idx = capClips.findIndex((c) => c.id === clipId);
      if (idx === -1 || idx + 1 >= capClips.length) return prev;
      const cur = capClips[idx];
      const next = capClips[idx + 1];
      const mergedEnd = Math.max(cur.startTime + cur.duration, next.startTime + next.duration);
      const mergedText = `${cur.captionText || ''} ${next.captionText || ''}`.trim();
      return {
        ...prev,
        clips: prev.clips
          .filter((c) => c.id !== next.id)
          .map((c) =>
            c.id === cur.id
              ? {
                  ...c,
                  captionText: mergedText,
                  name: mergedText.slice(0, 22),
                  duration: Number((mergedEnd - cur.startTime).toFixed(2)),
                }
              : c
          ),
      };
    });
  };

  const handleApplyEffect = (effect: VideoEffectDef, targetClipId?: string) => {
    const cid = targetClipId ?? selectedClipId;
    const fxInstance = {
      instanceId: `fx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      effectId: effect.id,
      name: effect.name,
      category: effect.category,
      intensity: effect.defaultIntensity,
      speed: effect.defaultSpeed,
      size: 50,
      direction: 0,
      opacity: 100,
      duration: 0,
      blurAmount: effect.defaultBlur,
      colorShift: 0,
    };

    if (cid) {
      handleUpdateClip(cid, (p) => ({ ...p, effects: [...p.effects, fxInstance] }));
    } else {
      commitProject((prev) => {
        const fxTrack = prev.tracks.find((t) => t.type === 'effect') || prev.tracks[0];
        const fxClip: Clip = {
          id: `clip-fx-${Date.now()}`,
          trackId: fxTrack.id,
          type: 'effect',
          name: `FX: ${effect.name}`,
          startTime: Number(playheadTime.toFixed(3)),
          duration: 3.0,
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
          effects: [fxInstance],
          keyframes: [],
        };
        setSelectedClipId(fxClip.id);
        return { ...prev, clips: [...prev.clips, fxClip] };
      });
    }
  };

  const handleApplyTransition = (
    tr: TransitionDef,
    target: 'in' | 'out',
    cfg: Partial<TransitionConfig>,
    targetClipId?: string
  ) => {
    const cid = targetClipId ?? selectedClipId ?? project.clips.find((c) => c.type === 'video' || c.type === 'image')?.id;
    if (!cid) return;
    const full: TransitionConfig = {
      id: tr.id,
      name: tr.name,
      category: tr.category,
      duration: cfg.duration ?? tr.defaultDuration,
      direction: cfg.direction ?? tr.defaultDirection,
      intensity: cfg.intensity ?? 80,
      speed: cfg.speed ?? 1,
      easing: cfg.easing ?? 'ease-in-out',
      reverse: cfg.reverse ?? false,
    };
    handleUpdateClip(cid, (p) => ({
      ...p,
      transitionIn: target === 'in' ? full : p.transitionIn,
      transitionOut: target === 'out' ? full : p.transitionOut,
    }));
  };

  const handleVisualTransformDrag = useCallback(
    (clipId: string, updates: { x?: number; y?: number; scale?: number; rotation?: number }) => {
      setProject((prev) => ({
        ...prev,
        clips: prev.clips.map((c) => {
          if (c.id !== clipId) return c;
          const nextTransform = { ...c.transform, ...updates };
          const localT = Math.max(0, Math.min(c.duration, playheadTime - c.startTime));
          const nextKfs =
            c.keyframes.length > 0
              ? upsertKeyframeAtTime(c, localT, updates, 'ease-in-out')
              : c.keyframes;
          return { ...c, transform: nextTransform, keyframes: nextKfs };
        }),
      }));
    },
    [playheadTime]
  );

  const handleToggleKeyframeAtPlayhead = () => {
    if (!selectedClip) return;
    const localT = Math.max(0, Math.min(selectedClip.duration, playheadTime - selectedClip.startTime));
    handleUpdateClip(selectedClip.id, (p) => ({
      ...p,
      keyframes: upsertKeyframeAtTime(
        p,
        localT,
        {
          x: p.transform.x,
          y: p.transform.y,
          scale: p.transform.scale,
          rotation: p.transform.rotation,
          opacity: p.transform.opacity,
        },
        'ease-in-out'
      ),
    }));
  };

  const handleMoveKeyframe = (clipId: string, kfId: string, newLocalTime: number) => {
    setProject((prev) => ({
      ...prev,
      clips: prev.clips.map((c) =>
        c.id === clipId
          ? {
              ...c,
              keyframes: c.keyframes
                .map((kf) => (kf.id === kfId ? { ...kf, time: newLocalTime } : kf))
                .sort((a, b) => a.time - b.time),
            }
          : c
      ),
    }));
  };

  const handleAddMarker = (label: string) => {
    const newMarker: TimelineMarker = {
      id: `mk_${Date.now()}`,
      time: Number(playheadTime.toFixed(2)),
      label,
      color: '#F59E0B',
    };
    commitProject((prev) => ({
      ...prev,
      markers: [...(prev.markers || []), newMarker].sort((a, b) => a.time - b.time),
    }));
  };

  const handleDeleteMarker = (id: string) => {
    commitProject((prev) => ({
      ...prev,
      markers: (prev.markers || []).filter((m) => m.id !== id),
    }));
  };

  const handleApplyTemplate = (tpl: ProjectTemplateDef) => {
    const preset = FILTER_PRESETS.find((f) => f.id === tpl.filterId);
    commitProject((prev) => {
      const updatedClips = prev.clips.map((c) => {
        if (c.type === 'text' && c.textStyle) {
          return { ...c, textStyle: { ...c.textStyle, content: tpl.headline } };
        }
        if ((c.type === 'video' || c.type === 'image') && preset) {
          return {
            ...c,
            colorGrading: { ...c.colorGrading, ...preset.values, intensity: 100, presetId: preset.id },
          };
        }
        return c;
      });
      return {
        ...prev,
        name: tpl.name,
        width: tpl.width,
        height: tpl.height,
        aspectRatio: tpl.aspectRatio,
        clips: updatedClips,
      };
    });
  };

  const handleCaptureFrameBase64 = () => {
    const canvas = document.querySelector('[data-testid="preview-canvas"]') as HTMLCanvasElement | null;
    if (!canvas) return null;
    return canvas.toDataURL('image/jpeg', 0.75);
  };

  const startPanelResize = (axis: 'left' | 'right' | 'timeline', e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origL = leftWidth;
    const origR = rightWidth;
    const origT = timelineHeight;

    const onMove = (ev: MouseEvent) => {
      if (axis === 'left') {
        setLeftWidth(Math.max(290, Math.min(540, origL + (ev.clientX - startX))));
      } else if (axis === 'right') {
        setRightWidth(Math.max(280, Math.min(480, origR - (ev.clientX - startX))));
      } else {
        setTimelineHeight(Math.max(190, Math.min(460, origT - (ev.clientY - startY))));
      }
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      className={`h-screen w-screen bg-[#0B0D10] text-[#E6E9EF] flex flex-col overflow-hidden ${
        project.settings.theme === 'light' ? 'theme-light' : ''
      }`}
    >
      {/* Top Studio Bar */}
      <TopBar
        projectName={project.name}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        lastSavedText={lastSavedText}
        previewQuality={project.settings.previewQuality}
        onRenameProject={(name) => setProject((p) => ({ ...p, name }))}
        onSaveProject={handleSaveProject}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onChangePreviewQuality={(q) =>
          setProject((p) => ({ ...p, settings: { ...p.settings, previewQuality: q } }))
        }
        onOpenProjects={() => setModalOpen('projects')}
        onOpenSettings={() => setModalOpen('settings')}
        onOpenHelp={() => setModalOpen('help')}
        onOpenShortcuts={() => setModalOpen('shortcuts')}
        onOpenExport={() => setModalOpen('export')}
      />

      {recoveryCandidate && (
        <div className="px-4 py-1.5 bg-amber-500/15 border-b border-amber-500/40 flex items-center justify-between text-xs text-amber-200">
          <span>Auto-saved recovery snapshot found ({recoveryCandidate.name}). Restore previous session?</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setProject(recoveryCandidate);
                setRecoveryCandidate(null);
              }}
              className="px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 font-semibold"
            >
              Restore
            </button>
            <button
              type="button"
              onClick={() => setRecoveryCandidate(null)}
              className="px-2.5 py-0.5 rounded bg-[#1A202B] text-[#CBD2DC]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {toastError && (
        <div className="px-4 py-1.5 bg-rose-500/20 border-b border-rose-500/40 flex items-center justify-between text-xs text-rose-200">
          <span>{toastError}</span>
          <button type="button" onClick={() => setToastError(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Main 3-Pane Studio Workspace with Resizable Splitters */}
      <main className="flex-1 min-h-0 flex overflow-hidden">
        <LeftPanel
          widthPx={effectiveLeftWidth}
          activeTab={leftTab}
          mediaAssets={project.mediaAssets}
          mediaFolders={project.mediaFolders || ['All Media', 'Videos', 'Audio', 'Graphics']}
          selectedClip={selectedClip}
          clips={project.clips}
          transcript={project.transcript || []}
          captionMode={project.captionMode || 'hinglish'}
          captionLanguage={project.captionLanguage || 'hi-hinglish'}
          customFonts={customFonts}
          favoriteFonts={favoriteFonts}
          onTabChange={setLeftTab}
          onSeek={handleSeek}
          onImportFiles={handleImportFiles}
          onAddMediaToTimeline={(asset) => handleAddMediaToTimeline(asset)}
          onRenameMediaAsset={handleRenameMediaAsset}
          onDeleteMediaAsset={handleDeleteMediaAsset}
          onToggleFavoriteMedia={handleToggleFavoriteMedia}
          onAssignMediaFolder={handleAssignMediaFolder}
          onCreateMediaFolder={handleCreateMediaFolder}
          onAddElementClip={(el) => handleAddElementClip(el)}
          onAddTextClip={handleAddTextClip}
          onApplyFontToSelected={(fontFamily) => {
            if (!selectedClip || selectedClip.type !== 'text') return;
            handleUpdateClip(selectedClip.id, (p) => ({
              ...p,
              textStyle: p.textStyle ? { ...p.textStyle, fontFamily } : undefined,
            }));
          }}
          onAddCustomFont={(f) => setCustomFonts((prev) => [f, ...prev])}
          onToggleFavoriteFont={(family) =>
            setFavoriteFonts((prev) =>
              prev.includes(family) ? prev.filter((f) => f !== family) : [...prev, family]
            )
          }
          onAddCaptionClip={handleAddCaptionClip}
          onUpdateClip={handleUpdateClip}
          onSplitClipAtTime={(clipId, t) =>
            commitProject((prev) => ({ ...prev, clips: splitClipAtTime(prev.clips, clipId, t) }))
          }
          onMergeCaptionWithNext={handleMergeCaptionWithNext}
          onDeleteClipById={(clipId) =>
            commitProject((prev) => ({ ...prev, clips: prev.clips.filter((c) => c.id !== clipId) }))
          }
          onUpdateCaptionMode={(mode: CaptionMode) =>
            setProject((prev) => ({ ...prev, captionMode: mode }))
          }
          onUpdateCaptionLanguage={(langId: string) =>
            setProject((prev) => ({ ...prev, captionLanguage: langId }))
          }
          onSetTranscript={(segments: TranscriptSegment[]) =>
            commitProject((prev) => ({ ...prev, transcript: segments }))
          }
          onApplyEffect={(ef) => handleApplyEffect(ef)}
          onApplyTransition={(tr, target, cfg) => handleApplyTransition(tr, target, cfg)}
          onApplyFilterPreset={(presetId) => {
            const preset = FILTER_PRESETS.find((f) => f.id === presetId);
            const cid = selectedClipId ?? project.clips.find((c) => c.type === 'video' || c.type === 'image')?.id;
            if (!preset || !cid) return;
            handleUpdateClip(cid, (p) => ({
              ...p,
              colorGrading: { ...p.colorGrading, ...preset.values, intensity: 100, presetId: preset.id },
            }));
          }}
          onApplyTemplate={handleApplyTemplate}
          onExtractAudioFromSelected={async () => {
            if (!selectedClip || !selectedClip.mediaId) return;
            const srcAsset = project.mediaAssets.find((a) => a.id === selectedClip.mediaId);
            if (!srcAsset) return;
            const buf = await studioAudioEngine.decodeAssetBuffer(srcAsset);
            if (!buf) {
              setToastError('This media file does not contain a decodable audio stream.');
              return;
            }
            const { waveform, beatMarkers } = extractWaveformAndBeats(buf);
            const extracted: MediaAsset = {
              id: `media_ext_${Date.now()}`,
              name: `${srcAsset.name} (Audio)`,
              kind: 'audio',
              src: srcAsset.src,
              duration: buf.duration,
              width: 0,
              height: 0,
              waveform,
              beatMarkers,
              folder: 'Audio',
              importedAt: Date.now(),
            };
            commitProject((prev) => ({ ...prev, mediaAssets: [extracted, ...prev.mediaAssets] }));
            handleAddMediaToTimeline(extracted);
          }}
          onAddRecordedAudio={async (blob, name, durationSec) => {
            const url = URL.createObjectURL(blob);
            const newAsset: MediaAsset = {
              id: `media_rec_${Date.now()}`,
              name,
              kind: 'audio',
              src: url,
              duration: durationSec,
              width: 0,
              height: 0,
              mimeType: blob.type || 'audio/webm',
              folder: 'Audio',
              importedAt: Date.now(),
            };
            commitProject((prev) => ({ ...prev, mediaAssets: [newAsset, ...prev.mediaAssets] }));
            handleAddMediaToTimeline(newAsset);
          }}
          onAddGeneratedAudioUrl={(dataUrl, name) => {
            const newAsset: MediaAsset = {
              id: `media_tts_${Date.now()}`,
              name,
              kind: 'audio',
              src: dataUrl,
              duration: 5,
              width: 0,
              height: 0,
              mimeType: 'audio/wav',
              folder: 'Audio',
              importedAt: Date.now(),
            };
            commitProject((prev) => ({ ...prev, mediaAssets: [newAsset, ...prev.mediaAssets] }));
            handleAddMediaToTimeline(newAsset);
          }}
          onApplyAiFrameAnalysis={(analysis) => {
            const cid = selectedClipId ?? project.clips.find((c) => c.type === 'video' || c.type === 'image')?.id;
            if (!cid) return;
            handleUpdateClip(cid, (p) => ({
              ...p,
              transform: {
                ...p.transform,
                x: typeof analysis.panX === 'number' ? analysis.panX * 0.3 : p.transform.x,
                y: typeof analysis.panY === 'number' ? analysis.panY * 0.3 : p.transform.y,
                scale: typeof analysis.zoom === 'number' ? Math.max(1, Math.min(2, analysis.zoom)) : p.transform.scale,
              },
              colorGrading: {
                ...p.colorGrading,
                exposure: analysis.exposure ?? p.colorGrading.exposure,
                contrast: analysis.contrast ?? p.colorGrading.contrast,
                saturation: analysis.saturation ?? p.colorGrading.saturation,
                sharpen: analysis.sharpen ?? p.colorGrading.sharpen,
              },
            }));
          }}
          onCaptureCurrentFrameBase64={handleCaptureFrameBase64}
          onAutoSceneSplit={() => {
            const cid = selectedClipId ?? project.clips.find((c) => c.type === 'video' || c.type === 'image')?.id;
            if (!cid) return;
            const c = project.clips.find((x) => x.id === cid);
            if (!c || c.duration < 1.2) return;
            const mid = Number((c.startTime + c.duration / 2).toFixed(2));
            commitProject((prev) => ({ ...prev, clips: splitClipAtTime(prev.clips, cid, mid) }));
          }}
          onSmartChromaEnable={() => {
            if (!selectedClip) return;
            handleUpdateClip(selectedClip.id, (p) => ({
              ...p,
              chromaKey: { ...p.chromaKey, enabled: true, similarity: 42, smoothness: 18 },
            }));
          }}
          onSmartAudioCleanup={() => {
            const audioClip = selectedClip?.type === 'audio' ? selectedClip : project.clips.find((c) => c.type === 'audio');
            if (!audioClip) return;
            handleUpdateClip(audioClip.id, (p) => ({
              ...p,
              audio: { ...p.audio, noiseReduction: 65, voiceEnhance: 70, eqBass: -2, eqTreble: 3 },
            }));
          }}
        />

        {/* Left Panel Horizontal Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize left library panel"
          onMouseDown={(e) => startPanelResize('left', e)}
          className="w-1 bg-[#181C24] hover:bg-sky-500/60 cursor-col-resize shrink-0 transition-colors"
        />

        <PreviewPlayer
          projectWidth={project.width}
          projectHeight={project.height}
          fps={project.fps}
          aspectRatio={project.aspectRatio}
          previewQuality={project.settings.previewQuality}
          timelineTime={playheadTime}
          totalDuration={totalDuration}
          isPlaying={isPlaying}
          tracks={project.tracks}
          clips={project.clips}
          mediaAssets={project.mediaAssets}
          selectedClip={selectedClip}
          eyedropperActive={eyedropperActive}
          onTogglePlay={handleTogglePlay}
          onSeek={handleSeek}
          onChangeQuality={(q) =>
            setProject((p) => ({ ...p, settings: { ...p.settings, previewQuality: q } }))
          }
          onChangeAspectRatio={(ratio) => {
            const [w, h] = ASPECT_DIMENSIONS[ratio] || [1920, 1080];
            commitProject((p) => ({ ...p, aspectRatio: ratio, width: w, height: h }));
          }}
          onVisualTransformDrag={handleVisualTransformDrag}
          onToggleKeyframeAtPlayhead={handleToggleKeyframeAtPlayhead}
          onPickChromaColor={(hex) => {
            if (selectedClip) {
              handleUpdateClip(selectedClip.id, (p) => ({
                ...p,
                chromaKey: { ...p.chromaKey, enabled: true, color: hex },
              }));
            }
            setEyedropperActive(false);
          }}
        />

        {/* Right Inspector Horizontal Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize right inspector panel"
          onMouseDown={(e) => startPanelResize('right', e)}
          className="w-1 bg-[#181C24] hover:bg-sky-500/60 cursor-col-resize shrink-0 transition-colors"
        />

        <RightPanel
          widthPx={effectiveRightWidth}
          clip={selectedClip}
          playheadTime={playheadTime}
          eyedropperActive={eyedropperActive}
          onUpdateClip={handleUpdateClip}
          onSeek={handleSeek}
          onToggleEyedropper={() => setEyedropperActive((v) => !v)}
          onDetectBeatsForSelected={async () => {
            if (!selectedClip?.mediaId) return;
            const asset = project.mediaAssets.find((a) => a.id === selectedClip.mediaId);
            if (!asset) return;
            const buf = await studioAudioEngine.decodeAssetBuffer(asset);
            if (!buf) return;
            const { waveform, beatMarkers } = extractWaveformAndBeats(buf);
            commitProject((prev) => ({
              ...prev,
              mediaAssets: prev.mediaAssets.map((a) =>
                a.id === asset.id ? { ...a, waveform, beatMarkers } : a
              ),
            }));
          }}
          onOpenFontBrowser={() => setLeftTab('text')}
        />
      </main>

      {/* Bottom Timeline Vertical Resize Handle */}
      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize timeline panel height"
        onMouseDown={(e) => startPanelResize('timeline', e)}
        className="h-1 bg-[#181C24] hover:bg-sky-500/60 cursor-row-resize shrink-0 transition-colors"
      />

      {/* Bottom Multitrack Timeline */}
      <Timeline
        heightPx={timelineHeight}
        tracks={project.tracks}
        clips={project.clips}
        mediaAssets={project.mediaAssets}
        markers={project.markers || []}
        selectedClipId={selectedClipId}
        selectedClipIds={selectedClipIds}
        playheadTime={playheadTime}
        totalDuration={totalDuration}
        fps={project.fps}
        pixelsPerSecond={pixelsPerSecond}
        snapEnabled={project.settings.snapEnabled}
        magneticTimeline={project.settings.magneticTimeline}
        hasClipboard={Boolean(clipboardClip)}
        onSelectClip={handleSelectClip}
        onSeek={handleSeek}
        onZoomChange={setPixelsPerSecond}
        onToggleSnap={() =>
          setProject((p) => ({ ...p, settings: { ...p.settings, snapEnabled: !p.settings.snapEnabled } }))
        }
        onToggleMagnetic={() =>
          commitProject((p) => {
            const nextMag = !p.settings.magneticTimeline;
            let nextClips = p.clips;
            if (nextMag) {
              for (const tr of p.tracks) nextClips = magneticPackTrack(nextClips, tr.id);
            }
            return { ...p, clips: nextClips, settings: { ...p.settings, magneticTimeline: nextMag } };
          })
        }
        onSplitAtPlayhead={handleSplitAtPlayhead}
        onDeleteClip={handleDeleteClip}
        onDuplicateClip={handleDuplicateClip}
        onFreezeFrame={handleFreezeFrame}
        onCopyClip={handleCopyClip}
        onPasteClip={handlePasteClip}
        onMergeSelected={() => {
          commitProject((p) => ({ ...p, clips: mergeAdjacentClips(p.clips, selectedClipIds) }));
          setSelectedClipIds([]);
        }}
        onGroupSelected={() => {
          const gid = `grp_${Date.now()}`;
          commitProject((p) => ({
            ...p,
            clips: p.clips.map((c) => (selectedClipIds.includes(c.id) ? { ...c, groupId: gid } : c)),
          }));
        }}
        onAddMarker={handleAddMarker}
        onDeleteMarker={handleDeleteMarker}
        onMoveClip={(clipId, newStart, newTrackId) => {
          setProject((prev) => {
            const target = prev.clips.find((c) => c.id === clipId);
            if (!target || target.locked) return prev;
            const snapped = prev.settings.snapEnabled
              ? snapTimelineTime(newStart, prev.clips, clipId, playheadTime)
              : Math.max(0, Number(newStart.toFixed(3)));
            const delta = snapped - target.startTime;
            const groupId = target.groupId;

            return {
              ...prev,
              clips: prev.clips.map((c) => {
                if (c.id === clipId) {
                  return { ...c, startTime: snapped, trackId: newTrackId ?? c.trackId };
                }
                if (groupId && c.groupId === groupId) {
                  return { ...c, startTime: Math.max(0, Number((c.startTime + delta).toFixed(3))) };
                }
                return c;
              }),
            };
          });
        }}
        onTrimClip={(clipId, edge, deltaSec) => {
          setProject((prev) => ({
            ...prev,
            clips: prev.clips.map((c) => (c.id === clipId ? trimClipEdge(c, edge, deltaSec) : c)),
          }));
        }}
        onMoveKeyframe={handleMoveKeyframe}
        onToggleTrackFlag={(trackId, flag) => {
          commitProject((prev) => ({
            ...prev,
            tracks: prev.tracks.map((t) => (t.id === trackId ? { ...t, [flag]: !t[flag] } : t)),
          }));
        }}
        onResizeTrackHeight={(trackId, height) => {
          setProject((prev) => ({
            ...prev,
            tracks: prev.tracks.map((t) => (t.id === trackId ? { ...t, height } : t)),
          }));
        }}
        onMagneticPackTrack={(trackId) => {
          commitProject((prev) => ({ ...prev, clips: magneticPackTrack(prev.clips, trackId) }));
        }}
        onAddTrack={(type) => {
          commitProject((prev) => {
            const count = prev.tracks.filter((t) => t.type === type).length + 1;
            const newTrack: Track = {
              id: `track-${type}-${Date.now()}`,
              name: `${type.charAt(0).toUpperCase() + type.slice(1)} ${count}`,
              type,
              muted: false,
              hidden: false,
              locked: false,
              order: type === 'audio' ? prev.tracks.length : 0,
            };
            const reordered =
              type === 'audio'
                ? [...prev.tracks, newTrack]
                : [newTrack, ...prev.tracks.map((t) => ({ ...t, order: t.order + 1 }))];
            return { ...prev, tracks: reordered };
          });
        }}
        onDropAssetOnTrack={(payloadStr, trackId, startTime) => {
          try {
            const payload = JSON.parse(payloadStr) as { kind: string; mediaId?: string; elementId?: string };
            if (payload.kind === 'media' && payload.mediaId) {
              const asset = project.mediaAssets.find((a) => a.id === payload.mediaId);
              if (asset) handleAddMediaToTimeline(asset, trackId, startTime);
            } else if (payload.kind === 'element' && payload.elementId) {
              const el = ELEMENTS_CATALOG.find((item) => item.id === payload.elementId);
              if (el) handleAddElementClip(el, trackId, startTime);
            }
          } catch {
            // ignore malformed drag payload
          }
        }}
        onDropEffectOrTransitionOnClip={(payloadStr, clipId) => {
          try {
            const payload = JSON.parse(payloadStr) as {
              kind: string;
              effectId?: string;
              transitionId?: string;
              duration?: number;
              direction?: TransitionConfig['direction'];
              intensity?: number;
              reverse?: boolean;
            };
            if (payload.kind === 'effect' && payload.effectId) {
              const ef = EFFECTS_CATALOG.find((e) => e.id === payload.effectId);
              if (ef) handleApplyEffect(ef, clipId);
            } else if (payload.kind === 'transition' && payload.transitionId) {
              const tr = TRANSITIONS_CATALOG.find((t) => t.id === payload.transitionId);
              if (tr) handleApplyTransition(tr, 'in', payload, clipId);
            }
          } catch {
            // ignore
          }
        }}
      />

      {/* Modals */}
      {modalOpen === 'export' && (
        <ExportModal
          project={project}
          tracks={project.tracks}
          clips={project.clips}
          mediaAssets={project.mediaAssets}
          onClose={() => setModalOpen('none')}
        />
      )}

      {modalOpen === 'projects' && (
        <ProjectsModal
          currentProject={project}
          savedProjects={savedProjects}
          onClose={() => setModalOpen('none')}
          onNewProject={() => {
            const fresh: ProjectData = {
              ...createSeedDemoProject(),
              id: `proj_${Date.now()}`,
              name: 'Untitled Studio Project',
              clips: [],
              transcript: [],
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            setProject(fresh);
            setSelectedClipId(null);
            setPlayheadTime(0);
            setModalOpen('none');
          }}
          onOpenProject={(p) => {
            setProject(p);
            setSelectedClipId(p.clips[0]?.id ?? null);
            setPlayheadTime(0);
          }}
          onDuplicateProject={async () => {
            const dup: ProjectData = {
              ...structuredClone(project),
              id: `proj_${Date.now()}`,
              name: `${project.name} (Copy)`,
              updatedAt: Date.now(),
            };
            await saveProjectToDb(dup);
            setSavedProjects(await listSavedProjects());
            setProject(dup);
          }}
          onSaveAs={async (name) => {
            const copy: ProjectData = {
              ...structuredClone(project),
              id: `proj_${Date.now()}`,
              name,
              updatedAt: Date.now(),
            };
            await saveProjectToDb(copy);
            setSavedProjects(await listSavedProjects());
            setProject(copy);
          }}
          onDeleteProject={async (id) => {
            await deleteProjectFromDb(id);
            setSavedProjects(await listSavedProjects());
          }}
          onExportBackup={() => exportProjectJsonFile(project)}
          onImportBackup={async (file) => {
            try {
              const text = await file.text();
              const parsed = JSON.parse(text) as ProjectData;
              if (parsed && Array.isArray(parsed.clips) && Array.isArray(parsed.tracks)) {
                setProject(parsed);
                setSelectedClipId(parsed.clips[0]?.id ?? null);
                setModalOpen('none');
              } else {
                setToastError('Invalid project backup file.');
              }
            } catch {
              setToastError('Could not parse project JSON backup.');
            }
          }}
        />
      )}

      {modalOpen === 'settings' && (
        <SettingsModal
          width={project.width}
          height={project.height}
          fps={project.fps}
          settings={project.settings}
          onUpdate={(u) => setProject((p) => ({ ...p, ...u }))}
          onClearCache={async () => {
            await clearAutoRecovery();
            setLastSavedText('Auto-recovery cleared');
          }}
          onClose={() => setModalOpen('none')}
        />
      )}

      {modalOpen === 'shortcuts' && (
        <ShortcutsModal
          shortcuts={project.shortcuts}
          onUpdateShortcuts={(shortcuts) => setProject((p) => ({ ...p, shortcuts }))}
          onClose={() => setModalOpen('none')}
        />
      )}

      {modalOpen === 'help' && <HelpModal onClose={() => setModalOpen('none')} />}
    </div>
  );
}
