import { ElementRenderData } from '../types/editor';

export type ElementCategory =
  | 'Basic Shapes'
  | 'Arrows'
  | 'Lines'
  | 'Stickers'
  | 'Social Media Elements'
  | 'Subscribe and Like Elements'
  | 'Callout Elements'
  | 'Motion Graphics'
  | 'Geometric Elements'
  | 'Background Elements'
  | 'Frames and Borders'
  | 'Icons and Symbols'
  | 'Speech Bubbles'
  | 'Decorative Elements'
  | 'Video Overlays';

export interface ElementDef {
  id: string;
  name: string;
  category: ElementCategory;
  data: ElementRenderData;
}

export const ELEMENT_CATEGORIES: Array<'All' | ElementCategory> = [
  'All',
  'Basic Shapes',
  'Arrows',
  'Lines',
  'Stickers',
  'Social Media Elements',
  'Subscribe and Like Elements',
  'Callout Elements',
  'Motion Graphics',
  'Geometric Elements',
  'Background Elements',
  'Frames and Borders',
  'Icons and Symbols',
  'Speech Bubbles',
  'Decorative Elements',
  'Video Overlays',
];

const PALETTE = [
  '#38BDF8', '#F43F5E', '#FACC15', '#34D399', '#A78BFA',
  '#FB923C', '#EC4899', '#22D3EE', '#F8FAFC', '#F59E0B',
];

