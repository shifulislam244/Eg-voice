import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  FileAudio,
  Globe,
  Loader2,
  Upload,
  Volume2,
} from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../data/voices';
import type { BaseVoiceId, VoiceGender } from '../types/studio';

interface DubbingStudioViewProps {
  onSynthesizeDubbed: (params: {
    translatedText: string;
    targetLanguageCode: string;
    targetLanguageLabel: string;
    baseVoice: BaseVoiceId;
    voiceName: string;
  }) => Promise<void>;
}

export const DubbingStudioView: React.FC<DubbingStudioViewProps> = ({
  onSynthesizeDubbed,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [sourceText, setSourceText] = useState(
    'Hello everyone! Today we are launching our new voice platform so creators can speak to audiences in any language.'
  );
  const [targetLanguage, setTargetLanguage] = useState('bn-BD');
  const [dubGender, setDubGender] = useState<VoiceGender>('Female');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isDubbing, setIsDubbing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 18 * 1024 * 1024) {
      setError('Audio/Video file must be under 18 MB.');
      return;
    }
    setSourceFileName(file.name);
    setError(null);
    setIsTranscribing(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        const res = await fetch('/api/tts/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64: base64,
            mimeType: file.type || 'audio/mp3',
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not extract speech.');
        setSourceText(data.text || '');
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to transcribe media.'
        );
      } finally {
        setIsTranscribing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTranslateAndDub = async () => {
    setError(null);
    if (!sourceText.trim()) {
      setError('Enter source text or upload an audio clip first.');
      return;
    }

    const langObj =
      LANGUAGE_OPTIONS.find((l) => l.code === targetLanguage) ??
      LANGUAGE_OPTIONS[0];

    setIsDubbing(true);
    try {
      const trRes = await fetch('/api/tts/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sourceText.trim(),
          targetLanguageName: langObj.englishName,
        }),
      });
      const trData = await trRes.json();
      if (!trRes.ok) {
        throw new Error(trData.error || 'Translation failed.');
      }

      const nextTranslated = (trData.translatedText || '').trim();
      if (!nextTranslated) {
        throw new Error('Translation returned empty text.');
      }
      setTranslatedText(nextTranslated);

      const baseVoice: BaseVoiceId = dubGender === 'Female' ? 'Kore' : 'Puck';
      const voiceName = dubGender === 'Female' ? 'Clara (Dub)' : 'Leo (Dub)';

      await onSynthesizeDubbed({
        translatedText: nextTranslated,
        targetLanguageCode: langObj.code,
        targetLanguageLabel: langObj.englishName,
        baseVoice,
        voiceName,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Dubbing failed.');
    } finally {
      setIsDubbing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <section
        aria-labelledby="dubbing-heading"
        className="bg-white border border-zinc-200 rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-zinc-200">
          <h1
            id="dubbing-heading"
            className="font-display text-xl font-bold text-zinc-900"
          >
            AI Dubbing &amp; Translation
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Upload audio to auto-transcribe, or paste a script to translate and dub into another language.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Upload optional source audio */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-zinc-50 border border-zinc-200">
            <input
              ref={fileRef}
              type="file"
              accept="audio/*,video/mp4,video/webm"
              onChange={handleFileUpload}
              className="sr-only"
            />
            <div className="flex items-center gap-3 min-w-0">
              <FileAudio className="w-5 h-5 text-[#1877F2] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 truncate">
                  {sourceFileName || 'Extract speech from audio or video clip'}
                </p>
                <p className="text-xs text-zinc-500">
                  Optional: upload media to auto-fill the source script
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={isTranscribing}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
            >
              {isTranscribing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{isTranscribing ? 'Transcribing...' : 'Upload Media'}</span>
            </button>
          </div>

          {/* Source Script */}
          <div>
            <label
              htmlFor="dub-source-script"
              className="block text-xs font-semibold text-zinc-700 mb-1.5"
            >
              Source Script
            </label>
            <textarea
              id="dub-source-script"
              rows={4}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Paste or transcribe your original speech text..."
              className="w-full rounded-xl border border-zinc-200 p-3.5 text-sm text-zinc-900 focus:outline-none focus:border-[#1877F2] resize-y"
            />
          </div>

          {/* Target Language + Voice Gender */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="dub-target-lang"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Target Dubbing Language
              </label>
              <select
                id="dub-target-lang"
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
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
                Dubbed Voice
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-xl h-11">
                <button
                  type="button"
                  onClick={() => setDubGender('Male')}
                  className={`rounded-lg text-sm font-medium cursor-pointer ${
                    dubGender === 'Male'
                      ? 'bg-white text-[#1877F2] shadow-sm font-semibold'
                      : 'text-zinc-600'
                  }`}
                >
                  Male
                </button>
                <button
                  type="button"
                  onClick={() => setDubGender('Female')}
                  className={`rounded-lg text-sm font-medium cursor-pointer ${
                    dubGender === 'Female'
                      ? 'bg-white text-[#1877F2] shadow-sm font-semibold'
                      : 'text-zinc-600'
                  }`}
                >
                  Female
                </button>
              </div>
            </div>
          </div>

          {translatedText && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 mb-1">
                <Globe className="w-3.5 h-3.5 text-[#1877F2]" />
                <span>Translated Voiceover Script</span>
              </div>
              <p className="text-sm text-zinc-900 leading-relaxed">
                {translatedText}
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-sm text-red-700"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleTranslateAndDub}
            disabled={isDubbing}
            className="w-full h-12 rounded-xl bg-[#1877F2] text-base font-semibold text-white hover:bg-[#166FE5] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isDubbing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Translating &amp; Dubbing Audio...</span>
              </>
            ) : (
              <>
                <Volume2 className="w-5 h-5" />
                <span>Translate &amp; Generate Dubbed Voice</span>
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
};
