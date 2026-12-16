import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeWavBytes,
  buildStyleDirection,
  countWords,
  createTitleFromText,
  estimateSpeechSeconds,
  extractUniqueDialogueSpeakers,
  filterVoices,
  formatDuration,
  formatTimePrecise,
  insertTextAtCursor,
  pickDefaultVoiceForGender,
  validateSynthesisPayload,
} from './studioLogic';
import type { VoiceProfile } from '../types/studio';

function buildTestWav(sampleRate: number, durationSec: number): Uint8Array {
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  bytes.set([0x52, 0x49, 0x46, 0x46], 0);
  view.setUint32(4, 36 + dataSize, true);
  bytes.set([0x57, 0x41, 0x56, 0x45], 8);
  bytes.set([0x66, 0x6d, 0x74, 0x20], 12);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  bytes.set([0x64, 0x61, 0x74, 0x61], 36);
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i++) {
    const envelope = i < numSamples / 2 ? 0.8 : 0.2;
    const val = Math.round(
      Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 32767 * envelope
    );
    view.setInt16(44 + i * 2, val, true);
  }
  return bytes;
}

test('countWords and estimateSpeechSeconds compute realistic durations', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   hello   world  '), 2);
  assert.equal(estimateSpeechSeconds(''), 0);
  assert.equal(estimateSpeechSeconds('one two three four five'), 2);
});

test('formatDuration and formatTimePrecise format timestamps cleanly', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatTimePrecise(9), '00:09');
  assert.equal(formatTimePrecise(125), '02:05');
});

test('insertTextAtCursor inserts vocal cues with clean spacing', () => {
  const result = insertTextAtCursor('Hello world', '<breath>', 5, 5);
  assert.equal(result.text, 'Hello <breath> world');
  assert.equal(result.nextCursor, 14);
});

test('validateSynthesisPayload rejects empty text and invalid voices', () => {
  const emptyRes = validateSynthesisPayload({
    mode: 'single',
    text: '   ',
    voice: 'Kore',
  });
  assert.equal(emptyRes.valid, false);

  const okRes = validateSynthesisPayload({
    mode: 'single',
    model: 'gemini-3.8-flash-lite-tts',
    text: 'Welcome to Voxora AI.',
    voice: 'Kore',
    language: 'bn-BD',
    style: 'Warm studio narrator',
  });
  assert.equal(okRes.valid, true);
  if (okRes.valid) {
    assert.equal(okRes.normalized.voice, 'Kore');
    assert.equal(okRes.normalized.language, 'bn-BD');
  }
});

test('validateSynthesisPayload normalizes dialogue lines and forces flagship model', () => {
  const res = validateSynthesisPayload({
    mode: 'dialogue',
    model: 'gemini-3.8-flash-lite-tts',
    lines: [
      { speaker: 'Alex', voice: 'Puck', text: 'Welcome back!' },
      { speaker: 'Sam', voice: 'Kore', text: '   ' },
      { speaker: 'Sam', voice: 'Kore', text: '|yeah| Great to be here.' },
    ],
  });
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.normalized.model, 'gemini-3.8-flash-tts');
    assert.equal(res.normalized.lines?.length, 2);
  }
});

test('extractUniqueDialogueSpeakers preserves first voice assignment per speaker', () => {
  const speakers = extractUniqueDialogueSpeakers([
    { speaker: 'Alex', voice: 'Puck' },
    { speaker: 'Sam', voice: 'Kore' },
    { speaker: 'Alex', voice: 'Puck' },
  ]);
  assert.deepEqual(speakers, [
    { speaker: 'Alex', voice: 'Puck' },
    { speaker: 'Sam', voice: 'Kore' },
  ]);
});

test('filterVoices and pickDefaultVoiceForGender match category, query, and gender', () => {
  const sampleVoices: VoiceProfile[] = [
    {
      id: 'kore',
      name: 'Clara',
      baseVoice: 'Kore',
      category: 'Narration',
      gender: 'Female',
      accent: 'American',
      ageGroup: 'Adult',
      toneSummary: 'Warm, articulate, composed',
      stylePrompt: 'Calm audiobook narrator',
      sampleLine: 'Sample',
    },
    {
      id: 'puck',
      name: 'Leo',
      baseVoice: 'Puck',
      category: 'Conversational',
      gender: 'Male',
      accent: 'American',
      ageGroup: 'Young Adult',
      toneSummary: 'Bright, upbeat podcast host',
      stylePrompt: 'Energetic conversationalist',
      sampleLine: 'Sample',
    },
  ];

  assert.equal(filterVoices(sampleVoices, 'All', '').length, 2);
  assert.equal(filterVoices(sampleVoices, 'Narration', '').length, 1);
  assert.equal(filterVoices(sampleVoices, 'All', 'podcast').length, 1);
  assert.equal(filterVoices(sampleVoices, 'All', '', 'Female').length, 1);
  assert.equal(pickDefaultVoiceForGender(sampleVoices, 'Male').id, 'puck');
  assert.equal(pickDefaultVoiceForGender(sampleVoices, 'Female').id, 'kore');
});

test('buildStyleDirection composes emotion, speed, and custom notes cleanly', () => {
  const composed = buildStyleDirection('Warm narrator', 'Happy', 'Slow', 'Close mic');
  assert.ok(composed.includes('Warm narrator'));
  assert.ok(composed.includes('cheerful'));
  assert.ok(composed.includes('Slow'));
  assert.ok(composed.includes('Close mic'));
});

test('analyzeWavBytes computes duration and amplitude envelope from WAV PCM', () => {
  const wav = buildTestWav(24000, 2);
  const analysis = analyzeWavBytes(wav, 16);
  assert.ok(Math.abs(analysis.durationSec - 2) < 0.05);
  assert.equal(analysis.peaks.length, 16);
  assert.ok(analysis.peaks[1] > analysis.peaks[12]);
});

test('createTitleFromText truncates cleanly', () => {
  assert.equal(createTitleFromText('Short line'), 'Short line');
  assert.equal(
    createTitleFromText(
      'This is a significantly longer sentence that should truncate neatly',
      25
    ).length <= 25,
    true
  );
});
