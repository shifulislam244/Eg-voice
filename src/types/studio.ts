export type BaseVoiceId = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export type TtsModelId = 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';

export type VoiceGender = 'Male' | 'Female';

export type EmotionPreset =
  | 'Natural'
  | 'Happy'
  | 'Calm'
  | 'Sad'
  | 'Serious'
  | 'Energetic';

export type SpeedPreset = 'Slow' | 'Normal' | 'Fast';

export type VoiceCategory =
  | 'All'
  | 'Narration'
  | 'Conversational'
  | 'Broadcast'
  | 'Character'
  | 'Custom';

export type StudioTab =
  | 'home'
  | 'create'
  | 'creations'
  | 'voices'
  | 'profile'
  | 'cloning'
  | 'dubbing'
  | 'transcribe'
  | 'dialogue';

export interface VoiceProfile {
  id: string;
  name: string;
  baseVoice: BaseVoiceId;
  category: Exclude<VoiceCategory, 'All'>;
  gender: VoiceGender;
  accent: string;
  ageGroup: string;
  toneSummary: string;
  stylePrompt: string;
  sampleLine: string;
  avatarUrl?: string;
  isCustom?: boolean;
  consentVerified?: boolean;
  createdAt?: number;
}

export interface DialogueLine {
  id: string;
  speaker: string;
  voice: BaseVoiceId;
  style: string;
  text: string;
}

export interface AudioHistoryItem {
  id: string;
  mode: 'single' | 'dialogue' | 'dubbing';
  title: string;
  textPreview: string;
  fullText: string;
  voiceName: string;
  baseVoice: BaseVoiceId;
  model: TtsModelId;
  language: string;
  stylePrompt?: string;
  audioBase64: string;
  mimeType: string;
  durationSec: number;
  waveformPeaks: number[];
  createdAt: number;
  characterCount: number;
}

export interface SynthesisRequestPayload {
  mode: 'single' | 'dialogue';
  model: TtsModelId;
  text?: string;
  voice?: BaseVoiceId;
  language?: string;
  style?: string;
  lines?: Array<{
    speaker: string;
    voice: BaseVoiceId;
    style?: string;
    text: string;
  }>;
}

export interface UserPreferences {
  displayName: string;
  defaultLanguage: string;
  defaultGender: VoiceGender;
}
