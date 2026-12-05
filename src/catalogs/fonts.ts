export type FontCategory =
  | 'All'
  | 'Favorites'
  | 'Modern Sans Serif'
  | 'Classic Sans Serif'
  | 'Sans Serif'
  | 'Serif'
  | 'Display'
  | 'Bold'
  | 'Extra Bold'
  | 'Black'
  | 'Condensed'
  | 'Wide'
  | 'Handwriting'
  | 'Script'
  | 'Brush'
  | 'Retro'
  | 'Vintage'
  | 'Editorial'
  | 'Cinematic'
  | 'Minimal'
  | 'Futuristic'
  | 'Tech'
  | 'Gaming'
  | 'Decorative'
  | 'Monospace'
  | 'Modern'
  | 'Devanagari'
  | 'Gujarati'
  | 'Bengali'
  | 'Tamil'
  | 'Telugu'
  | 'Kannada'
  | 'Malayalam'
  | 'Hindi and Devanagari';

export interface FontDef {
  id: string;
  family: string;
  categories: FontCategory[];
  weights: number[];
  previewSample: string;
  isCustom?: boolean;
}

export type FontLoadStatus = 'idle' | 'loading' | 'loaded' | 'unavailable';

// 300 distinct legal Google Fonts / OFL font families organized by category
const RAW_FONTS: Array<[string, FontCategory[], string?]> = [
  // 1 - 60: Core Sans, Modern, Minimal, Geometric
  ['Roboto', ['Sans Serif', 'Modern', 'Minimal']],
  ['Open Sans', ['Sans Serif', 'Modern', 'Minimal']],
  ['Lato', ['Sans Serif', 'Minimal', 'Modern']],
  ['Montserrat', ['Sans Serif', 'Modern', 'Bold']],
  ['Poppins', ['Sans Serif', 'Modern', 'Hindi and Devanagari']],
  ['Inter', ['Sans Serif', 'Minimal', 'Modern']],
  ['Oswald', ['Display', 'Bold', 'Cinematic']],
  ['Raleway', ['Sans Serif', 'Minimal', 'Editorial']],
  ['Nunito', ['Sans Serif', 'Modern']],
  ['Ubuntu', ['Sans Serif', 'Modern']],
  ['Merriweather', ['Serif', 'Editorial']],
  ['Playfair Display', ['Serif', 'Editorial', 'Cinematic']],
  ['Lora', ['Serif', 'Editorial']],
  ['PT Sans', ['Sans Serif', 'Minimal']],
  ['PT Serif', ['Serif', 'Editorial']],
  ['Rubik', ['Sans Serif', 'Modern', 'Bold']],
  ['Work Sans', ['Sans Serif', 'Minimal', 'Modern']],
  ['DM Sans', ['Sans Serif', 'Minimal', 'Modern']],
  ['Manrope', ['Sans Serif', 'Modern', 'Minimal']],
  ['Outfit', ['Sans Serif', 'Modern', 'Display']],
  ['Space Grotesk', ['Sans Serif', 'Modern', 'Display']],
  ['Space Mono', ['Monospace', 'Retro']],
  ['Fira Sans', ['Sans Serif', 'Modern']],
  ['Fira Code', ['Monospace']],
  ['Source Sans 3', ['Sans Serif', 'Minimal']],
  ['Source Serif 4', ['Serif', 'Editorial']],
  ['IBM Plex Sans', ['Sans Serif', 'Modern', 'Minimal']],
  ['IBM Plex Mono', ['Monospace']],
  ['IBM Plex Serif', ['Serif', 'Editorial']],
  ['Noto Sans', ['Sans Serif', 'Minimal']],
  ['Noto Serif', ['Serif', 'Editorial']],
  ['Noto Sans Display', ['Display', 'Modern']],
  ['Noto Sans Mono', ['Monospace']],
  ['Nunito Sans', ['Sans Serif', 'Minimal']],
  ['Mulish', ['Sans Serif', 'Minimal']],
  ['Karla', ['Sans Serif', 'Minimal']],
  ['Cabin', ['Sans Serif', 'Modern']],
  ['Quicksand', ['Sans Serif', 'Modern']],
  ['Comfortaa', ['Display', 'Modern']],
  ['Josefin Sans', ['Sans Serif', 'Cinematic', 'Minimal']],
  ['Josefin Slab', ['Serif', 'Retro']],
  ['Archivo', ['Sans Serif', 'Bold', 'Modern']],
  ['Archivo Black', ['Display', 'Bold']],
  ['Barlow', ['Sans Serif', 'Modern']],
  ['Barlow Condensed', ['Display', 'Bold', 'Cinematic']],
  ['Barlow Semi Condensed', ['Sans Serif', 'Modern']],
  ['Exo 2', ['Display', 'Modern']],
  ['Rajdhani', ['Display', 'Modern', 'Hindi and Devanagari']],
  ['Teko', ['Display', 'Bold', 'Hindi and Devanagari']],
  ['Bebas Neue', ['Display', 'Bold', 'Cinematic']],
  ['Anton', ['Display', 'Bold']],
  ['League Spartan', ['Display', 'Bold', 'Modern']],
  ['Sora', ['Sans Serif', 'Modern']],
  ['Urbanist', ['Sans Serif', 'Modern', 'Minimal']],
  ['Plus Jakarta Sans', ['Sans Serif', 'Modern']],
  ['Red Hat Display', ['Display', 'Modern']],
  ['Red Hat Text', ['Sans Serif', 'Minimal']],
  ['Lexend', ['Sans Serif', 'Minimal']],
  ['Albert Sans', ['Sans Serif', 'Minimal']],
  ['Asap', ['Sans Serif', 'Modern']],

  // 61 - 120: Editorial Serif, Cinematic, Display
  ['Assistant', ['Sans Serif', 'Minimal']],
  ['Atkinson Hyperlegible', ['Sans Serif', 'Minimal']],
  ['Arimo', ['Sans Serif', 'Minimal']],
  ['Arvo', ['Serif', 'Retro']],
  ['Bitter', ['Serif', 'Editorial']],
  ['Crimson Text', ['Serif', 'Editorial']],
  ['Cormorant Garamond', ['Serif', 'Editorial', 'Cinematic']],
  ['EB Garamond', ['Serif', 'Editorial']],
  ['Libre Baskerville', ['Serif', 'Editorial']],
  ['Libre Franklin', ['Sans Serif', 'Editorial']],
  ['Libre Caslon Text', ['Serif', 'Editorial']],
  ['Spectral', ['Serif', 'Editorial']],
  ['Vollkorn', ['Serif', 'Editorial']],
  ['Domine', ['Serif', 'Editorial']],
  ['Cardo', ['Serif', 'Editorial']],
  ['Cinzel', ['Serif', 'Cinematic', 'Display']],
  ['Bodoni Moda', ['Serif', 'Editorial', 'Cinematic']],
  ['DM Serif Display', ['Serif', 'Editorial', 'Display']],
  ['DM Serif Text', ['Serif', 'Editorial']],
  ['Fraunces', ['Serif', 'Editorial', 'Display']],
  ['Gloock', ['Serif', 'Display', 'Editorial']],
  ['Newsreader', ['Serif', 'Editorial']],
  ['Literata', ['Serif', 'Editorial']],
  ['Prata', ['Serif', 'Editorial', 'Cinematic']],
  ['Marcellus', ['Serif', 'Cinematic']],
  ['Forum', ['Display', 'Cinematic']],
  ['Old Standard TT', ['Serif', 'Retro', 'Editorial']],
  ['Alegreya', ['Serif', 'Editorial']],
  ['Alegreya Sans', ['Sans Serif', 'Editorial']],
  ['Alegreya SC', ['Serif', 'Cinematic']],
  ['Antic Slab', ['Serif', 'Retro']],
  ['Bree Serif', ['Serif', 'Bold']],
  ['Brygada 1918', ['Serif', 'Editorial']],
  ['Crete Round', ['Serif', 'Modern']],
  ['Crimson Pro', ['Serif', 'Editorial']],
  ['Eczar', ['Serif', 'Hindi and Devanagari', 'Editorial']],
  ['Gelasio', ['Serif', 'Editorial']],
  ['Grenze', ['Serif', 'Decorative']],
  ['Halant', ['Serif', 'Hindi and Devanagari']],
  ['Inknut Antiqua', ['Serif', 'Hindi and Devanagari', 'Editorial']],
  ['Bricolage Grotesque', ['Display', 'Modern', 'Bold']],
  ['Khand', ['Display', 'Hindi and Devanagari', 'Bold']],
  ['Kufam', ['Sans Serif', 'Modern']],
  ['Martel', ['Serif', 'Hindi and Devanagari']],
  ['Nanum Myeongjo', ['Serif', 'Editorial']],
  ['Noticia Text', ['Serif', 'Editorial']],
  ['Ovo', ['Serif', 'Editorial']],
  ['Philosopher', ['Serif', 'Cinematic']],
  ['Rufina', ['Serif', 'Editorial']],
  ['Sorts Mill Goudy', ['Serif', 'Editorial']],
  ['Trirong', ['Serif', 'Editorial']],
  ['Unna', ['Serif', 'Editorial']],
  ['Vidaloka', ['Serif', 'Display']],
  ['Yeseva One', ['Serif', 'Display', 'Editorial']],
  ['Zilla Slab', ['Serif', 'Editorial']],
  ['Zilla Slab Highlight', ['Decorative', 'Display']],
  ['Alfa Slab One', ['Display', 'Bold', 'Retro']],
  ['Archivo Narrow', ['Sans Serif', 'Bold']],
  ['Syne', ['Display', 'Modern', 'Bold']],
  ['Big Shoulders Display', ['Display', 'Bold', 'Cinematic']],

  // 121 - 180: Bold, Retro, Sci-Fi, Monospace
  ['Big Shoulders Text', ['Display', 'Bold']],
  ['Bowlby One SC', ['Display', 'Bold']],
  ['Bungee', ['Display', 'Decorative', 'Bold']],
  ['Bungee Shade', ['Decorative', 'Display', 'Retro']],
  ['Changa', ['Sans Serif', 'Modern']],
  ['Chivo', ['Sans Serif', 'Modern']],
  ['Chivo Mono', ['Monospace']],
  ['Dela Gothic One', ['Display', 'Bold']],
  ['Encode Sans', ['Sans Serif', 'Modern']],
  ['Fjalla One', ['Display', 'Bold', 'Cinematic']],
  ['Graduate', ['Display', 'Retro']],
  ['Heebo', ['Sans Serif', 'Modern']],
  ['Kanit', ['Sans Serif', 'Modern', 'Bold']],
  ['Instrument Sans', ['Sans Serif', 'Modern']],
  ['Lexend Deca', ['Sans Serif', 'Minimal']],
  ['Londrina Solid', ['Display', 'Decorative', 'Bold']],
  ['Michroma', ['Display', 'Cinematic', 'Modern']],
  ['Oxanium', ['Display', 'Modern']],
  ['Pathway Gothic One', ['Display', 'Cinematic']],
  ['Pirata One', ['Decorative', 'Retro']],
  ['Prompt', ['Sans Serif', 'Modern']],
  ['Quantico', ['Display', 'Modern']],
  ['Russo One', ['Display', 'Bold']],
  ['Saira', ['Sans Serif', 'Modern']],
  ['Saira Condensed', ['Display', 'Bold']],
  ['Saira Extra Condensed', ['Display', 'Bold']],
  ['Squada One', ['Display', 'Bold', 'Retro']],
  ['Staatliches', ['Display', 'Bold', 'Cinematic']],
  ['Cinzel Decorative', ['Decorative', 'Cinematic']],
  ['Titillium Web', ['Sans Serif', 'Modern']],
  ['Tomorrow', ['Display', 'Modern']],
  ['Unbounded', ['Display', 'Modern', 'Bold']],
  ['Wallpoet', ['Decorative', 'Retro']],
  ['Zen Dots', ['Display', 'Modern']],
  ['Audiowide', ['Display', 'Modern']],
  ['Aldrich', ['Display', 'Modern']],
  ['Chakra Petch', ['Display', 'Modern']],
  ['Electrolize', ['Display', 'Modern']],
  ['Orbitron', ['Display', 'Cinematic', 'Modern']],
  ['Syncopate', ['Display', 'Cinematic']],
  ['Share Tech', ['Sans Serif', 'Modern']],
  ['Share Tech Mono', ['Monospace']],
  ['VT323', ['Monospace', 'Retro']],
  ['Press Start 2P', ['Monospace', 'Retro', 'Decorative']],
  ['Silkscreen', ['Monospace', 'Retro']],
  ['Major Mono Display', ['Monospace', 'Display']],
  ['Anonymous Pro', ['Monospace']],
  ['Azeret Mono', ['Monospace', 'Modern']],
  ['Cousine', ['Monospace']],
  ['Cutive Mono', ['Monospace', 'Retro']],
  ['DM Mono', ['Monospace', 'Minimal']],
  ['Inconsolata', ['Monospace']],
  ['JetBrains Mono', ['Monospace', 'Modern']],
  ['Martian Mono', ['Monospace', 'Modern']],
  ['Overpass Mono', ['Monospace']],
  ['Roboto Mono', ['Monospace']],
  ['Source Code Pro', ['Monospace']],
  ['Ubuntu Mono', ['Monospace']],
  ['Victor Mono', ['Monospace']],
  ['Xanh Mono', ['Monospace', 'Editorial']],

  // 181 - 245: Handwriting, Script, Decorative, Playful
  ['Caveat', ['Handwriting']],
  ['Dancing Script', ['Script', 'Handwriting']],
  ['Great Vibes', ['Script', 'Cinematic']],
  ['Pacifico', ['Script', 'Retro']],
  ['Satisfy', ['Script', 'Handwriting']],
  ['Sacramento', ['Script', 'Minimal']],
  ['Allura', ['Script']],
  ['Alex Brush', ['Script']],
  ['Amatic SC', ['Handwriting', 'Display']],
  ['Bad Script', ['Handwriting', 'Script']],
  ['Cookie', ['Script', 'Retro']],
  ['Courgette', ['Script']],
  ['Kaushan Script', ['Script', 'Bold']],
  ['Lobster', ['Script', 'Display', 'Retro']],
  ['Lobster Two', ['Script', 'Retro']],
  ['Marck Script', ['Script', 'Handwriting']],
  ['Merienda', ['Handwriting', 'Decorative']],
  ['Molle', ['Script', 'Retro']],
  ['Mr Dafoe', ['Script', 'Retro']],
  ['Parisienne', ['Script']],
  ['Patrick Hand', ['Handwriting']],
  ['Permanent Marker', ['Handwriting', 'Bold']],
  ['Petit Formal Script', ['Script']],
  ['Rochester', ['Script']],
  ['Rouge Script', ['Script']],
  ['Shadows Into Light', ['Handwriting']],
  ['Yellowtail', ['Script', 'Retro']],
  ['Zeyada', ['Handwriting']],
  ['Kalam', ['Handwriting', 'Hindi and Devanagari']],
  ['Handlee', ['Handwriting']],
  ['Indie Flower', ['Handwriting']],
  ['Architects Daughter', ['Handwriting']],
  ['Gloria Hallelujah', ['Handwriting']],
  ['Reenie Beanie', ['Handwriting']],
  ['Homemade Apple', ['Handwriting']],
  ['Nothing You Could Do', ['Handwriting']],
  ['Schoolbell', ['Handwriting']],
  ['Covered By Your Grace', ['Handwriting']],
  ['Fredericka the Great', ['Decorative', 'Retro']],
  ['Rock Salt', ['Handwriting', 'Bold']],
  ['Righteous', ['Display', 'Retro', 'Modern']],
  ['Fredoka', ['Display', 'Modern', 'Bold']],
  ['Baloo 2', ['Display', 'Hindi and Devanagari']],
  ['Lilita One', ['Display', 'Bold']],
  ['Luckiest Guy', ['Display', 'Bold', 'Decorative']],
  ['Bangers', ['Display', 'Decorative', 'Bold']],
  ['Chewy', ['Display', 'Decorative']],
  ['Concert One', ['Display', 'Bold']],
  ['Coiny', ['Display', 'Decorative']],
  ['Modak', ['Decorative', 'Hindi and Devanagari', 'Bold']],
  ['Bowlby One', ['Display', 'Bold']],
  ['Titan One', ['Display', 'Bold']],
  ['Chango', ['Display', 'Bold']],
  ['Londrina Shadow', ['Decorative', 'Display']],
  ['Londrina Sketch', ['Decorative', 'Handwriting']],
  ['Londrina Outline', ['Decorative', 'Display']],
  ['Shrikhand', ['Display', 'Decorative', 'Retro']],
  ['Ranchers', ['Display', 'Decorative']],
  ['Paytone One', ['Display', 'Bold']],
  ['Patua One', ['Serif', 'Bold']],
  ['Balsamiq Sans', ['Handwriting', 'Sans Serif']],
  ['Bubblegum Sans', ['Display', 'Decorative']],
  ['Cherry Bomb One', ['Decorative', 'Display']],
  ['DynaPuff', ['Display', 'Decorative']],
  ['Gabarito', ['Sans Serif', 'Modern']],

  // 246 - 300: Modern Global, Hindi & Devanagari, Indic, CJK, Arabic
  ['Jost', ['Sans Serif', 'Modern', 'Minimal']],
  ['Figtree', ['Sans Serif', 'Modern']],
  ['Onest', ['Sans Serif', 'Modern']],
  ['Epilogue', ['Sans Serif', 'Modern']],
  ['Mitr', ['Sans Serif', 'Modern']],
  ['Sarabun', ['Sans Serif', 'Minimal']],
  ['Anuphan', ['Sans Serif', 'Modern']],
  ['Bai Jamjuree', ['Sans Serif', 'Modern']],
  ['Geologica', ['Sans Serif', 'Modern']],
  ['IBM Plex Sans Thai', ['Sans Serif', 'Modern']],
  ['Noto Sans Devanagari', ['Hindi and Devanagari', 'Sans Serif'], 'नमस्ते इंडिया · POWER'],
  ['Hind', ['Hindi and Devanagari', 'Sans Serif'], 'सिनेमा स्टूडियो · HINDI'],
  ['Hind Siliguri', ['Sans Serif', 'Modern']],
  ['Mukta', ['Hindi and Devanagari', 'Sans Serif'], 'वीडियो एडिटर · PRO'],
  ['Mukta Vaani', ['Sans Serif', 'Modern']],
  ['Tiro Devanagari Hindi', ['Hindi and Devanagari', 'Serif'], 'सृजन और कला · DEVANAGARI'],
  ['Noto Serif Devanagari', ['Hindi and Devanagari', 'Serif'], 'कहानी और दृश्य · SERIF'],
  ['Anek Devanagari', ['Hindi and Devanagari', 'Modern'], 'आधुनिक टाइप · MODERN'],
  ['Vesper Libre', ['Hindi and Devanagari', 'Serif'], 'प्रमुख शीर्षक · DISPLAY'],
  ['Yatra One', ['Hindi and Devanagari', 'Decorative'], 'यात्रा स्पेशल · DECOR'],
  ['Rozha One', ['Hindi and Devanagari', 'Display', 'Editorial'], 'रोज़ा क्लासिक · BOLD'],
  ['Tiro Devanagari Sanskrit', ['Hindi and Devanagari', 'Serif'], 'संस्कृत कला · CLASSIC'],
  ['Martel Sans', ['Hindi and Devanagari', 'Sans Serif'], 'मार्टेल हिंदी · CLEAN'],
  ['Yanone Kaffeesatz', ['Display', 'Modern']],
  ['Kumbh Sans', ['Sans Serif', 'Modern']],
  ['Bona Nova', ['Serif', 'Editorial']],
  ['Gotu', ['Hindi and Devanagari', 'Sans Serif'], 'गोटू हिंदी · CLEAN'],
  ['Amita', ['Hindi and Devanagari', 'Handwriting'], 'अमिता स्क्रिप्ट · SCRIPT'],
  ['Glegoo', ['Hindi and Devanagari', 'Serif'], 'ग्लिगू स्लैब · SLAB'],
  ['Kurale', ['Hindi and Devanagari', 'Serif'], 'कुराले एडिटर · SERIF'],
  ['Sahitya', ['Hindi and Devanagari', 'Serif'], 'साहित्य स्टूडियो · PRO'],
  ['Tillana', ['Hindi and Devanagari', 'Handwriting'], 'तिल्लाना ब्रश · BRUSH'],
  ['Cambay', ['Hindi and Devanagari', 'Sans Serif'], 'कैंबे संस्कृत · SANS'],
  ['Noto Sans Bengali', ['Sans Serif', 'Modern'], 'বাংলা টাইপोग्राফি · BENGALI'],
  ['Noto Serif Bengali', ['Serif', 'Editorial'], 'বাংলা এডিটোরিয়াল · SERIF'],
  ['Noto Sans Tamil', ['Sans Serif', 'Modern'], 'தமிழ் வடிவமைப்பு · TAMIL'],
  ['Noto Serif Tamil', ['Serif', 'Editorial'], 'தமிழ் எழுத்து · SERIF'],
  ['Noto Sans Telugu', ['Sans Serif', 'Modern'], 'తెలుగు టైపోగ్రఫీ · TELUGU'],
  ['Noto Serif Telugu', ['Serif', 'Editorial'], 'తెలుగు శైలి · SERIF'],
  ['Noto Sans Kannada', ['Sans Serif', 'Modern'], 'ಕನ್ನಡ ಸ್ಟುಡಿಯೋ · KANNADA'],
  ['Noto Serif Kannada', ['Serif', 'Editorial'], 'ಕನ್ನಡ ಶೈಲಿ · SERIF'],
  ['Noto Sans Malayalam', ['Sans Serif', 'Modern'], 'മലയാളം ഡിസൈൻ · MALAYALAM'],
  ['Noto Serif Malayalam', ['Serif', 'Editorial'], 'മലയാളം ശൈലി · SERIF'],
  ['Noto Sans Gujarati', ['Sans Serif', 'Modern'], 'ગુજરાતી સ્ટુડિયો · GUJARATI'],
  ['Noto Serif Gujarati', ['Serif', 'Editorial'], 'ગુજરાતી શૈલી · SERIF'],
  ['Noto Sans Gurmukhi', ['Sans Serif', 'Modern'], 'ਪੰਜਾਬੀ ਸਟੂਡੀਓ · GURMUKHI'],
  ['Noto Serif Gurmukhi', ['Serif', 'Editorial'], 'ਪੰਜਾਬੀ ਸ਼ੈਲੀ · SERIF'],
  ['Noto Sans Arabic', ['Sans Serif', 'Modern'], 'استوديو الفيديو · ARABIC'],
  ['Noto Naskh Arabic', ['Serif', 'Editorial'], 'الخط العربي · NASKH'],
  ['Noto Sans Hebrew', ['Sans Serif', 'Modern'], 'עריכת וידאו · HEBREW'],
  ['Noto Sans JP', ['Sans Serif', 'Modern'], 'シネマ編集 · JAPANESE'],
  ['Noto Sans KR', ['Sans Serif', 'Modern'], '시네마 에디터 · KOREAN'],
  ['Noto Sans Thai', ['Sans Serif', 'Modern'], 'สตูดิโอวิดีโอ · THAI'],
  ['Noto Sans SC', ['Sans Serif', 'Modern'], '专业视频剪辑 · SC'],
  ['Noto Sans TC', ['Sans Serif', 'Modern'], '專業影片剪輯 · TC'],
];

