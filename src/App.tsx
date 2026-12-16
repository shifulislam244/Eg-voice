import { useEffect, useMemo, useState } from 'react';
import {
  AudioWaveform,
  FolderHeart,
  Home,
  Library,
  Menu,
  Mic,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { CreateVoiceView } from './components/CreateVoiceView';
import { DialogueStudioView } from './components/DialogueStudioView';
import { DubbingStudioView } from './components/DubbingStudioView';
import { HistoryView } from './components/HistoryView';
import { HomeDashboardView } from './components/HomeDashboardView';
import { ProfileView } from './components/ProfileView';
import { TranscribeView } from './components/TranscribeView';
import { VoiceCloningView } from './components/VoiceCloningView';
import { VoiceLibraryView } from './components/VoiceLibraryView';
import {
  DEFAULT_DIALOGUE_LINES,
  LANGUAGE_OPTIONS,
  STUDIO_VOICES,
} from './data/voices';
import type {
  AudioHistoryItem,
  BaseVoiceId,
  DialogueLine,
  EmotionPreset,
  SpeedPreset,
  StudioTab,
  TtsModelId,
  UserPreferences,
  VoiceGender,
  VoiceProfile,
} from './types/studio';
import {
  clearAllAudioHistory,
  deleteAudioHistoryItem,
  loadAudioHistory,
  loadCustomVoices,
  loadDialogueDraft,
  loadSynthesisDraft,
  loadUserPreferences,
  saveAudioHistoryItem,
  saveCustomVoices,
  saveDialogueDraft,
  saveSynthesisDraft,
  saveUserPreferences,
} from './utils/storage';
import {
  analyzeWavBytes,
  base64ToUint8Array,
  buildStyleDirection,
  createTitleFromText,
  pickDefaultVoiceForGender,
} from './utils/studioLogic';

const PRIMARY_NAV: Array<{
  id: StudioTab;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'create', label: 'Create Voice', icon: Mic },
  { id: 'creations', label: 'My Creations', icon: FolderHeart },
  { id: 'voices', label: 'Voice Library', icon: Library },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [userPrefs, setUserPrefs] = useState<UserPreferences>(() =>
    loadUserPreferences()
  );

  const [customVoices, setCustomVoices] = useState<VoiceProfile[]>(() =>
    loadCustomVoices()
  );
  const allVoices = useMemo(
    () => [...customVoices, ...STUDIO_VOICES],
    [customVoices]
  );

  const initialDraft = useMemo(() => loadSynthesisDraft(), []);
  const initialLang = initialDraft?.language ?? userPrefs.defaultLanguage;
  const initialSample =
    LANGUAGE_OPTIONS.find((l) => l.code === initialLang)?.sampleText ??
    LANGUAGE_OPTIONS[0].sampleText;

  const [scriptText, setScriptText] = useState<string>(
    initialDraft?.text ?? initialSample
  );
  const [gender, setGender] = useState<VoiceGender>(
    initialDraft?.gender ?? userPrefs.defaultGender
  );
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(() => {
    if (initialDraft?.voiceId) return initialDraft.voiceId;
    return pickDefaultVoiceForGender(STUDIO_VOICES, userPrefs.defaultGender).id;
  });
  const [language, setLanguage] = useState<string>(initialLang);
  const [emotion, setEmotion] = useState<EmotionPreset>(
    initialDraft?.emotion ?? 'Natural'
  );
  const [speed, setSpeed] = useState<SpeedPreset>(
    initialDraft?.speed ?? 'Normal'
  );
  const [stylePrompt, setStylePrompt] = useState<string>(
    initialDraft?.stylePrompt ?? STUDIO_VOICES[0].stylePrompt
  );
  const [model, setModel] = useState<TtsModelId>(
    initialDraft?.model ?? 'gemini-3.8-flash-lite-tts'
  );
  const [isGeneratingSingle, setIsGeneratingSingle] = useState(false);
  const [singleError, setSingleError] = useState<string | null>(null);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(
    null
  );

  const [dialogueLines, setDialogueLines] = useState<DialogueLine[]>(
    () => loadDialogueDraft() ?? DEFAULT_DIALOGUE_LINES
  );
  const [isGeneratingDialogue, setIsGeneratingDialogue] = useState(false);
  const [dialogueError, setDialogueError] = useState<string | null>(null);

  const [history, setHistory] = useState<AudioHistoryItem[]>([]);
  const [activeTrack, setActiveTrack] = useState<AudioHistoryItem | null>(null);
  const [autoPlaySignal, setAutoPlaySignal] = useState(0);

  useEffect(() => {
    loadAudioHistory().then((items) => {
      setHistory(items);
      if (items.length > 0) {
        setActiveTrack(items[0]);
      }
    });
  }, []);

  useEffect(() => {
    saveSynthesisDraft({
      text: scriptText,
      voiceId: selectedVoiceId,
      gender,
      language,
      emotion,
      speed,
      stylePrompt,
      model,
    });
  }, [
    scriptText,
    selectedVoiceId,
    gender,
    language,
    emotion,
    speed,
    stylePrompt,
    model,
  ]);

  useEffect(() => {
    saveDialogueDraft(dialogueLines);
  }, [dialogueLines]);

  const selectedVoice =
    allVoices.find((v) => v.id === selectedVoiceId) ?? allVoices[0];

  const createHistoryEntry = async (params: {
    mode: 'single' | 'dialogue' | 'dubbing';
    fullText: string;
    voiceName: string;
    baseVoice: BaseVoiceId;
    modelUsed: TtsModelId;
    language: string;
    stylePrompt?: string;
    audioBase64: string;
    mimeType: string;
  }): Promise<AudioHistoryItem> => {
    const bytes = base64ToUint8Array(params.audioBase64);
    const { durationSec, peaks } = analyzeWavBytes(bytes, 48);

    const item: AudioHistoryItem = {
      id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      mode: params.mode,
      title: createTitleFromText(params.fullText),
      textPreview: params.fullText.slice(0, 120),
      fullText: params.fullText,
      voiceName: params.voiceName,
      baseVoice: params.baseVoice,
      model: params.modelUsed,
      language: params.language,
      stylePrompt: params.stylePrompt,
      audioBase64: params.audioBase64,
      mimeType: params.mimeType,
      durationSec,
      waveformPeaks: peaks,
      createdAt: Date.now(),
      characterCount: params.fullText.length,
    };

    await saveAudioHistoryItem(item);
    setHistory((prev) => [item, ...prev]);
    setActiveTrack(item);
    setAutoPlaySignal((s) => s + 1);
    return item;
  };

  const handleGenerateSingle = async () => {
    setSingleError(null);
    const clean = scriptText.trim();
    if (!clean) {
      setSingleError('Please write something first to generate a voice.');
      return;
    }

    const hasExpressiveCues = /<(breath|laugh|gasp)>|\|(yeah|mhm)\|/i.test(
      clean
    );
    const effectiveModel: TtsModelId =
      hasExpressiveCues ||
      selectedVoice.isCustom ||
      emotion !== 'Natural' ||
      speed !== 'Normal'
        ? 'gemini-3.8-flash-tts'
        : model;

    const composedStyle = buildStyleDirection(
      stylePrompt.trim() || selectedVoice.stylePrompt,
      emotion,
      speed
    );

    setIsGeneratingSingle(true);
    try {
      const res = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'single',
          model: effectiveModel,
          text: clean,
          voice: selectedVoice.baseVoice,
          language,
          style: composedStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate voice.');
      }

      await createHistoryEntry({
        mode: 'single',
        fullText: clean,
        voiceName: selectedVoice.name,
        baseVoice: selectedVoice.baseVoice,
        modelUsed: effectiveModel,
        language,
        stylePrompt: composedStyle,
        audioBase64: data.audioBase64,
        mimeType: data.mimeType || 'audio/wav',
      });
    } catch (err) {
      setSingleError(
        err instanceof Error ? err.message : 'Voice generation failed.'
      );
    } finally {
      setIsGeneratingSingle(false);
    }
  };

  const handlePreviewVoice = async (voice: VoiceProfile) => {
    setPreviewingVoiceId(voice.id);
    setSingleError(null);
    try {
      const res = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'single',
          model: voice.isCustom
            ? 'gemini-3.8-flash-tts'
            : 'gemini-3.8-flash-lite-tts',
          text: voice.sampleLine,
          voice: voice.baseVoice,
          language: 'en-US',
          style: voice.stylePrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Voice preview failed.');
      }

      const bytes = base64ToUint8Array(data.audioBase64);
      const { durationSec, peaks } = analyzeWavBytes(bytes, 48);

      setActiveTrack({
        id: `preview-${voice.id}-${Date.now()}`,
        mode: 'single',
        title: `${voice.name} — Sample`,
        textPreview: voice.sampleLine,
        fullText: voice.sampleLine,
        voiceName: voice.name,
        baseVoice: voice.baseVoice,
        model: voice.isCustom
          ? 'gemini-3.8-flash-tts'
          : 'gemini-3.8-flash-lite-tts',
        language: 'en-US',
        stylePrompt: voice.stylePrompt,
        audioBase64: data.audioBase64,
        mimeType: data.mimeType || 'audio/wav',
        durationSec,
        waveformPeaks: peaks,
        createdAt: Date.now(),
        characterCount: voice.sampleLine.length,
      });
      setAutoPlaySignal((s) => s + 1);
    } catch (err) {
      setSingleError(
        err instanceof Error ? err.message : 'Voice preview failed.'
      );
    } finally {
      setPreviewingVoiceId(null);
    }
  };

  const handlePreviewClone = async (params: {
    text: string;
    baseVoice: BaseVoiceId;
    style: string;
    name: string;
  }) => {
    const res = await fetch('/api/tts/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'single',
        model: 'gemini-3.8-flash-tts',
        text: params.text,
        voice: params.baseVoice,
        language: 'en-US',
        style: params.style,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Voice clone preview failed.');
    }
    const bytes = base64ToUint8Array(data.audioBase64);
    const { durationSec, peaks } = analyzeWavBytes(bytes, 48);
    setActiveTrack({
      id: `clone-preview-${Date.now()}`,
      mode: 'single',
      title: `${params.name} — Preview`,
      textPreview: params.text,
      fullText: params.text,
      voiceName: params.name,
      baseVoice: params.baseVoice,
      model: 'gemini-3.8-flash-tts',
      language: 'en-US',
      stylePrompt: params.style,
      audioBase64: data.audioBase64,
      mimeType: data.mimeType || 'audio/wav',
      durationSec,
      waveformPeaks: peaks,
      createdAt: Date.now(),
      characterCount: params.text.length,
    });
    setAutoPlaySignal((s) => s + 1);
  };

  const handleSynthesizeDubbed = async (params: {
    translatedText: string;
    targetLanguageCode: string;
    targetLanguageLabel: string;
    baseVoice: BaseVoiceId;
    voiceName: string;
  }) => {
    const res = await fetch('/api/tts/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'single',
        model: 'gemini-3.8-flash-tts',
        text: params.translatedText,
        voice: params.baseVoice,
        language: params.targetLanguageCode,
        style: `Natural, clear native ${params.targetLanguageLabel} voiceover delivery.`,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Dubbed voice generation failed.');
    }
    await createHistoryEntry({
      mode: 'dubbing',
      fullText: params.translatedText,
      voiceName: params.voiceName,
      baseVoice: params.baseVoice,
      modelUsed: 'gemini-3.8-flash-tts',
      language: params.targetLanguageCode,
      audioBase64: data.audioBase64,
      mimeType: data.mimeType || 'audio/wav',
    });
  };

  const handleGenerateDialogue = async () => {
    setDialogueError(null);
    const validLines = dialogueLines.filter((l) => l.text.trim().length > 0);
    if (validLines.length === 0) {
      setDialogueError('Add text to at least one dialogue turn.');
      return;
    }

    setIsGeneratingDialogue(true);
    try {
      const res = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'dialogue',
          model: 'gemini-3.8-flash-tts',
          lines: validLines.map((l) => ({
            speaker: l.speaker.trim() || 'Speaker',
            voice: l.voice,
            style: l.style.trim(),
            text: l.text.trim(),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Dialogue synthesis failed.');
      }

      const fullTranscript = validLines
        .map((l) => `${l.speaker}: ${l.text.trim()}`)
        .join(' ');
      const speakerSummary = Array.from(
        new Set(validLines.map((l) => l.speaker.trim()))
      ).join(' & ');

      await createHistoryEntry({
        mode: 'dialogue',
        fullText: fullTranscript,
        voiceName: speakerSummary || 'Multi-Speaker',
        baseVoice: validLines[0].voice,
        modelUsed: 'gemini-3.8-flash-tts',
        language: 'en-US',
        audioBase64: data.audioBase64,
        mimeType: data.mimeType || 'audio/wav',
      });
    } catch (err) {
      setDialogueError(
        err instanceof Error ? err.message : 'Dialogue synthesis failed.'
      );
    } finally {
      setIsGeneratingDialogue(false);
    }
  };

  const handleSaveCustomVoice = (voice: VoiceProfile) => {
    const next = [voice, ...customVoices];
    setCustomVoices(next);
    saveCustomVoices(next);
    setSelectedVoiceId(voice.id);
    setGender(voice.gender);
    setStylePrompt(voice.stylePrompt);
  };

  const handleDeleteCustomVoice = (voiceId: string) => {
    const next = customVoices.filter((v) => v.id !== voiceId);
    setCustomVoices(next);
    saveCustomVoices(next);
    if (selectedVoiceId === voiceId) {
      setSelectedVoiceId(STUDIO_VOICES[0].id);
      setGender(STUDIO_VOICES[0].gender);
      setStylePrompt(STUDIO_VOICES[0].stylePrompt);
    }
  };

  const handleDeleteHistoryItem = async (id: string) => {
    await deleteAudioHistoryItem(id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeTrack?.id === id) {
      setActiveTrack(null);
    }
  };

  const handleClearHistory = async () => {
    await clearAllAudioHistory();
    setHistory([]);
    setActiveTrack(null);
  };

  const handleReuseHistoryItem = (item: AudioHistoryItem) => {
    setScriptText(item.fullText);
    if (item.language) setLanguage(item.language);
    if (item.stylePrompt) setStylePrompt(item.stylePrompt);
    const matchingVoice = allVoices.find((v) => v.name === item.voiceName);
    if (matchingVoice) {
      setSelectedVoiceId(matchingVoice.id);
      setGender(matchingVoice.gender);
    }
    setActiveTab('create');
  };

  const activeTrackAvatar = activeTrack
    ? allVoices.find(
        (v) =>
          v.name === activeTrack.voiceName ||
          v.baseVoice === activeTrack.baseVoice
      )?.avatarUrl
    : undefined;

  return (
    <div className="min-h-screen h-screen flex flex-col bg-[#F0F2F5] text-[#1C1E21] overflow-hidden">
      {/* Facebook-Clean 3-Zone Top Navigation Bar */}
      <header className="h-14 shrink-0 border-b border-zinc-200 bg-white px-4 lg:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="md:hidden w-9 h-9 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-700 hover:bg-zinc-50 cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-[#1877F2] text-white flex items-center justify-center shrink-0">
              <AudioWaveform className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-zinc-900">
              Voxora
            </span>
          </button>
        </div>

        {/* Zone 2: 5 Primary Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-2"
        >
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const isCurrent =
              activeTab === item.id ||
              (item.id === 'create' && activeTab === 'dialogue');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 h-10 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isCurrent
                    ? 'text-[#1877F2] bg-blue-50 font-semibold'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <button
          type="button"
          onClick={() => setActiveTab('cloning')}
          className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-[#1877F2] text-xs font-semibold text-white hover:bg-[#166FE5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Clone Voice</span>
        </button>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-zinc-200 flex flex-col z-10">
            <div className="h-14 px-4 border-b border-zinc-200 flex items-center justify-between">
              <span className="font-display text-base font-bold text-[#1877F2]">
                Voxora AI
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-600 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav aria-label="Mobile menu" className="p-3 space-y-1">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 h-11 rounded-xl text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-[#1877F2] font-semibold'
                        : 'text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Scrollable Viewport */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        {activeTab === 'home' && (
          <HomeDashboardView
            recentItems={history}
            activeTrackId={activeTrack?.id ?? null}
            onNavigate={setActiveTab}
            onPlayItem={(item) => {
              setActiveTrack(item);
              setAutoPlaySignal((s) => s + 1);
            }}
            onReuseItem={handleReuseHistoryItem}
          />
        )}

        {activeTab === 'create' && (
          <CreateVoiceView
            text={scriptText}
            onChangeText={setScriptText}
            voices={allVoices}
            selectedVoiceId={selectedVoiceId}
            onSelectVoiceId={setSelectedVoiceId}
            gender={gender}
            onChangeGender={setGender}
            language={language}
            onChangeLanguage={setLanguage}
            emotion={emotion}
            onChangeEmotion={setEmotion}
            speed={speed}
            onChangeSpeed={setSpeed}
            stylePrompt={stylePrompt}
            onChangeStylePrompt={setStylePrompt}
            model={model}
            onChangeModel={setModel}
            isGenerating={isGeneratingSingle}
            isPreviewingVoice={previewingVoiceId === selectedVoice.id}
            error={singleError}
            onGenerate={handleGenerateSingle}
            onPreviewSelectedVoice={() => handlePreviewVoice(selectedVoice)}
            onOpenDialogueMode={() => setActiveTab('dialogue')}
          />
        )}

        {activeTab === 'dialogue' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveTab('create')}
                className="text-xs font-semibold text-[#1877F2] hover:underline cursor-pointer"
              >
                &larr; Back to Create Voice
              </button>
            </div>
            <DialogueStudioView
              lines={dialogueLines}
              onChangeLines={setDialogueLines}
              isGenerating={isGeneratingDialogue}
              error={dialogueError}
              onGenerate={handleGenerateDialogue}
            />
          </div>
        )}

        {activeTab === 'creations' && (
          <div className="max-w-5xl mx-auto">
            <HistoryView
              items={history}
              activeTrackId={activeTrack?.id ?? null}
              onPlayItem={(item) => {
                setActiveTrack(item);
                setAutoPlaySignal((s) => s + 1);
              }}
              onReuseScript={handleReuseHistoryItem}
              onDeleteItem={handleDeleteHistoryItem}
              onClearAll={handleClearHistory}
              onGoToSynthesis={() => setActiveTab('create')}
            />
          </div>
        )}

        {activeTab === 'voices' && (
          <VoiceLibraryView
            voices={allVoices}
            selectedVoiceId={selectedVoiceId}
            previewingVoiceId={previewingVoiceId}
            onUseVoice={(voice) => {
              setSelectedVoiceId(voice.id);
              setGender(voice.gender);
              setStylePrompt(voice.stylePrompt);
              setActiveTab('create');
            }}
            onPreviewVoice={handlePreviewVoice}
            onOpenDesignModal={() => setActiveTab('cloning')}
            onDeleteCustomVoice={handleDeleteCustomVoice}
          />
        )}

        {activeTab === 'cloning' && (
          <VoiceCloningView
            onSaveClonedVoice={handleSaveCustomVoice}
            onPreviewClone={handlePreviewClone}
          />
        )}

        {activeTab === 'dubbing' && (
          <DubbingStudioView onSynthesizeDubbed={handleSynthesizeDubbed} />
        )}

        {activeTab === 'transcribe' && (
          <div className="max-w-5xl mx-auto">
            <TranscribeView
              onSendToSpeech={(transcribedText) => {
                setScriptText(transcribedText);
                setActiveTab('create');
              }}
            />
          </div>
        )}

        {activeTab === 'profile' && (
          <ProfileView
            preferences={userPrefs}
            onSavePreferences={(next) => {
              setUserPrefs(next);
              saveUserPreferences(next);
              setLanguage(next.defaultLanguage);
              setGender(next.defaultGender);
            }}
            savedClipsCount={history.length}
            customVoicesCount={customVoices.length}
            onClearCreations={handleClearHistory}
            onNavigate={setActiveTab}
          />
        )}
      </main>

      {/* Persistent Bottom Audio Player */}
      <AudioPlayerBar
        track={activeTrack}
        autoPlaySignal={autoPlaySignal}
        avatarUrl={activeTrackAvatar}
      />
    </div>
  );
}
