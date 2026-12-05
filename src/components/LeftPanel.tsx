import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  Captions,
  Check,
  Download,
  Edit3,
  FileText,
  Film,
  FolderPlus,
  Heart,
  Layers,
  LayoutGrid,
  Mic,
  Palette,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import { EFFECT_CATEGORIES, EFFECTS_CATALOG, VideoEffectDef } from '../catalogs/effects';
import { ELEMENT_CATEGORIES, ELEMENTS_CATALOG, ElementDef } from '../catalogs/elements';
import {
  FILTER_CATEGORIES,
  FILTER_PRESETS,
  PROJECT_TEMPLATES,
  ProjectTemplateDef,
  TEXT_CATEGORY_PRESETS,
  TextCategoryPreset,
} from '../catalogs/filtersAndAssets';
import {
  FONT_CATEGORIES,
  FONTS_CATALOG,
  FontCategory,
  FontDef,
  getFontLoadStatus,
  importCustomFontFile,
  loadGoogleFont,
  subscribeFontStatus,
} from '../catalogs/fonts';
import { LANGUAGE_CATALOG } from '../catalogs/languages';
import { TRANSITION_CATEGORIES, TRANSITIONS_CATALOG, TransitionDef } from '../catalogs/transitions';
import { studioAudioEngine } from '../engine/audioEngine';
import {
  exportCaptionsSrt,
  exportCaptionsTxt,
  exportCaptionsVtt,
  exportTranscriptTxt,
  normalizeHinglishSpelling,
  transliterateHindiToHinglish,
} from '../engine/captionEngine';
import {
  AUDIO_LIBRARY_CATALOG,
  AUDIO_LIBRARY_CATEGORIES,
  createAudioAssetFromLibrary,
} from '../engine/mediaManager';
import { renderCatalogThumbnail, renderElementThumbnail } from '../engine/videoRenderer';
import {
  CaptionMode,
  CaptionStyleConfig,
  Clip,
  EasingType,
  MediaAsset,
  TranscriptSegment,
  TransitionConfig,
} from '../types/editor';

export type LeftTabId =
  | 'media'
  | 'elements'
  | 'audio'
  | 'text'
  | 'captions'
  | 'transcript'
  | 'effects'
  | 'transitions'
  | 'filters';

interface LeftPanelProps {
  widthPx: number;
  activeTab: LeftTabId;
  mediaAssets: MediaAsset[];
  mediaFolders: string[];
  selectedClip: Clip | null;
  clips: Clip[];
  transcript: TranscriptSegment[];
  captionMode: CaptionMode;
  captionLanguage: string;
  customFonts: FontDef[];
  favoriteFonts: string[];
  onTabChange: (tab: LeftTabId) => void;
  onSeek: (time: number) => void;
  onImportFiles: (files: FileList | File[]) => void;
  onAddMediaToTimeline: (asset: MediaAsset) => void;
  onRenameMediaAsset: (assetId: string, newName: string) => void;
  onDeleteMediaAsset: (assetId: string) => void;
  onToggleFavoriteMedia: (assetId: string) => void;
  onAssignMediaFolder: (assetId: string, folder: string) => void;
  onCreateMediaFolder: (folderName: string) => void;
  onAddElementClip: (el: ElementDef) => void;
  onAddTextClip: (content?: string, fontFamily?: string, duration?: number, startTime?: number, preset?: Partial<TextCategoryPreset['style']>) => void;
  onApplyFontToSelected: (fontFamily: string) => void;
  onAddCustomFont: (font: FontDef) => void;
  onToggleFavoriteFont: (family: string) => void;
  onAddCaptionClip: (text: string, startSec?: number, durationSec?: number, stylePreset?: CaptionStyleConfig['presetId']) => void;
  onUpdateClip: (clipId: string, updater: (prev: Clip) => Clip) => void;
  onSplitClipAtTime: (clipId: string, time: number) => void;
  onMergeCaptionWithNext: (clipId: string) => void;
  onDeleteClipById: (clipId: string) => void;
  onUpdateCaptionMode: (mode: CaptionMode) => void;
  onUpdateCaptionLanguage: (langId: string) => void;
  onSetTranscript: (segments: TranscriptSegment[]) => void;
  onApplyEffect: (effect: VideoEffectDef) => void;
  onApplyTransition: (transition: TransitionDef, target: 'in' | 'out', cfg: Partial<TransitionConfig>) => void;
  onApplyFilterPreset: (presetId: string) => void;
  onApplyTemplate: (template: ProjectTemplateDef) => void;
  onExtractAudioFromSelected: () => void;
  onAddRecordedAudio: (blob: Blob, name: string, durationSec: number) => void;
  onAddGeneratedAudioUrl: (dataUrl: string, name: string) => void;
  onApplyAiFrameAnalysis: (analysis: {
    panX?: number;
    panY?: number;
    zoom?: number;
    exposure?: number;
    contrast?: number;
    saturation?: number;
    sharpen?: number;
  }) => void;
  onCaptureCurrentFrameBase64: () => string | null;
  onAutoSceneSplit: () => void;
  onSmartChromaEnable: () => void;
  onSmartAudioCleanup: () => void;
}

const MiniPreviewThumb: React.FC<{ kind: 'transition' | 'effect'; item: TransitionDef | VideoEffectDef }> = ({
  kind,
  item,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) renderCatalogThumbnail(ref.current, kind, item);
  }, [kind, item]);
  return <canvas ref={ref} width={112} height={58} className="w-full h-11 rounded-t object-cover block" />;
};

const MiniElementThumb: React.FC<{ el: ElementDef }> = ({ el }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) renderElementThumbnail(ref.current, el);
  }, [el]);
  return <canvas ref={ref} width={88} height={64} className="w-full h-12 rounded bg-[#0D1015] block" />;
};

// EXACT 9-module sidebar order specified in the prompt
const NAV_ITEMS: Array<{ id: LeftTabId; label: string; icon: React.ReactNode }> = [
  { id: 'media', label: 'Media', icon: <Film className="w-4 h-4" /> },
  { id: 'elements', label: 'Elements', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'audio', label: 'Audio', icon: <AudioLines className="w-4 h-4" /> },
  { id: 'text', label: 'Text', icon: <Type className="w-4 h-4" /> },
  { id: 'captions', label: 'Captions', icon: <Captions className="w-4 h-4" /> },
  { id: 'transcript', label: 'Transcript', icon: <FileText className="w-4 h-4" /> },
  { id: 'effects', label: 'Effects', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'transitions', label: 'Transitions', icon: <Layers className="w-4 h-4" /> },
  { id: 'filters', label: 'Filters', icon: <Palette className="w-4 h-4" /> },
];

