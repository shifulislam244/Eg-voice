import type {
  BaseVoiceId,
  DialogueLine,
  EmotionPreset,
  SpeedPreset,
  SynthesisRequestPayload,
  VoiceCategory,
  VoiceGender,
  VoiceProfile,
} from '../types/studio';

export const ALLOWED_BASE_VOICES: ReadonlySet<BaseVoiceId> = new Set([
  'Kore',
  'Puck',
  'Charon',
  'Fenrir',
  'Zephyr',
]);

export const MAX_SINGLE_TEXT_LENGTH = 4500;
export const MAX_DIALOGUE_LINES = 20;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function estimateSpeechSeconds(text: string): number {
  const words = countWords(text);
  if (words === 0) return 0;
  return Math.max(1, Math.round(words / 2.4));
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSec = Math.round(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTimePrecise(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function filterVoices(
  voices: VoiceProfile[],
  category: VoiceCategory,
  query: string,
  genderFilter: 'All' | VoiceGender = 'All'
): VoiceProfile[] {
  const q = query.trim().toLowerCase();
  return voices.filter((voice) => {
    const matchesCategory = category === 'All' || voice.category === category;
    if (!matchesCategory) return false;
    const matchesGender =
      genderFilter === 'All' || voice.gender === genderFilter;
    if (!matchesGender) return false;
    if (!q) return true;
    return (
      voice.name.toLowerCase().includes(q) ||
      voice.toneSummary.toLowerCase().includes(q) ||
      voice.category.toLowerCase().includes(q) ||
      voice.accent.toLowerCase().includes(q) ||
      voice.stylePrompt.toLowerCase().includes(q)
    );
  });
}

export function pickDefaultVoiceForGender(
  voices: VoiceProfile[],
  gender: VoiceGender
): VoiceProfile {
  return (
    voices.find((v) => v.gender === gender && !v.isCustom) ??
    voices.find((v) => v.gender === gender) ??
    voices[0]
  );
}

export function buildStyleDirection(
  baseStyle: string,
  emotion: EmotionPreset,
  speed: SpeedPreset,
  customNotes?: string
): string {
  const parts: string[] = [];
  const trimmedBase = baseStyle.trim();
  if (trimmedBase) parts.push(trimmedBase);

  if (emotion !== 'Natural') {
    const emotionMap: Record<Exclude<EmotionPreset, 'Natural'>, string> = {
      Happy: 'Upbeat, warm, cheerful emotional expression',
      Calm: 'Calm, soothing, relaxed delivery',
      Sad: 'Gentle, somber, empathetic emotional tone',
      Serious: 'Focused, authoritative, serious tone',
      Energetic: 'High-energy, dynamic, engaging cadence',
    };
    parts.push(emotionMap[emotion]);
  }

  if (speed === 'Slow') {
    parts.push('Slow, unhurried speaking pace with clear pauses');
  } else if (speed === 'Fast') {
    parts.push('Brisk, crisp speaking pace');
  }

  if (customNotes && customNotes.trim()) {
    parts.push(customNotes.trim());
  }

  return parts.join('. ');
}

export function insertTextAtCursor(
  original: string,
  insertion: string,
  selectionStart: number,
  selectionEnd: number
): { text: string; nextCursor: number } {
  const safeStart = Math.max(0, Math.min(selectionStart, original.length));
  const safeEnd = Math.max(safeStart, Math.min(selectionEnd, original.length));
  const before = original.slice(0, safeStart);
  const after = original.slice(safeEnd);
  const needsLeadingSpace =
    before.length > 0 && !/\s$/.test(before) ? ' ' : '';
  const needsTrailingSpace =
    after.length > 0 && !/^\s/.test(after) ? ' ' : '';
  const inserted = `${needsLeadingSpace}${insertion}${needsTrailingSpace}`;
  const text = `${before}${inserted}${after}`;
  const nextCursor = before.length + inserted.length;
  return { text, nextCursor };
}

export function validateSynthesisPayload(
  payload: Partial<SynthesisRequestPayload>
): { valid: true; normalized: SynthesisRequestPayload } | { valid: false; error: string } {
  const mode = payload.mode === 'dialogue' ? 'dialogue' : 'single';
  const model =
    payload.model === 'gemini-3.8-flash-tts'
      ? 'gemini-3.8-flash-tts'
      : 'gemini-3.8-flash-lite-tts';

  if (mode === 'single') {
    const text = (payload.text ?? '').trim();
    if (!text) {
      return { valid: false, error: 'Please enter a script to synthesize.' };
    }
    if (text.length > MAX_SINGLE_TEXT_LENGTH) {
      return {
        valid: false,
        error: `Script exceeds the ${MAX_SINGLE_TEXT_LENGTH} character limit.`,
      };
    }
    const voice = payload.voice ?? 'Kore';
    if (!ALLOWED_BASE_VOICES.has(voice)) {
      return { valid: false, error: `Unsupported voice selection: ${voice}` };
    }
    return {
      valid: true,
      normalized: {
        mode: 'single',
        model,
        text,
        voice,
        language: (payload.language ?? 'en-US').trim() || 'en-US',
        style: payload.style?.trim() || undefined,
      },
    };
  }

  const rawLines = Array.isArray(payload.lines) ? payload.lines : [];
  const cleanedLines = rawLines
    .map((line) => ({
      speaker: (line.speaker ?? '').trim(),
      voice: line.voice,
      style: line.style?.trim() || undefined,
      text: (line.text ?? '').trim(),
    }))
    .filter((line) => line.text.length > 0);

  if (cleanedLines.length === 0) {
    return {
      valid: false,
      error: 'Please add at least one dialogue line with text.',
    };
  }
  if (cleanedLines.length > MAX_DIALOGUE_LINES) {
    return {
      valid: false,
      error: `Dialogue supports up to ${MAX_DIALOGUE_LINES} lines per render.`,
    };
  }
  for (const line of cleanedLines) {
    if (!line.speaker) {
      return {
        valid: false,
        error: 'Each dialogue line requires a speaker name.',
      };
    }
    if (!ALLOWED_BASE_VOICES.has(line.voice)) {
      return {
        valid: false,
        error: `Unsupported voice for speaker "${line.speaker}".`,
      };
    }
  }

  return {
    valid: true,
    normalized: {
      mode: 'dialogue',
      model: 'gemini-3.8-flash-tts',
      lines: cleanedLines,
    },
  };
}

export function extractUniqueDialogueSpeakers(
  lines: Array<Pick<DialogueLine, 'speaker' | 'voice'>>
): Array<{ speaker: string; voice: BaseVoiceId }> {
  const seen = new Map<string, BaseVoiceId>();
  for (const line of lines) {
    const name = line.speaker.trim();
    if (name && !seen.has(name)) {
      seen.set(name, line.voice);
    }
  }
  return Array.from(seen.entries()).map(([speaker, voice]) => ({
    speaker,
    voice,
  }));
}

export function analyzeWavBytes(
  bytes: Uint8Array,
  barCount = 48
): { durationSec: number; peaks: number[] } {
  const fallbackPeaks = Array.from({ length: barCount }, (_, i) =>
    Number((0.25 + 0.45 * Math.abs(Math.sin(i * 0.45))).toFixed(3))
  );

  if (bytes.byteLength < 44) {
    return { durationSec: 0, peaks: fallbackPeaks };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);

  if (riff !== 'RIFF' || wave !== 'WAVE') {
    return { durationSec: 0, peaks: fallbackPeaks };
  }

  let offset = 12;
  let sampleRate = 24000;
  let numChannels = 1;
  let bitsPerSample = 16;
  let dataOffset = 44;
  let dataSize = bytes.byteLength - 44;

  while (offset + 8 <= bytes.byteLength) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const chunkSize = view.getUint32(offset + 4, true);

    if (chunkId === 'fmt ' && offset + 24 <= bytes.byteLength) {
      numChannels = Math.max(1, view.getUint16(offset + 10, true));
      sampleRate = Math.max(8000, view.getUint32(offset + 12, true));
      bitsPerSample = Math.max(8, view.getUint16(offset + 22, true));
    } else if (chunkId === 'data') {
      dataOffset = offset + 8;
      dataSize = Math.min(chunkSize, bytes.byteLength - dataOffset);
      break;
    }

    offset += 8 + chunkSize + (chunkSize % 2);
  }

  const bytesPerSample = Math.max(1, Math.floor(bitsPerSample / 8));
  const totalSamples = Math.floor(dataSize / (bytesPerSample * numChannels));
  const durationSec = totalSamples > 0 ? totalSamples / sampleRate : 0;

  if (totalSamples === 0 || bitsPerSample !== 16) {
    return { durationSec, peaks: fallbackPeaks };
  }

  const stride = Math.max(1, Math.floor(totalSamples / barCount));
  const rawPeaks: number[] = [];
  let maxAmplitude = 0;

  for (let b = 0; b < barCount; b++) {
    const startSample = b * stride;
    const endSample = Math.min(totalSamples, startSample + stride);
    let peak = 0;
    const step = Math.max(1, Math.floor((endSample - startSample) / 64));

    for (let s = startSample; s < endSample; s += step) {
      const bytePos = dataOffset + s * numChannels * 2;
      if (bytePos + 1 < bytes.byteLength) {
        const sample = Math.abs(view.getInt16(bytePos, true)) / 32768;
        if (sample > peak) peak = sample;
      }
    }
    rawPeaks.push(peak);
    if (peak > maxAmplitude) maxAmplitude = peak;
  }

  const normalizer = maxAmplitude > 0.05 ? maxAmplitude : 1;
  const peaks = rawPeaks.map((p) =>
    Number(Math.max(0.08, Math.min(1, p / normalizer)).toFixed(3))
  );

  return { durationSec, peaks };
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function createTitleFromText(text: string, maxLen = 44): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Untitled generation';
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}