function enrichCategories(family: string, base: FontCategory[]): FontCategory[] {
  const set = new Set<FontCategory>(base);
  const low = family.toLowerCase();
  if (set.has('Sans Serif') && set.has('Modern')) set.add('Modern Sans Serif');
  if (set.has('Sans Serif') && !set.has('Modern')) set.add('Classic Sans Serif');
  if (low.includes('black') || ['anton', 'bebas neue', 'archivo black', 'titan one', 'bowlby one'].includes(low)) {
    set.add('Black');
    set.add('Extra Bold');
  }
  if (set.has('Bold') && set.has('Display')) set.add('Extra Bold');
  if (low.includes('condensed') || ['oswald', 'teko', 'bebas neue', 'yanone kaffeesatz', 'anton'].includes(low)) set.add('Condensed');
  if (['syne', 'archivo', 'space grotesk', 'michroma', 'syncopate', 'unbounded'].includes(low)) set.add('Wide');
  if (set.has('Handwriting') || low.includes('brush') || low.includes('marker') || ['tillana', 'caveat', 'permanent marker', 'kalam'].includes(low)) set.add('Brush');
  if (set.has('Retro')) set.add('Vintage');
  if (['orbitron', 'exo 2', 'rajdhani', 'audiowide', 'chakra petch', 'oxanium', 'michroma', 'syncopate', 'space grotesk'].includes(low)) {
    set.add('Futuristic');
    set.add('Tech');
    set.add('Gaming');
  }
  if (set.has('Monospace')) set.add('Tech');
  if (set.has('Hindi and Devanagari')) set.add('Devanagari');
  if (low.includes('gujarati') || low.includes('shrikhand') || low.includes('hind vadodara')) set.add('Gujarati');
  if (low.includes('bengali') || low.includes('hind siliguri')) set.add('Bengali');
  if (low.includes('tamil')) set.add('Tamil');
  if (low.includes('telugu')) set.add('Telugu');
  if (low.includes('kannada')) set.add('Kannada');
  if (low.includes('malayalam')) set.add('Malayalam');
  return Array.from(set);
}

