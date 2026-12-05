export type TransitionRenderMode =
  | 'fade'
  | 'dip-color'
  | 'luma'
  | 'gradient-wipe'
  | 'zoom-in'
  | 'zoom-out'
  | 'zoom-blur'
  | 'zoom-elastic'
  | 'slide'
  | 'push'
  | 'diagonal-slide'
  | 'split-slide'
  | 'curtain'
  | 'spin'
  | 'flip-3d'
  | 'twirl'
  | 'glitch-rgb'
  | 'glitch-slice'
  | 'glitch-vhs'
  | 'glitch-pixel'
  | 'blur-gaussian'
  | 'blur-radial'
  | 'blur-directional'
  | 'whip-pan'
  | 'camera-shake'
  | 'flash'
  | 'light-leak'
  | 'lens-flare'
  | 'cube-3d'
  | 'page-turn'
  | 'door-open'
  | 'liquid-wave'
  | 'shatter'
  | 'shape-wipe'
  | 'film-burn'
  | 'split-screen'
  | 'iris-reveal'
  | 'speed-warp'
  | 'mirror';

export type TransitionCategory =
  | 'Basic Transitions'
  | 'Fade Transitions'
  | 'Slide Transitions'
  | 'Push Transitions'
  | 'Zoom Transitions'
  | 'Spin Transitions'
  | 'Wipe Transitions'
  | 'Blur Transitions'
  | 'Glitch Transitions'
  | 'Distortion Transitions'
  | 'Light Transitions'
  | 'Film Transitions'
  | 'Camera Transitions'
  | 'Motion Transitions'
  | 'Shape Transitions'
  | 'Mask Transitions'
  | 'Cinematic Transitions'
  | 'Retro Transitions'
  | 'Creative Transitions'
  | 'Special Transitions';

export interface TransitionDef {
  id: string;
  name: string;
  category: TransitionCategory;
  renderMode: TransitionRenderMode;
  defaultDirection: 'left' | 'right' | 'up' | 'down' | 'in' | 'out';
  defaultDuration: number;
  supportsDirection: boolean;
  supportsReverse: boolean;
  paramA: number;
  paramB: number;
  color: string;
}

type RawTransition = [
  string,
  TransitionCategory,
  TransitionRenderMode,
  TransitionDef['defaultDirection'],
  number,
  number,
  string
];

