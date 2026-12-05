import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyEasing,
  deleteKeyframeAtTime,
  duplicateKeyframe,
  evaluateClipStateAtTime,
  getNextKeyframeTime,
  getPreviousKeyframeTime,
  upsertKeyframeAtTime,
} from './keyframeEngine';
import {
  createClipFromMedia,
  createDefaultTextStyle,
  duplicateClip,
  formatTimecode,
  magneticPackTrack,
  rippleDeleteClip,
  snapTimelineTime,
  splitClipAtTime,
  trimClipEdge,
} from './timelineEngine';
import {
  exportCaptionsSrt,
  exportCaptionsTxt,
  exportCaptionsVtt,
  normalizeHinglishSpelling,
  transliterateHindiToHinglish,
} from './captionEngine';
import { AUDIO_LIBRARY_CATEGORIES, validateMediaFileDescriptor } from './mediaManager';
import { ELEMENTS_CATALOG, ELEMENT_CATEGORIES } from '../catalogs/elements';
import { TRANSITIONS_CATALOG, TRANSITION_CATEGORIES } from '../catalogs/transitions';
import { EFFECTS_CATALOG, EFFECT_CATEGORIES } from '../catalogs/effects';
import { FILTER_PRESETS, FILTER_CATEGORIES, TEXT_CATEGORY_PRESETS } from '../catalogs/filtersAndAssets';
import { FONTS_CATALOG } from '../catalogs/fonts';
import { LANGUAGES_CATALOG } from '../catalogs/languages';
import { ALL_TEXT_ANIMATIONS, evaluateTextAnimation } from '../catalogs/textAnimations';
import { MediaAsset } from '../types/editor';

const sampleAsset: MediaAsset = {
  id: 'media-1',
  name: 'Mountain.jpg',
  kind: 'image',
  src: '/src/assets/images/sample_mountain_cinema_1796403730948.jpg',
  duration: 8,
  width: 1920,
  height: 1080,
};

test('Catalog counts and uniqueness meet all expanded master specifications', () => {
  assert.equal(ELEMENTS_CATALOG.length, 450, `Expected 450 elements, got ${ELEMENTS_CATALOG.length}`);
  assert.equal(ELEMENT_CATEGORIES.length - 1, 15, 'Expected 15 element categories');
  assert.equal(new Set(ELEMENTS_CATALOG.map((e) => e.name)).size, ELEMENTS_CATALOG.length, 'Duplicate element names found');

  assert.equal(EFFECTS_CATALOG.length, 200, `Expected 200 effects, got ${EFFECTS_CATALOG.length}`);
  assert.equal(EFFECT_CATEGORIES.length - 1, 20, 'Expected 20 effect categories');
  assert.equal(new Set(EFFECTS_CATALOG.map((e) => e.name)).size, EFFECTS_CATALOG.length, 'Duplicate effect names found');

  assert.equal(TRANSITIONS_CATALOG.length, 200, `Expected 200 transitions, got ${TRANSITIONS_CATALOG.length}`);
  assert.equal(TRANSITION_CATEGORIES.length - 1, 20, 'Expected 20 transition categories');
  assert.equal(new Set(TRANSITIONS_CATALOG.map((t) => t.name)).size, TRANSITIONS_CATALOG.length, 'Duplicate transition names found');

  assert.equal(FILTER_PRESETS.length, 200, `Expected 200 filters, got ${FILTER_PRESETS.length}`);
  assert.equal(FILTER_CATEGORIES.length - 1, 20, 'Expected 20 filter categories');
  assert.equal(new Set(FILTER_PRESETS.map((f) => f.name)).size, FILTER_PRESETS.length, 'Duplicate filter names found');

  assert.equal(TEXT_CATEGORY_PRESETS.length, 19, 'Expected 19 text category presets');
  assert.equal(AUDIO_LIBRARY_CATEGORIES.length - 1, 21, 'Expected 21 audio library categories');

  assert.ok(FONTS_CATALOG.length >= 300, `Expected >=300 fonts, got ${FONTS_CATALOG.length}`);
  assert.equal(new Set(FONTS_CATALOG.map((f) => f.family)).size, FONTS_CATALOG.length, 'Duplicate font families found');

  assert.ok(ALL_TEXT_ANIMATIONS.length >= 100, `Expected >=100 text animations, got ${ALL_TEXT_ANIMATIONS.length}`);
  assert.equal(LANGUAGES_CATALOG.length, 65, 'Expected 65 languages (Indian + International)');
});

test('Hinglish transliteration preserves Hindi words in Roman script without translating', () => {
  const res = transliterateHindiToHinglish('आज मैं तुम्हें एक बहुत जरूरी बात बताने वाला हूँ।');
  assert.ok(res.toLowerCase().includes('aaj main tumhe ek bahut zaroori baat batane wala hoon'));
  assert.ok(!res.toLowerCase().includes('today'), 'Must NOT translate Hindi into English');

  const normalized = normalizeHinglishSpelling('Ye jarooree aur thik hai bhai', { bhai: 'dost' });
  assert.ok(normalized.includes('zaroori'));
  assert.ok(normalized.includes('theek'));
  assert.ok(normalized.includes('dost'));
});

