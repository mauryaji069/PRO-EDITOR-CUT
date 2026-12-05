import { ColorGradingConfig, TextStyleConfig } from '../types/editor';

export type FilterCategory =
  | 'Cinematic'
  | 'Hollywood'
  | 'Film'
  | 'Vintage'
  | 'Retro'
  | 'Warm'
  | 'Cool'
  | 'Black and White'
  | 'Documentary'
  | 'Moody'
  | 'Bright'
  | 'Dark'
  | 'Natural'
  | 'Landscape'
  | 'Portrait'
  | 'Urban'
  | 'Night'
  | 'Social Media'
  | 'Minimal'
  | 'Creative';

export interface FilterPresetDef {
  id: string;
  name: string;
  category: FilterCategory;
  swatch: [string, string];
  values: Partial<ColorGradingConfig>;
}

export const FILTER_CATEGORIES: Array<'All' | FilterCategory> = [
  'All',
  'Cinematic',
  'Hollywood',
  'Film',
  'Vintage',
  'Retro',
  'Warm',
  'Cool',
  'Black and White',
  'Documentary',
  'Moody',
  'Bright',
  'Dark',
  'Natural',
  'Landscape',
  'Portrait',
  'Urban',
  'Night',
  'Social Media',
  'Minimal',
  'Creative',
];

