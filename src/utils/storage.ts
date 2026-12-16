import type {
  AudioHistoryItem,
  DialogueLine,
  EmotionPreset,
  SpeedPreset,
  UserPreferences,
  VoiceGender,
  VoiceProfile,
} from '../types/studio';

const DB_NAME = 'voxora_studio_db';
const DB_VERSION = 1;
const STORE_HISTORY = 'audio_history';

const CUSTOM_VOICES_KEY = 'voxora_custom_voices_v1';
const DRAFT_SYNTHESIS_KEY = 'voxora_draft_synthesis_v1';
const DRAFT_DIALOGUE_KEY = 'voxora_draft_dialogue_v1';
const USER_PREFS_KEY = 'voxora_user_prefs_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function loadAudioHistory(): Promise<AudioHistoryItem[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readonly');
      const store = tx.objectStore(STORE_HISTORY);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as AudioHistoryItem[]) ?? [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveAudioHistoryItem(
  item: AudioHistoryItem
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      const store = tx.objectStore(STORE_HISTORY);
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Non-fatal
  }
}

export async function deleteAudioHistoryItem(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      const store = tx.objectStore(STORE_HISTORY);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore
  }
}

export async function clearAllAudioHistory(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      const store = tx.objectStore(STORE_HISTORY);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore
  }
}

export function loadCustomVoices(): VoiceProfile[] {
  try {
    const raw = localStorage.getItem(CUSTOM_VOICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomVoices(voices: VoiceProfile[]): void {
  try {
    localStorage.setItem(CUSTOM_VOICES_KEY, JSON.stringify(voices));
  } catch {
    // Ignore
  }
}

export interface SynthesisDraft {
  text: string;
  voiceId: string;
  gender: VoiceGender;
  language: string;
  emotion: EmotionPreset;
  speed: SpeedPreset;
  stylePrompt: string;
  model: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';
}

export function loadSynthesisDraft(): SynthesisDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_SYNTHESIS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SynthesisDraft;
  } catch {
    return null;
  }
}

export function saveSynthesisDraft(draft: SynthesisDraft): void {
  try {
    localStorage.setItem(DRAFT_SYNTHESIS_KEY, JSON.stringify(draft));
  } catch {
    // Ignore
  }
}

export function loadDialogueDraft(): DialogueLine[] | null {
  try {
    const raw = localStorage.getItem(DRAFT_DIALOGUE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDialogueDraft(lines: DialogueLine[]): void {
  try {
    localStorage.setItem(DRAFT_DIALOGUE_KEY, JSON.stringify(lines));
  } catch {
    // Ignore
  }
}

export const DEFAULT_USER_PREFS: UserPreferences = {
  displayName: 'Creator',
  defaultLanguage: 'bn-BD',
  defaultGender: 'Female',
};

export function loadUserPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(USER_PREFS_KEY);
    if (!raw) return DEFAULT_USER_PREFS;
    return { ...DEFAULT_USER_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER_PREFS;
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(USER_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}