const RAW_TRANSITIONS: RawTransition[] = [
  // 1. Basic Transitions (10)
  ['Hard Cut', 'Basic Transitions', 'fade', 'in', 9, 0, '#f43f5e'],
  ['Cross Dissolve', 'Basic Transitions', 'fade', 'in', 1, 0.2, '#60a5fa'],
  ['Smooth Blend', 'Basic Transitions', 'fade', 'in', 0.85, 0.5, '#34d399'],
  ['Soft Dissolve', 'Basic Transitions', 'blur-gaussian', 'in', 0.6, 0.4, '#94a3b8'],
  ['Luma Mix', 'Basic Transitions', 'luma', 'in', 1.4, 0.3, '#a78bfa'],
  ['Additive Dissolve', 'Basic Transitions', 'flash', 'in', 0.9, 0.4, '#bae6fd'],
  ['Non-Additive Mix', 'Basic Transitions', 'luma', 'out', 1.2, 0.5, '#38bdf8'],
  ['Clean Wipe Cut', 'Basic Transitions', 'gradient-wipe', 'left', 1.1, 0.2, '#22d3ee'],
  ['Split Cut', 'Basic Transitions', 'split-slide', 'left', 1.5, 0.4, '#818cf8'],
  ['Mirror Cut', 'Basic Transitions', 'mirror', 'in', 1.2, 0.5, '#c084fc'],

  // 2. Fade Transitions (10)
  ['Fade In', 'Fade Transitions', 'fade', 'in', 1, 0, '#38bdf8'],
  ['Fade Out', 'Fade Transitions', 'fade', 'out', 1, 1, '#38bdf8'],
  ['Dip to Black', 'Fade Transitions', 'dip-color', 'in', 1, 0, '#050507'],
  ['Dip to White', 'Fade Transitions', 'dip-color', 'in', 1, 0, '#f8fafc'],
  ['Luma Fade', 'Fade Transitions', 'luma', 'in', 1.5, 0.3, '#a78bfa'],
  ['Alpha Fade', 'Fade Transitions', 'fade', 'in', 1.3, 0.1, '#22d3ee'],
  ['Flash Fade', 'Fade Transitions', 'flash', 'in', 0.7, 0.5, '#fef08a'],
  ['Color Dip Fade', 'Fade Transitions', 'dip-color', 'in', 1, 0.3, '#0ea5e9'],
  ['Blur Fade', 'Fade Transitions', 'blur-gaussian', 'in', 1.4, 0.6, '#818cf8'],
  ['Slow Motion Fade', 'Fade Transitions', 'fade', 'in', 0.6, 0.7, '#60a5fa'],

  // 3. Slide Transitions (10)
  ['Slide Left', 'Slide Transitions', 'slide', 'left', 1, 0, '#38bdf8'],
  ['Slide Right', 'Slide Transitions', 'slide', 'right', 1, 0, '#38bdf8'],
  ['Slide Up', 'Slide Transitions', 'slide', 'up', 1, 0, '#0ea5e9'],
  ['Slide Down', 'Slide Transitions', 'slide', 'down', 1, 0, '#0ea5e9'],
  ['Diagonal Slide', 'Slide Transitions', 'diagonal-slide', 'left', 1.2, 1, '#34d399'],
  ['Smooth Slide', 'Slide Transitions', 'slide', 'left', 1.1, 0.5, '#10b981'],
  ['Elastic Slide', 'Slide Transitions', 'slide', 'left', 1.5, 1.2, '#fb923c'],
  ['Split Slide', 'Slide Transitions', 'split-slide', 'left', 2, 0.5, '#a78bfa'],
  ['Multi-Panel Slide', 'Slide Transitions', 'split-slide', 'up', 4, 0.7, '#818cf8'],
  ['Curtain Slide', 'Slide Transitions', 'curtain', 'out', 1.2, 0.5, '#fb7185'],

  // 4. Push Transitions (10)
  ['Push Left', 'Push Transitions', 'push', 'left', 1, 0, '#22d3ee'],
  ['Push Right', 'Push Transitions', 'push', 'right', 1, 0, '#22d3ee'],
  ['Push Up', 'Push Transitions', 'push', 'up', 1, 0, '#06b6d4'],
  ['Push Down', 'Push Transitions', 'push', 'down', 1, 0, '#06b6d4'],
  ['Fast Push', 'Push Transitions', 'push', 'right', 1.8, 0.8, '#f59e0b'],
  ['Bounce Push', 'Push Transitions', 'push', 'left', 1.4, 1.3, '#f472b6'],
  ['Parallax Push', 'Push Transitions', 'push', 'left', 1.4, 0.6, '#38bdf8'],
  ['Perspective Push', 'Push Transitions', 'flip-3d', 'left', 1.5, 0.7, '#c084fc'],
  ['Match Cut Push', 'Push Transitions', 'push', 'left', 1.6, 0.4, '#22d3ee'],
  ['Page Push', 'Push Transitions', 'page-turn', 'left', 1.2, 0.4, '#60a5fa'],

  // 5. Zoom Transitions (10)
  ['Zoom In', 'Zoom Transitions', 'zoom-in', 'in', 1.8, 0, '#38bdf8'],
  ['Zoom Out', 'Zoom Transitions', 'zoom-out', 'out', 1.8, 0, '#0ea5e9'],
  ['Quick Crash Zoom', 'Zoom Transitions', 'zoom-in', 'in', 3.6, 0.9, '#f43f5e'],
  ['Smooth Zoom', 'Zoom Transitions', 'zoom-in', 'in', 1.5, 0.6, '#34d399'],
  ['Zoom Blur', 'Zoom Transitions', 'zoom-blur', 'in', 2.2, 0.8, '#a78bfa'],
  ['Bounce Zoom', 'Zoom Transitions', 'zoom-elastic', 'in', 2.2, 1.0, '#f472b6'],
  ['Elastic Zoom', 'Zoom Transitions', 'zoom-elastic', 'out', 2.5, 1.2, '#e879f9'],
  ['Infinite Tunnel Zoom', 'Zoom Transitions', 'zoom-in', 'in', 5.0, 0.8, '#2dd4bf'],
  ['Dolly Pull Zoom', 'Zoom Transitions', 'zoom-out', 'in', 2.1, 0.9, '#4ade80'],
  ['Velocity Speed Zoom', 'Zoom Transitions', 'speed-warp', 'in', 3.4, 0.6, '#f97316'],

  // 6. Spin Transitions (10)
  ['Spin Left', 'Spin Transitions', 'spin', 'left', 1, 0.5, '#f59e0b'],
  ['Spin Right', 'Spin Transitions', 'spin', 'right', 1, 0.5, '#f59e0b'],
  ['360 Degree Spin', 'Spin Transitions', 'spin', 'right', 2, 0.8, '#fb923c'],
  ['Double 720 Spin', 'Spin Transitions', 'spin', 'left', 4, 0.9, '#f97316'],
  ['Fast Velocity Spin', 'Spin Transitions', 'spin', 'right', 2.5, 1.0, '#ef4444'],
  ['Smooth Gentle Spin', 'Spin Transitions', 'spin', 'left', 0.75, 0.3, '#eab308'],
  ['Barrel Roll Spin', 'Spin Transitions', 'spin', 'right', 1.8, 1.1, '#22d3ee'],
  ['Vortex Twirl Spin', 'Spin Transitions', 'twirl', 'right', 2.5, 0.8, '#c084fc'],
  ['Spiral Galaxy Spin', 'Spin Transitions', 'twirl', 'left', 3.5, 1.0, '#e879f9'],
  ['Perspective Cube Spin', 'Spin Transitions', 'cube-3d', 'right', 1.9, 0.8, '#f472b6'],

  // 7. Wipe Transitions (10)
  ['Linear Gradient Wipe', 'Wipe Transitions', 'gradient-wipe', 'left', 1.2, 0.25, '#fb7185'],
  ['Right-to-Left Wipe', 'Wipe Transitions', 'gradient-wipe', 'right', 1.4, 0.3, '#38bdf8'],
  ['Vertical Top Wipe', 'Wipe Transitions', 'gradient-wipe', 'up', 1.3, 0.3, '#0ea5e9'],
  ['Vertical Bottom Wipe', 'Wipe Transitions', 'gradient-wipe', 'down', 1.3, 0.3, '#22d3ee'],
  ['Barn Door Open Wipe', 'Wipe Transitions', 'curtain', 'out', 1.3, 0.6, '#34d399'],
  ['Barn Door Close Wipe', 'Wipe Transitions', 'curtain', 'in', 1.3, 0.6, '#10b981'],
  ['Clock Radial Wipe', 'Wipe Transitions', 'iris-reveal', 'in', 1.4, 0.5, '#60a5fa'],
  ['Object Sweep Wipe', 'Wipe Transitions', 'gradient-wipe', 'left', 1.7, 0.8, '#14b8a6'],
  ['Mask Feather Wipe', 'Wipe Transitions', 'gradient-wipe', 'right', 1.5, 0.6, '#c084fc'],
  ['Split Curtain Wipe', 'Wipe Transitions', 'split-screen', 'left', 2.0, 0.5, '#f59e0b'],

  // 8. Blur Transitions (10)
  ['Gaussian Blur Mix', 'Blur Transitions', 'blur-gaussian', 'in', 20, 0.8, '#93c5fd'],
  ['Directional Motion Blur', 'Blur Transitions', 'blur-directional', 'left', 18, 0.7, '#60a5fa'],
  ['Radial Spin Blur', 'Blur Transitions', 'blur-radial', 'in', 22, 0.85, '#818cf8'],
  ['Fast Whip Blur', 'Blur Transitions', 'blur-directional', 'right', 24, 0.9, '#38bdf8'],
  ['Zoom Blur Warp', 'Blur Transitions', 'zoom-blur', 'in', 26, 0.95, '#0ea5e9'],
  ['Out of Focus Pull', 'Blur Transitions', 'blur-gaussian', 'out', 28, 0.9, '#64748b'],
  ['Soft Lens Blur', 'Blur Transitions', 'blur-gaussian', 'out', 16, 0.6, '#c084fc'],
  ['Dreamy Blur Dissolve', 'Blur Transitions', 'blur-gaussian', 'in', 18, 0.7, '#34d399'],
  ['Vertical Speed Blur', 'Blur Transitions', 'blur-directional', 'up', 30, 0.8, '#22d3ee'],
  ['Gentle Focus Rack', 'Blur Transitions', 'blur-gaussian', 'in', 12, 0.4, '#2dd4bf'],

  // 9. Glitch Transitions (10)
  ['Digital Slice Glitch', 'Glitch Transitions', 'glitch-slice', 'left', 8, 0.8, '#22d3ee'],
  ['RGB Split Glitch', 'Glitch Transitions', 'glitch-rgb', 'left', 24, 0.9, '#f43f5e'],
  ['VHS Tracking Glitch', 'Glitch Transitions', 'glitch-vhs', 'left', 12, 0.7, '#a78bfa'],
  ['Pixel Block Glitch', 'Glitch Transitions', 'glitch-pixel', 'in', 16, 0.8, '#34d399'],
  ['Data Corruption Tear', 'Glitch Transitions', 'glitch-slice', 'right', 14, 1.0, '#fb7185'],
  ['Signal Drop Break', 'Glitch Transitions', 'glitch-vhs', 'down', 10, 0.6, '#facc15'],
  ['Chromatic Split Cut', 'Glitch Transitions', 'glitch-rgb', 'right', 32, 0.85, '#ec4899'],
  ['Cyberpunk Noise Cut', 'Glitch Transitions', 'glitch-rgb', 'in', 28, 1.0, '#14b8a6'],
  ['Scanline Tear', 'Glitch Transitions', 'glitch-vhs', 'left', 15, 0.8, '#3b82f6'],
  ['RGB Flash Glitch', 'Glitch Transitions', 'glitch-rgb', 'out', 35, 1.0, '#f43f5e'],

  // 10. Distortion Transitions (10)
  ['Liquid Wave Morph', 'Distortion Transitions', 'liquid-wave', 'left', 2.2, 0.8, '#22d3ee'],
  ['Water Ripple Cut', 'Distortion Transitions', 'liquid-wave', 'in', 2.8, 0.75, '#0ea5e9'],
  ['Elastic Melt', 'Distortion Transitions', 'liquid-wave', 'down', 2.5, 0.9, '#fb923c'],
  ['Glass Shatter Break', 'Distortion Transitions', 'shatter', 'left', 3.0, 1.0, '#bae6fd'],
  ['Crystal Fragment Shatter', 'Distortion Transitions', 'shatter', 'out', 2.4, 0.95, '#38bdf8'],
  ['Mirror Fold', 'Distortion Transitions', 'mirror', 'in', 1.5, 0.8, '#818cf8'],
  ['Swirl Vortex Morph', 'Distortion Transitions', 'twirl', 'in', 1.8, 0.7, '#e879f9'],
  ['Paper Tear Strip', 'Distortion Transitions', 'split-slide', 'down', 2.2, 0.8, '#e2e8f0'],
  ['Shockwave Stretch', 'Distortion Transitions', 'liquid-wave', 'right', 2.0, 0.8, '#2dd4bf'],
  ['Particle Dissolve Burst', 'Distortion Transitions', 'shatter', 'in', 1.8, 0.8, '#facc15'],

  // 11. Light Transitions (10)
  ['White Exposure Flash', 'Light Transitions', 'flash', 'in', 1, 0.9, '#ffffff'],
  ['Camera Paparazzi Flash', 'Light Transitions', 'flash', 'in', 1.8, 1.0, '#fef9c3'],
  ['Strobe Club Flash', 'Light Transitions', 'flash', 'out', 4, 0.85, '#e0f2fe'],
  ['Amber Light Leak', 'Light Transitions', 'light-leak', 'left', 1.5, 0.85, '#fb923c'],
  ['Golden Lens Flare', 'Light Transitions', 'lens-flare', 'right', 1.8, 0.9, '#facc15'],
  ['Neon Cyan Flash', 'Light Transitions', 'flash', 'in', 2.0, 0.9, '#22d3ee'],
  ['Light Beam Sweep', 'Light Transitions', 'gradient-wipe', 'right', 1.6, 0.8, '#fef08a'],
  ['Soft Glow Bloom', 'Light Transitions', 'light-leak', 'in', 1.4, 0.7, '#38bdf8'],
  ['Lightning Bolt Flash', 'Light Transitions', 'flash', 'out', 5, 1.0, '#bae6fd'],
  ['Prism Rainbow Leak', 'Light Transitions', 'glitch-rgb', 'in', 18, 0.95, '#f472b6'],

  // 12. Film Transitions (10)
  ['35mm Film Dissolve', 'Film Transitions', 'luma', 'in', 1.2, 0.4, '#f59e0b'],
  ['Celluloid Film Burn', 'Film Transitions', 'film-burn', 'in', 2.0, 0.9, '#f97316'],
  ['Fire Ember Burn', 'Film Transitions', 'film-burn', 'up', 2.5, 0.95, '#ef4444'],
  ['Film Reel Drop', 'Film Transitions', 'slide', 'down', 2.4, 0.8, '#f59e0b'],
  ['Projector Flicker Cut', 'Film Transitions', 'flash', 'in', 2.5, 0.8, '#fef08a'],
  ['Vintage Frame Burn', 'Film Transitions', 'film-burn', 'out', 3.0, 0.75, '#d97706'],
  ['Ink Matte Wash', 'Film Transitions', 'luma', 'in', 2.0, 0.9, '#1e293b'],
  ['Smoke Veil Dissolve', 'Film Transitions', 'blur-gaussian', 'in', 2.1, 0.75, '#94a3b8'],
  ['Silver Halide Dip', 'Film Transitions', 'dip-color', 'in', 1.4, 0.6, '#334155'],
  ['Anamorphic Reel Cut', 'Film Transitions', 'lens-flare', 'left', 1.6, 0.8, '#38bdf8'],

  // 13. Camera Transitions (10)
  ['Whip Pan Left', 'Camera Transitions', 'whip-pan', 'left', 2.4, 0.9, '#f59e0b'],
  ['Whip Pan Right', 'Camera Transitions', 'whip-pan', 'right', 2.4, 0.9, '#f59e0b'],
  ['Whip Pan Up', 'Camera Transitions', 'whip-pan', 'up', 2.4, 0.9, '#fb923c'],
  ['Whip Pan Down', 'Camera Transitions', 'whip-pan', 'down', 2.4, 0.9, '#fb923c'],
  ['Action Camera Shake', 'Camera Transitions', 'camera-shake', 'in', 18, 0.9, '#ef4444'],
  ['Handheld Doc Shake', 'Camera Transitions', 'camera-shake', 'out', 10, 0.6, '#f97316'],
  ['Dolly Push In', 'Camera Transitions', 'zoom-in', 'in', 1.6, 0.3, '#34d399'],
  ['Dolly Pull Out', 'Camera Transitions', 'zoom-out', 'out', 1.6, 0.3, '#10b981'],
  ['Snap Whip Pan', 'Camera Transitions', 'whip-pan', 'right', 3.2, 1.0, '#f43f5e'],
  ['Camera Tilt Cut', 'Camera Transitions', 'slide', 'up', 1.2, 0.5, '#818cf8'],

  // 14. Motion Transitions (10)
  ['Speed Ramp Warp', 'Motion Transitions', 'speed-warp', 'in', 2.5, 0.8, '#f97316'],
  ['Velocity Rush', 'Motion Transitions', 'speed-warp', 'right', 3.0, 0.9, '#fb923c'],
  ['Hyperlapse Burst', 'Motion Transitions', 'zoom-blur', 'out', 3.5, 0.95, '#f43f5e'],
  ['Acceleration Cut', 'Motion Transitions', 'speed-warp', 'left', 2.6, 0.8, '#22d3ee'],
  ['Deceleration Glide', 'Motion Transitions', 'speed-warp', 'out', 1.8, 0.6, '#34d399'],
  ['Motion Match Cut', 'Motion Transitions', 'speed-warp', 'left', 2.2, 0.8, '#22d3ee'],
  ['Invisible Whip Cut', 'Motion Transitions', 'whip-pan', 'left', 2.0, 0.7, '#94a3b8'],
  ['Beat Sync Punch', 'Motion Transitions', 'zoom-elastic', 'in', 2.8, 0.9, '#f43f5e'],
  ['Motion Warp Glide', 'Motion Transitions', 'liquid-wave', 'in', 2.4, 0.85, '#a78bfa'],
  ['Snap Elastic Pop', 'Motion Transitions', 'zoom-elastic', 'in', 3.2, 0.4, '#facc15'],

  // 15. Shape Transitions (10)
  ['Circle Iris Wipe', 'Shape Transitions', 'iris-reveal', 'in', 1.0, 0.5, '#34d399'],
  ['Heart Shape Wipe', 'Shape Transitions', 'shape-wipe', 'in', 1.2, 0.7, '#fb7185'],
  ['Starburst Wipe', 'Shape Transitions', 'shape-wipe', 'out', 1.4, 0.8, '#facc15'],
  ['Portal Ring Open', 'Shape Transitions', 'iris-reveal', 'out', 2.0, 0.9, '#8b5cf6'],
  ['Water Drop Circle', 'Shape Transitions', 'iris-reveal', 'in', 1.8, 0.7, '#06b6d4'],
  ['Paint Splash Shape', 'Shape Transitions', 'shape-wipe', 'in', 2.4, 0.85, '#f97316'],
  ['Split Screen Dual', 'Shape Transitions', 'split-screen', 'left', 2, 0.5, '#38bdf8'],
  ['Horizontal Split Box', 'Shape Transitions', 'split-screen', 'up', 2, 0.6, '#0ea5e9'],
  ['Four Quadrant Grid', 'Shape Transitions', 'split-screen', 'in', 4, 0.8, '#818cf8'],
  ['Center Diamond Open', 'Shape Transitions', 'iris-reveal', 'out', 1.6, 0.7, '#22d3ee'],

  // 16. Mask Transitions (10)
  ['Circular Aperture Mask', 'Mask Transitions', 'iris-reveal', 'in', 1.2, 0.4, '#60a5fa'],
  ['Center Split Curtain', 'Mask Transitions', 'curtain', 'out', 1.3, 0.6, '#34d399'],
  ['Vertical Shutter Close', 'Mask Transitions', 'curtain', 'in', 1.3, 0.6, '#10b981'],
  ['Diagonal Matte Reveal', 'Mask Transitions', 'diagonal-slide', 'right', 1.5, 0.6, '#38bdf8'],
  ['Luma Key Matte', 'Mask Transitions', 'luma', 'in', 1.7, 0.7, '#a78bfa'],
  ['Gradient Edge Mask', 'Mask Transitions', 'gradient-wipe', 'left', 1.6, 0.5, '#fb7185'],
  ['Horizontal Blind Mask', 'Mask Transitions', 'split-slide', 'up', 3, 0.6, '#818cf8'],
  ['Vertical Blind Mask', 'Mask Transitions', 'split-slide', 'left', 3, 0.6, '#22d3ee'],
  ['Iris Vignette Reveal', 'Mask Transitions', 'iris-reveal', 'in', 1.5, 0.6, '#facc15'],
  ['Window Door Mask', 'Mask Transitions', 'door-open', 'out', 1.2, 0.7, '#c084fc'],

  // 17. Cinematic Transitions (10)
  ['3D Cube Rotate', 'Cinematic Transitions', 'cube-3d', 'left', 1, 0.8, '#38bdf8'],
  ['3D Cube Spin', 'Cinematic Transitions', 'cube-3d', 'right', 2, 0.9, '#0ea5e9'],
  ['3D Perspective Flip', 'Cinematic Transitions', 'flip-3d', 'left', 1, 0.8, '#818cf8'],
  ['3D Page Turn', 'Cinematic Transitions', 'page-turn', 'left', 1.3, 0.7, '#60a5fa'],
  ['3D Door Swing', 'Cinematic Transitions', 'door-open', 'out', 1.2, 0.8, '#a78bfa'],
  ['3D Gallery Card', 'Cinematic Transitions', 'cube-3d', 'up', 1.5, 0.6, '#c084fc'],
  ['Epic Black Dip', 'Cinematic Transitions', 'dip-color', 'in', 2.2, 0.9, '#000000'],
  ['Anamorphic Flare Wipe', 'Cinematic Transitions', 'lens-flare', 'right', 2.0, 0.9, '#38bdf8'],
  ['Trailer Flash Hit', 'Cinematic Transitions', 'flash', 'in', 1.5, 0.95, '#ffffff'],
  ['Widescreen Curtain', 'Cinematic Transitions', 'curtain', 'out', 1.8, 0.8, '#f59e0b'],

  // 18. Retro Transitions (10)
  ['Old TV Switch Off', 'Retro Transitions', 'curtain', 'in', 3.0, 0.9, '#e2e8f0'],
  ['Analog Tape Glitch', 'Retro Transitions', 'glitch-vhs', 'right', 1.8, 0.85, '#fb7185'],
  ['Retro Crash Zoom', 'Retro Transitions', 'zoom-out', 'in', 2.2, 0.7, '#eab308'],
  ['VHS Static Burst', 'Retro Transitions', 'glitch-pixel', 'out', 2.2, 0.9, '#94a3b8'],
  ['CRT TV Roll', 'Retro Transitions', 'glitch-vhs', 'up', 1.8, 0.9, '#60a5fa'],
  ['Super 8 Flicker', 'Retro Transitions', 'film-burn', 'out', 2.4, 0.8, '#d97706'],
  ['70s Light Leak Wipe', 'Retro Transitions', 'light-leak', 'right', 1.6, 0.85, '#fb923c'],
  ['Retro Flip Card', 'Retro Transitions', 'flip-3d', 'up', 1.2, 0.8, '#a78bfa'],
  ['Slide Projector Click', 'Retro Transitions', 'push', 'left', 1.4, 0.4, '#f59e0b'],
  ['Pixel Mosaic Dissolve', 'Retro Transitions', 'glitch-pixel', 'in', 2.0, 0.85, '#34d399'],

  // 19. Creative Transitions (10)
  ['3D Sphere Warp', 'Creative Transitions', 'twirl', 'in', 1.8, 0.7, '#e879f9'],
  ['Morph Blur Blend', 'Creative Transitions', 'zoom-blur', 'in', 1.6, 0.6, '#a78bfa'],
  ['Diagonal 3D Spin', 'Creative Transitions', 'flip-3d', 'left', 1.6, 0.7, '#34d399'],
  ['Vertical 3D Flip', 'Creative Transitions', 'flip-3d', 'up', 1.6, 0.9, '#f472b6'],
  ['Corner Zoom Whip', 'Creative Transitions', 'zoom-in', 'left', 2.3, 0.7, '#60a5fa'],
  ['Center Zoom Iris', 'Creative Transitions', 'iris-reveal', 'in', 1.9, 0.2, '#38bdf8'],
  ['3D Tilt Slide', 'Creative Transitions', 'flip-3d', 'right', 1.8, 0.9, '#818cf8'],
  ['Kaleidoscope Twist', 'Creative Transitions', 'twirl', 'right', 2.8, 0.9, '#e879f9'],
  ['Wave Melt Ripple', 'Creative Transitions', 'liquid-wave', 'left', 2.4, 0.85, '#2dd4bf'],
  ['Neon Prism Sweep', 'Creative Transitions', 'glitch-rgb', 'in', 2.2, 0.9, '#22d3ee'],

  // 20. Special Transitions (10)
  ['Vertical Split Screen', 'Special Transitions', 'split-screen', 'left', 2, 0.6, '#22d3ee'],
  ['Triple Band Slide', 'Special Transitions', 'split-slide', 'left', 3, 0.7, '#38bdf8'],
  ['Double Spin Burst', 'Special Transitions', 'spin', 'right', 3.2, 0.9, '#f97316'],
  ['Shockwave Zoom', 'Special Transitions', 'zoom-elastic', 'out', 2.8, 1.0, '#f43f5e'],
  ['Exposure Burn Flash', 'Special Transitions', 'flash', 'in', 1.3, 0.75, '#fde047'],
  ['Solar Burn Wipe', 'Special Transitions', 'film-burn', 'in', 2.6, 0.95, '#ef4444'],
  ['Shatter Explosion', 'Special Transitions', 'shatter', 'out', 2.8, 1.0, '#38bdf8'],
  ['Mirror Portal', 'Special Transitions', 'mirror', 'in', 1.8, 0.85, '#818cf8'],
  ['Time Hyperwarp', 'Special Transitions', 'speed-warp', 'in', 3.4, 0.95, '#0ea5e9'],
  ['Audio Beat Drop Cut', 'Special Transitions', 'camera-shake', 'in', 2.4, 0.95, '#f43f5e'],
];