function makeSet(
  category: ElementCategory,
  names: string[],
  shapeTypes: string[],
  animDefault: ElementRenderData['animationStyle'] = 'none',
  labelFn?: (name: string, i: number) => string | undefined
): ElementDef[] {
  return names.map((name, i) => {
    const slug = `${category}-${name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const fill = PALETTE[i % PALETTE.length];
    const accent = PALETTE[(i + 3) % PALETTE.length];
    const shapeType = shapeTypes[i % shapeTypes.length];
    return {
      id: `el-${slug}`,
      name,
      category,
      data: {
        elementId: `el-${slug}`,
        category,
        shapeType,
        label: labelFn ? labelFn(name, i) : undefined,
        fill,
        stroke: '#FFFFFF',
        accent,
        strokeWidth: 4 + (i % 4),
        cornerRadius: (i % 5) * 8,
        sides: 3 + (i % 7),
        variant: i,
        animationStyle: animDefault,
      },
    };
  });
}

// 1. Basic Shapes — 50
const BASIC_SHAPES_NAMES = [
  'Solid Circle', 'Outline Circle', 'Soft Pill', 'Square Block', 'Outline Square',
  'Rounded Card', 'Sharp Triangle', 'Right Triangle', 'Diamond Rhombus', 'Pentagon Badge',
  'Hexagon Cell', 'Heptagon Plate', 'Octagon Stop', 'Five-Point Star', 'Eight-Point Star',
  'Burst Star 12', 'Heart Classic', 'Crescent Moon', 'Cross Plus', 'Diagonal X-Cross',
  'Semicircle Top', 'Semicircle Bottom', 'Quarter Arc', 'Ring Donut', 'Double Ring',
  'Capsule Bar', 'Trapezoid Panel', 'Parallelogram Skew', 'Shield Crest', 'Ribbon Banner',
  'Bookmark Tag', 'Drop Teardrop', 'Cloud Puff', 'Leaf Petal', 'Oval Ellipse',
  'Tilted Diamond', 'Rounded Triangle', 'Chamfer Box', 'Arch Gate', 'Cylinder Pill',
  'Hollow Triangle', 'Hollow Hexagon', 'Hollow Star', 'Cutout Square', 'Segmented Circle',
  'Quarter Ring', 'Half Ring', 'Squircle Pad', 'Starburst Seal', 'Target Bullseye',
];

// 2. Arrows — 35
const ARROWS_NAMES = [
  'Bold Right Arrow', 'Bold Left Arrow', 'Bold Up Arrow', 'Bold Down Arrow', 'Thin Pointer Right',
  'Thin Pointer Left', 'Double Head Arrow', 'Vertical Two-Way', 'Curved Arc Right', 'Curved Arc Left',
  'Curved Loop Up', 'Curved Dip Down', 'Diagonal NE Arrow', 'Diagonal NW Arrow', 'Diagonal SE Arrow',
  'Diagonal SW Arrow', 'Chevron Single Right', 'Chevron Triple Flow', 'Chevron Up Stack', 'Chevron Down Stack',
  'Bouncing Call Arrow', 'Dash Trail Arrow', 'Neon Outline Arrow', 'Block Chevron Banner', 'Turn Right Elbow',
  'Turn Left Elbow', 'U-Turn Return', 'Circular Refresh Arrow', 'Clockwise Cycle', 'Counter Cycle',
  'Target Pin Arrow', 'Swipe Up Gesture', 'Swipe Left Gesture', 'Corner Hook Arrow', 'Split Fork Arrow',
];

// 3. Lines — 25
const LINES_NAMES = [
  'Solid Hairline', 'Bold Accent Rule', 'Dashed Divider', 'Dotted Rhythm Line', 'Double Parallel Rule',
  'Gradient Fade Bar', 'Center Diamond Rule', 'Bracketed Line', 'Ticked Ruler Line', 'Zigzag Wave Line',
  'Sine Wave Stroke', 'Step Corner Line', 'Vertical Side Bar', 'Diagonal Slash', 'Crosshair Axis',
  'Underline Accent', 'Animated Wipe Line', 'Pulse Signal Line', 'Audio Flatline', 'Bracket Top',
  'Bracket Bottom', 'Corner L-Line', 'Dotted Grid Row', 'Tri-Color Bar', 'Minimal Dash-Dot',
];

// 4. Stickers — 50
const STICKERS_NAMES = [
  'Fire Flame', '100% Stamp', 'Spotlight Star', 'Crown Royal', 'Rocket Launch',
  'Lightning Strike', 'REC Indicator', 'Live Red Dot', 'Boom Comic', 'Wow Pop Badge',
  'New Drop Tag', 'Hot Trend Flame', 'Top Pick Medal', 'Trophy Gold', 'Verified Tick',
  'Warning Hazard', 'Camera Clapper', 'Cinema Reel', 'Studio Mic', 'Headphones Beat',
  'Music Eighth Note', 'Sparkle Cluster', 'Heart Love Pop', 'Thumbs Up Seal', 'Clap Hands Pop',
  'Eyes Watch', 'Pin Location', 'Clock Timer', 'Calendar Date', 'Gift Box Pop',
  'Tag Price Sale', '50% Off Flash', 'Free Label', 'VIP Gold Badge', 'Pro Studio Tag',
  '4K Ultra Stamp', 'HD Crisp Badge', '60FPS Smooth Tag', 'HDR Vivid Seal', 'RAW Cinema',
  'Checkmark Green', 'Cross Alert Red', 'Lock Secure', 'Key Unlock', 'Idea Bulb',
  'Target Hit', 'Compass North', 'Globe World', 'Megaphone Shout', 'Magic Wand',
];

// 5. Social Media Elements — 30
const SOCIAL_NAMES = [
  'IG Story Frame', 'Reels Safe Guide', 'YT End Screen Box', 'YT Lower Handle', 'TikTok Side Stack',
  'X Post Card', 'Follow Handle Bar', 'Link In Bio Pill', 'Swipe Up Prompt', 'DM Me Sticker',
  'New Reel Badge', 'Podcast Cover Frame', 'Live Stream HUD', 'Chat Bubble Live', 'Viewer Count Tag',
  'Top Fan Crown', 'Creator Handle', 'Dual Collab Tag', 'Pinned Comment Box', 'Poll Question Card',
  'Q&A Ask Box', 'Countdown Timer Box', 'Share Arrow Card', 'Save Bookmark Prompt', 'Tag Friend Badge',
  'Music Track Pill', 'Location Check-In', 'Hashtag Highlight', 'Mention @Tag', 'Story Progress Bar',
];

// 6. Subscribe and Like Elements — 25
const SUBSCRIBE_NAMES = [
  'Subscribe Red Pill', 'Subscribe Dark Pro', 'Bell Ring Alert', 'Turn On Notifications', 'Like Thumb Pop',
  'Heart Double Tap', 'Follow Blue Button', 'Following Check Tag', 'Share Now CTA', 'Comment Below Arrow',
  'Save Video Tag', 'Join Channel VIP', 'Support Creator', 'Sub + Bell Combo', 'Like + Sub Duo',
  'Click Link Pointer', 'Cursor Hand Click', 'Tap Ripple Circle', 'Watch Next Card', 'Full Video Link',
  'Part 2 Teaser', 'Playlist Add Box', 'Channel Logo Ring', 'Thank You Sub Card', 'Goal Counter Bar',
];

// 7. Callout Elements — 25
const CALLOUT_NAMES = [
  'Minimal Dot Leader', 'Elbow Callout Left', 'Elbow Callout Right', 'Bracketed Focus Box', 'Target Reticle Label',
  'Price Tag Pointer', 'Spec Sheet Card', 'HUD Box Callout', 'Step 01 Marker', 'Step 02 Marker',
  'Step 03 Marker', 'Corner Pin Note', 'Magnifier Callout', 'Highlight Underline', 'Circle Focus Halo',
  'Box Frame Alert', 'Split Info Label', 'Stat Percentage Pill', 'Timestamp Note', 'Chapter Marker Tag',
  'Key Point Flag', 'Warning Callout', 'Pro Tip Callout', 'Quote Pullout Bar', 'Location Pin Callout',
];

// 8. Motion Graphics — 35
const MOTION_NAMES = [
  'HUD Radar Sweep', 'Circular Progress 75%', 'Equalizer 5-Bar', 'Pulse Wave Ring', 'Kinetic Crosshairs',
  'Orbiting Satellite', 'Loading Spinner Arc', 'Tech Hexagon Matrix', 'Corner Viewfinder', 'Data Stream Bars',
  'Speedometer Arc', 'Countdown Ring', 'Telemetry Graph', 'Glitch Frame Box', 'Scanline Sweep',
  'Particle Burst Ring', 'Starburst Pop', 'Ripple Shockwave', 'Tri-Triangle Spin', 'Double Orbit Ring',
  'Neon Frame Pulse', 'Prism Triangle Motion', 'Grid Perspective Plane', 'Audio Spectrum Arc', 'Beat Flash Box',
  'Target Lock Brackets', 'Focus Peaking Grid', 'Timecode Ticker Box', 'Cinema Slate Frame', 'Aperture Blades',
  'Shutter Iris Ring', 'Cyber Segment Ring', 'Wave Ribbon Flow', 'Morphing Blob Core', 'Vector Speed Lines',
];

// 9. Geometric Elements — 30
const GEOMETRIC_NAMES = [
  'Isometric Cube', 'Wireframe Cube', 'Hexagon Honeycomb', 'Triangle Tessellation', 'Concentric Circles',
  'Concentric Squares', 'Nested Diamonds', 'Golden Spiral Grid', 'Polygonal Shard', 'Octagonal Mandala',
  'Bauhaus Quarter', 'Bauhaus Arch Trio', 'Swiss Cross Grid', 'Memphis Zigzag', 'Memphis Dots Grid',
  'Sacred Star Polygon', '3D Pyramid Wire', 'Prism Refraction', 'Tangram Cluster', 'Sliced Cylinder',
  'Checker Matrix', 'Chevron Lattice', 'Radiating Sunburst', 'Geometric Flower', 'Stepped Pyramid',
  'Intersecting Rings', 'Kite Polygon', 'Möbius Loop Ribbon', 'Hex Starburst', 'Crystal Facet',
];

// 10. Background Elements — 30
const BACKGROUND_NAMES = [
  'Midnight Cinema Plate', 'Ocean Teal Gradient', 'Sunset Ember Plate', 'Cyber Neon Grid', 'Warm Cream Paper',
  'Blueprint Tech Grid', 'Dot Matrix Backdrop', 'Radial Spotlight', 'Aurora Borealis Wash', 'Duotone Split BG',
  'Diagonal Stripe BG', 'Soft Pastel Mesh', 'Dark Carbon Texture', 'Minimal Concrete BG', 'Retro Synth Horizon',
  'Halftone Comic BG', 'Abstract Wave Layers', 'Bokeh Blur Canvas', 'Vignette Studio Backdrop', 'Teal-Orange Wash',
  'Monochrome Slate BG', 'Golden Foil Gradient', 'Lavender Mist BG', 'Emerald Deep Plate', 'Crimson Drama Plate',
  'News Broadcast Slate', 'Podcast Studio Wall', 'Lower Third Backing', 'Title Card Frosted', 'Chroma Green Plate',
];

// 11. Frames and Borders — 25
const FRAMES_NAMES = [
  'REC Viewfinder Frame', 'Cinema 2.39:1 Matte', 'Polaroid Photo Frame', '35mm Film Strip', 'Vintage Rounded Frame',
  'Double Line Border', 'Neon Glow Border', 'Corner Brackets Only', 'Brush Paint Frame', 'Comic Panel Border',
  'Minimal White Matte', 'Gold Luxury Border', 'Tech HUD Frame', 'Split Diptych Frame', 'Triple Triptych Frame',
  'Rounded Phone Mockup', 'Desktop Browser Frame', 'Circular Portrait Ring', 'Octagon Cam Frame', 'Stamp Perforated Frame',
  'Glassmorphism Card Frame', 'Shadow Box Frame', 'Dotted Stitch Border', 'Tape Corner Frame', 'Grunge Edge Border',
];

// 12. Icons and Symbols — 30
const ICONS_NAMES = [
  'Play Triangle', 'Pause Bars', 'Stop Square', 'Fast Forward', 'Rewind Back',
  'Speaker Volume', 'Mute Slash', 'Microphone Icon', 'Video Camera Icon', 'Photo Camera Icon',
  'Settings Gear', 'Search Magnifier', 'Heart Outline', 'Star Rating Icon', 'Bookmark Flag',
  'Share Network', 'Link Chain', 'Download Tray', 'Upload Cloud', 'Check Circle',
  'Alert Triangle', 'Info Circle', 'Question Badge', 'Calendar Icon', 'Clock Watch',
  'Map Pin Icon', 'Lightning Bolt', 'Flame Icon', 'Crown Symbol', 'Sparkle Star Icon',
];

// 13. Speech Bubbles — 15
const BUBBLES_NAMES = [
  'Classic Round Bubble', 'Rounded Rect Left Tail', 'Rounded Rect Right Tail', 'Thought Cloud Bubble', 'Comic Shout Burst',
  'Minimal Flat Whisper', 'Neon Chat Bubble', 'Double Dialogue Duo', 'Pixel Retro Bubble', 'Top Pointer Bubble',
  'Bottom Center Bubble', 'Dotted Note Bubble', 'Glass Chat Card', 'Quote Block Bubble', 'Live Comment Bubble',
];

// 14. Decorative Elements — 20
const DECORATIVE_NAMES = [
  'Laurel Wreath Gold', 'Floral Corner Vine', 'Sparkle Trio', 'Confetti Scatter', 'Doodle Swirl',
  'Hand-Drawn Underline', 'Hand-Drawn Circle', 'Star Cluster Accent', 'Ribbon Banner Scroll', 'Wax Seal Stamp',
  'Geometric Corner Flourish', 'Sun Ray Crown', 'Wave Divider Crest', 'Feather Plume Accent', 'Diamond Divider',
  'Minimal Leaf Branch', 'Festive Bunting Flags', 'Ink Splatter Accent', 'Paint Brush Swipe', 'Halftone Corner Dot',
];

// 15. Video Overlays — 25
const OVERLAYS_NAMES = [
  'Anamorphic Blue Flare', 'Warm Amber Light Leak', '35mm Film Dust Overlay', 'VHS Tracking Lines', 'CRT Scanlines Soft',
  'Rain Streaks Overlay', 'Snowfall Flakes Overlay', 'Floating Bokeh Gold', 'Vignette Cinema Soft', 'Sunbeam God Rays',
  'Prism Rainbow Edge', 'Smoke Haze Bottom', 'Sparks Ember Rise', 'Rec Camcorder Overlay', 'Old Film Gate Matte',
  'Halftone Screen Overlay', 'Paper Grain Texture', 'Frosted Glass Strip', 'Glitch Slice Overlay', 'Speed Lines Radial',
  'Spotlight Cone Top', 'Shadow Leaf Gobo', 'Neon Edge Glow Frame', 'Chromatic Fringe Overlay', 'Dreamy Bloom Veil',
];

export const ELEMENTS_CATALOG: ElementDef[] = [
  ...makeSet('Basic Shapes', BASIC_SHAPES_NAMES, ['circle', 'ring', 'pill', 'rect', 'rect-outline', 'rounded-rect', 'triangle', 'right-triangle', 'diamond', 'polygon', 'polygon', 'polygon', 'polygon', 'star', 'star', 'starburst', 'heart', 'crescent', 'plus', 'cross'], 'none'),
  ...makeSet('Arrows', ARROWS_NAMES, ['arrow-right', 'arrow-left', 'arrow-up', 'arrow-down', 'arrow-thin', 'arrow-double', 'arrow-curved', 'chevron', 'arrow-cycle'], 'bounce'),
  ...makeSet('Lines', LINES_NAMES, ['line-solid', 'line-bold', 'line-dashed', 'line-dotted', 'line-double', 'line-wave', 'line-bracket', 'line-ruler'], 'none'),
  ...makeSet('Stickers', STICKERS_NAMES, ['badge-pill', 'badge-seal', 'badge-ribbon', 'badge-cam', 'badge-star', 'badge-tag'], 'pulse', (n) => n.split(' ').slice(0, 2).join(' ').toUpperCase()),
  ...makeSet('Social Media Elements', SOCIAL_NAMES, ['social-card', 'social-pill', 'social-frame', 'social-live'], 'float', (n) => n.toUpperCase()),
  ...makeSet('Subscribe and Like Elements', SUBSCRIBE_NAMES, ['cta-pill', 'cta-bell', 'cta-thumb', 'cta-card'], 'pulse', (n) => n.replace(' Elements', '').toUpperCase()),
  ...makeSet('Callout Elements', CALLOUT_NAMES, ['callout-elbow', 'callout-dot', 'callout-bracket', 'callout-hud'], 'none', (n) => n.split(' ').slice(0, 2).join(' ')),
  ...makeSet('Motion Graphics', MOTION_NAMES, ['hud-radar', 'hud-ring', 'hud-eq', 'hud-viewfinder', 'hud-orbit'], 'spin'),
  ...makeSet('Geometric Elements', GEOMETRIC_NAMES, ['geo-cube', 'geo-hex', 'geo-concentric', 'geo-sunburst', 'geo-shard'], 'none'),
  ...makeSet('Background Elements', BACKGROUND_NAMES, ['bg-gradient', 'bg-grid', 'bg-dots', 'bg-stripes', 'bg-spotlight'], 'none'),
  ...makeSet('Frames and Borders', FRAMES_NAMES, ['frame-rect', 'frame-viewfinder', 'frame-film', 'frame-corners', 'frame-circle'], 'none'),
  ...makeSet('Icons and Symbols', ICONS_NAMES, ['icon-play', 'icon-pause', 'icon-stop', 'icon-mic', 'icon-cam', 'icon-gear', 'icon-heart', 'icon-star', 'icon-check', 'icon-pin', 'icon-bolt'], 'none'),
  ...makeSet('Speech Bubbles', BUBBLES_NAMES, ['bubble-round', 'bubble-rect', 'bubble-thought', 'bubble-burst'], 'float'),
  ...makeSet('Decorative Elements', DECORATIVE_NAMES, ['decor-wreath', 'decor-sparkle', 'decor-swirl', 'decor-ribbon', 'decor-brush'], 'float'),
  ...makeSet('Video Overlays', OVERLAYS_NAMES, ['overlay-flare', 'overlay-leak', 'overlay-scanlines', 'overlay-bokeh', 'overlay-vignette', 'overlay-speedlines'], 'pulse'),
];