test('Caption SRT, VTT, and TXT exporters format timestamps cleanly', () => {
  const capClip = createClipFromMedia(sampleAsset, 'track-cap', 1.5);
  capClip.type = 'caption';
  capClip.duration = 2.5;
  capClip.captionText = 'Namaste doston!';

  const srt = exportCaptionsSrt([capClip]);
  assert.ok(srt.includes('00:00:01,500 --> 00:00:04,000'));
  assert.ok(srt.includes('Namaste doston!'));

  const vtt = exportCaptionsVtt([capClip]);
  assert.ok(vtt.startsWith('WEBVTT'));
  assert.ok(vtt.includes('00:00:01.500 --> 00:00:04.000'));

  const txt = exportCaptionsTxt([capClip]);
  assert.equal(txt.trim(), 'Namaste doston!');
});

test('Media file validator accepts valid AV/image formats and rejects unsupported or empty files', () => {
  assert.equal(validateMediaFileDescriptor('clip.mp4', 'video/mp4', 1024).valid, true);
  assert.equal(validateMediaFileDescriptor('audio.mp3', 'audio/mpeg', 2048).valid, true);
  assert.equal(validateMediaFileDescriptor('graphic.svg', 'image/svg+xml', 512).valid, true);
  assert.equal(validateMediaFileDescriptor('movie.mkv', '', 4096).valid, true);

  const emptyErr = validateMediaFileDescriptor('broken.mp4', 'video/mp4', 0);
  assert.equal(emptyErr.valid, false);

  const pdfErr = validateMediaFileDescriptor('document.pdf', 'application/pdf', 5000);
  assert.equal(pdfErr.valid, false);
  assert.ok(pdfErr.reason?.includes('Unsupported'));
});

test('Keyframe engine interpolates visual transform properties smoothly', () => {
  const clip = createClipFromMedia(sampleAsset, 'track-v1', 2);
  clip.keyframes = upsertKeyframeAtTime(clip, 0, { x: -0.4, y: 0, scale: 1, rotation: 0, opacity: 0.5 }, 'linear');
  clip.keyframes = upsertKeyframeAtTime(clip, 4, { x: 0.4, y: 0.2, scale: 1.5, rotation: 90, opacity: 1 }, 'linear');

  const mid = evaluateClipStateAtTime(clip, 4);
  assert.ok(Math.abs(mid.x - 0) < 0.001);
  assert.ok(Math.abs(mid.y - 0.1) < 0.001);
  assert.ok(Math.abs(mid.scale - 1.25) < 0.001);
  assert.ok(Math.abs(mid.rotation - 45) < 0.001);
  assert.ok(Math.abs(mid.opacity - 0.75) < 0.001);

  assert.equal(getPreviousKeyframeTime(clip, 4), 2);
  assert.equal(getNextKeyframeTime(clip, 4), 6);

  const dup = duplicateKeyframe(clip.keyframes, clip.keyframes[0].id, 1);
  assert.equal(dup.length, 3);

  const afterDel = deleteKeyframeAtTime(clip, 0);
  assert.equal(afterDel.length, 1);
});

test('Easing curves respect boundary conditions', () => {
  for (const easing of ['linear', 'ease-in', 'ease-out', 'ease-in-out', 'smooth', 'bounce', 'elastic'] as const) {
    assert.ok(Math.abs(applyEasing(0, easing)) < 0.001);
    assert.ok(Math.abs(applyEasing(1, easing) - 1) < 0.001);
  }
});

test('Timeline operations: split, trim, ripple delete, magnetic pack, snap, duplicate, timecode', () => {
  const clipA = createClipFromMedia(sampleAsset, 'track-v1', 0);
  clipA.duration = 6;
  const split = splitClipAtTime([clipA], clipA.id, 2.5);
  assert.equal(split.length, 2);
  assert.equal(split[0].duration, 2.5);
  assert.equal(split[1].startTime, 2.5);
  assert.equal(split[1].duration, 3.5);

  const trimmed = trimClipEdge(split[0], 'right', -0.5);
  assert.equal(trimmed.duration, 2.0);

  const { clips: duped } = duplicateClip(split, split[1].id);
  assert.equal(duped.length, 3);
  assert.equal(duped[2].startTime, 6);

  const rippled = rippleDeleteClip(duped, duped[0].id);
  assert.equal(rippled.length, 2);
  assert.equal(rippled[0].startTime, 0);

  const gapped = [
    { ...clipA, id: 'c1', startTime: 2, duration: 2 },
    { ...clipA, id: 'c2', startTime: 8, duration: 3 },
  ];
  const packed = magneticPackTrack(gapped, 'track-v1');
  assert.equal(packed[0].startTime, 0);
  assert.equal(packed[1].startTime, 2);

  const snapped = snapTimelineTime(2.05, packed, 'c2', 5, 0.15);
  assert.equal(snapped, 2);

  assert.equal(formatTimecode(62.5, 30), '00:01:02:15');
});

test('Text animation evaluator computes in, out, and loop phases', () => {
  const style = createDefaultTextStyle('TEST');
  const startState = evaluateTextAnimation({
    inId: 'fade-in',
    outId: 'fade-out',
    loopId: 'loop-pulse',
    comboId: 'none',
    localTime: 0,
    duration: 4,
    animDuration: style.animDuration,
    animDelay: 0,
    animSpeed: 1,
    animIntensity: 100,
    animEasing: 'linear',
    animDirection: 'normal',
  });
  assert.equal(startState.opacity, 0);

  const midState = evaluateTextAnimation({
    inId: 'fade-in',
    outId: 'fade-out',
    loopId: 'loop-pulse',
    comboId: 'none',
    localTime: 2,
    duration: 4,
    animDuration: 0.6,
    animDelay: 0,
    animSpeed: 1,
    animIntensity: 100,
    animEasing: 'linear',
    animDirection: 'normal',
  });
  assert.equal(midState.opacity, 1);
});