export const TRANSITIONS_CATALOG: TransitionDef[] = RAW_TRANSITIONS.map((item, idx) => {
  const [name, category, renderMode, defaultDirection, paramA, paramB, color] = item;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return {
    id: `tr-${idx + 1}-${slug}`,
    name,
    category,
    renderMode,
    defaultDirection,
    defaultDuration: 0.8,
    supportsDirection: ['slide', 'push', 'whip-pan', 'gradient-wipe', 'cube-3d', 'flip-3d', 'diagonal-slide'].includes(renderMode),
    supportsReverse: slug !== 'hard-cut',
    paramA,
    paramB,
    color,
  };
});

export const TRANSITION_CATEGORIES: Array<'All' | TransitionCategory> = [
  'All',
  'Basic Transitions',
  'Fade Transitions',
  'Slide Transitions',
  'Push Transitions',
  'Zoom Transitions',
  'Spin Transitions',
  'Wipe Transitions',
  'Blur Transitions',
  'Glitch Transitions',
  'Distortion Transitions',
  'Light Transitions',
  'Film Transitions',
  'Camera Transitions',
  'Motion Transitions',
  'Shape Transitions',
  'Mask Transitions',
  'Cinematic Transitions',
  'Retro Transitions',
  'Creative Transitions',
  'Special Transitions',
];