const CATEGORY_SPECS: Array<{
  category: FilterCategory;
  swatchBase: [string, string];
  names: string[];
  base: Partial<ColorGradingConfig>;
}> = [
  {
    category: 'Cinematic',
    swatchBase: ['#0f766e', '#d97706'],
    names: ['Cinematic Teal Orange', 'Anamorphic Steel', 'Drama Copper', 'Epic Horizon', 'CineScope Slate', 'Deep Amber Tone', 'Silver Shadow Cine', 'Widescreen Contrast', 'Indie Film Grade', 'Sundance Matte'],
    base: { contrast: 18, saturation: -6, temperature: -4, highlights: -14, shadows: 12, vignette: 24, fade: 8 },
  },
  {
    category: 'Hollywood',
    swatchBase: ['#1d4ed8', '#f59e0b'],
    names: ['Blockbuster Teal', 'Action Gold', 'Sci-Fi Cold Steel', 'Thriller Cyan', 'Summer Tentpole', 'IMAX Punch', 'Desert Storm Gold', 'Spy Noir Blue', 'Heroic Warmth', 'Studio Epic'],
    base: { contrast: 24, saturation: 12, temperature: 8, tint: -10, sharpen: 16, vignette: 26 },
  },
  {
    category: 'Film',
    swatchBase: ['#3f3f46', '#d6d3d1'],
    names: ['Kodak 2383 Print', 'Fuji Velvia Rich', 'Portra 400 Skin', 'Cinestill 800T', 'Ektachrome Slide', 'Agfa Vista Warm', 'Super 16 Grain', '35mm Daylight', 'Motion Picture Print', 'Kodachrome 64'],
    base: { contrast: 14, saturation: -8, grain: 28, fade: 14, sharpen: 10, vignette: 18 },
  },
  {
    category: 'Vintage',
    swatchBase: ['#92400e', '#fde68a'],
    names: ['Vintage 1974', 'Faded Sepia Print', 'Warm Antique', 'Polaroid 600', 'Sunbleached 70s', 'Old Album Matte', 'Heirloom Gold', 'Dusty Rose Era', 'Amber Parchment', 'Retro Postcard'],
    base: { contrast: -10, saturation: -24, temperature: 22, tint: 8, fade: 28, grain: 30, vignette: 30 },
  },
  {
    category: 'Retro',
    swatchBase: ['#be185d', '#f59e0b'],
    names: ['Retro 80s Sunset', 'VHS Magenta Wash', 'Arcade Neon Pop', 'Miami Pastel 84', 'Synthwave Twilight', 'Cassette Tape Warm', 'Disco Amber', '90s Camcorder', 'Pop Soda Tint', 'Analog Rewind'],
    base: { contrast: 14, saturation: 20, temperature: 14, tint: -12, fade: 18, grain: 22 },
  },
  {
    category: 'Warm',
    swatchBase: ['#ea580c', '#fbbf24'],
    names: ['Golden Hour Glow', 'Warm Honey Wash', 'Sunset Terrace', 'Amber Hearth', 'Saffron Breeze', 'Desert Mirage', 'Caramel Soft', 'Toasted Cinnamon', 'Autumn Maple', 'Sunlit Peach'],
    base: { exposure: 6, temperature: 34, tint: 6, saturation: 12, brightness: 5 },
  },
  {
    category: 'Cool',
    swatchBase: ['#0284c7', '#38bdf8'],
    names: ['Arctic Ice Crisp', 'Nordic Blue Slate', 'Rainy Glass Cool', 'Glacier Mint', 'Ocean Mist Blue', 'Winter Morning', 'Cobalt Shade', 'Frost Matte', 'Steel Blue Wash', 'Deep Fjord'],
    base: { temperature: -32, tint: -6, contrast: 10, saturation: -6, highlights: -8 },
  },
  {
    category: 'Black and White',
    swatchBase: ['#18181b', '#e4e4e7'],
    names: ['Classic Monochrome', 'High Contrast Noir', 'Tri-X 400 Grit', 'Silver Gelatin', 'Soft Charcoal BW', 'Newspaper Ink', 'Selenium Tone', 'Dramatic Ansel', 'Street Mono', 'Muted Platinum'],
    base: { saturation: -100, contrast: 24, sharpen: 16, vignette: 20, grain: 14 },
  },
  {
    category: 'Documentary',
    swatchBase: ['#334155', '#94a3b8'],
    names: ['Truthful Neutral', 'Broadcast Crisp', 'Field Report', 'Street Verite', 'Archival Witness', 'Editorial Clean', 'Journalism Slate', 'Festival Doc', 'Human Focus', 'Observation Neutral'],
    base: { contrast: 10, saturation: -8, sharpen: 18, temperature: -4, highlights: -10 },
  },
  {
    category: 'Moody',
    swatchBase: ['#1e293b', '#475569'],
    names: ['Stormy Moody Slate', 'Muted Forest Mist', 'Melancholy Rain', 'Shadowed Pine', 'Dusk Fog', 'Low-Key Emerald', 'Brooding Charcoal', 'Cold Espresso', 'Thunderhead', 'Quiet Obsidian'],
    base: { exposure: -14, contrast: 20, saturation: -28, shadows: -18, vignette: 40, fade: 10 },
  },
  {
    category: 'Bright',
    swatchBase: ['#bae6fd', '#ffffff'],
    names: ['Airy Daylight', 'Clean Studio White', 'High-Key Fresh', 'Morning Cloud', 'Bright Lifestyle', 'Crisp Ivory', 'Sunlit Loft', 'Pure Pastel Lift', 'Skyline Bright', 'Radiant Clean'],
    base: { exposure: 18, brightness: 14, shadows: 22, contrast: -6, saturation: 8 },
  },
  {
    category: 'Dark',
    swatchBase: ['#09090b', '#1e293b'],
    names: ['Midnight Matte', 'Obsidian Cinema', 'Dark Shadow Crush', 'Deep Velvet', 'Pitch Thriller', 'Underexposed Mood', 'Abyss Blue', 'Shadow Noir', 'Dark Room Print', 'Cryptic Slate'],
    base: { exposure: -22, contrast: 28, saturation: -16, blacks: -20, vignette: 48 },
  },
  {
    category: 'Natural',
    swatchBase: ['#15803d', '#bef264'],
    names: ['True Color Natural', 'Organic Daylight', 'Balanced Balance', 'Pure Skin & Sky', 'Soft Foliage', 'Garden Morning', 'Clean RAW Base', 'Daylight Faithful', 'Neutral Earth', 'Soft Breeze'],
    base: { contrast: 6, saturation: 4, temperature: 2, sharpen: 8, highlights: -6 },
  },
  {
    category: 'Landscape',
    swatchBase: ['#0369a1', '#22c55e'],
    names: ['Alpine Peak Vivid', 'Coastal Emerald', 'Canyon Terracotta', 'National Park', 'Aerial Horizon', 'Emerald Valley', 'Sunset Ridge', 'Misty Fjord', 'Savanna Gold', 'Glacier Panorama'],
    base: { contrast: 16, saturation: 20, sharpen: 22, highlights: -14, shadows: 14 },
  },
  {
    category: 'Portrait',
    swatchBase: ['#be123c', '#fecdd3'],
    names: ['Natural Skin Glow', 'Editorial Beauty', 'Warm Studio Soft', 'Fashion Crisp', 'Golden Portrait', 'Soft Peach Skin', 'Clean Headshot', 'Velvet Matte Skin', 'Backlit Halo', 'Runway Highlight'],
    base: { exposure: 6, contrast: 8, saturation: -4, temperature: 10, shadows: 14, fade: 8 },
  },
  {
    category: 'Urban',
    swatchBase: ['#334155', '#f97316'],
    names: ['Concrete Steel', 'Subway Neon', 'Street Asphalt', 'Downtown Grit', 'Glass Skyscraper', 'Alleyway Contrast', 'Industrial Rust', 'Metro Rush', 'Brick & Chrome', 'Crosswalk Pop'],
    base: { contrast: 22, saturation: -10, sharpen: 24, temperature: -8, blacks: -10 },
  },
  {
    category: 'Night',
    swatchBase: ['#0f172a', '#22d3ee'],
    names: ['Tokyo Neon Rain', 'Midnight Sodium', 'Cyber Night Blue', 'After Hours', 'Moonlit Indigo', 'Streetlamp Amber', 'Club Ultraviolet', 'Late Drive', 'Night Market Glow', 'Starlight Deep'],
    base: { exposure: -8, contrast: 22, saturation: 18, temperature: -16, shadows: 12, vignette: 32 },
  },
  {
    category: 'Social Media',
    swatchBase: ['#ec4899', '#38bdf8'],
    names: ['Viral Pop Crisp', 'Reel Vivid Punch', 'Creator Clean', 'Travel Feed Warm', 'Foodie Vibrance', 'Lifestyle Airy', 'Shorts High Clarity', 'Tech Review Sharp', 'Vlog Daylight', 'Story Trend Glow'],
    base: { exposure: 8, contrast: 16, saturation: 22, sharpen: 18, shadows: 10 },
  },
  {
    category: 'Minimal',
    swatchBase: ['#52525b', '#e4e4e7'],
    names: ['Scandinavian Matte', 'Soft Stone Grey', 'Quiet Ivory', 'Clean Architectural', 'Muted Linen', 'Gallery White', 'Low Saturation Calm', 'Minimalist Slate', 'Paper Tone', 'Soft Neutral Fade'],
    base: { contrast: -6, saturation: -24, fade: 20, blacks: 12, highlights: -8 },
  },
  {
    category: 'Creative',
    swatchBase: ['#a855f7', '#2dd4bf'],
    names: ['Anime Vibrant', 'Dreamy Pastel', 'Infrared Blossom', 'Duotone Electric', 'Split-Tone Violet', 'Prism Mint', 'Golden Matte Dream', 'Acid Pop', 'Cyber Teal Wash', 'Surreal Twilight'],
    base: { contrast: 18, saturation: 32, hslHue: 12, tint: 16, fade: 10, sharpen: 14 },
  },
];

