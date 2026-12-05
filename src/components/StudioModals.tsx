import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FolderOpen, HelpCircle, Plus, Trash2, Upload, X } from 'lucide-react';
import { ExportOptions, ExportResult, estimateExportSizeMb, exportTimelineVideo } from '../engine/exportEngine';
import { getTimelineDuration } from '../engine/timelineEngine';
import { Clip, MediaAsset, ProjectData, ProjectSettings, ShortcutMap, Track } from '../types/editor';

/* ================= EXPORT STUDIO MODAL ================= */

interface ExportModalProps {
  project: ProjectData;
  tracks: Track[];
  clips: Clip[];
  mediaAssets: MediaAsset[];
  onClose: () => void;
}

const RES_PRESETS: Record<string, [number, number]> = {
  '360p': [640, 360],
  '480p': [854, 480],
  '720p': [1280, 720],
  '1080p': [1920, 1080],
  '1440p': [2560, 1440],
  '2K': [2048, 1080],
  '4K': [3840, 2160],
};

const ASPECT_RATIO_FACTORS: Record<string, [number, number]> = {
  '16:9': [16, 9],
  '9:16': [9, 16],
  '1:1': [1, 1],
  '4:5': [4, 5],
  '21:9': [21, 9],
};

export const ExportModal: React.FC<ExportModalProps> = ({ project, tracks, clips, mediaAssets, onClose }) => {
  const [resPreset, setResPreset] = useState<string>('1080p');
  const [aspectOverride, setAspectOverride] = useState<string>('default');
  const [customW, setCustomW] = useState(project.width);
  const [customH, setCustomH] = useState(project.height);
  const [fps, setFps] = useState<number>(project.fps || 30);
  const [format, setFormat] = useState<'mp4' | 'webm' | 'mov'>('mp4');
  const [codec, setCodec] = useState<'avc1' | 'vp09' | 'av01' | 'hev1'>('avc1');
  const [bitrateMbps, setBitrateMbps] = useState(12);
  const [audioBitrateKbps, setAudioBitrateKbps] = useState(192);
  const [audioSampleRate, setAudioSampleRate] = useState<44100 | 48000>(48000);
  const [filename, setFilename] = useState(project.name.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'power_editor_export');
  const [hwAccel, setHwAccel] = useState(project.settings.hardwareAcceleration);
  const [burnCaptions, setBurnCaptions] = useState(project.settings.burnCaptionsOnExport ?? true);

  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<ExportResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const hasWebCodecs = typeof VideoEncoder !== 'undefined';

  const [baseW, baseH] = resPreset === 'Custom' ? [customW, customH] : RES_PRESETS[resPreset] || [1920, 1080];
  let width = baseW;
  let height = baseH;
  if (aspectOverride !== 'default' && ASPECT_RATIO_FACTORS[aspectOverride]) {
    const [rw, rh] = ASPECT_RATIO_FACTORS[aspectOverride];
    if (rw >= rh) {
      width = baseW;
      height = Math.round((baseW * rh) / rw / 2) * 2;
    } else {
      height = baseW;
      width = Math.round((baseW * rw) / rh / 2) * 2;
    }
  }

  const durationSec = getTimelineDuration(clips);
  const estMb = useMemo(() => estimateExportSizeMb(durationSec, bitrateMbps, audioBitrateKbps), [
    durationSec,
    bitrateMbps,
    audioBitrateKbps,
  ]);

  const handleStartExport = async () => {
    setErrorMsg('');
    setResult(null);
    setExporting(true);
    setProgress(0);
    setStatusText('Initializing encoder...');
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const opts: ExportOptions = {
        width,
        height,
        fps,
        format,
        codec,
        bitrateMbps,
        audioBitrateKbps,
        audioSampleRate,
        filename,
        hardwareAcceleration: hwAccel,
        burnCaptionsOnExport: burnCaptions,
      };
      const out = await exportTimelineVideo({
        options: opts,
        tracks,
        clips,
        mediaAssets,
        onProgress: (pct, text) => {
          setProgress(pct);
          setStatusText(text);
        },
        abortSignal: ctrl.signal,
      });
      setResult(out);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setExporting(false);
  };

  const handleSaveToDisk = async () => {
    if (!result) return;
    if ('showSaveFilePicker' in window) {
      try {
        const picker = (window as unknown as { showSaveFilePicker: (opts: unknown) => Promise<FileSystemFileHandle> })
          .showSaveFilePicker;
        const handle = await picker({
          suggestedName: result.filename,
        });
        const writable = await handle.createWritable();
        await writable.write(result.blob);
        await writable.close();
        return;
      } catch {
        // fallback to anchor download
      }
    }
    const a = document.createElement('a');
    a.href = result.url;
    a.download = result.filename;
    a.click();
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Export Video Studio" className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#111419] border border-[#28303D] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-[#222834] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display font-semibold text-sm text-white">Export Video Studio</h2>
            <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${hasWebCodecs ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
              {hasWebCodecs ? 'WebCodecs Encoder Ready' : 'MediaRecorder Fallback'}
            </span>
          </div>
          <button type="button" aria-label="Close export modal" onClick={onClose} className="text-[#8B95A5] hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[#9AA4B2]" htmlFor="exp-filename">Filename</label>
              <input
                id="exp-filename"
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[#9AA4B2]" htmlFor="exp-res">Resolution ({width}×{height})</label>
              <select
                id="exp-res"
                value={resPreset}
                onChange={(e) => setResPreset(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              >
                {Object.keys(RES_PRESETS).map((k) => (
                  <option key={k} value={k}>
                    {k} ({RES_PRESETS[k][0]}×{RES_PRESETS[k][1]})
                  </option>
                ))}
                <option value="Custom">Custom</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[#9AA4B2]" htmlFor="exp-aspect">Aspect Ratio Override</label>
              <select
                id="exp-aspect"
                value={aspectOverride}
                onChange={(e) => setAspectOverride(e.target.value)}
                className="w-full px-3 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              >
                <option value="default">Use Resolution Default</option>
                <option value="16:9">16:9 Widescreen</option>
                <option value="9:16">9:16 Reels / Shorts</option>
                <option value="1:1">1:1 Square</option>
                <option value="4:5">4:5 Social Feed</option>
                <option value="21:9">21:9 CinemaScope</option>
              </select>
            </div>

            {resPreset === 'Custom' && (
              <>
                <div className="space-y-1.5">
                  <label className="text-[#9AA4B2]" htmlFor="exp-cw">Custom Width</label>
                  <input
                    id="exp-cw"
                    type="number"
                    value={customW}
                    onChange={(e) => setCustomW(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[#9AA4B2]" htmlFor="exp-ch">Custom Height</label>
                  <input
                    id="exp-ch"
                    type="number"
                    value={customH}
                    onChange={(e) => setCustomH(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
                  />
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label className="text-[#9AA4B2]" htmlFor="exp-fps">Frame Rate</label>
              <select
                id="exp-fps"
                value={fps}
                onChange={(e) => setFps(Number(e.target.value))}
                className="w-full px-3 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              >
                {[24, 25, 30, 50, 60, 120].map((f) => (
                  <option key={f} value={f}>{f} FPS</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[#9AA4B2]" htmlFor="exp-format">Container Format</label>
              <select
                id="exp-format"
                value={format}
                onChange={(e) => {
                  const fmt = e.target.value as 'mp4' | 'webm' | 'mov';
                  setFormat(fmt);
                  if (fmt === 'webm') setCodec('vp09');
                  else setCodec('avc1');
                }}
                className="w-full px-3 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              >
                <option value="mp4">MP4 (.mp4)</option>
                <option value="webm">WebM (.webm)</option>
                <option value="mov">MOV (.mov)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[#9AA4B2]" htmlFor="exp-codec">Video Codec</label>
              <select
                id="exp-codec"
                value={codec}
                onChange={(e) => setCodec(e.target.value as ExportOptions['codec'])}
                className="w-full px-3 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              >
                <option value="avc1">H.264 (AVC)</option>
                <option value="hev1">H.265 (HEVC where supported)</option>
                <option value="vp09">VP9</option>
                <option value="av01">AV1 (where supported)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[#9AA4B2]" htmlFor="exp-bitrate">Video Bitrate ({bitrateMbps} Mbps)</label>
              <input
                id="exp-bitrate"
                type="range"
                min={2}
                max={45}
                value={bitrateMbps}
                onChange={(e) => setBitrateMbps(Number(e.target.value))}
                className="w-full studio-slider mt-2"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[#9AA4B2]" htmlFor="exp-aud">Audio Bitrate & Sample Rate</label>
              <div className="flex gap-2">
                <select
                  id="exp-aud"
                  value={audioBitrateKbps}
                  onChange={(e) => setAudioBitrateKbps(Number(e.target.value))}
                  className="flex-1 px-2 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
                >
                  <option value={128}>128 kbps</option>
                  <option value={192}>192 kbps</option>
                  <option value={320}>320 kbps</option>
                </select>
                <select
                  aria-label="Audio sample rate"
                  value={audioSampleRate}
                  onChange={(e) => setAudioSampleRate(Number(e.target.value) as 44100 | 48000)}
                  className="flex-1 px-2 py-2 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
                >
                  <option value={44100}>44.1 kHz</option>
                  <option value={48000}>48 kHz</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 col-span-2 pt-1">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-[#CBD2DC] cursor-pointer">
                  <input type="checkbox" checked={hwAccel} onChange={(e) => setHwAccel(e.target.checked)} />
                  <span>Prefer Hardware Acceleration</span>
                </label>
                <label className="flex items-center gap-2 text-[#CBD2DC] cursor-pointer">
                  <input type="checkbox" checked={burnCaptions} onChange={(e) => setBurnCaptions(e.target.checked)} />
                  <span>Burn-in Captions</span>
                </label>
              </div>
              <span className="font-mono-num text-[#9AA4B2]">
                Est. Size: <strong className="text-white">{estMb} MB</strong> · {durationSec.toFixed(1)}s
              </span>
            </div>
          </div>

          {exporting && (
            <div className="p-3 rounded border border-[#222834] bg-[#0B0D10] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sky-300">{statusText}</span>
                <span className="font-mono-num text-white">{progress}%</span>
              </div>
              <div className="h-2 rounded bg-[#1A202B] overflow-hidden">
                <div style={{ width: `${progress}%` }} className="h-full bg-sky-500 transition-all" />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded border border-rose-500/50 bg-rose-500/10 text-rose-200">{errorMsg}</div>
          )}

          {result && (
            <div className="p-3 rounded border border-emerald-500/50 bg-emerald-500/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-emerald-200 font-semibold">
                  Export ready ({result.filename} · {(result.blob.size / (1024 * 1024)).toFixed(2)} MB · {result.method})
                </span>
                <button
                  type="button"
                  onClick={handleSaveToDisk}
                  className="px-3 py-1.5 rounded bg-emerald-500 text-slate-950 font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save Video File</span>
                </button>
              </div>
              <video src={result.url} controls className="w-full max-h-48 rounded bg-black" />
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[#222834] flex items-center justify-end gap-2">
          {exporting ? (
            <button type="button" onClick={handleCancel} className="px-4 py-2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-semibold">
              Cancel Export
            </button>
          ) : (
            <>
              <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-[#171B22] text-[#CBD2DC] text-xs font-medium">
                Close
              </button>
              <button
                type="button"
                onClick={handleStartExport}
                className="px-5 py-2 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
              >
                Start Export
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* ================= PROJECT MANAGER MODAL ================= */

interface ProjectsModalProps {
  currentProject: ProjectData;
  savedProjects: ProjectData[];
  onClose: () => void;
  onNewProject: () => void;
  onOpenProject: (proj: ProjectData) => void;
  onDuplicateProject: () => void;
  onSaveAs: (name: string) => void;
  onDeleteProject: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  currentProject,
  savedProjects,
  onClose,
  onNewProject,
  onOpenProject,
  onDuplicateProject,
  onSaveAs,
  onDeleteProject,
  onExportBackup,
  onImportBackup,
}) => {
  const [saveAsName, setSaveAsName] = useState(`${currentProject.name} v2`);
  const importRef = useRef<HTMLInputElement>(null);

  return (
    <div role="dialog" aria-modal="true" aria-label="Project Manager" className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#111419] border border-[#28303D] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-3.5 border-b border-[#222834] flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm text-white">Projects & Backups</h2>
          <button type="button" aria-label="Close projects modal" onClick={onClose} className="text-[#8B95A5] hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={onNewProject} className="py-2 px-3 rounded bg-sky-500 text-slate-950 font-semibold flex items-center justify-center gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </button>
            <button type="button" onClick={onDuplicateProject} className="py-2 px-3 rounded bg-[#171B22] border border-[#28303D] text-[#E6E9EF]">
              Duplicate Current
            </button>
            <button type="button" onClick={onExportBackup} className="py-2 px-3 rounded bg-[#171B22] border border-[#28303D] text-[#E6E9EF]">
              Export Backup JSON
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              aria-label="Save project as name"
              value={saveAsName}
              onChange={(e) => setSaveAsName(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
            />
            <button
              type="button"
              onClick={() => onSaveAs(saveAsName.trim() || 'Untitled Project')}
              className="px-3 py-1.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold"
            >
              Save As
            </button>
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="px-3 py-1.5 rounded bg-[#171B22] border border-[#28303D] text-[#CBD2DC] flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import</span>
            </button>
            <input
              ref={importRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportBackup(f);
                e.target.value = '';
              }}
            />
          </div>

          <div className="space-y-2">
            <div className="text-[#9AA4B2] font-medium">Saved Projects ({savedProjects.length})</div>
            {savedProjects.length === 0 ? (
              <p className="text-[#6F7A8A]">No projects saved to IndexedDB yet. Click Save in the top bar to persist your project.</p>
            ) : (
              savedProjects.map((p) => (
                <div key={p.id} className="p-2.5 rounded border border-[#222834] bg-[#141921] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#E6E9EF] truncate">{p.name}</div>
                    <div className="text-[11px] font-mono-num text-[#7D8796]">
                      {p.width}×{p.height} · {p.fps}fps · {p.clips.length} clips · {new Date(p.updatedAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenProject(p);
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded bg-sky-500/20 text-sky-300 font-medium flex items-center gap-1"
                    >
                      <FolderOpen className="w-3 h-3" />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => onDeleteProject(p.id)}
                      className="p-1.5 rounded text-rose-400 hover:bg-rose-500/15"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ================= SETTINGS MODAL ================= */

interface SettingsModalProps {
  width: number;
  height: number;
  fps: number;
  settings: ProjectSettings;
  onUpdate: (updates: { width?: number; height?: number; fps?: number; settings?: ProjectSettings }) => void;
  onClearCache?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  width,
  height,
  fps,
  settings,
  onUpdate,
  onClearCache,
  onClose,
}) => {
  const [storageInfo, setStorageInfo] = useState<string>('Checking storage...');

  useEffect(() => {
    if (navigator.storage?.estimate) {
      void navigator.storage.estimate().then((est) => {
        const usedMb = ((est.usage || 0) / (1024 * 1024)).toFixed(2);
        const quotaMb = ((est.quota || 0) / (1024 * 1024)).toFixed(0);
        setStorageInfo(`${usedMb} MB used of ${quotaMb} MB available`);
      });
    } else {
      setStorageInfo('Browser storage estimate unavailable');
    }
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label="Project Settings" className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#111419] border border-[#28303D] rounded-lg shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#222834] flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm text-white">Project & Engine Settings</h2>
          <button type="button" aria-label="Close settings" onClick={onClose} className="text-[#8B95A5] hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-[#9AA4B2]">Width</span>
              <input
                type="number"
                value={width}
                onChange={(e) => onUpdate({ width: Number(e.target.value) })}
                className="w-full px-2 py-1.5 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#9AA4B2]">Height</span>
              <input
                type="number"
                value={height}
                onChange={(e) => onUpdate({ height: Number(e.target.value) })}
                className="w-full px-2 py-1.5 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#9AA4B2]">FPS</span>
              <select
                value={fps}
                onChange={(e) => onUpdate({ fps: Number(e.target.value) })}
                className="w-full px-2 py-1.5 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              >
                {[24, 25, 30, 50, 60].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[#9AA4B2]">Interface Theme</span>
              <select
                aria-label="Interface Theme"
                value={settings.theme}
                onChange={(e) => onUpdate({ settings: { ...settings, theme: e.target.value as 'dark' | 'light' } })}
                className="w-full px-2 py-1.5 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              >
                <option value="dark">Studio Dark</option>
                <option value="light">Studio Light</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[#9AA4B2]">UI Language</span>
              <select
                aria-label="UI Language"
                value={settings.uiLanguage}
                onChange={(e) => onUpdate({ settings: { ...settings, uiLanguage: e.target.value } })}
                className="w-full px-2 py-1.5 rounded bg-[#0B0D10] border border-[#28303D] text-[#E6E9EF]"
              >
                <option value="en">English</option>
                <option value="hinglish">Hinglish (Roman Hindi)</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="es">Español</option>
              </select>
            </label>
          </div>

          <label className="flex items-center justify-between py-1">
            <span className="text-[#CBD2DC]">Auto-Save Interval (seconds)</span>
            <input
              type="number"
              min={5}
              max={120}
              value={settings.autoSaveIntervalSec}
              onChange={(e) =>
                onUpdate({
                  settings: { ...settings, autoSaveIntervalSec: Math.max(5, Math.min(120, Number(e.target.value) || 15)) },
                })
              }
              className="w-20 px-2 py-1 rounded bg-[#0B0D10] border border-[#28303D] text-center font-mono-num text-[#E6E9EF]"
            />
          </label>

          <label className="flex items-center justify-between py-1 cursor-pointer">
            <span className="text-[#CBD2DC]">Enable Proxy Preview Editing</span>
            <input
              type="checkbox"
              checked={settings.proxyEnabled}
              onChange={(e) =>
                onUpdate({
                  settings: {
                    ...settings,
                    proxyEnabled: e.target.checked,
                    previewQuality: e.target.checked ? 'half' : 'full',
                  },
                })
              }
            />
          </label>
          <label className="flex items-center justify-between py-1 cursor-pointer">
            <span className="text-[#CBD2DC]">Hardware Acceleration (WebCodecs)</span>
            <input
              type="checkbox"
              checked={settings.hardwareAcceleration}
              onChange={(e) => onUpdate({ settings: { ...settings, hardwareAcceleration: e.target.checked } })}
            />
          </label>

          <div className="pt-2 border-t border-[#1D232E] flex items-center justify-between">
            <span className="text-[11px] text-[#8B95A5]">{storageInfo}</span>
            {onClearCache && (
              <button
                type="button"
                onClick={onClearCache}
                className="px-2.5 py-1 rounded bg-[#171B22] border border-[#28303D] text-amber-300 hover:bg-[#1E242E]"
              >
                Clear Auto-Recovery
              </button>
            )}
          </div>
        </div>
        <div className="px-5 py-3 border-t border-[#222834] flex justify-end">
          <button type="button" onClick={onClose} className="px-4 py-1.5 rounded bg-sky-500 text-slate-950 text-xs font-semibold">
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= SHORTCUTS MODAL ================= */

interface ShortcutsModalProps {
  shortcuts: ShortcutMap;
  onUpdateShortcuts: (next: ShortcutMap) => void;
  onClose: () => void;
}

const SHORTCUT_LABELS: Array<[keyof ShortcutMap, string]> = [
  ['playPause', 'Play / Pause'],
  ['split', 'Split Clip at Playhead'],
  ['deleteClip', 'Delete Selected Clip'],
  ['undo', 'Undo'],
  ['redo', 'Redo'],
  ['save', 'Save Project'],
  ['importMedia', 'Import Media'],
  ['copy', 'Copy Clip'],
  ['cut', 'Cut Clip'],
  ['paste', 'Paste Clip'],
  ['duplicate', 'Duplicate Clip'],
  ['prevFrame', 'Previous Frame'],
  ['nextFrame', 'Next Frame'],
  ['timelineStart', 'Timeline Beginning'],
  ['timelineEnd', 'Timeline End'],
  ['zoomIn', 'Timeline Zoom In'],
  ['zoomOut', 'Timeline Zoom Out'],
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ shortcuts, onUpdateShortcuts, onClose }) => {
  return (
    <div role="dialog" aria-modal="true" aria-label="Keyboard Shortcuts" className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#111419] border border-[#28303D] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-3.5 border-b border-[#222834] flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm text-white">Customizable Keyboard Shortcuts</h2>
          <button type="button" aria-label="Close shortcuts" onClick={onClose} className="text-[#8B95A5] hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto space-y-2 text-xs">
          {SHORTCUT_LABELS.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between py-1.5 border-b border-[#1A202B]">
              <span className="text-[#CBD2DC]">{label}</span>
              <input
                type="text"
                aria-label={`Shortcut for ${label}`}
                value={shortcuts[key]}
                onChange={(e) => onUpdateShortcuts({ ...shortcuts, [key]: e.target.value })}
                className="w-28 px-2 py-1 rounded bg-[#0B0D10] border border-[#28303D] text-center font-mono-num text-sky-300"
              />
            </div>
          ))}
        </div>
        <div className="px-5 py-3 border-t border-[#222834] flex justify-end">
          <button type="button" onClick={onClose} className="px-4 py-1.5 rounded bg-sky-500 text-slate-950 text-xs font-semibold">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= HELP & STUDIO GUIDE MODAL ================= */

export const HelpModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  return (
    <div role="dialog" aria-modal="true" aria-label="Power Editor Pro Help" className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#111419] border border-[#28303D] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-3.5 border-b border-[#222834] flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-sky-400" />
            <span>POWER EDITOR PRO — Studio Guide</span>
          </h2>
          <button type="button" aria-label="Close help modal" onClick={onClose} className="text-[#8B95A5] hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto space-y-4 text-xs text-[#CBD2DC] leading-relaxed">
          <div className="p-3 rounded border border-[#222834] bg-[#141921] space-y-1">
            <h3 className="font-semibold text-white">Supported Media Formats</h3>
            <p className="text-[#9AA4B2]">
              Import local Video (MP4, WebM, MOV, MKV), Audio (MP3, WAV, AAC, M4A), and Image/Vector (PNG, JPG, WebP, GIF, SVG) files. Unsupported or corrupted files are rejected with an immediate error notice.
            </p>
          </div>
          <div className="p-3 rounded border border-[#222834] bg-[#141921] space-y-1">
            <h3 className="font-semibold text-white">Hinglish Captions & Transcript Workflow</h3>
            <p className="text-[#9AA4B2]">
              Hinglish mode converts spoken Hindi or Devanagari into readable Roman Hindi (e.g. &ldquo;Aaj main tumhe ek baat bataunga&rdquo;) without translating Hindi words into English. Use Translate separately when English or another language is desired. Export captions as .SRT, .VTT, or .TXT, or burn them directly into exported video.
            </p>
          </div>
          <div className="p-3 rounded border border-[#222834] bg-[#141921] space-y-1">
            <h3 className="font-semibold text-white">Keyframes, Libraries & Performance</h3>
            <p className="text-[#9AA4B2]">
              Click any diamond icon (◆) beside an inspector slider to keyframe Position, Scale, Rotation, Opacity, Filter Intensity, Exposure, Saturation, Volume, or Effect Intensity. Drag diamonds directly on timeline clips to retime animations. Use 1/2 or 1/4 Proxy Preview quality on lightweight devices for responsive playback.
            </p>
          </div>
        </div>
        <div className="px-5 py-3 border-t border-[#222834] flex justify-end">
          <button type="button" onClick={onClose} className="px-4 py-1.5 rounded bg-sky-500 text-slate-950 text-xs font-semibold">
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
