import { Clip, TranscriptSegment } from '../types/editor';

// Natural Hinglish word overrides so common spoken Hindi renders in clean conversational Roman Hindi
const HINGLISH_WORD_MAP: Record<string, string> = {
  'आज': 'Aaj',
  'मैं': 'main',
  'मै': 'main',
  'तुम्हें': 'tumhe',
  'तुम्हे': 'tumhe',
  'तुमको': 'tumko',
  'एक': 'ek',
  'बहुत': 'bahut',
  'जरूरी': 'zaroori',
  'ज़रूरी': 'zaroori',
  'बात': 'baat',
  'बताने': 'batane',
  'वाला': 'wala',
  'वाली': 'wali',
  'वाले': 'wale',
  'हूं': 'hoon',
  'हूँ': 'hoon',
  'है': 'hai',
  'हैं': 'hain',
  'और': 'aur',
  'या': 'ya',
  'लेकिन': 'lekin',
  'मगर': 'magar',
  'क्योंकि': 'kyunki',
  'अगर': 'agar',
  'तो': 'toh',
  'भी': 'bhi',
  'ही': 'hi',
  'नहीं': 'nahi',
  'नही': 'nahi',
  'क्या': 'kya',
  'कैसे': 'kaise',
  'कब': 'kab',
  'कहाँ': 'kahan',
  'कहां': 'kahan',
  'कौन': 'kaun',
  'क्यों': 'kyun',
  'हम': 'hum',
  'आप': 'aap',
  'तुम': 'tum',
  'यह': 'yeh',
  'ये': 'ye',
  'वह': 'woh',
  'वो': 'woh',
  'इस': 'is',
  'उस': 'us',
  'में': 'mein',
  'से': 'se',
  'को': 'ko',
  'का': 'ka',
  'की': 'ki',
  'के': 'ke',
  'पर': 'par',
  'लिए': 'liye',
  'साथ': 'saath',
  'वीडियो': 'video',
  'चैनल': 'channel',
  'सब्सक्राइब': 'subscribe',
  'लाइक': 'like',
  'शेयर': 'share',
  'नमस्ते': 'Namaste',
  'दोस्तों': 'doston',
  'दोस्तो': 'dosto',
  'अच्छा': 'achha',
  'ठीक': 'theek',
  'चलो': 'chalo',
  'देखते': 'dekhte',
  'करते': 'karte',
  'सकते': 'sakte',
  'रहा': 'raha',
  'रही': 'rahi',
  'रहे': 'rahe',
  'गया': 'gaya',
  'गई': 'gayi',
  'था': 'tha',
  'थी': 'thi',
  'थे': 'the',
};

const CONSONANTS: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh',
  'ष': 'sh', 'स': 's', 'ह': 'h',
  'क़': 'q', 'ख़': 'kh', 'ग़': 'gh', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f', 'य़': 'y',
};

const VOWELS_INDEP: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
  'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o',
};

const MATRAS: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo',
  'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o',
};

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

function transliterateDevanagariWord(word: string): string {
  if (HINGLISH_WORD_MAP[word]) return HINGLISH_WORD_MAP[word];

  const chars = Array.from(word);
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (DEVANAGARI_DIGITS[ch]) {
      out += DEVANAGARI_DIGITS[ch];
      continue;
    }
    if (ch === '।') {
      out += '.';
      continue;
    }
    if (VOWELS_INDEP[ch]) {
      out += VOWELS_INDEP[ch];
      continue;
    }
    // Check nukta combination
    const pair = next === '़' ? ch + next : ch;
    const stepAdvance = next === '़' ? 1 : 0;
    const cons = CONSONANTS[pair] || CONSONANTS[ch];
    if (cons) {
      i += stepAdvance;
      const after = chars[i + 1];
      if (after === '्') {
        out += cons;
        i += 1;
      } else if (after && MATRAS[after]) {
        out += cons + MATRAS[after];
        i += 1;
      } else {
        // Hindi schwa deletion at word end
        const isLast = i === chars.length - 1;
        out += isLast && out.length > 0 ? cons : `${cons}a`;
      }
      continue;
    }
    if (ch === 'ं' || ch === 'ँ') {
      out += 'n';
      continue;
    }
    if (ch === 'ः') {
      out += 'h';
      continue;
    }
    out += ch;
  }
  return out;
}

/**
 * Deterministic Devanagari -> Hinglish (Roman Hindi) transliterator.
 * Preserves the spoken Hindi language in Roman/English letters rather than translating meaning.
 */
