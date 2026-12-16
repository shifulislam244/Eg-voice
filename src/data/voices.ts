import type {
  DialogueLine,
  EmotionPreset,
  SpeedPreset,
  VoiceProfile,
} from '../types/studio';

export const STUDIO_VOICES: VoiceProfile[] = [
  {
    id: 'kore-clara',
    name: 'Clara',
    baseVoice: 'Kore',
    category: 'Narration',
    gender: 'Female',
    accent: 'American',
    ageGroup: 'Adult',
    toneSummary: 'Warm, clear, and deeply articulate',
    stylePrompt:
      'Warm, unhurried studio narrator with crisp diction and calm authority.',
    sampleLine:
      'Welcome to Voxora AI. Write anything in your language and hear it spoken naturally.',
    avatarUrl: '/src/assets/images/voice_kore_portrait_1797427467703.jpg',
  },
  {
    id: 'puck-leo',
    name: 'Leo',
    baseVoice: 'Puck',
    category: 'Conversational',
    gender: 'Male',
    accent: 'American',
    ageGroup: 'Young Adult',
    toneSummary: 'Bright, friendly, and natural conversationalist',
    stylePrompt:
      'Friendly, approachable conversational voice with natural pacing and warmth.',
    sampleLine:
      'Hey there! With Voxora, turning any script into clear natural speech takes just a few seconds.',
    avatarUrl: '/src/assets/images/voice_puck_portrait_1797427467631.jpg',
  },
  {
    id: 'charon-julian',
    name: 'Julian',
    baseVoice: 'Charon',
    category: 'Broadcast',
    gender: 'Male',
    accent: 'Mid-Atlantic',
    ageGroup: 'Mature',
    toneSummary: 'Resonant, measured, documentary baritone',
    stylePrompt:
      'Authoritative documentary narrator with rich lower register and deliberate pauses.',
    sampleLine:
      'For over four decades, researchers explored the deep ocean using acoustic pulses and patience.',
    avatarUrl: '/src/assets/images/voice_charon_portrait_1797427466214.jpg',
  },
  {
    id: 'fenrir-marcus',
    name: 'Marcus',
    baseVoice: 'Fenrir',
    category: 'Character',
    gender: 'Male',
    accent: 'American',
    ageGroup: 'Adult',
    toneSummary: 'Grounded, textured, cinematic drama presence',
    stylePrompt:
      'Low-key, expressive voice actor delivering lines with calm focus.',
    sampleLine:
      'Check the horizon one more time. When the signal clears, we start the broadcast.',
    avatarUrl: '/src/assets/images/voice_fenrir_portrait_1797427467435.jpg',
  },
  {
    id: 'zephyr-maya',
    name: 'Maya',
    baseVoice: 'Zephyr',
    category: 'Conversational',
    gender: 'Female',
    accent: 'American',
    ageGroup: 'Young Adult',
    toneSummary: 'Expressive, upbeat, friendly presenter',
    stylePrompt:
      'Clear, uplifting presenter with agile inflection and genuine warmth.',
    sampleLine:
      'Welcome back! Today we are walking through three quick ways to make your voiceovers shine.',
    avatarUrl: '/src/assets/images/voice_zephyr_portrait_1797427466860.jpg',
  },
  {
    id: 'kore-elena-news',
    name: 'Elena — Anchor',
    baseVoice: 'Kore',
    category: 'Broadcast',
    gender: 'Female',
    accent: 'International',
    ageGroup: 'Adult',
    toneSummary: 'Crisp, balanced, evening broadcast clarity',
    stylePrompt:
      'Clear, objective news anchor with steady tempo and even intonation.',
    sampleLine:
      'Good evening. Clean energy storage crossed a major milestone this quarter.',
    avatarUrl: '/src/assets/images/voice_kore_portrait_1797427467703.jpg',
  },
  {
    id: 'charon-arthur-book',
    name: 'Arthur — Folio',
    baseVoice: 'Charon',
    category: 'Narration',
    gender: 'Male',
    accent: 'British-leaning',
    ageGroup: 'Mature',
    toneSummary: 'Intimate, literary, warm audiobook tone',
    stylePrompt:
      'Gentle, expressive audiobook narrator with subtle emotional shading.',
    sampleLine:
      'The letter had waited inside the oak desk for nineteen winters, folded twice.',
    avatarUrl: '/src/assets/images/voice_charon_portrait_1797427466214.jpg',
  },
  {
    id: 'zephyr-chloe-support',
    name: 'Chloe — Assistant',
    baseVoice: 'Zephyr',
    category: 'Conversational',
    gender: 'Female',
    accent: 'American',
    ageGroup: 'Adult',
    toneSummary: 'Reassuring, patient, polished assistant',
    stylePrompt:
      'Helpful, composed voice assistant speaking with warmth and clarity.',
    sampleLine:
      'Your audio file is ready to download whenever you need it.',
    avatarUrl: '/src/assets/images/voice_zephyr_portrait_1797427466860.jpg',
  },
];

