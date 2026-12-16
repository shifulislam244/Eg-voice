import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Users,
  Volume2,
} from 'lucide-react';
import {
  EMOTION_OPTIONS,
  LANGUAGE_OPTIONS,
  SPEED_OPTIONS,
  VOCAL_CUES,
} from '../data/voices';
import type {
  EmotionPreset,
  SpeedPreset,
  TtsModelId,
  VoiceGender,
  VoiceProfile,
} from '../types/studio';
import {
  countWords,
  estimateSpeechSeconds,
  formatDuration,
  insertTextAtCursor,
  MAX_SINGLE_TEXT_LENGTH,
  pickDefaultVoiceForGender,
} from '../utils/studioLogic';

interface CreateVoiceViewProps {
  text: string;
  onChangeText: (next: string) => void;
  voices: VoiceProfile[];
  selectedVoiceId: string;
  onSelectVoiceId: (id: string) => void;
  gender: VoiceGender;
  onChangeGender: (gender: VoiceGender) => void;
  language: string;
  onChangeLanguage: (lang: string) => void;
  emotion: EmotionPreset;
  onChangeEmotion: (emotion: EmotionPreset) => void;
  speed: SpeedPreset;
  onChangeSpeed: (speed: SpeedPreset) => void;
  stylePrompt: string;
  onChangeStylePrompt: (style: string) => void;
  model: TtsModelId;
  onChangeModel: (model: TtsModelId) => void;
  isGenerating: boolean;
  isPreviewingVoice: boolean;
  error: string | null;
  onGenerate: () => void;
  onPreviewSelectedVoice: () => void;
  onOpenDialogueMode: () => void;
}