export function transliterateHindiToHinglish(
  input: string,
  customVocab: Record<string, string> = {}
): string {
  if (!input) return '';
  const tokens = input.split(/(\s+)/);
  const converted = tokens.map((tok) => {
    if (!tok || /^\s+$/.test(tok)) return tok;
    const match = tok.match(/^([^\p{L}\p{N}\p{M}]*)(.+?)([^\p{L}\p{N}\p{M}]*)$/u);
    if (!match) return tok;
    const [, lead, core, trail] = match;
    const normalizedTrail = trail.replace(/।/g, '.');
    if (customVocab[core]) return `${lead}${customVocab[core]}${normalizedTrail}`;
    const hasDevanagari = /[\u0900-\u097F]/.test(core);
    if (!hasDevanagari) return `${lead}${core}${normalizedTrail}`;
    const roman = transliterateDevanagariWord(core);
    return `${lead}${roman}${normalizedTrail}`;
  });

  let joined = converted.join('').replace(/।/g, '.').replace(/\s+([,.!?])/g, '$1');
  if (joined.length > 0 && /^[a-z]/.test(joined)) {
    joined = joined.charAt(0).toUpperCase() + joined.slice(1);
  }
  return joined;
}

/**
 * Normalizes Roman Hindi spellings consistently (e.g. jarooree -> zaroori, me -> mein when matched).
 */
export function normalizeHinglishSpelling(text: string, customVocab: Record<string, string> = {}): string {
  const rules: Array<[RegExp, string]> = [
    [/\bjaroo?r[ie]+\b/gi, 'zaroori'],
    [/\bjindagi\b/gi, 'zindagi'],
    [/\bacha\b/gi, 'achha'],
    [/\bthik\b/gi, 'theek'],
    [/\bhu\b/gi, 'hoon'],
    [/\bhun\b/gi, 'hoon'],
    [/\bkyonki\b/gi, 'kyunki'],
    [/\bnhi\b/gi, 'nahi'],
  ];
  let out = text;
  for (const [re, rep] of rules) {
    out = out.replace(re, rep);
  }
  for (const [from, to] of Object.entries(customVocab)) {
    if (!from.trim()) continue;
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), to);
  }
  return out;
}

function fmtSrtTime(sec: number): string {
  const safe = Math.max(0, sec);
  const h = String(Math.floor(safe / 3600)).padStart(2, '0');
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const s = String(Math.floor(safe % 60)).padStart(2, '0');
  const ms = String(Math.round((safe % 1) * 1000)).padStart(3, '0');
  return `${h}:${m}:${s},${ms}`;
}

function fmtVttTime(sec: number): string {
  return fmtSrtTime(sec).replace(',', '.');
}

export function exportCaptionsSrt(clips: Clip[]): string {
  const sorted = [...clips].sort((a, b) => a.startTime - b.startTime);
  return sorted
    .map((c, idx) => {
      const txt = c.captionText ?? c.textStyle?.content ?? '';
      return `${idx + 1}\n${fmtSrtTime(c.startTime)} --> ${fmtSrtTime(c.startTime + c.duration)}\n${txt}\n`;
    })
    .join('\n');
}

export function exportCaptionsVtt(clips: Clip[]): string {
  const sorted = [...clips].sort((a, b) => a.startTime - b.startTime);
  const body = sorted
    .map((c) => {
      const txt = c.captionText ?? c.textStyle?.content ?? '';
      return `${fmtVttTime(c.startTime)} --> ${fmtVttTime(c.startTime + c.duration)}\n${txt}\n`;
    })
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

export function exportCaptionsTxt(clips: Clip[]): string {
  const sorted = [...clips].sort((a, b) => a.startTime - b.startTime);
  return sorted.map((c) => c.captionText ?? c.textStyle?.content ?? '').filter(Boolean).join('\n');
}

export function exportTranscriptSrt(segments: TranscriptSegment[]): string {
  return segments
    .map((s, idx) => `${idx + 1}\n${fmtSrtTime(s.startSec)} --> ${fmtSrtTime(s.endSec)}\n${s.speaker ? `${s.speaker}: ` : ''}${s.text}\n`)
    .join('\n');
}

export function exportTranscriptVtt(segments: TranscriptSegment[]): string {
  const body = segments
    .map((s) => `${fmtVttTime(s.startSec)} --> ${fmtVttTime(s.endSec)}\n${s.speaker ? `<v ${s.speaker}>` : ''}${s.text}\n`)
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

export function exportTranscriptTxt(segments: TranscriptSegment[], preferHinglish = false): string {
  return segments
    .map((s) => {
      const line = preferHinglish ? (s.hinglishText || transliterateHindiToHinglish(s.text)) : s.text;
      return `[${fmtVttTime(s.startSec).slice(0, 8)}] ${s.speaker ? `${s.speaker}: ` : ''}${line}`;
    })
    .join('\n');
}