export const FILTER_PRESETS: FilterPresetDef[] = CATEGORY_SPECS.flatMap((spec, catIdx) =>
  spec.names.map((name, i) => {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const delta = (i - 4.5) * 2.4;
    const hueShift = spec.category === 'Creative' ? (i - 4) * 18 : 0;
    const isBw = spec.category === 'Black and White';
    return {
      id: `flt-${catIdx * 10 + i + 1}-${slug}`,
      name,
      category: spec.category,
      swatch: spec.swatchBase,
      values: {
        ...spec.base,
        exposure: Math.round((spec.base.exposure ?? 0) + (i % 3 === 0 ? delta * 0.5 : -delta * 0.3)),
        contrast: Math.round((spec.base.contrast ?? 0) + delta),
        saturation: isBw ? -100 : Math.round((spec.base.saturation ?? 0) + (i % 2 === 0 ? delta : -delta * 0.6)),
        temperature: Math.round((spec.base.temperature ?? 0) + (i - 5) * 2),
        tint: Math.round((spec.base.tint ?? 0) + ((i % 4) - 1.5) * 3),
        vignette: Math.max(0, Math.round((spec.base.vignette ?? 0) + (i % 3) * 6)),
        grain: Math.max(0, Math.round((spec.base.grain ?? 0) + (i % 4) * 4)),
        hslHue: (spec.base.hslHue ?? 0) + hueShift,
      },
    };
  })
);

