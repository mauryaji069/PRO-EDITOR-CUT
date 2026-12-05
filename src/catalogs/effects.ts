export type EffectRenderMode =
  | 'glitch-rgb'
  | 'glitch-slice'
  | 'glitch-vhs'
  | 'glitch-pixel'
  | 'glitch-scanline'
  | 'camera-shake'
  | 'camera-zoom'
  | 'camera-lens'
  | 'camera-drift'
  | 'light-flare'
  | 'light-glow'
  | 'light-leak'
  | 'light-rays'
  | 'light-strobe'
  | 'light-prism'
  | 'blur-gaussian'
  | 'blur-motion'
  | 'blur-radial'
  | 'blur-tilt'
  | 'blur-pixel'
  | 'distort-wave'
  | 'distort-ripple'
  | 'distort-twirl'
  | 'distort-bulge'
  | 'distort-mirror'
  | 'distort-kaleidoscope'
  | 'film-grain'
  | 'film-vintage'
  | 'film-burn'
  | 'film-scratches'
  | 'film-sepia'
  | 'film-halation'
  | 'particles-snow'
  | 'particles-rain'
  | 'particles-sparks'
  | 'particles-dust'
  | 'particles-confetti'
  | 'particles-fog'
  | 'particles-bokeh'
  | 'color-bw'
  | 'color-invert'
  | 'color-posterize'
  | 'color-solarize'
  | 'color-threshold'
  | 'color-duotone'
  | 'color-shift'
  | 'color-vignette'
  | 'color-edge'
  | 'color-emboss'
  | 'color-cartoon'
  | 'color-mosaic'
  | 'creative-echo'
  | 'creative-neon'
  | 'creative-thermal'
  | 'creative-nightvision'
  | 'creative-silhouette';

export type EffectCategory =
  | 'Blur Effects'
  | 'Glitch Effects'
  | 'Distortion Effects'
  | 'Light Effects'
  | 'Lens Effects'
  | 'Cinematic Effects'
  | 'Film Effects'
  | 'Retro Effects'
  | 'Motion Effects'
  | 'Shake Effects'
  | 'Zoom Effects'
  | 'Noise and Grain'
  | 'RGB Effects'
  | 'Chromatic Effects'
  | 'Shadow Effects'
  | 'Glow Effects'
  | 'Particle Effects'
  | 'Mask Effects'
  | 'Stylized Effects'
  | 'Special Effects';

export interface VideoEffectDef {
  id: string;
  name: string;
  category: EffectCategory;
  renderMode: EffectRenderMode;
  defaultIntensity: number;
  defaultSpeed: number;
  defaultBlur: number;
  paramA: number;
  paramB: number;
  accentColor: string;
}

type RawEffect = [string, EffectCategory, EffectRenderMode, number, number, number, string];