export const LeftPanel: React.FC<LeftPanelProps> = ({
  widthPx,
  activeTab,
  mediaAssets,
  mediaFolders,
  selectedClip,
  clips,
  transcript,
  captionMode,
  captionLanguage,
  customFonts,
  favoriteFonts,
  onTabChange,
  onSeek,
  onImportFiles,
  onAddMediaToTimeline,
  onRenameMediaAsset,
  onDeleteMediaAsset,
  onToggleFavoriteMedia,
  onAssignMediaFolder,
  onCreateMediaFolder,
  onAddElementClip,
  onAddTextClip,
  onApplyFontToSelected,
  onAddCustomFont,
  onToggleFavoriteFont,
  onAddCaptionClip,
  onUpdateClip,
  onSplitClipAtTime,
  onMergeCaptionWithNext,
  onDeleteClipById,
  onUpdateCaptionMode,
  onUpdateCaptionLanguage,
  onSetTranscript,
  onApplyEffect,
  onApplyTransition,
  onApplyFilterPreset,
  onApplyTemplate,
  onExtractAudioFromSelected,
  onAddRecordedAudio,
  onAddGeneratedAudioUrl,
  onApplyAiFrameAnalysis,
  onCaptureCurrentFrameBase64,
  onAutoSceneSplit,
  onSmartChromaEnable,
  onSmartAudioCleanup,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);

  // Media state
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'video' | 'image' | 'audio' | 'favorites' | 'recent'>('all');
  const [mediaFolder, setMediaFolder] = useState('All Media');
  const [mediaSort, setMediaSort] = useState<'name' | 'type' | 'date' | 'duration'>('date');
  const [newFolderInput, setNewFolderInput] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [infoAssetId, setInfoAssetId] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);

  // Elements state (450)
  const [elCategory, setElCategory] = useState<string>('All');
  const [elSearch, setElSearch] = useState('');
  const [elLimit, setElLimit] = useState(48);

  // Audio Library state (21 categories)
  const [audioCat, setAudioCat] = useState<string>('All');
  const [audioSearch, setAudioSearch] = useState('');
  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);

  // Text & 300 Fonts state
  const [fontCategory, setFontCategory] = useState<FontCategory>('All');
  const [fontSearch, setFontSearch] = useState('');
  const [fontLimit, setFontLimit] = useState(40);
  const [, setFontTick] = useState(0);

  // Captions & Hinglish state
  const [manualCaption, setManualCaption] = useState('');
  const [captionSearch, setCaptionSearch] = useState('');
  const [capFind, setCapFind] = useState('');
  const [capReplace, setCapReplace] = useState('');
  const [captionStylePreset, setCaptionStylePreset] = useState<CaptionStyleConfig['presetId']>('bold-hinglish');
  const [customHinglishMap, setCustomHinglishMap] = useState('namaste=namaste, zaroori=zaroori');
  const [translateTargetLang, setTranslateTargetLang] = useState('English');

  // Transcript state
  const [txSearch, setTxSearch] = useState('');
  const [txFind, setTxFind] = useState('');
  const [txReplace, setTxReplace] = useState('');
  const [txHighlight, setTxHighlight] = useState('');

  // Effects state (200)
  const [fxCategory, setFxCategory] = useState<string>('All');
  const [fxSearch, setFxSearch] = useState('');
  const [fxLimit, setFxLimit] = useState(40);

  // Transitions state (200)
  const [trCategory, setTrCategory] = useState<string>('All');
  const [trSearch, setTrSearch] = useState('');
  const [trDuration, setTrDuration] = useState(0.8);
  const [trDirection, setTrDirection] = useState<'left' | 'right' | 'up' | 'down' | 'in' | 'out'>('left');
  const [trSpeed, setTrSpeed] = useState(1);
  const [trEasing, setTrEasing] = useState<EasingType>('ease-in-out');
  const [trIntensity, setTrIntensity] = useState(80);
  const [trReverse, setTrReverse] = useState(false);
  const [trLimit, setTrLimit] = useState(40);

  // Filters state (200)
  const [fltCategory, setFltCategory] = useState<string>('All');
  const [fltSearch, setFltSearch] = useState('');
  const [fltLimit, setFltLimit] = useState(40);

  // Voice-over recording & AI status
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStartRef = useRef<number>(0);
  const [aiStatus, setAiStatus] = useState<{ kind: 'idle' | 'loading' | 'success' | 'error'; message: string }>({
    kind: 'idle',
    message: '',
  });
  const [scriptPrompt, setScriptPrompt] = useState('');
  const [scriptTone, setScriptTone] = useState('Cinematic Documentary');
  const [generatedScript, setGeneratedScript] = useState<{
    title?: string;
    hook?: string;
    segments?: Array<{ startSec: number; endSec: number; voiceover: string }>;
  } | null>(null);
  const [ttsText, setTtsText] = useState('');
  const [ttsVoice, setTtsVoice] = useState('Kore');

  useEffect(() => {
    return subscribeFontStatus(() => setFontTick((n) => n + 1));
  }, []);

  const filteredMedia = useMemo(() => {
    const q = mediaSearch.trim().toLowerCase();
    const list = mediaAssets.filter((m) => {
      if (mediaFilter === 'favorites' && !m.favorite) return false;
      if (mediaFilter === 'video' && m.kind !== 'video') return false;
      if (mediaFilter === 'image' && m.kind !== 'image' && m.kind !== 'overlay') return false;
      if (mediaFilter === 'audio' && m.kind !== 'audio') return false;
      if (mediaFilter === 'recent' && m.isSample) return false;
      if (mediaFolder !== 'All Media' && m.folder !== mediaFolder) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (mediaSort === 'name') return a.name.localeCompare(b.name);
      if (mediaSort === 'type') return a.kind.localeCompare(b.kind);
      if (mediaSort === 'duration') return b.duration - a.duration;
      return (b.importedAt ?? 0) - (a.importedAt ?? 0);
    });
  }, [mediaAssets, mediaFilter, mediaFolder, mediaSearch, mediaSort]);

  const filteredElements = useMemo(() => {
    const q = elSearch.trim().toLowerCase();
    return ELEMENTS_CATALOG.filter((e) => {
      if (elCategory !== 'All' && e.category !== elCategory) return false;
      if (q && !e.name.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [elCategory, elSearch]);

  const filteredAudioLibrary = useMemo(() => {
    const q = audioSearch.trim().toLowerCase();
    return AUDIO_LIBRARY_CATALOG.filter((a) => {
      if (audioCat !== 'All' && a.category !== audioCat) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [audioCat, audioSearch]);

  const allFonts = useMemo(() => [...customFonts, ...FONTS_CATALOG], [customFonts]);

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    return allFonts.filter((f) => {
      if (fontCategory === 'Favorites' && !favoriteFonts.includes(f.family)) return false;
      if (fontCategory !== 'All' && fontCategory !== 'Favorites' && !f.categories.includes(fontCategory)) return false;
      if (q && !f.family.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allFonts, fontCategory, fontSearch, favoriteFonts]);

  const visibleFonts = useMemo(() => filteredFonts.slice(0, fontLimit), [filteredFonts, fontLimit]);

  useEffect(() => {
    if (activeTab !== 'text') return;
    visibleFonts.slice(0, 18).forEach((f) => {
      if (getFontLoadStatus(f.family) === 'idle') {
        void loadGoogleFont(f.family, f.isCustom);
      }
    });
  }, [activeTab, visibleFonts]);

  const filteredEffects = useMemo(() => {
    const q = fxSearch.trim().toLowerCase();
    return EFFECTS_CATALOG.filter((e) => {
      if (fxCategory !== 'All' && e.category !== fxCategory) return false;
      if (q && !e.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [fxCategory, fxSearch]);

  const filteredTransitions = useMemo(() => {
    const q = trSearch.trim().toLowerCase();
    return TRANSITIONS_CATALOG.filter((t) => {
      if (trCategory !== 'All' && t.category !== trCategory) return false;
      if (q && !t.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [trCategory, trSearch]);

  const filteredFilters = useMemo(() => {
    const q = fltSearch.trim().toLowerCase();
    return FILTER_PRESETS.filter((f) => {
      if (fltCategory !== 'All' && f.category !== fltCategory) return false;
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [fltCategory, fltSearch]);

  const captionClips = useMemo(
    () =>
      clips
        .filter((c) => c.type === 'caption')
        .sort((a, b) => a.startTime - b.startTime)
        .filter((c) => !captionSearch.trim() || (c.captionText || '').toLowerCase().includes(captionSearch.toLowerCase())),
    [clips, captionSearch]
  );

  const selectedLanguageInfo = useMemo(
    () => LANGUAGE_CATALOG.find((l) => l.id === captionLanguage) || LANGUAGE_CATALOG[0],
    [captionLanguage]
  );

  const handleFileOpenPicker = async () => {
    if ('showOpenFilePicker' in window) {
      try {
        const picker = (window as unknown as {
          showOpenFilePicker: (opts: unknown) => Promise<Array<{ getFile: () => Promise<File> }>>;
        }).showOpenFilePicker;
        const handles = await picker({
          multiple: true,
          types: [
            {
              description: 'Media Files',
              accept: {
                'video/*': ['.mp4', '.webm', '.mov', '.mkv'],
                'audio/*': ['.mp3', '.wav', '.aac', '.m4a', '.ogg'],
                'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'],
              },
            },
          ],
        });
        const files = await Promise.all(handles.map((h) => h.getFile()));
        onImportFiles(files);
        return;
      } catch {
        // Fallback to input
      }
    }
    fileInputRef.current?.click();
  };

  const toggleVoiceRecord = async () => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const dur = Math.max(0.5, (performance.now() - recordStartRef.current) / 1000);
        onAddRecordedAudio(blob, `VoiceOver_${new Date().toLocaleTimeString()}.webm`, dur);
      };
      recordStartRef.current = performance.now();
      recorderRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch (err) {
      setAiStatus({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Microphone access denied or unavailable.',
      });
    }
  };

  const parseCustomVocabulary = () => {
    const map: Record<string, string> = {};
    customHinglishMap.split(',').forEach((pair) => {
      const [k, v] = pair.split('=').map((s) => s.trim());
      if (k && v) map[k] = v;
    });
    return map;
  };

  const handleConvertCaptionsToHinglish = () => {
    const customMap = parseCustomVocabulary();
    if (manualCaption.trim()) {
      setManualCaption(normalizeHinglishSpelling(transliterateHindiToHinglish(manualCaption.trim()), customMap));
    }
    const caps = clips.filter((c) => c.type === 'caption');
    caps.forEach((c) => {
      const raw = c.captionText || '';
      const roman = normalizeHinglishSpelling(transliterateHindiToHinglish(raw), customMap);
      onUpdateClip(c.id, (p) => ({ ...p, captionText: roman }));
    });
    setAiStatus({ kind: 'success', message: `Converted ${caps.length} captions to Hinglish (Roman Hindi).` });
  };

  const handleAutoCaptionsOrTranscript = async (createCaptions: boolean) => {
    const audioAsset = mediaAssets.find((a) => a.kind === 'audio');
    if (!audioAsset) {
      setAiStatus({ kind: 'error', message: 'Import or record an audio track first.' });
      return;
    }
    setAiStatus({
      kind: 'loading',
      message: `Transcribing audio (${captionMode === 'hinglish' ? 'Hinglish — Hindi in English Letters' : selectedLanguageInfo.name})...`,
    });
    try {
      const blob = await fetch(audioAsset.src).then((r) => r.blob());
      const arrayBuf = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      const audioBase64 = btoa(binary);

      const resp = await fetch('/api/ai/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: audioAsset.mimeType || 'audio/wav',
          durationSec: audioAsset.duration,
          mode: captionMode,
          languageName: selectedLanguageInfo.name,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Transcription failed');
      const cues = (data.cues as Array<{ startSec: number; endSec: number; speaker?: string; text: string }>) || [];
      if (cues.length === 0) {
        setAiStatus({ kind: 'success', message: 'Audio analyzed: no spoken dialogue detected in this instrumental track.' });
        return;
      }

      const nextSegments: TranscriptSegment[] = cues.map((cue, idx) => ({
        id: `seg_${Date.now()}_${idx}`,
        startSec: cue.startSec,
        endSec: cue.endSec,
        speaker: cue.speaker || 'Speaker 1',
        text: cue.text,
        hinglishText: captionMode === 'hinglish' ? normalizeHinglishSpelling(transliterateHindiToHinglish(cue.text), parseCustomVocabulary()) : undefined,
      }));
      onSetTranscript(nextSegments);

      if (createCaptions) {
        nextSegments.forEach((seg) => {
          onAddCaptionClip(
            seg.hinglishText || seg.text,
            seg.startSec,
            Math.max(0.8, seg.endSec - seg.startSec),
            captionStylePreset
          );
        });
      }
      setAiStatus({ kind: 'success', message: `Extracted ${cues.length} timed segments.` });
    } catch (err) {
      setAiStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Transcription failed' });
    }
  };

  const handleTranslateTranscriptOrCaptions = async (target: 'captions' | 'transcript') => {
    if (target === 'captions') {
      const caps = clips.filter((c) => c.type === 'caption' && c.captionText);
      if (caps.length === 0) {
        setAiStatus({ kind: 'error', message: 'Add caption clips before translating.' });
        return;
      }
      setAiStatus({ kind: 'loading', message: `Translating captions to ${translateTargetLang}...` });
      try {
        const resp = await fetch('/api/ai/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetLanguage: translateTargetLang,
            cues: caps.map((c) => ({ id: c.id, startSec: c.startTime, endSec: c.startTime + c.duration, text: c.captionText || '' })),
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Translation failed');
        const map = new Map<string, string>((data.translations || []).map((t: { id: string; translatedText: string }) => [t.id, t.translatedText]));
        caps.forEach((c) => {
          if (map.has(c.id)) onUpdateClip(c.id, (p) => ({ ...p, captionText: map.get(c.id)! }));
        });
        setAiStatus({ kind: 'success', message: `Translated captions to ${translateTargetLang}.` });
      } catch (err) {
        setAiStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Translation failed' });
      }
    } else {
      if (transcript.length === 0) {
        setAiStatus({ kind: 'error', message: 'No transcript segments available to translate.' });
        return;
      }
      setAiStatus({ kind: 'loading', message: `Translating transcript to ${translateTargetLang}...` });
      try {
        const resp = await fetch('/api/ai/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetLanguage: translateTargetLang,
            cues: transcript.map((s) => ({ id: s.id, startSec: s.startSec, endSec: s.endSec, text: s.text })),
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Translation failed');
        const map = new Map<string, string>((data.translations || []).map((t: { id: string; translatedText: string }) => [t.id, t.translatedText]));
        onSetTranscript(transcript.map((s) => ({ ...s, translatedText: map.get(s.id) || s.translatedText })));
        setAiStatus({ kind: 'success', message: `Translated transcript to ${translateTargetLang}.` });
      } catch (err) {
        setAiStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Translation failed' });
      }
    }
  };

  const handleGenerateScript = async () => {
    if (!scriptPrompt.trim()) {
      setAiStatus({ kind: 'error', message: 'Enter a topic before generating a script.' });
      return;
    }
    setAiStatus({ kind: 'loading', message: 'Generating script with Gemini...' });
    try {
      const resp = await fetch('/api/ai/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: scriptPrompt, tone: scriptTone, durationSec: 30 }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Script failed');
      setGeneratedScript(data.script);
      setAiStatus({ kind: 'success', message: 'Script generated.' });
    } catch (err) {
      setAiStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Script failed' });
    }
  };

  const handleGenerateTts = async () => {
    if (!ttsText.trim()) {
      setAiStatus({ kind: 'error', message: 'Enter narration text first.' });
      return;
    }
    setAiStatus({ kind: 'loading', message: 'Synthesizing voiceover...' });
    try {
      const resp = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: ttsText, voiceName: ttsVoice }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'TTS failed');
      onAddGeneratedAudioUrl(data.audioDataUrl, `AI_Voice_${ttsVoice}.wav`);
      setAiStatus({ kind: 'success', message: 'AI voiceover synthesized and added to Audio track.' });
    } catch (err) {
      setAiStatus({ kind: 'error', message: err instanceof Error ? err.message : 'TTS failed' });
    }
  };

  const handleSmartReframeOrEnhance = async (task: 'smart-reframe' | 'enhance') => {
    const frameBase64 = onCaptureCurrentFrameBase64();
    if (!frameBase64) {
      setAiStatus({ kind: 'error', message: 'No preview frame available to analyze.' });
      return;
    }
    setAiStatus({ kind: 'loading', message: 'Analyzing current video frame...' });
    try {
      const resp = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frameBase64, task, targetAspectRatio: '9:16' }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Visual analysis failed');
      onApplyAiFrameAnalysis(data.analysis || {});
      setAiStatus({ kind: 'success', message: `Applied ${task} parameters to selected clip.` });
    } catch (err) {
      setAiStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Analysis failed' });
    }
  };

  const downloadTextFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || '';

  return (
    <aside
      aria-label="Asset and Tool Library"
      style={{ width: `${widthPx}px` }}
      className="shrink-0 bg-[#101318] flex overflow-hidden"
    >
      {/* Vertical Rail Navigation — Exact 9 modules */}
      <nav aria-label="Library Categories" className="w-[68px] bg-[#0D1015] border-r border-[#1E242E] flex flex-col py-1.5 overflow-y-auto shrink-0">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`py-2 px-1 flex flex-col items-center gap-1 text-[10px] font-medium transition-colors border-r-2 ${
                active
                  ? 'text-sky-400 bg-[#151A22] border-sky-400'
                  : 'text-[#848E9E] hover:text-[#E6E9EF] border-transparent'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Panel Content */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <div className="h-9 px-3 border-b border-[#1E242E] flex items-center justify-between shrink-0">
          <h2 className="text-xs font-display font-semibold text-[#E6E9EF] tracking-wide">{activeNavLabel}</h2>
          <span className="text-[11px] font-mono-num text-[#7D8796]">
            {activeTab === 'elements' && `${filteredElements.length} elements`}
            {activeTab === 'effects' && `${filteredEffects.length} effects`}
            {activeTab === 'transitions' && `${filteredTransitions.length} transitions`}
            {activeTab === 'filters' && `${filteredFilters.length} filters`}
            {activeTab === 'text' && `${filteredFonts.length} fonts`}
            {activeTab === 'media' && `${filteredMedia.length} assets`}
            {activeTab === 'audio' && `${filteredAudioLibrary.length} sounds`}
            {activeTab === 'captions' && `${captionClips.length} cues`}
            {activeTab === 'transcript' && `${transcript.length} lines`}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".mp4,.webm,.mov,.mkv,.mp3,.wav,.aac,.m4a,.ogg,.png,.jpg,.jpeg,.webp,.gif,.svg,video/*,audio/*,image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onImportFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={fontInputRef}
            type="file"
            accept=".ttf,.otf,.woff,.woff2"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                const def = await importCustomFontFile(f);
                onAddCustomFont(def);
              }
              e.target.value = '';
            }}
          />

          {/* 1. MEDIA MODULE */}
          {activeTab === 'media' && (
            <>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.length) onImportFiles(e.dataTransfer.files);
                }}
                className="space-y-2"
              >
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handleFileOpenPicker}
                    className="flex-1 py-2 px-2.5 rounded border border-dashed border-[#344052] hover:border-sky-400 bg-[#141921] text-xs font-medium text-sky-300 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import Media</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTemplates((s) => !s)}
                    className={`px-2.5 py-2 rounded border text-xs font-medium ${
                      showTemplates ? 'bg-sky-500 text-slate-950 border-sky-400' : 'bg-[#141921] border-[#28303D] text-[#CBD2DC]'
                    }`}
                  >
                    Templates
                  </button>
                </div>

                {showTemplates && (
                  <div className="p-2 rounded border border-[#222834] bg-[#13171F] space-y-2">
                    <div className="text-[11px] font-semibold text-sky-300">Quick Project Templates</div>
                    {PROJECT_TEMPLATES.map((tpl) => (
                      <div key={tpl.id} className="p-2 rounded bg-[#0D1015] border border-[#1E242E] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium text-white truncate">{tpl.name}</div>
                          <div className="text-[10px] text-[#7D8796]">{tpl.aspectRatio} · {tpl.width}×{tpl.height}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onApplyTemplate(tpl)}
                          className="px-2 py-1 rounded bg-sky-500/20 text-sky-300 text-[10px] font-semibold shrink-0"
                        >
                          Use
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-2 top-2" />
                    <input
                      type="text"
                      aria-label="Search media assets"
                      placeholder="Search media..."
                      value={mediaSearch}
                      onChange={(e) => setMediaSearch(e.target.value)}
                      className="w-full pl-7 pr-2 py-1 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
                    />
                  </div>
                  <select
                    aria-label="Sort media"
                    value={mediaSort}
                    onChange={(e) => setMediaSort(e.target.value as typeof mediaSort)}
                    className="px-1.5 py-1 rounded bg-[#151A22] border border-[#262E3B] text-[11px] text-[#CBD2DC]"
                  >
                    <option value="date">Date</option>
                    <option value="name">Name</option>
                    <option value="type">Type</option>
                    <option value="duration">Duration</option>
                  </select>
                </div>

                {/* Folders & Section Filters */}
                <div className="flex flex-wrap gap-1">
                  {(['all', 'recent', 'favorites', 'video', 'image', 'audio'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setMediaFilter(f)}
                      className={`px-2 py-0.5 rounded text-[10px] capitalize ${
                        mediaFilter === f ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-[#161B23] text-[#9AA4B2]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <div className="flex gap-1.5 items-center">
                  <select
                    aria-label="Filter media folder"
                    value={mediaFolder}
                    onChange={(e) => setMediaFolder(e.target.value)}
                    className="flex-1 px-2 py-1 rounded bg-[#151A22] border border-[#262E3B] text-[11px] text-[#E6E9EF]"
                  >
                    {mediaFolders.map((folder) => (
                      <option key={folder} value={folder}>
                        Folder: {folder}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="New folder"
                    value={newFolderInput}
                    onChange={(e) => setNewFolderInput(e.target.value)}
                    className="w-20 px-1.5 py-1 rounded bg-[#151A22] border border-[#262E3B] text-[11px] text-[#E6E9EF]"
                  />
                  <button
                    type="button"
                    aria-label="Create folder"
                    onClick={() => {
                      if (!newFolderInput.trim()) return;
                      onCreateMediaFolder(newFolderInput.trim());
                      setNewFolderInput('');
                    }}
                    className="p-1 rounded bg-[#171B22] border border-[#28303D] text-sky-400"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {filteredMedia.map((asset) => (
                  <div
                    key={asset.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/x-power-editor',
                        JSON.stringify({ kind: 'media', mediaId: asset.id })
                      );
                    }}
                    className="rounded border border-[#222834] bg-[#141921] overflow-hidden group flex flex-col"
                  >
                    <div className="h-20 bg-black relative overflow-hidden">
                      {asset.thumbnailSrc ? (
                        <img
                          src={asset.thumbnailSrc}
                          alt={asset.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#5B6575]">
                          {asset.kind === 'audio' ? <AudioLines className="w-6 h-6 text-emerald-400" /> : <Film className="w-6 h-6" />}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteMedia(asset.id)}
                        aria-label={`Favorite ${asset.name}`}
                        className={`absolute top-1 left-1 p-1 rounded bg-black/60 ${
                          asset.favorite ? 'text-rose-400' : 'text-slate-300 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <Heart className={`w-3 h-3 ${asset.favorite ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddMediaToTimeline(asset)}
                        aria-label={`Add ${asset.name} to timeline`}
                        className="absolute bottom-1 right-1 w-6 h-6 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                    </div>
                    <div className="p-1.5 space-y-1">
                      {renamingId === asset.id ? (
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                onRenameMediaAsset(asset.id, renameValue.trim() || asset.name);
                                setRenamingId(null);
                              }
                            }}
                            className="flex-1 min-w-0 px-1 py-0.5 bg-[#0B0D10] border border-sky-500 text-[10px] text-white rounded"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onRenameMediaAsset(asset.id, renameValue.trim() || asset.name);
                              setRenamingId(null);
                            }}
                            className="text-[10px] text-sky-400"
                          >
                            OK
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-1">
                          <div className="text-[11px] font-medium text-[#E6E9EF] truncate" title={asset.name}>
                            {asset.name}
                          </div>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[10px] font-mono-num text-[#7D8796]">
                        <span>{asset.kind} · {asset.duration.toFixed(1)}s</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="File Info"
                            onClick={() => setInfoAssetId((cur) => (cur === asset.id ? null : asset.id))}
                            className="hover:text-sky-300"
                          >
                            Info
                          </button>
                          <button
                            type="button"
                            title="Rename"
                            onClick={() => {
                              setRenamingId(asset.id);
                              setRenameValue(asset.name);
                            }}
                            className="hover:text-white"
                          >
                            <Edit3 className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete from project"
                            onClick={() => onDeleteMediaAsset(asset.id)}
                            className="hover:text-rose-400"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                      {infoAssetId === asset.id && (
                        <div className="pt-1 border-t border-[#222834] text-[10px] text-[#9AA4B2] space-y-0.5">
                          <div>Res: {asset.width ? `${asset.width}×${asset.height}` : 'Audio'} {asset.fps ? `· ${asset.fps}fps` : ''}</div>
                          <div>Size: {asset.fileSize ? `${(asset.fileSize / 1024).toFixed(0)} KB` : 'Unknown'}</div>
                          {asset.audioSampleRate && <div>Audio: {asset.audioChannels || 1}ch · {asset.audioSampleRate}Hz</div>}
                          <select
                            aria-label={`Folder for ${asset.name}`}
                            value={asset.folder || 'Imported'}
                            onChange={(e) => onAssignMediaFolder(asset.id, e.target.value)}
                            className="w-full mt-1 px-1 py-0.5 rounded bg-[#0B0D10] border border-[#28303D] text-[10px] text-[#CBD2DC]"
                          >
                            {mediaFolders.filter((f) => f !== 'All Media').map((f) => (
                              <option key={f} value={f}>{f}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 2. ELEMENTS MODULE (450 Elements across 15 categories) */}
          {activeTab === 'elements' && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  aria-label="Search 450 elements"
                  placeholder="Search 450 shapes, stickers, HUD..."
                  value={elSearch}
                  onChange={(e) => {
                    setElSearch(e.target.value);
                    setElLimit(48);
                  }}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF] focus:outline-none focus:border-sky-500"
                />
              </div>
              <select
                aria-label="Filter element category"
                value={elCategory}
                onChange={(e) => {
                  setElCategory(e.target.value);
                  setElLimit(48);
                }}
                className="w-full px-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
              >
                {ELEMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-1.5" data-testid="elements-grid">
                {filteredElements.slice(0, elLimit).map((el) => (
                  <button
                    key={el.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/x-power-editor',
                        JSON.stringify({ kind: 'element', elementId: el.id })
                      );
                    }}
                    onClick={() => onAddElementClip(el)}
                    className="p-1.5 rounded border border-[#222834] bg-[#141921] hover:border-sky-400 flex flex-col items-center gap-1 text-center transition-colors"
                  >
                    <MiniElementThumb el={el} />
                    <span className="text-[10px] text-[#CBD2DC] truncate w-full">{el.name}</span>
                  </button>
                ))}
              </div>
              {filteredElements.length > elLimit && (
                <button
                  type="button"
                  onClick={() => setElLimit((n) => n + 48)}
                  className="w-full py-1.5 rounded bg-[#171B22] border border-[#28303D] text-xs text-sky-400 hover:bg-[#1E242E]"
                >
                  Load More Elements ({filteredElements.length - elLimit} remaining)
                </button>
              )}
            </>
          )}

          {/* 3. AUDIO MODULE (21 Categories + Recorder + Extract + TTS) */}
          {activeTab === 'audio' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={toggleVoiceRecord}
                  className={`py-2 px-2 rounded border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                    isRecording
                      ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                      : 'bg-[#151A22] border-[#28303D] text-[#E6E9EF] hover:border-sky-400'
                  }`}
                >
                  {isRecording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-3.5 h-3.5 text-rose-400" />}
                  <span>{isRecording ? 'Stop Rec' : 'Voice-Over'}</span>
                </button>
                <button
                  type="button"
                  onClick={onExtractAudioFromSelected}
                  disabled={!selectedClip || selectedClip.type !== 'video'}
                  className="py-2 px-2 rounded border border-[#28303D] bg-[#151A22] hover:border-sky-400 disabled:opacity-40 text-xs font-medium text-[#E6E9EF]"
                >
                  Extract Audio
                </button>
              </div>

              <div className="space-y-2 border-t border-[#1E242E] pt-2">
                <div className="text-[11px] font-semibold text-[#9AA4B2]">Audio Library (21 Categories)</div>
                <input
                  type="text"
                  placeholder="Search music & sound effects..."
                  value={audioSearch}
                  onChange={(e) => setAudioSearch(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
                />
                <select
                  aria-label="Filter audio category"
                  value={audioCat}
                  onChange={(e) => setAudioCat(e.target.value)}
                  className="w-full px-2 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
                >
                  {AUDIO_LIBRARY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                {filteredAudioLibrary.map((item) => (
                  <div key={item.id} className="p-2 rounded border border-[#222834] bg-[#141921] flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-[#E6E9EF] truncate">{item.name}</div>
                      <div className="text-[10px] text-[#7D8796] truncate">{item.category} · {item.durationSec}s</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Preview ${item.name}`}
                        onClick={() => {
                          if (playingPreviewId === item.id) {
                            studioAudioEngine.stopPreview();
                            setPlayingPreviewId(null);
                          } else {
                            const asset = createAudioAssetFromLibrary(item);
                            setPlayingPreviewId(item.id);
                            void studioAudioEngine.previewAsset(asset);
                          }
                        }}
                        className="p-1.5 rounded bg-[#1A202B] text-sky-300 hover:bg-[#222B3A]"
                      >
                        {playingPreviewId === item.id ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const asset = createAudioAssetFromLibrary(item);
                          onAddMediaToTimeline(asset);
                        }}
                        className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-medium"
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Project Audio Assets */}
              <div className="border-t border-[#1E242E] pt-2 space-y-1.5">
                <div className="text-[11px] font-semibold text-[#9AA4B2]">Project Audio Files</div>
                {mediaAssets.filter((m) => m.kind === 'audio').map((asset) => (
                  <div key={asset.id} className="p-2 rounded border border-[#222834] bg-[#141921] flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-[#E6E9EF] truncate">{asset.name}</div>
                      <div className="text-[10px] font-mono-num text-[#7D8796]">
                        {asset.duration.toFixed(1)}s · {asset.beatMarkers?.length || 0} beats
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddMediaToTimeline(asset)}
                      className="px-2 py-1 rounded bg-sky-500/20 text-sky-300 text-xs font-medium"
                    >
                      + Add
                    </button>
                  </div>
                ))}
              </div>

              {/* AI TTS Voiceover */}
              <div className="border-t border-[#1E242E] pt-2 space-y-2">
                <div className="text-xs font-semibold text-[#E6E9EF]">AI Voiceover (TTS)</div>
                <textarea
                  rows={2}
                  value={ttsText}
                  onChange={(e) => setTtsText(e.target.value)}
                  placeholder="Enter narration script..."
                  className="w-full px-2 py-1.5 rounded bg-[#0E1116] border border-[#28303D] text-xs text-[#E6E9EF]"
                />
                <div className="flex gap-1.5">
                  <select
                    aria-label="TTS Voice"
                    value={ttsVoice}
                    onChange={(e) => setTtsVoice(e.target.value)}
                    className="flex-1 px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-xs text-[#E6E9EF]"
                  >
                    {['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'].map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleGenerateTts}
                    className="px-3 py-1 rounded bg-emerald-500 text-slate-950 font-semibold text-xs"
                  >
                    Generate Voice
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 4. TEXT & 300 FONTS MODULE */}
          {activeTab === 'text' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onAddTextClip('HEADLINE TITLE', selectedClip?.textStyle?.fontFamily || 'Plus Jakarta Sans', 4)}
                  className="py-2 px-2.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Add Text</span>
                </button>
                <button
                  type="button"
                  onClick={() => fontInputRef.current?.click()}
                  className="py-2 px-2.5 rounded bg-[#161B23] hover:bg-[#1E242E] border border-[#28303D] text-xs font-medium text-[#D2D7E0]"
                >
                  + Import Font
                </button>
              </div>

              {/* 19 Text Category Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#9AA4B2]">Text Style Presets (19 Categories)</div>
                <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {TEXT_CATEGORY_PRESETS.map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      onClick={() =>
                        onAddTextClip(tp.sampleText, tp.style.fontFamily || 'Plus Jakarta Sans', 4, undefined, {
                          ...tp.style,
                          presetCategory: tp.category,
                        })
                      }
                      className="p-1.5 rounded border border-[#222834] bg-[#141921] hover:border-sky-400 text-left"
                    >
                      <div className="text-[10px] text-sky-400 truncate">{tp.category}</div>
                      <div className="text-[11px] font-semibold text-white truncate">{tp.sampleText}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  aria-label="Search 300 font families"
                  placeholder="Search 300+ font families..."
                  value={fontSearch}
                  onChange={(e) => setFontSearch(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
                />
              </div>

              <select
                aria-label="Filter font category"
                value={fontCategory}
                onChange={(e) => {
                  setFontCategory(e.target.value as FontCategory);
                  setFontLimit(40);
                }}
                className="w-full px-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
              >
                {FONT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <div className="space-y-1.5" data-testid="font-browser-list">
                {visibleFonts.map((font) => {
                  const status = getFontLoadStatus(font.family);
                  const isFav = favoriteFonts.includes(font.family);
                  const isActive = selectedClip?.textStyle?.fontFamily === font.family;
                  return (
                    <div
                      key={font.id}
                      onMouseEnter={() => {
                        if (status === 'idle') void loadGoogleFont(font.family, font.isCustom);
                      }}
                      className={`p-2 rounded border transition-colors ${
                        isActive ? 'border-sky-400 bg-sky-500/10' : 'border-[#222834] bg-[#141921] hover:border-[#344052]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await loadGoogleFont(font.family, font.isCustom);
                            if (selectedClip?.type === 'text') onApplyFontToSelected(font.family);
                            else onAddTextClip(font.family.toUpperCase(), font.family, 4);
                          }}
                          className="text-left min-w-0 flex-1"
                        >
                          <span className="text-xs font-medium text-[#E6E9EF] truncate block">{font.family}</span>
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] text-[#7D8796]">
                            {status === 'loaded' ? 'Ready' : status === 'loading' ? 'Loading' : status === 'unavailable' ? 'Unavailable' : 'Load'}
                          </span>
                          <button
                            type="button"
                            aria-label={`Favorite ${font.family}`}
                            onClick={() => onToggleFavoriteFont(font.family)}
                            className={`p-0.5 ${isFav ? 'text-rose-400' : 'text-[#596475] hover:text-rose-300'}`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await loadGoogleFont(font.family, font.isCustom);
                          if (selectedClip?.type === 'text') onApplyFontToSelected(font.family);
                          else onAddTextClip('Sample Text', font.family, 4);
                        }}
                        style={{ fontFamily: `"${font.family}", sans-serif` }}
                        className="w-full text-left text-sm text-[#CBD2DC] truncate"
                      >
                        {font.previewSample}
                      </button>
                    </div>
                  );
                })}
              </div>

              {filteredFonts.length > fontLimit && (
                <button
                  type="button"
                  onClick={() => setFontLimit((n) => n + 50)}
                  className="w-full py-1.5 rounded bg-[#171B22] border border-[#28303D] text-xs text-sky-400 hover:bg-[#1E242E]"
                >
                  Load More Fonts ({filteredFonts.length - fontLimit} remaining)
                </button>
              )}
            </>
          )}

          {/* 5. CAPTIONS & HINGLISH MODULE */}
          {activeTab === 'captions' && (
            <div className="space-y-3">
              {aiStatus.kind !== 'idle' && (
                <div
                  className={`p-2 rounded border text-xs ${
                    aiStatus.kind === 'error'
                      ? 'border-rose-500/50 bg-rose-500/10 text-rose-200'
                      : aiStatus.kind === 'success'
                        ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
                        : 'border-sky-500/50 bg-sky-500/10 text-sky-200'
                  }`}
                >
                  {aiStatus.message}
                </div>
              )}

              {/* Caption Mode & Language Selection */}
              <div className="p-2.5 rounded border border-[#222834] bg-[#141921] space-y-2">
                <label className="text-[11px] font-semibold text-sky-300 block" htmlFor="caption-mode-select">
                  Caption Output Mode
                </label>
                <select
                  id="caption-mode-select"
                  value={captionMode}
                  onChange={(e) => onUpdateCaptionMode(e.target.value as CaptionMode)}
                  className="w-full px-2 py-1.5 rounded bg-[#0E1116] border border-[#28303D] text-xs text-[#E6E9EF]"
                >
                  <option value="hinglish">Hinglish — Hindi in English Letters</option>
                  <option value="hindi">Hindi (Devanagari Script)</option>
                  <option value="english">English</option>
                  <option value="mixed">Hindi–English Mixed</option>
                </select>

                <label className="text-[11px] text-[#9AA4B2] block" htmlFor="caption-lang-select">
                  Language (33 Indian + 32 International)
                </label>
                <select
                  id="caption-lang-select"
                  value={captionLanguage}
                  onChange={(e) => onUpdateCaptionLanguage(e.target.value)}
                  className="w-full px-2 py-1.5 rounded bg-[#0E1116] border border-[#28303D] text-xs text-[#E6E9EF]"
                >
                  <optgroup label="Indian & Hinglish Modes">
                    {LANGUAGE_CATALOG.filter((l) => l.group === 'Indian').map((l) => (
                      <option key={l.id} value={l.id}>{l.name} ({l.nativeName})</option>
                    ))}
                  </optgroup>
                  <optgroup label="International Languages">
                    {LANGUAGE_CATALOG.filter((l) => l.group === 'International').map((l) => (
                      <option key={l.id} value={l.id}>{l.name} ({l.nativeName})</option>
                    ))}
                  </optgroup>
                </select>

                <div className="text-[10px] text-[#8B95A5] leading-relaxed">
                  Capabilities: {selectedLanguageInfo.autoTranscribe ? 'Auto-Transcribe ✓' : 'Manual Captions Only'} ·{' '}
                  {selectedLanguageInfo.transliteration ? 'Roman Hinglish Transliteration ✓' : 'Translation ✓'}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAutoCaptionsOrTranscript(true)}
                    className="py-1.5 px-2 rounded bg-sky-500 text-slate-950 font-semibold text-[11px] flex items-center justify-center gap-1"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Auto Captions</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConvertCaptionsToHinglish}
                    className="py-1.5 px-2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-200 font-semibold text-[11px]"
                  >
                    Hindi → Hinglish
                  </button>
                </div>
              </div>

              {/* Add Manual Caption + Style Preset */}
              <div className="space-y-1.5">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    aria-label="Manual caption text"
                    value={manualCaption}
                    onChange={(e) => setManualCaption(e.target.value)}
                    placeholder="Type Hinglish or Hindi caption..."
                    className="flex-1 px-2.5 py-1.5 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!manualCaption.trim()) return;
                      const out =
                        captionMode === 'hinglish'
                          ? normalizeHinglishSpelling(transliterateHindiToHinglish(manualCaption.trim()), parseCustomVocabulary())
                          : manualCaption.trim();
                      onAddCaptionClip(out, undefined, 3, captionStylePreset);
                      setManualCaption('');
                    }}
                    className="px-3 py-1.5 rounded bg-sky-500 text-slate-950 font-semibold text-xs"
                  >
                    Add
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Caption style preset"
                    value={captionStylePreset}
                    onChange={(e) => setCaptionStylePreset(e.target.value as CaptionStyleConfig['presetId'])}
                    className="flex-1 px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-[11px] text-[#E6E9EF]"
                  >
                    <option value="bold-hinglish">Style: Bold Hinglish</option>
                    <option value="karaoke">Style: Karaoke Highlight</option>
                    <option value="classic">Style: Classic</option>
                    <option value="minimal">Style: Minimal</option>
                    <option value="cinema-box">Style: Cinema Box</option>
                  </select>
                </div>
              </div>

              {/* Hinglish Custom Vocabulary & Search/Replace */}
              <details className="p-2 rounded border border-[#222834] bg-[#141921] text-[11px]">
                <summary className="cursor-pointer font-medium text-[#CBD2DC]">Hinglish Vocabulary & Find/Replace</summary>
                <div className="mt-2 space-y-2">
                  <input
                    type="text"
                    aria-label="Custom Hinglish vocabulary"
                    value={customHinglishMap}
                    onChange={(e) => setCustomHinglishMap(e.target.value)}
                    placeholder="word=customSpelling, ..."
                    className="w-full px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-[11px] text-[#E6E9EF]"
                  />
                  <div className="flex gap-1">
                    <input
                      type="text"
                      placeholder="Find..."
                      value={capFind}
                      onChange={(e) => setCapFind(e.target.value)}
                      className="flex-1 px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-[11px]"
                    />
                    <input
                      type="text"
                      placeholder="Replace..."
                      value={capReplace}
                      onChange={(e) => setCapReplace(e.target.value)}
                      className="flex-1 px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!capFind) return;
                        clips.filter((c) => c.type === 'caption').forEach((c) => {
                          const next = (c.captionText || '').split(capFind).join(capReplace);
                          if (next !== c.captionText) onUpdateClip(c.id, (p) => ({ ...p, captionText: next }));
                        });
                      }}
                      className="px-2 py-1 rounded bg-sky-500 text-slate-950 font-semibold"
                    >
                      All
                    </button>
                  </div>
                </div>
              </details>

              {/* Active Caption Cues List */}
              <input
                type="text"
                placeholder="Filter captions..."
                value={captionSearch}
                onChange={(e) => setCaptionSearch(e.target.value)}
                className="w-full px-2 py-1 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
              />
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {captionClips.map((c) => (
                  <div key={c.id} className="p-2 rounded border border-[#222834] bg-[#141921] space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between text-[10px] font-mono-num text-sky-400">
                      <button type="button" onClick={() => onSeek(c.startTime)} className="hover:underline">
                        {c.startTime.toFixed(2)}s → {(c.startTime + c.duration).toFixed(2)}s
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => onSplitClipAtTime(c.id, c.startTime + c.duration / 2)} className="text-[#CBD2DC] hover:text-white">Split</button>
                        <button type="button" onClick={() => onMergeCaptionWithNext(c.id)} className="text-[#CBD2DC] hover:text-white">Merge</button>
                        <button type="button" onClick={() => onDeleteClipById(c.id)} className="text-rose-400">Del</button>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={c.captionText || ''}
                      onChange={(e) => onUpdateClip(c.id, (p) => ({ ...p, captionText: e.target.value }))}
                      className="w-full px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-xs text-white"
                    />
                  </div>
                ))}
              </div>

              {/* Separate Translation & Export SRT/VTT/TXT */}
              <div className="border-t border-[#1E242E] pt-2 space-y-2">
                <div className="flex gap-1.5">
                  <select
                    aria-label="Translate captions language"
                    value={translateTargetLang}
                    onChange={(e) => setTranslateTargetLang(e.target.value)}
                    className="flex-1 px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                  >
                    {['English', 'Hindi', 'Spanish', 'French', 'German', 'Arabic', 'Japanese', 'Tamil', 'Telugu', 'Bengali'].map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleTranslateTranscriptOrCaptions('captions')}
                    className="px-2.5 py-1 rounded bg-indigo-500/20 border border-indigo-500/40 text-xs text-indigo-200 font-medium"
                  >
                    Translate
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadTextFile(exportCaptionsSrt(clips), 'captions.srt')}
                    className="py-1.5 rounded bg-[#171B22] border border-[#28303D] text-[11px] text-[#CBD2DC] flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" /> SRT
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile(exportCaptionsVtt(clips), 'captions.vtt')}
                    className="py-1.5 rounded bg-[#171B22] border border-[#28303D] text-[11px] text-[#CBD2DC] flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" /> VTT
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile(exportCaptionsTxt(clips), 'captions.txt')}
                    className="py-1.5 rounded bg-[#171B22] border border-[#28303D] text-[11px] text-[#CBD2DC] flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" /> TXT
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 6. TRANSCRIPT EDITOR MODULE */}
          {activeTab === 'transcript' && (
            <div className="space-y-3">
              {aiStatus.kind !== 'idle' && (
                <div
                  className={`p-2 rounded border text-xs ${
                    aiStatus.kind === 'error'
                      ? 'border-rose-500/50 bg-rose-500/10 text-rose-200'
                      : aiStatus.kind === 'success'
                        ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
                        : 'border-sky-500/50 bg-sky-500/10 text-sky-200'
                  }`}
                >
                  {aiStatus.message}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAutoCaptionsOrTranscript(false)}
                  className="py-1.5 px-2 rounded bg-sky-500 text-slate-950 font-semibold text-[11px]"
                >
                  Extract Transcript
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const customMap = parseCustomVocabulary();
                    onSetTranscript(
                      transcript.map((seg) => ({
                        ...seg,
                        hinglishText: normalizeHinglishSpelling(transliterateHindiToHinglish(seg.text), customMap),
                      }))
                    );
                    setAiStatus({ kind: 'success', message: 'Transliterated transcript to Hinglish (preserved meaning).' });
                  }}
                  className="py-1.5 px-2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-200 font-semibold text-[11px]"
                >
                  Convert → Hinglish
                </button>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Search transcript..."
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  className="flex-1 px-2 py-1 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
                />
                <input
                  type="text"
                  placeholder="Highlight word..."
                  value={txHighlight}
                  onChange={(e) => setTxHighlight(e.target.value)}
                  className="w-24 px-2 py-1 rounded bg-[#151A22] border border-[#262E3B] text-xs text-amber-300"
                />
              </div>

              <div className="flex gap-1">
                <input
                  type="text"
                  placeholder="Find..."
                  value={txFind}
                  onChange={(e) => setTxFind(e.target.value)}
                  className="flex-1 px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-[11px]"
                />
                <input
                  type="text"
                  placeholder="Replace..."
                  value={txReplace}
                  onChange={(e) => setTxReplace(e.target.value)}
                  className="flex-1 px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!txFind) return;
                    onSetTranscript(
                      transcript.map((s) => ({
                        ...s,
                        text: s.text.split(txFind).join(txReplace),
                        hinglishText: s.hinglishText ? s.hinglishText.split(txFind).join(txReplace) : undefined,
                      }))
                    );
                  }}
                  className="px-2 py-1 rounded bg-sky-500 text-slate-950 font-semibold text-[11px]"
                >
                  Replace
                </button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto" data-testid="transcript-list">
                {transcript
                  .filter(
                    (s) =>
                      !txSearch.trim() ||
                      s.text.toLowerCase().includes(txSearch.toLowerCase()) ||
                      (s.hinglishText || '').toLowerCase().includes(txSearch.toLowerCase())
                  )
                  .map((seg, idx) => {
                    const hasMatch =
                      txHighlight.trim() &&
                      (seg.text.toLowerCase().includes(txHighlight.toLowerCase()) ||
                        (seg.hinglishText || '').toLowerCase().includes(txHighlight.toLowerCase()));
                    return (
                      <div
                        key={seg.id}
                        className={`p-2 rounded border space-y-1.5 text-[11px] ${
                          hasMatch ? 'border-amber-400 bg-amber-500/10' : 'border-[#222834] bg-[#141921]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => onSeek(seg.startSec)}
                            className="font-mono-num text-sky-400 hover:underline font-semibold"
                            title="Seek preview to segment timestamp"
                          >
                            [{seg.startSec.toFixed(1)}s–{seg.endSec.toFixed(1)}s]
                          </button>
                          <input
                            type="text"
                            aria-label={`Speaker for segment ${idx + 1}`}
                            value={seg.speaker || 'Speaker 1'}
                            onChange={(e) =>
                              onSetTranscript(
                                transcript.map((item) => (item.id === seg.id ? { ...item, speaker: e.target.value } : item))
                              )
                            }
                            className="w-20 px-1 py-0.5 rounded bg-[#0E1116] border border-[#28303D] text-[10px] text-[#CBD2DC]"
                          />
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const mid = Number(((seg.startSec + seg.endSec) / 2).toFixed(2));
                                const words = seg.text.split(' ');
                                const half = Math.max(1, Math.floor(words.length / 2));
                                const a: TranscriptSegment = { ...seg, endSec: mid, text: words.slice(0, half).join(' ') };
                                const b: TranscriptSegment = {
                                  id: `seg_${Date.now()}`,
                                  startSec: mid,
                                  endSec: seg.endSec,
                                  speaker: seg.speaker,
                                  text: words.slice(half).join(' ') || seg.text,
                                };
                                const next = [...transcript];
                                next.splice(idx, 1, a, b);
                                onSetTranscript(next);
                              }}
                              className="text-[#CBD2DC] hover:text-white"
                            >
                              Split
                            </button>
                            {idx < transcript.length - 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const nxt = transcript[idx + 1];
                                  const merged: TranscriptSegment = {
                                    ...seg,
                                    endSec: nxt.endSec,
                                    text: `${seg.text} ${nxt.text}`.trim(),
                                    hinglishText: [seg.hinglishText, nxt.hinglishText].filter(Boolean).join(' ') || undefined,
                                  };
                                  const next = [...transcript];
                                  next.splice(idx, 2, merged);
                                  onSetTranscript(next);
                                }}
                                className="text-[#CBD2DC] hover:text-white"
                              >
                                Merge
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onSetTranscript(transcript.filter((x) => x.id !== seg.id))}
                              className="text-rose-400"
                            >
                              Del
                            </button>
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          value={seg.text}
                          onChange={(e) =>
                            onSetTranscript(transcript.map((x) => (x.id === seg.id ? { ...x, text: e.target.value } : x)))
                          }
                          className="w-full px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-xs text-white"
                        />
                        {seg.hinglishText && (
                          <div className="px-2 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200">
                            <span className="text-[10px] uppercase text-amber-400 mr-1">Hinglish:</span>
                            {seg.hinglishText}
                          </div>
                        )}
                        {seg.translatedText && (
                          <div className="px-2 py-1 rounded bg-indigo-500/10 border border-indigo-500/20 text-[11px] text-indigo-200">
                            <span className="text-[10px] uppercase text-indigo-400 mr-1">Translated:</span>
                            {seg.translatedText}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              <div className="space-y-1.5 border-t border-[#1E242E] pt-2">
                <button
                  type="button"
                  onClick={() => {
                    transcript.forEach((seg) => {
                      const line =
                        captionMode === 'hinglish'
                          ? seg.hinglishText || transliterateHindiToHinglish(seg.text)
                          : seg.text;
                      onAddCaptionClip(line, seg.startSec, Math.max(0.8, seg.endSec - seg.startSec), captionStylePreset);
                    });
                    setAiStatus({ kind: 'success', message: `Generated ${transcript.length} caption clips from transcript.` });
                  }}
                  className="w-full py-1.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold text-xs"
                >
                  Generate Captions from Transcript
                </button>

                <div className="flex gap-1.5">
                  <select
                    aria-label="Translate transcript language"
                    value={translateTargetLang}
                    onChange={(e) => setTranslateTargetLang(e.target.value)}
                    className="flex-1 px-2 py-1 rounded bg-[#151A22] border border-[#28303D] text-xs text-[#E6E9EF]"
                  >
                    {['English', 'Hindi', 'Spanish', 'French', 'German', 'Arabic', 'Japanese'].map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleTranslateTranscriptOrCaptions('transcript')}
                    className="px-2.5 py-1 rounded bg-indigo-500/20 border border-indigo-500/40 text-xs text-indigo-200"
                  >
                    Translate
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadTextFile(exportTranscriptTxt(transcript, captionMode === 'hinglish'), 'transcript.txt')}
                    className="py-1 rounded bg-[#171B22] border border-[#28303D] text-[11px] text-[#CBD2DC]"
                  >
                    Export TXT
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const fakeClips = transcript.map((s) => ({ startTime: s.startSec, duration: s.endSec - s.startSec, type: 'caption', captionText: s.hinglishText || s.text } as Clip));
                      downloadTextFile(exportCaptionsSrt(fakeClips), 'transcript.srt');
                    }}
                    className="py-1 rounded bg-[#171B22] border border-[#28303D] text-[11px] text-[#CBD2DC]"
                  >
                    Export SRT
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const fakeClips = transcript.map((s) => ({ startTime: s.startSec, duration: s.endSec - s.startSec, type: 'caption', captionText: s.hinglishText || s.text } as Clip));
                      downloadTextFile(exportCaptionsVtt(fakeClips), 'transcript.vtt');
                    }}
                    className="py-1 rounded bg-[#171B22] border border-[#28303D] text-[11px] text-[#CBD2DC]"
                  >
                    Export VTT
                  </button>
                </div>
              </div>

              {/* AI Studio Helpers */}
              <details className="p-2 rounded border border-[#222834] bg-[#141921] text-xs">
                <summary className="cursor-pointer font-semibold text-sky-300">AI Script & Studio Assistants</summary>
                <div className="mt-2 space-y-2">
                  <input
                    type="text"
                    value={scriptPrompt}
                    onChange={(e) => setScriptPrompt(e.target.value)}
                    placeholder="Script topic..."
                    className="w-full px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-xs"
                  />
                  <div className="flex gap-1.5">
                    <select
                      aria-label="Script tone"
                      value={scriptTone}
                      onChange={(e) => setScriptTone(e.target.value)}
                      className="flex-1 px-2 py-1 rounded bg-[#0E1116] border border-[#28303D] text-xs"
                    >
                      <option>Cinematic Documentary</option>
                      <option>Fast Social Hook</option>
                      <option>Storytelling Vlog</option>
                    </select>
                    <button type="button" onClick={handleGenerateScript} className="px-2.5 py-1 rounded bg-sky-500 text-slate-950 font-semibold text-xs">
                      Write
                    </button>
                  </div>
                  {generatedScript?.segments?.map((seg, i) => (
                    <div key={i} className="p-1.5 rounded bg-[#0E1116] flex justify-between gap-2 text-[11px]">
                      <span className="text-[#9AA4B2]">{seg.voiceover}</span>
                      <button type="button" onClick={() => onAddTextClip(seg.voiceover, 'Plus Jakarta Sans', 2, seg.startSec)} className="text-sky-400">
                        +Cue
                      </button>
                    </div>
                  ))}
                  <div className="grid grid-cols-2 gap-1 pt-1">
                    <button type="button" onClick={() => handleSmartReframeOrEnhance('smart-reframe')} className="py-1 px-2 rounded bg-[#1A202B] text-[11px] text-[#CBD2DC]">AI Reframe</button>
                    <button type="button" onClick={() => handleSmartReframeOrEnhance('enhance')} className="py-1 px-2 rounded bg-[#1A202B] text-[11px] text-[#CBD2DC]">AI Enhance</button>
                    <button type="button" onClick={onSmartAudioCleanup} className="py-1 px-2 rounded bg-[#1A202B] text-[11px] text-[#CBD2DC]">Audio Clean</button>
                    <button type="button" onClick={onSmartChromaEnable} className="py-1 px-2 rounded bg-[#1A202B] text-[11px] text-[#CBD2DC]">Chroma Key</button>
                    <button type="button" onClick={onAutoSceneSplit} className="col-span-2 py-1 px-2 rounded bg-[#1A202B] text-[11px] text-[#CBD2DC]">Scene Beat Auto-Split</button>
                  </div>
                </div>
              </details>
            </div>
          )}

          {/* 7. EFFECTS MODULE (200 Effects across 20 categories) */}
          {activeTab === 'effects' && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  aria-label="Search 200 video effects"
                  placeholder="Search 200 video effects..."
                  value={fxSearch}
                  onChange={(e) => {
                    setFxSearch(e.target.value);
                    setFxLimit(40);
                  }}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
                />
              </div>

              <select
                aria-label="Filter effect category"
                value={fxCategory}
                onChange={(e) => {
                  setFxCategory(e.target.value);
                  setFxLimit(40);
                }}
                className="w-full px-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
              >
                {EFFECT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2" data-testid="effects-grid">
                {filteredEffects.slice(0, fxLimit).map((ef) => (
                  <div
                    key={ef.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/x-power-editor',
                        JSON.stringify({ kind: 'effect', effectId: ef.id })
                      );
                    }}
                    className="rounded border border-[#222834] bg-[#141921] hover:border-sky-400 overflow-hidden flex flex-col"
                  >
                    <MiniPreviewThumb kind="effect" item={ef} />
                    <div className="p-1.5 flex flex-col gap-1">
                      <div className="text-[11px] font-medium text-[#E6E9EF] truncate">{ef.name}</div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] text-[#7D8796] truncate">{ef.category}</span>
                        <button
                          type="button"
                          onClick={() => onApplyEffect(ef)}
                          className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-slate-950 text-[10px] font-semibold transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {filteredEffects.length > fxLimit && (
                <button
                  type="button"
                  onClick={() => setFxLimit((n) => n + 40)}
                  className="w-full py-1.5 rounded bg-[#171B22] border border-[#28303D] text-xs text-sky-400"
                >
                  Load More Effects ({filteredEffects.length - fxLimit} remaining)
                </button>
              )}
            </>
          )}

          {/* 8. TRANSITIONS MODULE (200 Transitions across 20 categories) */}
          {activeTab === 'transitions' && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  aria-label="Search 200 transitions"
                  placeholder="Search 200 transitions..."
                  value={trSearch}
                  onChange={(e) => {
                    setTrSearch(e.target.value);
                    setTrLimit(40);
                  }}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
                />
              </div>

              <select
                aria-label="Filter transition category"
                value={trCategory}
                onChange={(e) => {
                  setTrCategory(e.target.value);
                  setTrLimit(40);
                }}
                className="w-full px-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
              >
                {TRANSITION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <div className="p-2 rounded border border-[#222834] bg-[#13171F] space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-[#9AA4B2]">Duration</span>
                  <span className="font-mono-num text-[#E6E9EF]">{trDuration.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  aria-label="Transition duration"
                  min={0.2}
                  max={2.5}
                  step={0.1}
                  value={trDuration}
                  onChange={(e) => setTrDuration(Number(e.target.value))}
                  className="w-full studio-slider"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    aria-label="Transition direction"
                    value={trDirection}
                    onChange={(e) => setTrDirection(e.target.value as typeof trDirection)}
                    className="px-1.5 py-1 rounded bg-[#1A202B] border border-[#28303D] text-[11px] text-[#E6E9EF]"
                  >
                    <option value="left">Dir: Left</option>
                    <option value="right">Dir: Right</option>
                    <option value="up">Dir: Up</option>
                    <option value="down">Dir: Down</option>
                    <option value="in">Dir: In</option>
                    <option value="out">Dir: Out</option>
                  </select>
                  <select
                    aria-label="Transition easing"
                    value={trEasing}
                    onChange={(e) => setTrEasing(e.target.value as EasingType)}
                    className="px-1.5 py-1 rounded bg-[#1A202B] border border-[#28303D] text-[11px] text-[#E6E9EF]"
                  >
                    <option value="ease-in-out">Ease In-Out</option>
                    <option value="smooth">Smooth</option>
                    <option value="linear">Linear</option>
                    <option value="ease-in">Ease In</option>
                    <option value="ease-out">Ease Out</option>
                    <option value="elastic">Elastic</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#9AA4B2]">Speed {trSpeed.toFixed(1)}x</span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={trSpeed}
                    onChange={(e) => setTrSpeed(Number(e.target.value))}
                    className="w-24 studio-slider"
                  />
                  <label className="flex items-center gap-1 text-[#CBD2DC] cursor-pointer">
                    <input type="checkbox" checked={trReverse} onChange={(e) => setTrReverse(e.target.checked)} />
                    <span>Rev</span>
                  </label>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#9AA4B2]">Intensity</span>
                  <span className="font-mono-num text-[#E6E9EF]">{trIntensity}%</span>
                </div>
                <input
                  type="range"
                  aria-label="Transition intensity"
                  min={10}
                  max={100}
                  value={trIntensity}
                  onChange={(e) => setTrIntensity(Number(e.target.value))}
                  className="w-full studio-slider"
                />
              </div>

              <div className="grid grid-cols-2 gap-2" data-testid="transitions-grid">
                {filteredTransitions.slice(0, trLimit).map((tr) => (
                  <div
                    key={tr.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/x-power-editor',
                        JSON.stringify({
                          kind: 'transition',
                          transitionId: tr.id,
                          duration: trDuration,
                          direction: trDirection,
                          speed: trSpeed,
                          easing: trEasing,
                          intensity: trIntensity,
                          reverse: trReverse,
                        })
                      );
                    }}
                    className="rounded border border-[#222834] bg-[#141921] hover:border-sky-400 overflow-hidden flex flex-col"
                  >
                    <MiniPreviewThumb kind="transition" item={tr} />
                    <div className="p-1.5 space-y-1">
                      <div className="text-[11px] font-medium text-[#E6E9EF] truncate">{tr.name}</div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onApplyTransition(tr, 'in', {
                              duration: trDuration,
                              direction: tr.supportsDirection ? trDirection : tr.defaultDirection,
                              speed: trSpeed,
                              easing: trEasing,
                              intensity: trIntensity,
                              reverse: trReverse,
                            })
                          }
                          className="flex-1 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500 text-sky-300 hover:text-slate-950 text-[10px] font-semibold"
                        >
                          Apply In
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onApplyTransition(tr, 'out', {
                              duration: trDuration,
                              direction: tr.supportsDirection ? trDirection : tr.defaultDirection,
                              speed: trSpeed,
                              easing: trEasing,
                              intensity: trIntensity,
                              reverse: trReverse,
                            })
                          }
                          className="flex-1 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 text-[10px] font-semibold"
                        >
                          Out
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {filteredTransitions.length > trLimit && (
                <button
                  type="button"
                  onClick={() => setTrLimit((n) => n + 40)}
                  className="w-full py-1.5 rounded bg-[#171B22] border border-[#28303D] text-xs text-sky-400"
                >
                  Load More Transitions ({filteredTransitions.length - trLimit} remaining)
                </button>
              )}
            </>
          )}

          {/* 9. FILTERS MODULE (200 Filter Presets across 20 categories) */}
          {activeTab === 'filters' && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#7D8796] absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  aria-label="Search 200 filters"
                  placeholder="Search 200 color filters..."
                  value={fltSearch}
                  onChange={(e) => {
                    setFltSearch(e.target.value);
                    setFltLimit(40);
                  }}
                  className="w-full pl-8 pr-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
                />
              </div>

              <select
                aria-label="Filter preset category"
                value={fltCategory}
                onChange={(e) => {
                  setFltCategory(e.target.value);
                  setFltLimit(40);
                }}
                className="w-full px-2.5 py-1.5 rounded bg-[#151A22] border border-[#262E3B] text-xs text-[#E6E9EF]"
              >
                {FILTER_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2" data-testid="filters-grid">
                {filteredFilters.slice(0, fltLimit).map((preset) => {
                  const active = selectedClip?.colorGrading.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyFilterPreset(preset.id)}
                      className={`p-2 rounded border text-left transition-colors ${
                        active ? 'border-sky-400 bg-sky-500/10' : 'border-[#222834] bg-[#141921] hover:border-[#3A4556]'
                      }`}
                    >
                      <div
                        className="h-9 rounded mb-1.5 flex items-end justify-end p-1"
                        style={{
                          background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})`,
                        }}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                      </div>
                      <div className="text-[11px] font-medium text-[#E6E9EF] truncate">{preset.name}</div>
                      <div className="text-[10px] text-[#7D8796] truncate">{preset.category}</div>
                    </button>
                  );
                })}
              </div>
              {filteredFilters.length > fltLimit && (
                <button
                  type="button"
                  onClick={() => setFltLimit((n) => n + 40)}
                  className="w-full py-1.5 rounded bg-[#171B22] border border-[#28303D] text-xs text-sky-400"
                >
                  Load More Filters ({filteredFilters.length - fltLimit} remaining)
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </aside>
  );
};