export interface TextCategoryPreset {
  id: string;
  category: string;
  sampleText: string;
  style: Partial<TextStyleConfig>;
}

export const TEXT_CATEGORY_PRESETS: TextCategoryPreset[] = [
  { id: 'txt-main-heading', category: 'Main Heading', sampleText: 'MAIN HEADING', style: { fontFamily: 'Plus Jakarta Sans', fontSize: 68, fontWeight: 700, letterSpacing: 2 } },
  { id: 'txt-main-title', category: 'Main Title', sampleText: 'CINEMA TITLE', style: { fontFamily: 'Bebas Neue', fontSize: 82, fontWeight: 700, letterSpacing: 5 } },
  { id: 'txt-subtitle', category: 'Subtitle', sampleText: 'Subtitle track line goes here', style: { fontFamily: 'Inter', fontSize: 32, fontWeight: 500, backgroundColor: '#000000', backgroundOpacity: 0.65, backgroundPadding: 10 } },
  { id: 'txt-secondary', category: 'Secondary Heading', sampleText: 'CHAPTER OVERVIEW', style: { fontFamily: 'Montserrat', fontSize: 48, fontWeight: 600, letterSpacing: 3 } },
  { id: 'txt-body', category: 'Body Text', sampleText: 'Clean body narration text for editorial layouts.', style: { fontFamily: 'Open Sans', fontSize: 28, fontWeight: 400, lineHeight: 1.35 } },
  { id: 'txt-bold', category: 'Bold Text', sampleText: 'BOLD STATEMENT', style: { fontFamily: 'Anton', fontSize: 74, fontWeight: 700, color: '#FACC15', outlineWidth: 4, outlineColor: '#000000' } },
  { id: 'txt-caption', category: 'Caption Text', sampleText: 'Spoken audio caption line', style: { fontFamily: 'DM Sans', fontSize: 34, fontWeight: 600, backgroundColor: '#0B0D10', backgroundOpacity: 0.78, backgroundPadding: 12 } },
  { id: 'txt-small-caption', category: 'Small Caption', sampleText: 'Shot on 35mm Anamorphic · Mumbai', style: { fontFamily: 'JetBrains Mono', fontSize: 22, fontWeight: 500, letterSpacing: 2, color: '#CBD5E1' } },
  { id: 'txt-lower-third', category: 'Lower Third', sampleText: 'Aarav Sharma\nLead Cinematographer', style: { fontFamily: 'Plus Jakarta Sans', fontSize: 34, fontWeight: 700, align: 'left', backgroundColor: '#0EA5E9', backgroundOpacity: 0.85, backgroundPadding: 14 } },
  { id: 'txt-quote', category: 'Quote Text', sampleText: '"Light makes cinema breathe."', style: { fontFamily: 'Playfair Display', fontSize: 48, italic: true, fontWeight: 600, color: '#F8FAFC' } },
  { id: 'txt-motivational', category: 'Motivational Text', sampleText: 'NEVER STOP CREATING', style: { fontFamily: 'Oswald', fontSize: 66, fontWeight: 700, letterSpacing: 4, glowBlur: 12, glowColor: '#38BDF8' } },
  { id: 'txt-cinematic', category: 'Cinematic Title', sampleText: 'A FILM BY STUDIO', style: { fontFamily: 'Cinzel', fontSize: 56, fontWeight: 600, letterSpacing: 8, color: '#FDE68A' } },
  { id: 'txt-social', category: 'Social Media Text', sampleText: 'WAIT FOR THE END 🔥', style: { fontFamily: 'Poppins', fontSize: 52, fontWeight: 700, backgroundColor: '#F43F5E', backgroundOpacity: 0.9, backgroundPadding: 14 } },
  { id: 'txt-credits', category: 'Credits', sampleText: 'DIRECTED BY\nPOWER EDITOR STUDIO', style: { fontFamily: 'Inter', fontSize: 30, fontWeight: 500, letterSpacing: 4, lineHeight: 1.5 } },
  { id: 'txt-cta', category: 'Call-to-Action Text', sampleText: 'SUBSCRIBE NOW', style: { fontFamily: 'Rubik', fontSize: 48, fontWeight: 700, backgroundColor: '#EF4444', backgroundOpacity: 0.95, backgroundPadding: 16 } },
  { id: 'txt-stats', category: 'Number and Statistics', sampleText: '98.4% FASTER', style: { fontFamily: 'Space Grotesk', fontSize: 72, fontWeight: 700, color: '#34D399' } },
  { id: 'txt-chapter', category: 'Chapter Title', sampleText: '01 · THE BEGINNING', style: { fontFamily: 'Barlow Condensed', fontSize: 56, fontWeight: 700, letterSpacing: 5 } },
  { id: 'txt-intro', category: 'Intro Title', sampleText: 'WELCOME TO THE SHOW', style: { fontFamily: 'Syne', fontSize: 64, fontWeight: 700, glowBlur: 14, glowColor: '#38BDF8' } },
  { id: 'txt-outro', category: 'Outro Title', sampleText: 'THANKS FOR WATCHING', style: { fontFamily: 'Outfit', fontSize: 58, fontWeight: 700, letterSpacing: 3, color: '#E2E8F0' } },
];