export const FONTS_CATALOG: FontDef[] = RAW_FONTS.map((item, idx) => {
  const [family, categories, previewSample] = item;
  return {
    id: `font-${idx + 1}-${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    family,
    categories: enrichCategories(family, categories),
    weights: [400, 600, 700, 800],
    previewSample: previewSample ?? 'The Quick Cinema Frame 0123',
  };
});

export const FONT_CATEGORIES: FontCategory[] = [
  'All',
  'Favorites',
  'Modern Sans Serif',
  'Classic Sans Serif',
  'Serif',
  'Display',
  'Bold',
  'Extra Bold',
  'Black',
  'Condensed',
  'Wide',
  'Handwriting',
  'Script',
  'Brush',
  'Retro',
  'Vintage',
  'Editorial',
  'Cinematic',
  'Minimal',
  'Futuristic',
  'Tech',
  'Gaming',
  'Decorative',
  'Monospace',
  'Devanagari',
  'Gujarati',
  'Bengali',
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
];

const fontStatusMap = new Map<string, FontLoadStatus>();
const fontListeners = new Set<() => void>();

export function getFontLoadStatus(family: string): FontLoadStatus {
  return fontStatusMap.get(family) ?? 'idle';
}

export function subscribeFontStatus(cb: () => void): () => void {
  fontListeners.add(cb);
  return () => fontListeners.delete(cb);
}

function notifyFontListeners() {
  fontListeners.forEach((cb) => cb());
}

export async function loadGoogleFont(family: string, isCustom = false): Promise<FontLoadStatus> {
  if (typeof document === 'undefined') return 'idle';
  const current = fontStatusMap.get(family);
  if (current === 'loaded' || current === 'loading') return current;
  if (isCustom) {
    fontStatusMap.set(family, 'loaded');
    return 'loaded';
  }

  fontStatusMap.set(family, 'loading');
  notifyFontListeners();

  try {
    const linkId = `gf-${family.replace(/[^a-zA-Z0-9]/g, '_')}`;
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      const encoded = encodeURIComponent(family).replace(/%20/g, '+');
      link.href = `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@0,400;0,600;0,700;1,400;1,700&display=swap`;
      await new Promise<void>((resolve, reject) => {
        link.onload = () => resolve();
        link.onerror = () => reject(new Error(`Failed to fetch stylesheet for ${family}`));
        document.head.appendChild(link);
      });
    }

    if (document.fonts && typeof document.fonts.load === 'function') {
      await Promise.race([
        document.fonts.load(`700 24px "${family}"`),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
      const loaded = document.fonts.check(`16px "${family}"`);
      fontStatusMap.set(family, loaded ? 'loaded' : 'unavailable');
    } else {
      fontStatusMap.set(family, 'loaded');
    }
  } catch {
    fontStatusMap.set(family, 'unavailable');
  }

  notifyFontListeners();
  return fontStatusMap.get(family) ?? 'unavailable';
}

export async function importCustomFontFile(file: File): Promise<FontDef> {
  const familyName = file.name.replace(/\.(ttf|otf|woff2?|eot)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Custom Font';
  const buffer = await file.arrayBuffer();
  const face = new FontFace(familyName, buffer);
  await face.load();
  document.fonts.add(face);
  fontStatusMap.set(familyName, 'loaded');
  notifyFontListeners();

  return {
    id: `custom-font-${Date.now()}`,
    family: familyName,
    categories: ['Display', 'Modern'],
    weights: [400, 700],
    previewSample: `${familyName} — Imported Font`,
    isCustom: true,
  };
}