export const CreateVoiceView: React.FC<CreateVoiceViewProps> = ({
  text,
  onChangeText,
  voices,
  selectedVoiceId,
  onSelectVoiceId,
  gender,
  onChangeGender,
  language,
  onChangeLanguage,
  emotion,
  onChangeEmotion,
  speed,
  onChangeSpeed,
  stylePrompt,
  onChangeStylePrompt,
  model,
  onChangeModel,
  isGenerating,
  isPreviewingVoice,
  error,
  onGenerate,
  onPreviewSelectedVoice,
  onOpenDialogueMode,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [showMoreSettings, setShowMoreSettings] = useState(false);

  const selectedVoice =
    voices.find((v) => v.id === selectedVoiceId) ?? voices[0];
  const charCount = text.length;
  const wordCount = countWords(text);
  const estimatedSec = estimateSpeechSeconds(text);
  const isOverLimit = charCount > MAX_SINGLE_TEXT_LENGTH;

  const handleLanguageChange = (nextLangCode: string) => {
    onChangeLanguage(nextLangCode);
    const currentIsSample = LANGUAGE_OPTIONS.some(
      (opt) => opt.sampleText === text.trim()
    );
    if (!text.trim() || currentIsSample) {
      const target = LANGUAGE_OPTIONS.find((opt) => opt.code === nextLangCode);
      if (target) onChangeText(target.sampleText);
    }
  };

  const handleGenderSwitch = (nextGender: VoiceGender) => {
    onChangeGender(nextGender);
    if (selectedVoice?.gender !== nextGender) {
      const matched = pickDefaultVoiceForGender(voices, nextGender);
      onSelectVoiceId(matched.id);
      onChangeStylePrompt(matched.stylePrompt);
    }
  };

  const handleInsertCue = (cue: string) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : text.length;
    const end = el ? el.selectionEnd : text.length;
    const { text: nextText, nextCursor } = insertTextAtCursor(
      text,
      cue,
      start,
      end
    );
    onChangeText(nextText);
    onChangeModel('gemini-3.8-flash-tts');
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <section
        aria-labelledby="create-voice-heading"
        className="bg-white border border-zinc-200 rounded-2xl overflow-hidden"
      >
        {/* Clean Friendly Header */}
        <div className="px-6 pt-6 pb-4 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1
              id="create-voice-heading"
              className="font-display text-xl font-bold text-zinc-900"
            >
              Create Voice
            </h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              Write anything. Turn it into speech.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const match = LANGUAGE_OPTIONS.find((l) => l.code === language);
                if (match) onChangeText(match.sampleText);
              }}
              className="px-3 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
            >
              Load Sample
            </button>
            {text.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeText('')}
                className="inline-flex items-center gap-1 px-3 h-9 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Large Distraction-Free Text Editor */}
        <div className="p-6 pb-4">
          <label htmlFor="simple-tts-input" className="sr-only">
            Write anything to turn into speech
          </label>
          <textarea
            id="simple-tts-input"
            ref={textareaRef}
            rows={7}
            value={text}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder="আসসালামু আলাইকুম! এখানে বাংলা বা যেকোনো ভাষায় লিখুন..."
            className="w-full min-h-[180px] rounded-xl border border-zinc-200 bg-zinc-50/50 p-4 text-base leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-[#1877F2] transition-colors resize-y"
          />
          <div className="mt-2 flex items-center justify-between text-xs text-zinc-500 font-mono tabular-nums">
            <span>
              {charCount.toLocaleString()} / {MAX_SINGLE_TEXT_LENGTH.toLocaleString()} chars · {wordCount} words
            </span>
            <span>~{formatDuration(estimatedSec)} est.</span>
          </div>
        </div>

        {/* Simple Language + Male/Female Voice Selector */}
        <div className="px-6 pb-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="simple-language-select"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Language
              </label>
              <select
                id="simple-language-select"
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="w-full h-11 rounded-xl border border-zinc-200 bg-white px-3.5 text-sm font-medium text-zinc-900 focus:outline-none focus:border-[#1877F2]"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Voice
              </span>
              <div className="flex items-center gap-2">
                <div className="flex-1 grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-xl h-11">
                  <button
                    type="button"
                    onClick={() => handleGenderSwitch('Male')}
                    className={`rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      gender === 'Male'
                        ? 'bg-white text-[#1877F2] shadow-sm font-semibold'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Male
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenderSwitch('Female')}
                    className={`rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      gender === 'Female'
                        ? 'bg-white text-[#1877F2] shadow-sm font-semibold'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Female
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onPreviewSelectedVoice}
                  disabled={isPreviewingVoice}
                  aria-label={`Preview ${selectedVoice.name}`}
                  title={`Preview ${selectedVoice.name}`}
                  className="w-11 h-11 rounded-xl border border-zinc-200 bg-white flex items-center justify-center text-zinc-700 hover:bg-zinc-50 disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {isPreviewingVoice ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-sm text-red-700"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Big Clear Primary Button */}
          <button
            type="button"
            onClick={onGenerate}
            disabled={isGenerating || isOverLimit}
            className="w-full h-12 rounded-xl bg-[#1877F2] text-base font-semibold text-white hover:bg-[#166FE5] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Generating Voice...</span>
              </>
            ) : (
              <>
                <Volume2 className="w-5 h-5" />
                <span>Generate Voice</span>
              </>
            )}
          </button>

          {/* Progressive Disclosure: More Settings */}
          <div className="pt-1 flex items-center justify-between">
            <button
              type="button"
              aria-expanded={showMoreSettings}
              onClick={() => setShowMoreSettings((v) => !v)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-600 hover:text-zinc-900 cursor-pointer py-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>More Settings</span>
              {showMoreSettings ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <span className="text-xs text-zinc-500">
              Active voice: <strong className="text-zinc-800">{selectedVoice.name}</strong>
            </span>
          </div>

          {showMoreSettings && (
            <div className="pt-4 border-t border-zinc-200 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="advanced-voice-select"
                    className="block text-xs font-semibold text-zinc-700 mb-1.5"
                  >
                    Specific Voice Persona
                  </label>
                  <select
                    id="advanced-voice-select"
                    value={selectedVoiceId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      onSelectVoiceId(nextId);
                      const found = voices.find((v) => v.id === nextId);
                      if (found) {
                        onChangeGender(found.gender);
                        onChangeStylePrompt(found.stylePrompt);
                      }
                    }}
                    className="w-full h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:outline-none focus:border-[#1877F2]"
                  >
                    {voices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.gender} · {v.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Voice Engine
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg h-10">
                    <button
                      type="button"
                      onClick={() => onChangeModel('gemini-3.8-flash-lite-tts')}
                      className={`rounded-md text-xs font-medium cursor-pointer ${
                        model === 'gemini-3.8-flash-lite-tts'
                          ? 'bg-white text-zinc-900 shadow-sm'
                          : 'text-zinc-600'
                      }`}
                    >
                      Fast (Flash Lite)
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeModel('gemini-3.8-flash-tts')}
                      className={`rounded-md text-xs font-medium cursor-pointer ${
                        model === 'gemini-3.8-flash-tts'
                          ? 'bg-white text-zinc-900 shadow-sm'
                          : 'text-zinc-600'
                      }`}
                    >
                      Expressive (Flash TTS)
                    </button>
                  </div>
                </div>
              </div>

              {/* Emotion & Speed */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Emotion
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {EMOTION_OPTIONS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => onChangeEmotion(em)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          emotion === em
                            ? 'bg-[#1877F2] text-white border-[#1877F2]'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Speaking Speed
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-lg h-9">
                    {SPEED_OPTIONS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => onChangeSpeed(sp)}
                        className={`rounded-md text-xs font-medium cursor-pointer ${
                          speed === sp
                            ? 'bg-white text-zinc-900 shadow-sm'
                            : 'text-zinc-600'
                        }`}
                      >
                        {sp}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Expressive Vocal Cues */}
              <div>
                <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Insert Vocal Cue
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {VOCAL_CUES.map((cue) => (
                    <button
                      key={cue.tag}
                      type="button"
                      onClick={() => handleInsertCue(cue.tag)}
                      title={cue.hint}
                      className="px-2.5 py-1 rounded-md border border-zinc-200 bg-zinc-50 text-xs font-mono text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      {cue.tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Style Note */}
              <div>
                <label
                  htmlFor="advanced-style-note"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Tone &amp; Pronunciation Notes
                </label>
                <textarea
                  id="advanced-style-note"
                  rows={2}
                  value={stylePrompt}
                  onChange={(e) => onChangeStylePrompt(e.target.value)}
                  placeholder="Optional direction for stability, warmth, or emphasis..."
                  className="w-full rounded-lg border border-zinc-200 p-3 text-xs text-zinc-900 focus:outline-none focus:border-[#1877F2] resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-zinc-100">
                <span className="text-xs text-zinc-500">
                  Need two speakers in one track?
                </span>
                <button
                  type="button"
                  onClick={onOpenDialogueMode}
                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-[#1877F2] hover:bg-blue-50 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Open Multi-Speaker Dialogue</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