export const LANGUAGE_OPTIONS = [
  {
    code: 'bn-BD',
    label: 'বাংলা (Bengali)',
    englishName: 'Bengali',
    sampleText: 'আসসালামু আলাইকুম! VOXORA AI-তে আপনাকে স্বাগতম।',
  },
  {
    code: 'en-US',
    label: 'English (US)',
    englishName: 'English',
    sampleText:
      'Welcome to Voxora AI. Write anything in your language and turn it into natural speech.',
  },
  {
    code: 'hi-IN',
    label: 'हिन्दी (Hindi)',
    englishName: 'Hindi',
    sampleText: 'नमस्ते! VOXORA AI में आपका स्वागत है।',
  },
  {
    code: 'ar-XA',
    label: 'العربية (Arabic)',
    englishName: 'Arabic',
    sampleText: 'مرحباً بكم في فوكسورا للذكاء الاصطناعي.',
  },
  {
    code: 'en-GB',
    label: 'English (UK)',
    englishName: 'British English',
    sampleText:
      'Good morning and welcome to Voxora AI, your multilingual voice platform.',
  },
  {
    code: 'es-ES',
    label: 'Español (Spanish)',
    englishName: 'Spanish',
    sampleText: '¡Hola! Bienvenido a Voxora AI. Convierte cualquier texto en voz natural.',
  },
  {
    code: 'fr-FR',
    label: 'Français (French)',
    englishName: 'French',
    sampleText: 'Bonjour et bienvenue sur Voxora AI. Transformez votre texte en voix naturelle.',
  },
  {
    code: 'de-DE',
    label: 'Deutsch (German)',
    englishName: 'German',
    sampleText: 'Willkommen bei Voxora AI. Verwandeln Sie jeden Text in natürliche Sprache.',
  },
  {
    code: 'ja-JP',
    label: '日本語 (Japanese)',
    englishName: 'Japanese',
    sampleText: 'Voxora AIへようこそ。テキストを自然な音声に変換します。',
  },
] as const;

export const EMOTION_OPTIONS: EmotionPreset[] = [
  'Natural',
  'Happy',
  'Calm',
  'Sad',
  'Serious',
  'Energetic',
];

export const SPEED_OPTIONS: SpeedPreset[] = ['Slow', 'Normal', 'Fast'];

export const VOCAL_CUES = [
  { tag: '<breath>', label: 'Breath', hint: 'Natural inhale pause' },
  { tag: '<laugh>', label: 'Laugh', hint: 'Soft chuckle' },
  { tag: '<gasp>', label: 'Gasp', hint: 'Sudden intake of breath' },
  { tag: '|yeah|', label: 'yeah', hint: 'Conversational agreement' },
  { tag: '|mhm|', label: 'mhm', hint: 'Active listening cue' },
] as const;

export const DEFAULT_DIALOGUE_LINES: DialogueLine[] = [
  {
    id: 'line-1',
    speaker: 'Leo',
    voice: 'Puck',
    style: 'Friendly, upbeat podcast host',
    text: 'Welcome back! <breath> Today we are testing multi-speaker voices right inside Voxora.',
  },
  {
    id: 'line-2',
    speaker: 'Clara',
    voice: 'Kore',
    style: 'Warm, articulate co-host',
    text: '|yeah| It feels so easy to write a conversation and hear both speakers right away.',
  },
];