export interface ProjectTemplateDef {
  id: string;
  name: string;
  category: string;
  aspectRatio: string;
  width: number;
  height: number;
  description: string;
  headline: string;
  subline: string;
  filterId: string;
}

export const PROJECT_TEMPLATES: ProjectTemplateDef[] = [
  {
    id: 'tpl-cinema-reel',
    name: 'Cinema Showreel 16:9',
    category: 'Cinematic',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    description: 'Three-shot travel sequence with Cinematic Teal Orange grade, Dissolve transitions, and kinetic title.',
    headline: 'HORIZON UNBOUND',
    subline: '4K ANAMORPHIC SEQUENCE',
    filterId: FILTER_PRESETS[0].id,
  },
  {
    id: 'tpl-vertical-short',
    name: 'Vertical Reel 9:16',
    category: 'Social',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    description: 'High-energy portrait reel with crash zoom transition, bold captions, and beat-synced cuts.',
    headline: 'NIGHT IN TOKYO',
    subline: 'STREETS AFTER RAIN',
    filterId: FILTER_PRESETS[160]?.id || FILTER_PRESETS[0].id,
  },
  {
    id: 'tpl-doc-square',
    name: 'Documentary Feed 1:1',
    category: 'Editorial',
    aspectRatio: '1:1',
    width: 1080,
    height: 1080,
    description: 'Square editorial story with film grain, typewriter captions, and documentary neutral grade.',
    headline: 'BEHIND THE LENS',
    subline: 'STUDIO MONOGRAPH',
    filterId: FILTER_PRESETS[80]?.id || FILTER_PRESETS[0].id,
  },
  {
    id: 'tpl-noir-trailer',
    name: 'Noir Trailer 21:9',
    category: 'Trailer',
    aspectRatio: '21:9',
    width: 2560,
    height: 1080,
    description: 'Widescreen monochrome thriller cut with dip-to-black transitions and dramatic vignette.',
    headline: 'THE LAST FRAME',
    subline: 'COMING THIS WINTER',
    filterId: FILTER_PRESETS[71]?.id || FILTER_PRESETS[0].id,
  },
];