const RAW_EFFECTS: RawEffect[] = [
  // 1. Blur Effects (10)
  ['Gaussian Blur', 'Blur Effects', 'blur-gaussian', 14, 1.0, 10, '#93c5fd'],
  ['Motion Blur', 'Blur Effects', 'blur-motion', 18, 1.3, 12, '#60a5fa'],
  ['Radial Blur', 'Blur Effects', 'blur-radial', 20, 1.1, 12, '#818cf8'],
  ['Directional Blur', 'Blur Effects', 'blur-motion', 22, 1.0, 14, '#38bdf8'],
  ['Zoom Blur', 'Blur Effects', 'blur-radial', 24, 1.2, 14, '#0ea5e9'],
  ['Spin Blur', 'Blur Effects', 'blur-radial', 26, 1.4, 14, '#a78bfa'],
  ['Tilt Shift Blur', 'Blur Effects', 'blur-tilt', 22, 0.6, 12, '#22d3ee'],
  ['Background Depth Blur', 'Blur Effects', 'blur-tilt', 20, 0.7, 16, '#94a3b8'],
  ['Box Soft Blur', 'Blur Effects', 'blur-gaussian', 12, 1.0, 9, '#64748b'],
  ['Pixelate Blur', 'Blur Effects', 'blur-pixel', 14, 1.0, 8, '#34d399'],

  // 2. Glitch Effects (10)
  ['Digital Slice Glitch', 'Glitch Effects', 'glitch-slice', 18, 1.8, 0, '#38bdf8'],
  ['Data Corruption', 'Glitch Effects', 'glitch-slice', 24, 1.9, 0, '#f43f5e'],
  ['Pixel Block Glitch', 'Glitch Effects', 'glitch-pixel', 16, 1.5, 0, '#34d399'],
  ['Signal Interference', 'Glitch Effects', 'glitch-scanline', 15, 2.0, 0, '#fbbf24'],
  ['Horizontal Tear Glitch', 'Glitch Effects', 'glitch-slice', 22, 1.0, 0, '#06b6d4'],
  ['Vertical Shift Glitch', 'Glitch Effects', 'glitch-slice', 22, 1.3, 1, '#8b5cf6'],
  ['Cyber Matrix Glitch', 'Glitch Effects', 'glitch-slice', 26, 2.0, 0, '#14b8a6'],
  ['Datamosh Glitch', 'Glitch Effects', 'glitch-slice', 30, 1.1, 1, '#6366f1'],
  ['Pixel Sort Glitch', 'Glitch Effects', 'glitch-pixel', 28, 0.9, 1, '#f472b6'],
  ['Screen Tearing Glitch', 'Glitch Effects', 'glitch-vhs', 24, 1.7, 0, '#fb7185'],

  // 3. Distortion Effects (10)
  ['Ocean Ripple', 'Distortion Effects', 'distort-ripple', 18, 1.2, 0, '#22d3ee'],
  ['Sine Wave Warp', 'Distortion Effects', 'distort-wave', 16, 1.3, 0, '#06b6d4'],
  ['Liquid Warp', 'Distortion Effects', 'distort-wave', 26, 1.2, 1, '#22d3ee'],
  ['Vortex Twirl', 'Distortion Effects', 'distort-twirl', 22, 1.0, 0, '#a78bfa'],
  ['Center Bulge', 'Distortion Effects', 'distort-bulge', 20, 0.8, 0, '#f472b6'],
  ['Pinch Squeeze', 'Distortion Effects', 'distort-bulge', 20, 0.8, 1, '#fb7185'],
  ['Mirror Symmetry', 'Distortion Effects', 'distort-mirror', 100, 1.0, 0, '#818cf8'],
  ['Kaleidoscope Prism', 'Distortion Effects', 'distort-kaleidoscope', 6, 0.9, 0, '#e879f9'],
  ['Heat Haze Shimmer', 'Distortion Effects', 'distort-ripple', 12, 2.0, 2, '#f97316'],
  ['Rolling Shutter Skew', 'Distortion Effects', 'distort-wave', 12, 1.9, 0, '#a78bfa'],

  // 4. Light Effects (10)
  ['Sunbeam God Rays', 'Light Effects', 'light-rays', 24, 0.5, 0, '#fbbf24'],
  ['Warm Light Leak', 'Light Effects', 'light-leak', 20, 0.9, 0, '#fb923c'],
  ['Light Sweep Beam', 'Light Effects', 'light-leak', 16, 1.3, 1, '#bae6fd'],
  ['Strobe Pulse', 'Light Effects', 'light-strobe', 18, 2.5, 0, '#e2e8f0'],
  ['Camera Flash Hit', 'Light Effects', 'light-strobe', 26, 1.4, 0, '#fef9c3'],
  ['Exposure Flicker', 'Light Effects', 'light-strobe', 10, 1.9, 0, '#f59e0b'],
  ['Light Burst Nova', 'Light Effects', 'light-flare', 30, 1.5, 0, '#fef08a'],
  ['Radiant Halo', 'Light Effects', 'light-rays', 16, 0.6, 1, '#e0f2fe'],
  ['Candle Warm Wash', 'Light Effects', 'light-leak', 18, 0.6, 2, '#f59e0b'],
  ['Stage Spotlight', 'Light Effects', 'light-rays', 22, 0.7, 0, '#fde047'],

  // 5. Lens Effects (10)
  ['Anamorphic Lens Flare', 'Lens Effects', 'light-flare', 24, 0.9, 1, '#38bdf8'],
  ['Cinema Lens Flare', 'Lens Effects', 'light-flare', 18, 0.8, 0, '#facc15'],
  ['Wide Fisheye Lens', 'Lens Effects', 'camera-lens', 32, 0.6, 0, '#22d3ee'],
  ['Barrel Lens Curve', 'Lens Effects', 'camera-lens', 18, 0.6, 0, '#34d399'],
  ['Perspective Tilt Lens', 'Lens Effects', 'camera-lens', 15, 0.8, 1, '#c084fc'],
  ['Soft Portrait Lens', 'Lens Effects', 'blur-gaussian', 8, 0.5, 6, '#e2e8f0'],
  ['Macro Focus Pull', 'Lens Effects', 'blur-gaussian', 14, 1.0, 8, '#cbd5e1'],
  ['Bokeh Aperture Blur', 'Lens Effects', 'particles-bokeh', 18, 0.8, 10, '#f472b6'],
  ['Optical Lens Vignette', 'Lens Effects', 'color-vignette', 24, 0.5, 0, '#1e293b'],
  ['35mm Glass Halation', 'Lens Effects', 'film-halation', 22, 0.7, 8, '#f43f5e'],

  // 6. Cinematic Effects (10)
  ['Blockbuster Halation', 'Cinematic Effects', 'film-halation', 26, 0.7, 9, '#fb7185'],
  ['Anamorphic Matte Glow', 'Cinematic Effects', 'light-flare', 22, 0.6, 2, '#0ea5e9'],
  ['Deep Cinema Vignette', 'Cinematic Effects', 'color-vignette', 32, 0.5, 0, '#0f172a'],
  ['Dreamy Pro Mist', 'Cinematic Effects', 'light-glow', 16, 0.6, 12, '#e879f9'],
  ['Teal Duotone Drama', 'Cinematic Effects', 'color-duotone', 1, 1.0, 0, '#38bdf8'],
  ['Noir High Contrast', 'Cinematic Effects', 'color-threshold', 50, 1.0, 1, '#e2e8f0'],
  ['Cinematic Fade Veil', 'Cinematic Effects', 'film-vintage', 16, 1.0, 4, '#60a5fa'],
  ['HDR Micro Clarity', 'Cinematic Effects', 'color-emboss', 18, 1.0, 2, '#22d3ee'],
  ['Atmospheric Fog Layer', 'Cinematic Effects', 'particles-fog', 24, 0.5, 1, '#cbd5e1'],
  ['Silhouette Drama', 'Cinematic Effects', 'creative-silhouette', 24, 1.0, 0, '#0f172a'],

  // 7. Film Effects (10)
  ['35mm Film Grain', 'Film Effects', 'film-grain', 18, 1.5, 0, '#d6d3d1'],
  ['Film Burn Edge', 'Film Effects', 'film-burn', 24, 1.2, 0, '#ef4444'],
  ['Celluloid Scratches', 'Film Effects', 'film-scratches', 18, 1.6, 0, '#a8a29e'],
  ['Super 8 Reel', 'Film Effects', 'film-scratches', 22, 1.4, 1, '#eab308'],
  ['Projector Gate Weave', 'Film Effects', 'camera-shake', 6, 1.2, 1, '#ca8a04'],
  ['Projector Flicker', 'Film Effects', 'light-strobe', 15, 2.4, 0, '#fde047'],
  ['Archival Film Dust', 'Film Effects', 'particles-dust', 16, 1.1, 0, '#e7e5e4'],
  ['Kodak Warm Halation', 'Film Effects', 'film-halation', 20, 0.8, 7, '#f97316'],
  ['Silver Nitrate Wash', 'Film Effects', 'film-vintage', 18, 0.9, 2, '#fb923c'],
  ['Sepia Archive Tone', 'Film Effects', 'film-sepia', 20, 1.0, 0, '#d97706'],

  // 8. Retro Effects (10)
  ['VHS Tape Tracking', 'Retro Effects', 'glitch-vhs', 16, 1.2, 0, '#a78bfa'],
  ['CRT Television Lines', 'Retro Effects', 'glitch-scanline', 18, 1.4, 0, '#60a5fa'],
  ['Vintage 1970s Wash', 'Retro Effects', 'film-vintage', 20, 1.0, 0, '#d97706'],
  ['Old Camera Matte', 'Retro Effects', 'film-vintage', 24, 1.3, 1, '#b45309'],
  ['Arcade Scanline Grid', 'Retro Effects', 'glitch-scanline', 12, 1.0, 0, '#3b82f6'],
  ['Retro Color Bleed', 'Retro Effects', 'glitch-rgb', 16, 1.1, 1, '#fb923c'],
  ['Polaroid Matte Fade', 'Retro Effects', 'film-vintage', 14, 1.0, 3, '#78716c'],
  ['8-Bit Pixel Mosaic', 'Retro Effects', 'color-mosaic', 16, 1.0, 0, '#34d399'],
  ['1980s Synth Chromatic', 'Retro Effects', 'light-prism', 22, 1.1, 0, '#ec4899'],
  ['Warm Amber Retro Leak', 'Retro Effects', 'light-leak', 22, 1.0, 2, '#fb923c'],

  // 9. Motion Effects (10)
  ['Ghost Echo Trail', 'Motion Effects', 'creative-echo', 16, 1.2, 0, '#38bdf8'],
  ['Long Motion Trails', 'Motion Effects', 'creative-echo', 24, 1.4, 2, '#22d3ee'],
  ['Afterimage Strobe', 'Motion Effects', 'creative-echo', 18, 1.0, 3, '#f472b6'],
  ['Double Exposure Blend', 'Motion Effects', 'creative-echo', 22, 0.7, 4, '#fb923c'],
  ['Optical Flow Frame Blend', 'Motion Effects', 'blur-motion', 20, 1.1, 10, '#2dd4bf'],
  ['Smooth Camera Drift', 'Motion Effects', 'camera-drift', 12, 0.5, 0, '#60a5fa'],
  ['Parallax Float', 'Motion Effects', 'camera-drift', 10, 0.7, 0, '#2dd4bf'],
  ['Camera Roll Sway', 'Motion Effects', 'camera-drift', 16, 0.8, 1, '#60a5fa'],
  ['Time Warp Ripple', 'Motion Effects', 'distort-wave', 22, 1.8, 2, '#14b8a6'],
  ['Light Streaks Trail', 'Motion Effects', 'light-rays', 24, 1.6, 2, '#fbbf24'],

  // 10. Shake Effects (10)
  ['Action Camera Shake', 'Shake Effects', 'camera-shake', 14, 1.6, 0, '#ef4444'],
  ['Handheld Doc Shake', 'Shake Effects', 'camera-shake', 7, 0.9, 0, '#f97316'],
  ['Micro Tremor Shake', 'Shake Effects', 'camera-shake', 3, 2.2, 0, '#facc15'],
  ['Earthquake Heavy Shake', 'Shake Effects', 'camera-shake', 26, 1.8, 0, '#dc2626'],
  ['Impact Rotation Shake', 'Shake Effects', 'camera-shake', 12, 1.4, 1, '#fb923c'],
  ['High-Freq Jitter', 'Shake Effects', 'camera-shake', 9, 2.8, 0, '#fb7185'],
  ['Heartbeat Bounce Shake', 'Shake Effects', 'camera-zoom', 16, 1.5, 0, '#f43f5e'],
  ['Bass Drop Thump', 'Shake Effects', 'camera-zoom', 24, 2.1, 1, '#38bdf8'],
  ['Chaos Glitch Shake', 'Shake Effects', 'glitch-slice', 18, 2.4, 0, '#a855f7'],
  ['Explosion Shock Shake', 'Shake Effects', 'camera-shake', 30, 2.2, 1, '#f97316'],

  // 11. Zoom Effects (10)
  ['Zoom Pulse Beat', 'Zoom Effects', 'camera-zoom', 24, 2.0, 2, '#0ea5e9'],
  ['Dolly Zoom Vertigo', 'Zoom Effects', 'camera-zoom', 22, 0.7, 1, '#818cf8'],
  ['Punch Zoom Shake', 'Zoom Effects', 'camera-zoom', 18, 1.7, 0, '#38bdf8'],
  ['Smooth Breathing Zoom', 'Zoom Effects', 'camera-zoom', 10, 0.6, 0, '#34d399'],
  ['Crash Zoom Pulse', 'Zoom Effects', 'camera-zoom', 28, 2.4, 2, '#f43f5e'],
  ['Radial Speed Zoom', 'Zoom Effects', 'blur-radial', 22, 1.6, 10, '#22d3ee'],
  ['Warp Tunnel Zoom', 'Zoom Effects', 'blur-radial', 26, 1.8, 14, '#a78bfa'],
  ['Lens Push Zoom', 'Zoom Effects', 'camera-lens', 20, 0.9, 1, '#60a5fa'],
  ['Elastic Snap Zoom', 'Zoom Effects', 'camera-zoom', 20, 1.9, 1, '#facc15'],
  ['Slow Creep In', 'Zoom Effects', 'camera-zoom', 8, 0.4, 0, '#cbd5e1'],

  // 12. Noise and Grain (10)
  ['Fine Cinema Grain', 'Noise and Grain', 'film-grain', 12, 1.2, 0, '#e2e8f0'],
  ['Heavy Analog Noise', 'Noise and Grain', 'film-grain', 26, 2.0, 0, '#78716c'],
  ['Digital Sensor Static', 'Noise and Grain', 'glitch-pixel', 14, 2.4, 0, '#cbd5e1'],
  ['TV Snow Static', 'Noise and Grain', 'glitch-pixel', 22, 2.2, 0, '#94a3b8'],
  ['Monochrome Grit', 'Noise and Grain', 'film-grain', 24, 1.8, 1, '#64748b'],
  ['Ambient Dust Specks', 'Noise and Grain', 'particles-dust', 12, 0.6, 0, '#cbd5e1'],
  ['Floating Ash Grain', 'Noise and Grain', 'particles-dust', 18, 0.9, 3, '#78716c'],
  ['Night Vision Noise', 'Noise and Grain', 'creative-nightvision', 20, 1.5, 0, '#22c55e'],
  ['Chroma Color Noise', 'Noise and Grain', 'glitch-pixel', 18, 2.0, 1, '#f472b6'],
  ['Gritty Documentary Grain', 'Noise and Grain', 'film-grain', 20, 1.4, 1, '#94a3b8'],

  // 13. RGB Effects (10)
  ['RGB Split Glitch', 'RGB Effects', 'glitch-rgb', 14, 1.4, 0, '#22d3ee'],
  ['RGB Wide Separation', 'RGB Effects', 'glitch-rgb', 28, 1.2, 0, '#ef4444'],
  ['RGB Channel Cycle', 'RGB Effects', 'glitch-rgb', 20, 1.6, 1, '#10b981'],
  ['RGB Beat Pulse', 'RGB Effects', 'glitch-rgb', 20, 2.0, 0, '#f43f5e'],
  ['RGB Scan Ghost', 'RGB Effects', 'glitch-rgb', 22, 1.5, 2, '#38bdf8'],
  ['RGB Diagonal Shift', 'RGB Effects', 'glitch-rgb', 24, 1.3, 1, '#a855f7'],
  ['RGB Strobe Flash', 'RGB Effects', 'glitch-rgb', 30, 2.4, 2, '#facc15'],
  ['RGB Invert Flash', 'RGB Effects', 'color-invert', 90, 1.6, 1, '#e2e8f0'],
  ['RGB Hue Pulse', 'RGB Effects', 'color-shift', 120, 2.2, 4, '#e879f9'],
  ['RGB Neon Fringe', 'RGB Effects', 'creative-neon', 24, 1.2, 0, '#22d3ee'],

  // 14. Chromatic Effects (10)
  ['Chromatic Aberration', 'Chromatic Effects', 'glitch-rgb', 18, 0.8, 0, '#ec4899'],
  ['Prism Rainbow Split', 'Chromatic Effects', 'light-prism', 24, 1.1, 0, '#f472b6'],
  ['Chromatic Edge Warp', 'Chromatic Effects', 'glitch-rgb', 22, 1.3, 1, '#ec4899'],
  ['Rainbow Flare Streak', 'Chromatic Effects', 'light-prism', 26, 1.2, 1, '#c084fc'],
  ['Spectrum Hue Shift', 'Chromatic Effects', 'color-shift', 90, 1.2, 1, '#fb923c'],
  ['Colorize Spectrum', 'Chromatic Effects', 'color-shift', 180, 1.0, 0, '#22d3ee'],
  ['Psychedelic Saturation', 'Chromatic Effects', 'color-shift', 60, 1.0, 2, '#f43f5e'],
  ['Duotone Cyber Split', 'Chromatic Effects', 'color-duotone', 2, 1.0, 0, '#a78bfa'],
  ['Solarize Chromatic', 'Chromatic Effects', 'color-solarize', 128, 1.0, 0, '#facc15'],
  ['Infrared Color Shift', 'Chromatic Effects', 'creative-thermal', 22, 0.9, 2, '#ec4899'],

  // 15. Shadow Effects (10)
  ['Dark Edge Vignette', 'Shadow Effects', 'color-vignette', 28, 0.5, 0, '#334155'],
  ['Deep Noir Shadows', 'Shadow Effects', 'color-vignette', 42, 0.5, 1, '#09090b'],
  ['Shadow Silhouette Cut', 'Shadow Effects', 'creative-silhouette', 26, 1.0, 0, '#1e293b'],
  ['Ink Threshold Shadow', 'Shadow Effects', 'color-threshold', 128, 1.0, 0, '#f8fafc'],
  ['Low-Key Mood Mist', 'Shadow Effects', 'particles-fog', 18, 0.6, 1, '#475569'],
  ['Emboss Relief Shadow', 'Shadow Effects', 'color-emboss', 24, 1.0, 0, '#94a3b8'],
  ['Crisp Edge Shadow', 'Shadow Effects', 'color-edge', 20, 1.0, 0, '#64748b'],
  ['Smoky Dark Haze', 'Shadow Effects', 'particles-fog', 22, 0.7, 0, '#334155'],
  ['Soft Shadow Matte', 'Shadow Effects', 'film-vintage', 14, 1.0, 2, '#52525b'],
  ['Spotlight Shadow Falloff', 'Shadow Effects', 'color-vignette', 35, 0.8, 1, '#1e293b'],

  // 16. Glow Effects (10)
  ['Soft Golden Glow', 'Glow Effects', 'light-glow', 16, 0.7, 6, '#fef08a'],
  ['Neon Cyber Glow', 'Glow Effects', 'light-glow', 24, 1.1, 10, '#22d3ee'],
  ['Orton Dream Bloom', 'Glow Effects', 'light-glow', 20, 0.6, 12, '#ffffff'],
  ['Electric Blue Glow', 'Glow Effects', 'light-glow', 28, 1.8, 10, '#0ea5e9'],
  ['Glow Beat Pulse', 'Glow Effects', 'light-glow', 22, 1.8, 10, '#facc15'],
  ['Neon Edge Outline', 'Glow Effects', 'creative-neon', 20, 1.0, 1, '#38bdf8'],
  ['Electric Contour Glow', 'Glow Effects', 'creative-neon', 28, 1.9, 2, '#38bdf8'],
  ['Pastel Mist Glow', 'Glow Effects', 'light-glow', 12, 0.5, 8, '#fde68a'],
  ['Highlight Bloom Veil', 'Glow Effects', 'light-glow', 22, 0.8, 14, '#bae6fd'],
  ['Starlight Glow Aura', 'Glow Effects', 'light-rays', 20, 0.9, 8, '#fef08a'],

  // 17. Particle Effects (10)
  ['Winter Snowfall', 'Particle Effects', 'particles-snow', 22, 1.0, 0, '#f8fafc'],
  ['Heavy Storm Rain', 'Particle Effects', 'particles-rain', 24, 2.2, 0, '#60a5fa'],
  ['Floating Fire Sparks', 'Particle Effects', 'particles-sparks', 24, 1.8, 0, '#f97316'],
  ['Glowing Fireflies', 'Particle Effects', 'particles-sparks', 16, 0.9, 1, '#fde047'],
  ['Celebration Confetti', 'Particle Effects', 'particles-confetti', 24, 1.4, 0, '#f472b6'],
  ['Golden Bokeh Orbs', 'Particle Effects', 'particles-bokeh', 20, 0.8, 0, '#fbbf24'],
  ['Cinema Dust Float', 'Particle Effects', 'particles-dust', 20, 1.1, 1, '#bae6fd'],
  ['Cyan Magic Dust', 'Particle Effects', 'particles-dust', 22, 1.0, 2, '#38bdf8'],
  ['Bubble Float Bokeh', 'Particle Effects', 'particles-bokeh', 18, 1.1, 1, '#22d3ee'],
  ['Ember Spark Burst', 'Particle Effects', 'particles-sparks', 30, 2.0, 3, '#ef4444'],

  // 18. Mask Effects (10)
  ['Circle Focus Vignette', 'Mask Effects', 'color-vignette', 32, 0.6, 0, '#38bdf8'],
  ['Radial Spotlight Mask', 'Mask Effects', 'light-rays', 20, 0.7, 1, '#fde047'],
  ['Tilt-Shift Strip Mask', 'Mask Effects', 'blur-tilt', 24, 0.6, 14, '#22d3ee'],
  ['Split Mirror Mask', 'Mask Effects', 'distort-mirror', 90, 1.0, 0, '#818cf8'],
  ['Kaleidoscope Facet Mask', 'Mask Effects', 'distort-kaleidoscope', 8, 1.2, 0, '#e879f9'],
  ['Horizontal Scan Mask', 'Mask Effects', 'glitch-scanline', 18, 1.0, 0, '#60a5fa'],
  ['Luma Silhouette Cutout', 'Mask Effects', 'creative-silhouette', 28, 1.0, 0, '#0f172a'],
  ['Bottom Fog Fade Mask', 'Mask Effects', 'particles-fog', 24, 0.5, 1, '#cbd5e1'],
  ['Soft Oval Iris Mask', 'Mask Effects', 'color-vignette', 36, 0.5, 2, '#1e293b'],
  ['Edge Contour Mask', 'Mask Effects', 'color-edge', 24, 1.0, 0, '#38bdf8'],

  // 19. Stylized Effects (10)
  ['Comic Cartoon Cel', 'Stylized Effects', 'color-cartoon', 18, 1.0, 0, '#facc15'],
  ['Charcoal Pencil Sketch', 'Stylized Effects', 'color-edge', 28, 1.0, 1, '#f8fafc'],
  ['Watercolor Wash', 'Stylized Effects', 'color-cartoon', 24, 1.0, 1, '#f472b6'],
  ['Impasto Oil Paint', 'Stylized Effects', 'color-posterize', 8, 1.0, 1, '#fb923c'],
  ['Pop Art Posterize', 'Stylized Effects', 'color-posterize', 6, 1.0, 0, '#f472b6'],
  ['Blueprint Edge Lines', 'Stylized Effects', 'color-edge', 24, 1.0, 0, '#38bdf8'],
  ['Stone Carved Emboss', 'Stylized Effects', 'color-emboss', 24, 1.0, 0, '#94a3b8'],
  ['Stained Glass Mosaic', 'Stylized Effects', 'color-mosaic', 14, 1.0, 0, '#34d399'],
  ['Graphic Novel Ink', 'Stylized Effects', 'color-threshold', 48, 1.0, 1, '#f8fafc'],
  ['X-Ray Negative', 'Stylized Effects', 'color-invert', 100, 1.0, 0, '#e2e8f0'],

  // 20. Special Effects (10)
  ['Thermal Heat Vision', 'Special Effects', 'creative-thermal', 24, 1.0, 0, '#ef4444'],
  ['Predator Infrared', 'Special Effects', 'creative-thermal', 28, 1.2, 1, '#f97316'],
  ['Military Night Vision', 'Special Effects', 'creative-nightvision', 24, 1.4, 0, '#22c55e'],
  ['Cyberpunk Hologram', 'Special Effects', 'glitch-scanline', 20, 1.8, 1, '#22d3ee'],
  ['Solarized Eclipse', 'Special Effects', 'color-solarize', 128, 1.0, 0, '#facc15'],
  ['Lightning Strobe Strike', 'Special Effects', 'light-strobe', 30, 2.8, 0, '#bae6fd'],
  ['Time Freeze Echo', 'Special Effects', 'creative-echo', 14, 0.4, 5, '#60a5fa'],
  ['Liquid Morph Dream', 'Special Effects', 'distort-ripple', 24, 1.4, 1, '#c084fc'],
  ['Black & White Classic', 'Special Effects', 'color-bw', 100, 1.0, 0, '#94a3b8'],
  ['Tritone Neon Split', 'Special Effects', 'color-duotone', 2, 1.1, 0, '#a78bfa'],
];

export const EFFECTS_CATALOG: VideoEffectDef[] = RAW_EFFECTS.map((item, idx) => {
  const [name, category, renderMode, paramA, defaultSpeed, defaultBlur, accentColor] = item;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return {
    id: `fx-${idx + 1}-${slug}`,
    name,
    category,
    renderMode,
    defaultIntensity: 75,
    defaultSpeed,
    defaultBlur,
    paramA,
    paramB: (idx % 5) + 1,
    accentColor,
  };
});

export const EFFECT_CATEGORIES: Array<'All' | EffectCategory> = [
  'All',
  'Blur Effects',
  'Glitch Effects',
  'Distortion Effects',
  'Light Effects',
  'Lens Effects',
  'Cinematic Effects',
  'Film Effects',
  'Retro Effects',
  'Motion Effects',
  'Shake Effects',
  'Zoom Effects',
  'Noise and Grain',
  'RGB Effects',
  'Chromatic Effects',
  'Shadow Effects',
  'Glow Effects',
  'Particle Effects',
  'Mask Effects',
  'Stylized Effects',
  'Special Effects',
];
