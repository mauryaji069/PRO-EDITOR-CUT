import { EFFECTS_CATALOG, VideoEffectDef } from '../catalogs/effects';
import { ElementDef } from '../catalogs/elements';
import { evaluateTextAnimation } from '../catalogs/textAnimations';
import { TRANSITIONS_CATALOG, TransitionDef } from '../catalogs/transitions';
import { Clip, ElementRenderData, MediaAsset, Track, TransitionConfig } from '../types/editor';
import { applyEasing, evaluateClipStateAtTime } from './keyframeEngine';
import { getCachedImage, getCachedVideo } from './mediaManager';

let offscreenCanvas: HTMLCanvasElement | null = null;
let offscreenCtx: CanvasRenderingContext2D | null = null;

function getOffscreen(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  if (!offscreenCanvas) {
    offscreenCanvas = document.createElement('canvas');
    offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (offscreenCanvas.width !== w || offscreenCanvas.height !== h) {
    offscreenCanvas.width = w;
    offscreenCanvas.height = h;
  }
  return { canvas: offscreenCanvas, ctx: offscreenCtx! };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full || '000000', 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function buildCssFilterString(
  clip: Clip,
  evaluatedExposure: number,
  evaluatedSaturation: number,
  evaluatedBlur: number,
  filterIntensityRatio: number
): string {
  const cg = clip.colorGrading;
  const f = filterIntensityRatio;
  const brightness = Math.max(0.1, 1 + ((cg.brightness + evaluatedExposure * 0.7) * f) / 100);
  const contrast = Math.max(0.1, 1 + (cg.contrast * f) / 100);
  const saturate = Math.max(0, 1 + (evaluatedSaturation * f) / 100);
  const hueRotate = (cg.hslHue + cg.tint * 0.4) * f;
  const sepia = cg.temperature > 0 ? Math.min(0.6, (cg.temperature * f) / 150) : 0;
  const parts = [
    `brightness(${brightness.toFixed(2)})`,
    `contrast(${contrast.toFixed(2)})`,
    `saturate(${saturate.toFixed(2)})`,
  ];
  if (Math.abs(hueRotate) > 0.5) parts.push(`hue-rotate(${hueRotate.toFixed(1)}deg)`);
  if (sepia > 0.01) parts.push(`sepia(${sepia.toFixed(2)})`);
  if (evaluatedBlur > 0.2) parts.push(`blur(${evaluatedBlur.toFixed(1)}px)`);
  return parts.join(' ');
}

function applyMaskClip(ctx: CanvasRenderingContext2D, clip: Clip, w: number, h: number) {
  const m = clip.mask;
  if (m.type === 'none') return;
  ctx.save();
  ctx.translate(m.x * w, m.y * h);
  ctx.rotate((m.rotation * Math.PI) / 180);
  ctx.beginPath();

  const rx = w * 0.36 * m.scale;
  const ry = h * 0.36 * m.scale;

  if (m.type === 'circle' || m.type === 'radial') {
    const r = Math.min(rx, ry);
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  } else if (m.type === 'rectangle') {
    ctx.rect(-rx, -ry, rx * 2, ry * 2);
  } else if (m.type === 'linear') {
    ctx.rect(-w, -h * 0.5 * m.scale, w * 2, h * m.scale);
  } else if (m.type === 'star') {
    const spikes = 5;
    const outer = Math.min(rx, ry);
    const inner = outer * 0.45;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  }

  if (m.invert) {
    ctx.rect(-w * 2, -h * 2, w * 4, h * 4);
    ctx.clip('evenodd');
  } else {
    ctx.clip();
  }
}

function applyPixelAndOverlayEffects(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  effects: Clip['effects'],
  localTime: number,
  colorGrading: Clip['colorGrading'],
  chromaKey: Clip['chromaKey'],
  effectIntensityMultiplier = 1,
  filterIntensityRatio = 1
) {
  const pixelModes = new Set([
    'color-bw',
    'color-invert',
    'color-posterize',
    'color-solarize',
    'color-threshold',
    'color-duotone',
    'color-edge',
    'color-emboss',
    'color-cartoon',
    'color-mosaic',
    'blur-pixel',
    'film-sepia',
    'creative-thermal',
    'creative-nightvision',
    'creative-silhouette',
    'creative-neon',
  ]);

  const activeDefs = effects
    .filter((inst) => !inst.duration || inst.duration <= 0 || localTime <= inst.duration)
    .map((inst) => ({ inst, def: EFFECTS_CATALOG.find((d) => d.id === inst.effectId) }))
    .filter((x): x is { inst: Clip['effects'][number]; def: VideoEffectDef } => Boolean(x.def));

  const needsPixelPass =
    chromaKey.enabled || activeDefs.some(({ def }) => pixelModes.has(def.renderMode));

  if (needsPixelPass) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    if (chromaKey.enabled) {
      const [kr, kg, kb] = hexToRgb(chromaKey.color);
      const sim = (chromaKey.similarity / 100) * 180;
      const smooth = Math.max(5, (chromaKey.smoothness / 100) * 80);
      for (let i = 0; i < data.length; i += 4) {
        const dr = data[i] - kr;
        const dg = data[i + 1] - kg;
        const db = data[i + 2] - kb;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist < sim) {
          data[i + 3] = 0;
        } else if (dist < sim + smooth) {
          data[i + 3] = Math.round(((dist - sim) / smooth) * data[i + 3]);
        }
      }
    }

    for (const { inst, def } of activeDefs) {
      if (!pixelModes.has(def.renderMode)) continue;
      const amt = Math.min(1, (inst.intensity / 100) * (inst.opacity / 100) * effectIntensityMultiplier);
      if (amt <= 0.01) continue;

      if (def.renderMode === 'color-bw' || def.renderMode === 'film-sepia') {
        for (let i = 0; i < data.length; i += 4) {
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          if (def.renderMode === 'film-sepia') {
            data[i] = data[i] * (1 - amt) + Math.min(255, lum * 1.15 + 24) * amt;
            data[i + 1] = data[i + 1] * (1 - amt) + Math.min(255, lum * 0.95 + 10) * amt;
            data[i + 2] = data[i + 2] * (1 - amt) + Math.min(255, lum * 0.72) * amt;
          } else {
            data[i] = data[i] * (1 - amt) + lum * amt;
            data[i + 1] = data[i + 1] * (1 - amt) + lum * amt;
            data[i + 2] = data[i + 2] * (1 - amt) + lum * amt;
          }
        }
      } else if (def.renderMode === 'color-invert') {
        for (let i = 0; i < data.length; i += 4) {
          data[i] = data[i] * (1 - amt) + (255 - data[i]) * amt;
          data[i + 1] = data[i + 1] * (1 - amt) + (255 - data[i + 1]) * amt;
          data[i + 2] = data[i + 2] * (1 - amt) + (255 - data[i + 2]) * amt;
        }
      } else if (def.renderMode === 'color-posterize' || def.renderMode === 'color-cartoon') {
        const levels = Math.max(2, Math.round(8 - amt * 5));
        const step = 255 / levels;
        for (let i = 0; i < data.length; i += 4) {
          data[i] = Math.round(data[i] / step) * step;
          data[i + 1] = Math.round(data[i + 1] / step) * step;
          data[i + 2] = Math.round(data[i + 2] / step) * step;
        }
      } else if (def.renderMode === 'color-solarize') {
        const thresh = 128;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] > thresh) data[i] = 255 - data[i];
          if (data[i + 1] > thresh) data[i + 1] = 255 - data[i + 1];
          if (data[i + 2] > thresh) data[i + 2] = 255 - data[i + 2];
        }
      } else if (def.renderMode === 'color-threshold' || def.renderMode === 'creative-silhouette') {
        const th = def.renderMode === 'creative-silhouette' ? 110 : 128;
        for (let i = 0; i < data.length; i += 4) {
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
          const v = lum > th ? 255 : 0;
          data[i] = data[i] * (1 - amt) + v * amt;
          data[i + 1] = data[i + 1] * (1 - amt) + v * amt;
          data[i + 2] = data[i + 2] * (1 - amt) + v * amt;
        }
      } else if (def.renderMode === 'color-duotone') {
        for (let i = 0; i < data.length; i += 4) {
          const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          data[i] = data[i] * (1 - amt) + (15 + lum * 230) * amt;
          data[i + 1] = data[i + 1] * (1 - amt) + (23 + lum * 170) * amt;
          data[i + 2] = data[i + 2] * (1 - amt) + (42 + (1 - lum) * 180) * amt;
        }
      } else if (def.renderMode === 'creative-thermal') {
        for (let i = 0; i < data.length; i += 4) {
          const lum = (data[i] + data[i + 1] + data[i + 2]) / (3 * 255);
          const r = Math.min(255, Math.max(0, lum * 510 - 120));
          const g = Math.min(255, Math.max(0, Math.sin(lum * Math.PI) * 255));
          const b = Math.min(255, Math.max(0, (1 - lum) * 260));
          data[i] = data[i] * (1 - amt) + r * amt;
          data[i + 1] = data[i + 1] * (1 - amt) + g * amt;
          data[i + 2] = data[i + 2] * (1 - amt) + b * amt;
        }
      } else if (def.renderMode === 'creative-nightvision') {
        for (let i = 0; i < data.length; i += 4) {
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          const noise = (Math.random() - 0.5) * 32;
          data[i] = data[i] * (1 - amt) + Math.min(255, lum * 0.25) * amt;
          data[i + 1] = data[i + 1] * (1 - amt) + Math.min(255, Math.max(0, lum * 1.45 + noise)) * amt;
          data[i + 2] = data[i + 2] * (1 - amt) + Math.min(255, lum * 0.35) * amt;
        }
      } else if (def.renderMode === 'color-edge' || def.renderMode === 'creative-neon' || def.renderMode === 'color-emboss') {
        const copy = new Uint8ClampedArray(data);
        const isNeon = def.renderMode === 'creative-neon';
        const isEmboss = def.renderMode === 'color-emboss';
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = (y * w + x) * 4;
            const right = (y * w + x + 1) * 4;
            const down = ((y + 1) * w + x) * 4;
            const dR = Math.abs(copy[idx] - copy[right]) + Math.abs(copy[idx] - copy[down]);
            if (isEmboss) {
              const v = Math.min(255, Math.max(0, 128 + (copy[idx] - copy[right]) * 2));
              data[idx] = data[idx + 1] = data[idx + 2] = v;
            } else if (isNeon) {
              const e = Math.min(255, dR * 3);
              data[idx] = Math.min(255, data[idx] * (1 - amt) + e * 0.2 * amt);
              data[idx + 1] = Math.min(255, data[idx + 1] * (1 - amt) + e * 0.85 * amt);
              data[idx + 2] = Math.min(255, data[idx + 2] * (1 - amt) + e * 1.2 * amt);
            } else {
              const e = Math.min(255, dR * 2.5);
              data[idx] = data[idx + 1] = data[idx + 2] = e;
            }
          }
        }
      } else if (def.renderMode === 'color-mosaic' || def.renderMode === 'blur-pixel') {
        const sizeScale = (inst.size || 100) / 100;
        const block = Math.max(4, Math.round((4 + amt * 22) * sizeScale));
        for (let y = 0; y < h; y += block) {
          for (let x = 0; x < w; x += block) {
            const base = (y * w + x) * 4;
            const r = data[base];
            const g = data[base + 1];
            const b = data[base + 2];
            for (let dy = 0; dy < block && y + dy < h; dy++) {
              for (let dx = 0; dx < block && x + dx < w; dx++) {
                const idx = ((y + dy) * w + (x + dx)) * 4;
                data[idx] = r;
                data[idx + 1] = g;
                data[idx + 2] = b;
              }
            }
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  for (const { inst, def } of activeDefs) {
    const amt = Math.min(1, (inst.intensity / 100) * (inst.opacity / 100) * effectIntensityMultiplier);
    const sizeScale = (inst.size || 100) / 100;
    const t = localTime * inst.speed;
    if (amt <= 0.01) continue;

    ctx.save();
    if (def.renderMode === 'glitch-rgb') {
      const dirRad = ((inst.direction || 0) * Math.PI) / 180;
      const shift = Math.max(2, (def.paramA || 14) * amt * sizeScale * (0.6 + 0.4 * Math.sin(t * 14)));
      const sx = Math.cos(dirRad) * shift;
      const sy = Math.sin(dirRad) * shift;
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.45 * amt;
      ctx.drawImage(ctx.canvas, sx, sy);
      ctx.drawImage(ctx.canvas, -sx, -sy);
    } else if (def.renderMode === 'glitch-slice' || def.renderMode === 'glitch-vhs') {
      const slices = 8;
      for (let s = 0; s < slices; s++) {
        const sy = Math.floor((Math.sin(t * 9 + s * 2.1) * 0.5 + 0.5) * h * 0.85);
        const sh = Math.max(6, Math.floor(h * 0.05 * sizeScale));
        const dx = Math.sin(t * 23 + s * 5) * 38 * amt;
        ctx.drawImage(ctx.canvas, 0, sy, w, sh, dx, sy, w, sh);
      }
      if (def.renderMode === 'glitch-vhs') {
        ctx.fillStyle = `rgba(255,255,255,${0.08 * amt})`;
        for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);
      }
    } else if (def.renderMode === 'glitch-scanline') {
      ctx.fillStyle = `rgba(0,0,0,${0.32 * amt})`;
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 2);
    } else if (def.renderMode === 'glitch-pixel') {
      const count = Math.floor(45 * amt);
      for (let i = 0; i < count; i++) {
        const px = ((Math.sin(t * 17 + i * 11) * 0.5 + 0.5) * w) | 0;
        const py = ((Math.cos(t * 13 + i * 7) * 0.5 + 0.5) * h) | 0;
        ctx.fillStyle = i % 2 === 0 ? `rgba(56,189,248,${0.4 * amt})` : `rgba(244,63,94,${0.4 * amt})`;
        ctx.fillRect(px, py, 24 * sizeScale, 6 * sizeScale);
      }
    } else if (def.renderMode === 'light-leak' || def.renderMode === 'film-burn') {
      const grad = ctx.createRadialGradient(
        w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.8))),
        h * 0.3,
        10,
        w * 0.3,
        h * 0.4,
        w * 0.65 * sizeScale
      );
      grad.addColorStop(0, `rgba(251, 146, 60, ${0.68 * amt})`);
      grad.addColorStop(0.5, `rgba(239, 68, 68, ${0.32 * amt})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (def.renderMode === 'light-flare' || def.renderMode === 'light-rays' || def.renderMode === 'light-prism') {
      const cx = w * (0.5 + 0.25 * Math.sin(t * 0.7));
      const cy = h * 0.32;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.42 * sizeScale);
      grad.addColorStop(0, `rgba(255,255,230,${0.85 * amt})`);
      grad.addColorStop(
        0.25,
        def.renderMode === 'light-prism' ? `rgba(236,72,153,${0.45 * amt})` : `rgba(250,204,21,${0.35 * amt})`
      );
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      if (def.renderMode === 'light-flare') {
        ctx.fillStyle = `rgba(56,189,248,${0.32 * amt})`;
        ctx.fillRect(0, cy - 3, w, 6 * sizeScale);
      }
    } else if (def.renderMode === 'light-glow' || def.renderMode === 'film-halation') {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.45 * amt;
      ctx.filter = `blur(${Math.max(8, def.defaultBlur * 1.5 * sizeScale)}px)`;
      ctx.drawImage(ctx.canvas, 0, 0);
      ctx.filter = 'none';
    } else if (def.renderMode === 'light-strobe') {
      const pulse = Math.sin(t * 20) > 0.3 ? 0.55 * amt : 0;
      if (pulse > 0) {
        ctx.fillStyle = `rgba(255,255,255,${pulse})`;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (def.renderMode === 'distort-mirror') {
      ctx.save();
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(ctx.canvas, 0, 0, w / 2, h, 0, 0, w / 2, h);
      ctx.restore();
    } else if (def.renderMode === 'distort-kaleidoscope') {
      ctx.globalAlpha = 0.45 * amt;
      ctx.translate(w / 2, h / 2);
      ctx.rotate(t * 0.5);
      ctx.scale(-1, 1);
      ctx.drawImage(ctx.canvas, -w / 2, -h / 2);
    } else if (def.renderMode === 'distort-wave' || def.renderMode === 'distort-ripple') {
      const amp = 10 * amt * sizeScale;
      const band = 12;
      for (let y = 0; y < h; y += band) {
        const dx = Math.sin(y * 0.04 + t * 5) * amp;
        ctx.drawImage(ctx.canvas, 0, y, w, band, dx, y, w, band);
      }
    } else if (
      def.renderMode === 'particles-snow' ||
      def.renderMode === 'particles-rain' ||
      def.renderMode === 'particles-sparks' ||
      def.renderMode === 'particles-dust' ||
      def.renderMode === 'particles-confetti' ||
      def.renderMode === 'particles-bokeh'
    ) {
      const count = def.renderMode === 'particles-rain' ? 75 : 42;
      for (let i = 0; i < count; i++) {
        const seed = i * 97.31;
        const px = ((seed * 1.37 + t * (def.renderMode === 'particles-rain' ? 40 : 25)) % 1) * w;
        const py = (((seed * 0.71 + t * (def.renderMode === 'particles-sparks' ? -0.45 : 0.35)) % 1 + 1) % 1) * h;
        if (def.renderMode === 'particles-rain') {
          ctx.strokeStyle = `rgba(186,230,253,${0.5 * amt})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - 6, py + 22 * sizeScale);
          ctx.stroke();
        } else if (def.renderMode === 'particles-confetti') {
          const colors = ['#f43f5e', '#38bdf8', '#facc15', '#34d399', '#a78bfa'];
          ctx.fillStyle = colors[i % colors.length];
          ctx.globalAlpha = 0.85 * amt;
          ctx.fillRect(px, py, 9 * sizeScale, 5 * sizeScale);
        } else if (def.renderMode === 'particles-bokeh') {
          const r = (10 + (i % 18)) * sizeScale;
          ctx.fillStyle = `rgba(253, 224, 71, ${0.22 * amt})`;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const r = (def.renderMode === 'particles-snow' ? 3.5 : 2.5) * sizeScale;
          ctx.fillStyle =
            def.renderMode === 'particles-sparks'
              ? `rgba(251, 146, 60, ${0.85 * amt})`
              : `rgba(255, 255, 255, ${0.7 * amt})`;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (def.renderMode === 'particles-fog') {
      const grad = ctx.createLinearGradient(0, h * 0.35, 0, h);
      grad.addColorStop(0, 'rgba(226,232,240,0)');
      grad.addColorStop(1, `rgba(226,232,240,${0.48 * amt})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (def.renderMode === 'film-grain' || def.renderMode === 'film-vintage' || def.renderMode === 'film-scratches') {
      ctx.fillStyle = `rgba(255,255,255,${0.08 * amt})`;
      for (let i = 0; i < 120; i++) {
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      if (def.renderMode === 'film-scratches') {
        ctx.strokeStyle = `rgba(255,255,255,${0.28 * amt})`;
        ctx.lineWidth = 1;
        for (let s = 0; s < 3; s++) {
          const sx = (Math.sin(t * 8 + s * 4) * 0.5 + 0.5) * w;
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx + 2, h);
          ctx.stroke();
        }
      }
    } else if (def.renderMode === 'color-vignette') {
      const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.65 * (2 - sizeScale * 0.5));
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${0.75 * amt})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (def.renderMode === 'camera-shake' || def.renderMode === 'camera-zoom' || def.renderMode === 'camera-drift') {
      const shiftX = Math.sin(t * 28) * 10 * amt * sizeScale;
      const shiftY = Math.cos(t * 24) * 8 * amt * sizeScale;
      ctx.globalAlpha = 0.85;
      ctx.drawImage(ctx.canvas, shiftX, shiftY);
    }
    ctx.restore();
  }

  // Color grading Vignette, Fade & Grain (modulated by Filter Intensity)
  if (colorGrading.fade > 0) {
    ctx.fillStyle = `rgba(38, 42, 52, ${(colorGrading.fade / 100) * 0.35 * filterIntensityRatio})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (colorGrading.vignette > 0) {
    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.68);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${(colorGrading.vignette / 100) * 0.8 * filterIntensityRatio})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (colorGrading.grain > 0) {
    ctx.fillStyle = `rgba(255,255,255,${(colorGrading.grain / 100) * 0.12 * filterIntensityRatio})`;
    for (let i = 0; i < 90; i++) {
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }
}

function drawWithTransition(
  mainCtx: CanvasRenderingContext2D,
  sourceCanvas: HTMLCanvasElement,
  w: number,
  h: number,
  transition: TransitionConfig,
  progress01: number,
  isOut: boolean
) {
  const def = TRANSITIONS_CATALOG.find((t) => t.id === transition.id);
  const mode = def?.renderMode ?? 'fade';
  const speed = transition.speed ?? 1;
  const adjusted01 = Math.max(0, Math.min(1, progress01 * speed));
  const rawP = transition.reverse ? 1 - adjusted01 : adjusted01;
  const p = isOut ? 1 - rawP : rawP;
  const intensity = transition.intensity / 100;
  const easingCurve = transition.easing || 'ease-in-out';

  mainCtx.save();
  if (mode === 'fade' || mode === 'luma') {
    mainCtx.globalAlpha *= applyEasing(p, easingCurve);
    mainCtx.drawImage(sourceCanvas, 0, 0);
  } else if (mode === 'dip-color') {
    mainCtx.globalAlpha *= p;
    mainCtx.drawImage(sourceCanvas, 0, 0);
    mainCtx.fillStyle =
      def?.color === '#f8fafc'
        ? `rgba(255,255,255,${(1 - p) * 0.9})`
        : `rgba(0,0,0,${(1 - p) * 0.9})`;
    mainCtx.fillRect(0, 0, w, h);
  } else if (
    mode === 'zoom-in' ||
    mode === 'zoom-out' ||
    mode === 'zoom-blur' ||
    mode === 'zoom-elastic' ||
    mode === 'speed-warp'
  ) {
    const eased = mode === 'zoom-elastic' ? applyEasing(p, 'elastic') : applyEasing(p, easingCurve);
    const factor = mode === 'zoom-out' ? 1 + (1 - eased) * 1.4 * intensity : 0.25 + 0.75 * eased;
    mainCtx.globalAlpha *= Math.min(1, p * 1.4);
    if (mode === 'zoom-blur' && p < 0.95) {
      mainCtx.filter = `blur(${((1 - p) * 18 * intensity).toFixed(1)}px)`;
    }
    mainCtx.translate(w / 2, h / 2);
    mainCtx.scale(factor, factor);
    mainCtx.drawImage(sourceCanvas, -w / 2, -h / 2);
  } else if (mode === 'slide' || mode === 'push' || mode === 'whip-pan' || mode === 'diagonal-slide') {
    const dir = transition.direction || def?.defaultDirection || 'left';
    const eased = applyEasing(p, easingCurve);
    const dist = 1 - eased;
    let dx = 0;
    let dy = 0;
    if (dir === 'left') dx = w * dist;
    else if (dir === 'right') dx = -w * dist;
    else if (dir === 'up') dy = h * dist;
    else if (dir === 'down') dy = -h * dist;
    if (mode === 'diagonal-slide') dy = h * dist * 0.6;
    if (mode === 'whip-pan' && dist > 0.05) {
      mainCtx.filter = `blur(${(dist * 20 * intensity).toFixed(1)}px)`;
    }
    mainCtx.drawImage(sourceCanvas, dx, dy);
  } else if (mode === 'split-slide' || mode === 'split-screen' || mode === 'curtain') {
    const eased = applyEasing(p, easingCurve);
    const halfW = w / 2;
    const offset = halfW * (1 - eased);
    mainCtx.drawImage(sourceCanvas, 0, 0, halfW, h, -offset, 0, halfW, h);
    mainCtx.drawImage(sourceCanvas, halfW, 0, halfW, h, halfW + offset, 0, halfW, h);
  } else if (mode === 'spin' || mode === 'twirl') {
    const eased = applyEasing(p, easingCurve);
    const rot = (1 - eased) * Math.PI * (def?.paramA || 1) * (transition.direction === 'left' ? -1 : 1);
    mainCtx.globalAlpha *= p;
    mainCtx.translate(w / 2, h / 2);
    mainCtx.rotate(rot);
    mainCtx.scale(0.4 + 0.6 * eased, 0.4 + 0.6 * eased);
    mainCtx.drawImage(sourceCanvas, -w / 2, -h / 2);
  } else if (mode === 'flip-3d' || mode === 'cube-3d' || mode === 'page-turn' || mode === 'door-open') {
    const eased = applyEasing(p, easingCurve);
    mainCtx.translate(w / 2, h / 2);
    if (transition.direction === 'up' || transition.direction === 'down') {
      mainCtx.scale(1, Math.max(0.03, eased));
    } else {
      mainCtx.scale(Math.max(0.03, eased), 1);
    }
    mainCtx.globalAlpha *= Math.min(1, p * 1.3);
    mainCtx.drawImage(sourceCanvas, -w / 2, -h / 2);
  } else if (mode === 'iris-reveal' || mode === 'shape-wipe') {
    const eased = applyEasing(p, easingCurve);
    const maxR = Math.hypot(w, h) * 0.55;
    mainCtx.beginPath();
    mainCtx.arc(w / 2, h / 2, Math.max(1, maxR * eased), 0, Math.PI * 2);
    mainCtx.clip();
    mainCtx.drawImage(sourceCanvas, 0, 0);
  } else if (mode === 'gradient-wipe') {
    const eased = applyEasing(p, easingCurve);
    mainCtx.beginPath();
    mainCtx.rect(0, 0, w * eased, h);
    mainCtx.clip();
    mainCtx.drawImage(sourceCanvas, 0, 0);
  } else if (mode === 'flash' || mode === 'light-leak' || mode === 'lens-flare' || mode === 'film-burn') {
    mainCtx.drawImage(sourceCanvas, 0, 0);
    const flareAlpha = Math.sin(p * Math.PI) * 0.85 * intensity;
    mainCtx.fillStyle =
      mode === 'film-burn' || mode === 'light-leak'
        ? `rgba(251, 146, 60, ${flareAlpha})`
        : `rgba(255, 255, 255, ${flareAlpha})`;
    mainCtx.fillRect(0, 0, w, h);
  } else if (mode === 'glitch-rgb' || mode === 'glitch-slice' || mode === 'glitch-vhs' || mode === 'glitch-pixel') {
    mainCtx.globalAlpha *= Math.min(1, p * 1.4);
    const jitter = (1 - p) * 32 * intensity;
    const dx = Math.sin(p * 40) * jitter;
    mainCtx.drawImage(sourceCanvas, dx, 0);
    mainCtx.globalCompositeOperation = 'screen';
    mainCtx.globalAlpha *= 0.6;
    mainCtx.drawImage(sourceCanvas, -jitter, 0);
  } else if (mode === 'blur-gaussian' || mode === 'blur-radial' || mode === 'blur-directional') {
    mainCtx.globalAlpha *= p;
    mainCtx.filter = `blur(${((1 - p) * 24 * intensity).toFixed(1)}px)`;
    mainCtx.drawImage(sourceCanvas, 0, 0);
  } else if (mode === 'camera-shake') {
    const shake = (1 - p) * 28 * intensity;
    mainCtx.globalAlpha *= Math.min(1, p * 1.5);
    mainCtx.drawImage(sourceCanvas, Math.sin(p * 55) * shake, Math.cos(p * 48) * shake);
  } else if (mode === 'liquid-wave' || mode === 'shatter' || mode === 'mirror') {
    const eased = applyEasing(p, easingCurve);
    const strips = 10;
    const sh = h / strips;
    for (let i = 0; i < strips; i++) {
      const dx = (1 - eased) * Math.sin(i * 1.7 + p * 6) * w * 0.25;
      mainCtx.globalAlpha = eased;
      mainCtx.drawImage(sourceCanvas, 0, i * sh, w, sh, dx, i * sh, w, sh);
    }
  } else {
    mainCtx.globalAlpha *= p;
    mainCtx.drawImage(sourceCanvas, 0, 0);
  }
  mainCtx.restore();
}

function renderTextClip(ctx: CanvasRenderingContext2D, clip: Clip, w: number, h: number, timelineTime: number) {
  const ts = clip.textStyle;
  if (!ts) return;

  const evalState = evaluateClipStateAtTime(clip, timelineTime);
  const localTime = Math.max(0, timelineTime - clip.startTime);
  const anim = evaluateTextAnimation({
    inId: ts.inAnimationId,
    outId: ts.outAnimationId,
    loopId: ts.loopAnimationId,
    comboId: ts.comboAnimationId,
    localTime,
    duration: clip.duration,
    animDuration: ts.animDuration,
    animDelay: ts.animDelay,
    animSpeed: ts.animSpeed,
    animIntensity: ts.animIntensity,
    animEasing: ts.animEasing,
    animDirection: ts.animDirection,
  });

  const cx = w / 2 + evalState.x * w + anim.dx * (w / 1280);
  const cy = h / 2 + evalState.y * h + anim.dy * (h / 720);
  const finalAlpha = Math.max(0, Math.min(1, evalState.opacity * anim.opacity));
  if (finalAlpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = finalAlpha;
  ctx.globalCompositeOperation = clip.blendMode;
  ctx.translate(cx, cy);
  ctx.rotate(((evalState.rotation + anim.rotation) * Math.PI) / 180);
  ctx.scale(
    evalState.scale * anim.scaleX * (clip.transform.flipH ? -1 : 1),
    evalState.scale * anim.scaleY * (clip.transform.flipV ? -1 : 1)
  );

  if (anim.clipProgress < 0.999) {
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w * anim.clipProgress, h);
    ctx.clip();
  }

  const scaledFontSize = Math.max(12, ts.fontSize * (w / 1280));
  const stylePrefix = ts.italic ? 'italic ' : '';
  ctx.font = `${stylePrefix}${ts.fontWeight} ${scaledFontSize}px "${ts.fontFamily}", sans-serif`;
  ctx.textAlign = ts.align;
  ctx.textBaseline = 'middle';
  ctx.direction = ts.textDirection === 'rtl' ? 'rtl' : 'ltr';

  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${
      (ts.letterSpacing + anim.letterSpacingDelta) * (w / 1280)
    }px`;
  }
  if ('wordSpacing' in ctx && ts.wordSpacing) {
    (ctx as CanvasRenderingContext2D & { wordSpacing: string }).wordSpacing = `${ts.wordSpacing * (w / 1280)}px`;
  }

  const rawText = ts.content || '';
  const visibleLen = Math.max(1, Math.round(rawText.length * anim.visibleCharRatio));
  const textToDraw = anim.visibleCharRatio < 0.999 ? rawText.slice(0, visibleLen) : rawText;

  // Wrap lines by boxWidth if needed
  const maxBoxW = ((ts.boxWidth || 85) / 100) * w;
  const paragraphs = textToDraw.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let cur = '';
    for (const word of words) {
      const cand = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(cand).width > maxBoxW && cur) {
        lines.push(cur);
        cur = word;
      } else {
        cur = cand;
      }
    }
    if (cur) lines.push(cur);
  }

  const lineStep = scaledFontSize * ts.lineHeight + (ts.paragraphSpacing || 0) * (h / 720) * 0.25;
  const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), 40);
  const totalH = lines.length * lineStep;

  const verticalShift =
    ts.verticalAlign === 'top' ? -totalH * 0.25 : ts.verticalAlign === 'bottom' ? totalH * 0.25 : 0;

  if (ts.backgroundOpacity > 0) {
    const pad = ts.backgroundPadding * (w / 1280);
    ctx.save();
    ctx.globalAlpha *= ts.backgroundOpacity;
    ctx.fillStyle = ts.backgroundColor;
    const rx = ts.align === 'center' ? -maxLineW / 2 - pad : ts.align === 'left' ? -pad : -maxLineW - pad;
    ctx.fillRect(rx, -totalH / 2 - pad * 0.6 + verticalShift, maxLineW + pad * 2, totalH + pad * 1.2);
    ctx.restore();
  }

  if (anim.blur + evalState.blur > 0.2) {
    ctx.filter = `blur(${(anim.blur + evalState.blur).toFixed(1)}px)`;
  }

  lines.forEach((line, i) => {
    const ly = (i - (lines.length - 1) / 2) * lineStep + verticalShift;

    if (ts.depth3D > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      for (let d = ts.depth3D; d >= 1; d--) {
        ctx.fillText(line, d * 1.2, ly + d * 1.2);
      }
    }

    if (anim.rgbSplit > 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = '#ef4444';
      ctx.fillText(line, -anim.rgbSplit, ly);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(line, anim.rgbSplit, ly);
      ctx.restore();
    }

    ctx.save();
    if (ts.glowBlur + anim.glowBoost > 0) {
      ctx.shadowColor = ts.glowColor;
      ctx.shadowBlur = ts.glowBlur + anim.glowBoost;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    } else if (ts.shadowBlur > 0) {
      ctx.shadowColor = ts.shadowColor;
      ctx.shadowBlur = ts.shadowBlur;
      ctx.shadowOffsetX = ts.shadowOffsetX;
      ctx.shadowOffsetY = ts.shadowOffsetY;
    }

    if (ts.gradientEnabled) {
      const grad = ctx.createLinearGradient(-maxLineW / 2, 0, maxLineW / 2, 0);
      grad.addColorStop(0, ts.gradientStart);
      grad.addColorStop(1, ts.gradientEnd);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = ts.color;
    }

    if (Math.abs(ts.curve) > 5 && lines.length === 1) {
      const chars = line.split('');
      const radius = 5000 / Math.abs(ts.curve) + scaledFontSize;
      const sign = ts.curve > 0 ? 1 : -1;
      const totalAngle = (chars.length * scaledFontSize * 0.58) / radius;
      chars.forEach((ch, idx) => {
        const a = -totalAngle / 2 + (idx + 0.5) * (totalAngle / Math.max(1, chars.length));
        ctx.save();
        ctx.translate(0, sign * radius);
        ctx.rotate(sign * a);
        ctx.fillText(ch, 0, -sign * radius);
        ctx.restore();
      });
    } else {
      if (ts.outlineWidth > 0) {
        ctx.lineWidth = ts.outlineWidth * (w / 1280);
        ctx.strokeStyle = ts.outlineColor;
        ctx.strokeText(line, 0, ly);
      }
      ctx.fillText(line, 0, ly);
    }

    if (ts.underline || ts.strikethrough) {
      const lw = ctx.measureText(line).width;
      const startX = ts.align === 'center' ? -lw / 2 : ts.align === 'left' ? 0 : -lw;
      ctx.strokeStyle = ts.color;
      ctx.lineWidth = Math.max(2, scaledFontSize * 0.06);
      if (ts.underline) {
        ctx.beginPath();
        ctx.moveTo(startX, ly + scaledFontSize * 0.45);
        ctx.lineTo(startX + lw, ly + scaledFontSize * 0.45);
        ctx.stroke();
      }
      if (ts.strikethrough) {
        ctx.beginPath();
        ctx.moveTo(startX, ly);
        ctx.lineTo(startX + lw, ly);
        ctx.stroke();
      }
    }
    ctx.restore();
  });

  ctx.restore();
}

function renderCaptionClip(ctx: CanvasRenderingContext2D, clip: Clip, w: number, h: number, timelineTime: number) {
  const text = (clip.captionText || clip.textStyle?.content || '').trim();
  if (!text) return;
  const cs = clip.captionStyle;
  const evalState = evaluateClipStateAtTime(clip, timelineTime);
  const localTime = Math.max(0, timelineTime - clip.startTime);
  const progress = Math.max(0, Math.min(1, localTime / Math.max(0.2, clip.duration)));

  const fontSize = Math.max(14, (cs?.fontSize ?? 38) * (w / 1280));
  const fontFamily = cs?.fontFamily ?? 'Plus Jakarta Sans';
  const color = cs?.color ?? '#FFFFFF';
  const highlightColor = cs?.highlightColor ?? '#FACC15';
  const bgColor = cs?.backgroundColor ?? '#0B0D10';
  const bgOpacity = cs?.backgroundOpacity ?? 0.72;
  const posY = evalState.y !== 0 ? evalState.y : (cs?.positionY ?? 0.34);

  let enterScale = 1;
  let enterAlpha = 1;
  let enterDy = 0;
  if (cs?.animation === 'pop' && localTime < 0.25) {
    enterScale = 0.75 + 0.25 * applyEasing(localTime / 0.25, 'bounce');
  } else if (cs?.animation === 'fade' && localTime < 0.25) {
    enterAlpha = localTime / 0.25;
  } else if (cs?.animation === 'slide-up' && localTime < 0.25) {
    enterDy = (1 - localTime / 0.25) * 24 * (h / 720);
  }

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, evalState.opacity * enterAlpha));
  ctx.translate(w / 2 + evalState.x * w, h / 2 + posY * h + enterDy);
  ctx.scale(evalState.scale * enterScale, evalState.scale * enterScale);
  ctx.font = `700 ${fontSize}px "${fontFamily}", sans-serif`;
  ctx.textBaseline = 'middle';

  const words = text.split(/\s+/);
  const maxWidth = w * 0.82;
  const lines: string[][] = [[]];
  let lineW = 0;
  const spaceW = ctx.measureText(' ').width;
  for (const word of words) {
    const ww = ctx.measureText(word).width;
    if (lines[lines.length - 1].length > 0 && lineW + ww + spaceW > maxWidth) {
      lines.push([word]);
      lineW = ww;
    } else {
      lines[lines.length - 1].push(word);
      lineW += (lineW > 0 ? spaceW : 0) + ww;
    }
  }

  const lineH = fontSize * 1.28;
  const totalH = lines.length * lineH;
  const maxMeasuredW = Math.max(
    60,
    ...lines.map((lw) => ctx.measureText(lw.join(' ')).width)
  );

  if (bgOpacity > 0) {
    const padX = 18 * (w / 1280);
    const padY = 10 * (w / 1280);
    ctx.save();
    ctx.globalAlpha *= bgOpacity;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(-maxMeasuredW / 2 - padX, -totalH / 2 - padY, maxMeasuredW + padX * 2, totalH + padY * 2, 10 * (w / 1280));
    ctx.fill();
    ctx.restore();
  }

  const activeWordIndex = Math.min(words.length - 1, Math.floor(progress * words.length));
  let globalWordIdx = 0;

  lines.forEach((lineWords, li) => {
    const ly = (li - (lines.length - 1) / 2) * lineH;
    const fullStr = lineWords.join(' ');
    const fullW = ctx.measureText(fullStr).width;
    let cursorX = -fullW / 2;

    lineWords.forEach((word) => {
      const ww = ctx.measureText(word).width;
      const isHighlighted = cs?.wordHighlight && globalWordIdx === activeWordIndex;
      ctx.textAlign = 'left';
      ctx.lineWidth = Math.max(2, fontSize * 0.1);
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(word, cursorX, ly);
      ctx.fillStyle = isHighlighted ? highlightColor : color;
      ctx.fillText(word, cursorX, ly);
      cursorX += ww + spaceW;
      globalWordIdx++;
    });
  });

  ctx.restore();
}

export function renderElementVector(
  ctx: CanvasRenderingContext2D,
  el: ElementRenderData,
  size: number,
  localTime = 0
) {
  const s = size;
  const fill = el.fill || '#38BDF8';
  const stroke = el.stroke || '#FFFFFF';
  const accent = el.accent || '#FACC15';
  const lw = Math.max(1.5, (el.strokeWidth || 4) * (s / 90));
  const st = el.shapeType;

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawPolygon = (sides: number, r: number, rotOffset = -Math.PI / 2) => {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rotOffset + (i * Math.PI * 2) / sides;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  };

  if (st === 'circle' || st === 'ring') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.65, 0, Math.PI * 2);
    if (st === 'circle') ctx.fill();
    ctx.stroke();
    if (st === 'ring' && el.variant % 2 === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.stroke();
    }
  } else if (st === 'pill' || st === 'rounded-rect' || st === 'rect' || st === 'rect-outline') {
    const rw = s * 1.45;
    const rh = st === 'pill' ? s * 0.65 : s * 1.0;
    const rad = st === 'pill' ? rh / 2 : st === 'rounded-rect' ? Math.min(rh * 0.3, s * 0.25) : 2;
    ctx.beginPath();
    ctx.roundRect(-rw / 2, -rh / 2, rw, rh, rad);
    if (st !== 'rect-outline') ctx.fill();
    ctx.stroke();
  } else if (st === 'triangle' || st === 'right-triangle') {
    ctx.beginPath();
    if (st === 'right-triangle') {
      ctx.moveTo(-s * 0.6, -s * 0.6);
      ctx.lineTo(-s * 0.6, s * 0.6);
      ctx.lineTo(s * 0.65, s * 0.6);
    } else {
      ctx.moveTo(0, -s * 0.68);
      ctx.lineTo(s * 0.68, s * 0.56);
      ctx.lineTo(-s * 0.68, s * 0.56);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (st === 'diamond') {
    drawPolygon(4, s * 0.72, 0);
    ctx.fill();
    ctx.stroke();
  } else if (st === 'polygon') {
    drawPolygon(Math.max(5, el.sides || 6), s * 0.68);
    ctx.fill();
    ctx.stroke();
  } else if (st === 'star' || st === 'starburst') {
    const pts = st === 'starburst' ? 12 : 5 + (el.variant % 2) * 3;
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const r = i % 2 === 0 ? s * 0.72 : s * (st === 'starburst' ? 0.42 : 0.34);
      const a = (i * Math.PI) / pts - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (st === 'heart') {
    const hs = s * 0.045;
    ctx.beginPath();
    ctx.moveTo(0, 5 * hs);
    ctx.bezierCurveTo(0, -4 * hs, -16 * hs, -4 * hs, -16 * hs, 4 * hs);
    ctx.bezierCurveTo(-16 * hs, 11 * hs, 0, 15 * hs, 0, 19 * hs);
    ctx.bezierCurveTo(0, 15 * hs, 16 * hs, 11 * hs, 16 * hs, 4 * hs);
    ctx.bezierCurveTo(16 * hs, -4 * hs, 0, -4 * hs, 0, 5 * hs);
    ctx.translate(0, -s * 0.42);
    ctx.fill();
    ctx.stroke();
  } else if (st === 'crescent') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.65, 0.35 * Math.PI, 1.65 * Math.PI, false);
    ctx.arc(s * 0.24, 0, s * 0.52, 1.55 * Math.PI, 0.45 * Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (st === 'plus' || st === 'cross') {
    if (st === 'cross') ctx.rotate(Math.PI / 4);
    const arm = s * 0.22;
    const len = s * 0.68;
    ctx.beginPath();
    ctx.rect(-arm, -len, arm * 2, len * 2);
    ctx.rect(-len, -arm, len * 2, arm * 2);
    ctx.fill();
    ctx.stroke();
  } else if (st.startsWith('arrow-') || st === 'chevron') {
    if (st === 'arrow-left') ctx.rotate(Math.PI);
    if (st === 'arrow-up') ctx.rotate(-Math.PI / 2);
    if (st === 'arrow-down') ctx.rotate(Math.PI / 2);

    if (st === 'chevron') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, -s * 0.55);
      ctx.lineTo(s * 0.35, 0);
      ctx.lineTo(-s * 0.35, s * 0.55);
      ctx.strokeStyle = fill;
      ctx.lineWidth = lw * 1.8;
      ctx.stroke();
    } else if (st === 'arrow-curved') {
      ctx.beginPath();
      ctx.arc(0, s * 0.1, s * 0.55, Math.PI, 0);
      ctx.strokeStyle = fill;
      ctx.lineWidth = lw * 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.38, s * 0.02);
      ctx.lineTo(s * 0.58, s * 0.22);
      ctx.lineTo(s * 0.72, -s * 0.04);
      ctx.stroke();
    } else if (st === 'arrow-cycle') {
      ctx.strokeStyle = fill;
      ctx.lineWidth = lw * 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.55, 0.2, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.3, -s * 0.65);
      ctx.lineTo(s * 0.56, -s * 0.42);
      ctx.lineTo(s * 0.25, -s * 0.3);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-s * 0.68, -s * 0.2);
      ctx.lineTo(s * 0.2, -s * 0.2);
      ctx.lineTo(s * 0.2, -s * 0.48);
      ctx.lineTo(s * 0.72, 0);
      ctx.lineTo(s * 0.2, s * 0.48);
      ctx.lineTo(s * 0.2, s * 0.2);
      ctx.lineTo(-s * 0.68, s * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (st.startsWith('line-')) {
    ctx.strokeStyle = fill;
    ctx.lineWidth = st === 'line-bold' ? lw * 2 : lw;
    if (st === 'line-dashed') ctx.setLineDash([s * 0.22, s * 0.14]);
    if (st === 'line-dotted') ctx.setLineDash([lw, s * 0.16]);
    ctx.beginPath();
    if (st === 'line-wave') {
      for (let x = -s * 0.75; x <= s * 0.75; x += 4) {
        const y = Math.sin((x / s) * 8) * s * 0.2;
        if (x === -s * 0.75) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    } else if (st === 'line-double') {
      ctx.moveTo(-s * 0.75, -s * 0.14);
      ctx.lineTo(s * 0.75, -s * 0.14);
      ctx.moveTo(-s * 0.75, s * 0.14);
      ctx.lineTo(s * 0.75, s * 0.14);
    } else {
      ctx.moveTo(-s * 0.75, 0);
      ctx.lineTo(s * 0.75, 0);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (st.startsWith('badge-') || st.startsWith('social-') || st.startsWith('cta-')) {
    const rw = s * 1.85;
    const rh = st.includes('frame') || st.includes('card') ? s * 1.15 : s * 0.68;
    ctx.beginPath();
    ctx.roundRect(-rw / 2, -rh / 2, rw, rh, rh * 0.35);
    ctx.fillStyle = st.startsWith('cta-') ? '#EF4444' : fill;
    ctx.fill();
    ctx.stroke();
    if (el.label) {
      ctx.fillStyle = '#0B0D10';
      if (st.startsWith('cta-')) ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.max(9, Math.round(s * 0.22))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.label.slice(0, 14), 0, 0);
    }
  } else if (st.startsWith('callout-')) {
    ctx.strokeStyle = fill;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(-s * 0.55, s * 0.35, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, s * 0.25);
    ctx.lineTo(-s * 0.1, -s * 0.25);
    ctx.lineTo(s * 0.75, -s * 0.25);
    ctx.stroke();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(-s * 0.08, -s * 0.55, s * 0.85, s * 0.3);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.max(8, Math.round(s * 0.18))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((el.label || 'NOTE').slice(0, 12), 0, -s * 0.4);
  } else if (st.startsWith('hud-')) {
    ctx.strokeStyle = fill;
    ctx.lineWidth = lw * 0.85;
    if (st === 'hud-eq') {
      for (let b = -2; b <= 2; b++) {
        const bh = s * (0.28 + 0.45 * Math.abs(Math.sin(localTime * 6 + b * 1.1)));
        ctx.fillStyle = b % 2 === 0 ? fill : accent;
        ctx.fillRect(b * s * 0.26 - s * 0.08, -bh / 2, s * 0.16, bh);
      }
    } else if (st === 'hud-viewfinder') {
      const len = s * 0.28;
      const box = s * 0.68;
      [
        [-box, -box, 1, 1],
        [box, -box, -1, 1],
        [-box, box, 1, -1],
        [box, box, -1, -1],
      ].forEach(([cx, cy, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + sx * len, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + sy * len);
        ctx.stroke();
      });
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.68, 0, Math.PI * 1.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.strokeStyle = accent;
      ctx.arc(0, 0, s * 0.45, Math.PI * 0.3, Math.PI * 1.8);
      ctx.stroke();
    }
  } else if (st.startsWith('geo-')) {
    ctx.strokeStyle = fill;
    if (st === 'geo-concentric') {
      [0.7, 0.48, 0.26].forEach((r) => {
        ctx.beginPath();
        ctx.arc(0, 0, s * r, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (st === 'geo-cube') {
      drawPolygon(6, s * 0.65);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, s * 0.65);
      ctx.moveTo(0, 0);
      ctx.lineTo(s * 0.56, -s * 0.32);
      ctx.moveTo(0, 0);
      ctx.lineTo(-s * 0.56, -s * 0.32);
      ctx.stroke();
    } else {
      drawPolygon(6, s * 0.68);
      ctx.stroke();
      drawPolygon(3, s * 0.55);
      ctx.fill();
    }
  } else if (st.startsWith('bg-')) {
    const g = ctx.createLinearGradient(-s, -s, s, s);
    g.addColorStop(0, fill);
    g.addColorStop(1, accent);
    ctx.fillStyle = g;
    ctx.fillRect(-s * 0.9, -s * 0.65, s * 1.8, s * 1.3);
    if (st === 'bg-grid') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * s * 0.35, -s * 0.65);
        ctx.lineTo(i * s * 0.35, s * 0.65);
        ctx.stroke();
      }
    }
  } else if (st.startsWith('frame-')) {
    ctx.strokeStyle = fill;
    ctx.lineWidth = lw * 1.2;
    if (st === 'frame-circle') {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.68, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeRect(-s * 0.85, -s * 0.62, s * 1.7, s * 1.24);
      if (st === 'frame-viewfinder') {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(-s * 0.62, -s * 0.42, s * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (st.startsWith('icon-')) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    if (st === 'icon-play') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, -s * 0.5);
      ctx.lineTo(s * 0.55, 0);
      ctx.lineTo(-s * 0.35, s * 0.5);
      ctx.closePath();
      ctx.fill();
    } else if (st === 'icon-pause') {
      ctx.fillRect(-s * 0.38, -s * 0.48, s * 0.25, s * 0.96);
      ctx.fillRect(s * 0.13, -s * 0.48, s * 0.25, s * 0.96);
    } else if (st === 'icon-check') {
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = lw * 1.8;
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, 0);
      ctx.lineTo(-s * 0.1, s * 0.38);
      ctx.lineTo(s * 0.52, -s * 0.4);
      ctx.stroke();
    } else if (st === 'icon-bolt') {
      ctx.beginPath();
      ctx.moveTo(s * 0.1, -s * 0.68);
      ctx.lineTo(-s * 0.4, s * 0.08);
      ctx.lineTo(0, s * 0.08);
      ctx.lineTo(-s * 0.15, s * 0.68);
      ctx.lineTo(s * 0.42, -s * 0.08);
      ctx.lineTo(0, -s * 0.08);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (st.startsWith('bubble-')) {
    ctx.beginPath();
    ctx.roundRect(-s * 0.8, -s * 0.52, s * 1.6, s * 0.92, s * 0.28);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.25, s * 0.38);
    ctx.lineTo(-s * 0.45, s * 0.72);
    ctx.lineTo(s * 0.05, s * 0.38);
    ctx.closePath();
    ctx.fill();
  } else if (st.startsWith('decor-')) {
    ctx.strokeStyle = fill;
    ctx.fillStyle = accent;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2);
    ctx.stroke();
  } else if (st.startsWith('overlay-')) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 0.85);
    g.addColorStop(0, fill);
    g.addColorStop(0.5, accent);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawPolygon(5, s * 0.65);
    ctx.fill();
    ctx.stroke();
  }
}

export function renderElementThumbnail(canvas: HTMLCanvasElement, el: ElementDef) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0D1015';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  renderElementVector(ctx, el.data, Math.min(w, h) * 0.38, 0.5);
  ctx.restore();
}

function renderStickerClip(ctx: CanvasRenderingContext2D, clip: Clip, w: number, h: number, timelineTime: number) {
  const stk = clip.stickerData;
  if (!stk) return;
  const evalState = evaluateClipStateAtTime(clip, timelineTime);
  const localTime = Math.max(0, timelineTime - clip.startTime);

  let animScale = 1;
  let animRot = 0;
  let animDy = 0;
  if (stk.animationStyle === 'pulse') animScale = 1 + 0.12 * Math.sin(localTime * 6);
  else if (stk.animationStyle === 'spin') animRot = (localTime * 90) % 360;
  else if (stk.animationStyle === 'bounce') animDy = -Math.abs(Math.sin(localTime * 5)) * 18;
  else if (stk.animationStyle === 'float') animDy = Math.sin(localTime * 3) * 12;

  ctx.save();
  ctx.globalAlpha = evalState.opacity;
  ctx.globalCompositeOperation = clip.blendMode;
  ctx.translate(w / 2 + evalState.x * w, h / 2 + evalState.y * h + animDy);
  ctx.rotate(((evalState.rotation + animRot) * Math.PI) / 180);
  ctx.scale(evalState.scale * animScale, evalState.scale * animScale);

  const size = 96 * (w / 1280);
  renderElementVector(ctx, stk, size, localTime);
  ctx.restore();
}

export function renderTimelineFrame(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timelineTime: number;
  tracks: Track[];
  clips: Clip[];
  mediaAssets: MediaAsset[];
  isPlaying: boolean;
}) {
  const { ctx, width, height, timelineTime, tracks, clips, mediaAssets, isPlaying } = params;

  ctx.save();
  ctx.fillStyle = '#07090C';
  ctx.fillRect(0, 0, width, height);

  const visibleTrackMap = new Map(tracks.map((t) => [t.id, t]));
  const activeClips = clips
    .filter((c) => {
      const tr = visibleTrackMap.get(c.trackId);
      if (!tr || tr.hidden || c.hidden) return false;
      if (c.type === 'audio') return false;
      return timelineTime >= c.startTime && timelineTime <= c.startTime + c.duration;
    })
    .sort((a, b) => {
      const oa = visibleTrackMap.get(a.trackId)?.order ?? 0;
      const ob = visibleTrackMap.get(b.trackId)?.order ?? 0;
      return ob - oa;
    });

  for (const clip of activeClips) {
    if (clip.type === 'text') {
      renderTextClip(ctx, clip, width, height, timelineTime);
      continue;
    }
    if (clip.type === 'caption') {
      renderCaptionClip(ctx, clip, width, height, timelineTime);
      continue;
    }
    if (clip.type === 'sticker') {
      renderStickerClip(ctx, clip, width, height, timelineTime);
      continue;
    }
    if (clip.type === 'effect') {
      const localT = Math.max(0, timelineTime - clip.startTime);
      const evalFx = evaluateClipStateAtTime(clip, timelineTime);
      const baseFx = clip.effects[0]?.intensity ?? 100;
      const mult = baseFx > 0 ? evalFx.effectIntensity / baseFx : 1;
      applyPixelAndOverlayEffects(
        ctx,
        width,
        height,
        clip.effects,
        localT,
        clip.colorGrading,
        clip.chromaKey,
        mult,
        (evalFx.filterIntensity ?? 100) / 100
      );
      continue;
    }

    const asset = mediaAssets.find((a) => a.id === clip.mediaId);
    if (!asset) continue;

    let sourceEl: HTMLImageElement | HTMLVideoElement | null = null;
    let srcW = asset.width || width;
    let srcH = asset.height || height;

    if (asset.kind === 'video') {
      const video = getCachedVideo(asset.src);
      if (video && video.readyState >= 2) {
        const localTime = Math.max(0, timelineTime - clip.startTime);
        const mediaTarget = clip.freezeFrame
          ? clip.sourceOffset
          : clip.reversed
            ? Math.max(0, clip.sourceDuration - (clip.sourceOffset + localTime * clip.speed))
            : Math.min(clip.sourceDuration, clip.sourceOffset + localTime * clip.speed);

        if (!isPlaying || Math.abs(video.currentTime - mediaTarget) > 0.25) {
          try {
            video.currentTime = Math.max(0, Math.min(video.duration || mediaTarget, mediaTarget));
          } catch {
            // ignore seek during load
          }
        }
        sourceEl = video;
        srcW = video.videoWidth || srcW;
        srcH = video.videoHeight || srcH;
      }
    } else {
      const img = getCachedImage(asset.src);
      if (img && img.complete && img.naturalWidth > 0) {
        sourceEl = img;
        srcW = img.naturalWidth;
        srcH = img.naturalHeight;
      }
    }

    if (!sourceEl) continue;

    const evalState = evaluateClipStateAtTime(clip, timelineTime);
    const localTime = Math.max(0, timelineTime - clip.startTime);
    const filterRatio = Math.max(0, Math.min(2, (evalState.filterIntensity ?? 100) / 100));
    const baseFx = clip.effects[0]?.intensity ?? 100;
    const fxMult = baseFx > 0 ? evalState.effectIntensity / baseFx : 1;

    const { canvas: off, ctx: oCtx } = getOffscreen(width, height);
    oCtx.clearRect(0, 0, width, height);

    oCtx.save();
    oCtx.filter = buildCssFilterString(clip, evalState.exposure, evalState.saturation, evalState.blur, filterRatio);

    applyMaskClip(oCtx, clip, width, height);

    const pipScale = clip.transform.pipPreset && clip.transform.pipPreset !== 'none' ? 0.34 : 1;
    const pipX =
      clip.transform.pipPreset === 'top-left' || clip.transform.pipPreset === 'bottom-left'
        ? -0.3
        : clip.transform.pipPreset === 'top-right' || clip.transform.pipPreset === 'bottom-right'
          ? 0.3
          : 0;
    const pipY =
      clip.transform.pipPreset === 'top-left' || clip.transform.pipPreset === 'top-right'
        ? -0.28
        : clip.transform.pipPreset === 'bottom-left' || clip.transform.pipPreset === 'bottom-right'
          ? 0.28
          : 0;

    const aspectSrc = srcW / Math.max(1, srcH);
    const aspectCanvas = width / Math.max(1, height);
    let drawW = width;
    let drawH = height;
    if (aspectSrc > aspectCanvas) {
      drawH = width / aspectSrc;
    } else {
      drawW = height * aspectSrc;
    }

    const sx = clip.transform.cropLeft * srcW;
    const sy = clip.transform.cropTop * srcH;
    const sw = Math.max(10, srcW * (1 - clip.transform.cropLeft - clip.transform.cropRight));
    const sh = Math.max(10, srcH * (1 - clip.transform.cropTop - clip.transform.cropBottom));

    const stabZoom = clip.transform.stabilize > 0 ? 1 + (clip.transform.stabilize / 100) * 0.08 : 1;

    oCtx.translate(width / 2 + (evalState.x + pipX) * width, height / 2 + (evalState.y + pipY) * height);
    oCtx.rotate((evalState.rotation * Math.PI) / 180);
    oCtx.scale(
      evalState.scale * pipScale * stabZoom * (clip.transform.flipH ? -1 : 1),
      evalState.scale * pipScale * stabZoom * (clip.transform.flipV ? -1 : 1)
    );
    oCtx.drawImage(sourceEl, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
    if (clip.mask.type !== 'none') oCtx.restore();
    oCtx.restore();

    applyPixelAndOverlayEffects(
      oCtx,
      width,
      height,
      clip.effects,
      localTime,
      clip.colorGrading,
      clip.chromaKey,
      fxMult,
      filterRatio
    );

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, evalState.opacity));
    ctx.globalCompositeOperation = clip.blendMode;

    if (clip.transitionIn && localTime < clip.transitionIn.duration) {
      const p = Math.max(0, Math.min(1, localTime / clip.transitionIn.duration));
      drawWithTransition(ctx, off, width, height, clip.transitionIn, p, false);
    } else if (clip.transitionOut && localTime > clip.duration - clip.transitionOut.duration) {
      const rem = Math.max(0, clip.duration - localTime);
      const p = Math.max(0, Math.min(1, 1 - rem / clip.transitionOut.duration));
      drawWithTransition(ctx, off, width, height, clip.transitionOut, p, true);
    } else {
      ctx.drawImage(off, 0, 0);
    }

    ctx.restore();
  }

  ctx.restore();
}

export function renderCatalogThumbnail(
  canvas: HTMLCanvasElement,
  kind: 'transition' | 'effect',
  def: TransitionDef | VideoEffectDef
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, kind === 'transition' ? (def as TransitionDef).color : (def as VideoEffectDef).accentColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  if (kind === 'transition') {
    const tr = def as TransitionDef;
    if (tr.renderMode.includes('zoom')) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.25, h * 0.22, w * 0.5, h * 0.56);
    } else if (tr.renderMode.includes('slide') || tr.renderMode.includes('push')) {
      ctx.fillRect(w * 0.48, 0, w * 0.52, h);
    } else if (tr.renderMode.includes('spin') || tr.renderMode.includes('flip')) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(0.35);
      ctx.fillRect(-w * 0.25, -h * 0.25, w * 0.5, h * 0.5);
      ctx.restore();
    } else if (tr.renderMode.includes('glitch')) {
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(8, h * 0.3, w * 0.6, 5);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(w * 0.25, h * 0.58, w * 0.6, 5);
    } else {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, h * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const fx = def as VideoEffectDef;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(w * 0.35, h * 0.5, h * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fx.accentColor;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.5, h * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
}
