import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileAudio,
  Loader2,
  Mic,
  Play,
  ShieldCheck,
  Square,
  Upload,
} from 'lucide-react';
import type {
  BaseVoiceId,
  VoiceCategory,
  VoiceGender,
  VoiceProfile,
} from '../types/studio';
import { formatTimePrecise } from '../utils/studioLogic';

interface VoiceCloningViewProps {
  onSaveClonedVoice: (voice: VoiceProfile) => void;
  onPreviewClone: (params: {
    text: string;
    baseVoice: BaseVoiceId;
    style: string;
    name: string;
  }) => Promise<void>;
}

const TIMBRE_OPTIONS: Array<{
  id: BaseVoiceId;
  label: string;
  gender: VoiceGender;
}> = [
  { id: 'Kore', label: 'Warm Alto (Female)', gender: 'Female' },
  { id: 'Zephyr', label: 'Bright Mezzo (Female)', gender: 'Female' },
  { id: 'Puck', label: 'Upbeat Tenor (Male)', gender: 'Male' },
  { id: 'Charon', label: 'Deep Baritone (Male)', gender: 'Male' },
  { id: 'Fenrir', label: 'Textured Bass (Male)', gender: 'Male' },
];

export const VoiceCloningView: React.FC<VoiceCloningViewProps> = ({
  onSaveClonedVoice,
  onPreviewClone,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [sampleName, setSampleName] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const [voiceName, setVoiceName] = useState('');
  const [baseVoice, setBaseVoice] = useState<BaseVoiceId>('Kore');
  const [gender, setGender] = useState<VoiceGender>('Female');
  const [accent, setAccent] = useState('Bangladeshi / Neutral');
  const [stylePrompt, setStylePrompt] = useState(
    'Natural, warm close-mic speaking voice matching the uploaded sample cadence.'
  );
  const [auditionLine, setAuditionLine] = useState(
    'Hello! This is my authorized voice profile created inside Voxora AI.'
  );
  const [consentChecked, setConsentChecked] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      }
    };
  }, []);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSampleName(file.name);
    setError(null);
  };

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const rec = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setSampleName('Recorded voice sample (Mic)');
      };
      rec.start();
      recorderRef.current = rec;
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError('Microphone permission denied. Please upload an audio sample.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handlePreview = async () => {
    setError(null);
    if (!consentChecked) {
      setError('Please confirm speaker consent before auditioning a voice clone.');
      return;
    }
    if (!auditionLine.trim()) {
      setError('Enter an audition line to preview.');
      return;
    }
    setIsPreviewing(true);
    try {
      await onPreviewClone({
        text: auditionLine.trim(),
        baseVoice,
        style: stylePrompt.trim(),
        name: voiceName.trim() || 'Voice Clone Preview',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed.');
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedSuccess(false);

    if (!consentChecked) {
      setError(
        'Consent verification is mandatory. Confirm you own the voice or have explicit permission.'
      );
      return;
    }
    if (!voiceName.trim()) {
      setError('Please enter a name for this voice profile.');
      return;
    }

    const profile: VoiceProfile = {
      id: `clone-${Date.now()}`,
      name: voiceName.trim(),
      baseVoice,
      category: 'Custom' as Exclude<VoiceCategory, 'All'>,
      gender,
      accent: accent.trim() || 'Neutral',
      ageGroup: 'Adult',
      toneSummary: stylePrompt.trim().slice(0, 72),
      stylePrompt: stylePrompt.trim(),
      sampleLine: auditionLine.trim(),
      isCustom: true,
      consentVerified: true,
      createdAt: Date.now(),
    };

    onSaveClonedVoice(profile);
    setSavedSuccess(true);
    setVoiceName('');
  };

  return (
    <div className="max-w-3xl mx-auto">
      <section
        aria-labelledby="cloning-heading"
        className="bg-white border border-zinc-200 rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-zinc-200 flex items-start justify-between gap-4">
          <div>
            <h1
              id="cloning-heading"
              className="font-display text-xl font-bold text-zinc-900"
            >
              Voice Cloning &amp; Design
            </h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              Provide a reference sample, verify consent, and save a reusable voice persona.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-6">
          {/* Step 1: Sample Upload or Mic */}
          <div>
            <span className="block text-xs font-semibold text-zinc-700 mb-2">
              1. Voice Sample (Upload or Record)
            </span>
            <div className="border border-dashed border-zinc-300 rounded-xl p-5 bg-zinc-50/70 flex flex-col sm:flex-row items-center justify-between gap-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.wav,.mp3,.webm,.m4a"
                onChange={handleFilePick}
                className="sr-only"
              />
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-white border border-zinc-200 flex items-center justify-center text-zinc-500 shrink-0">
                  <FileAudio className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 truncate">
                    {sampleName || 'Upload 10–30s clear speech sample'}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Clean audio without background noise works best
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Sample</span>
                </button>
                {isRecording ? (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-red-600 text-xs font-medium text-white hover:bg-red-700 cursor-pointer whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop ({formatTimePrecise(recordSeconds)})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Record Mic</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Step 2: Profile Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="clone-voice-name"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                2. Voice Name
              </label>
              <input
                id="clone-voice-name"
                type="text"
                value={voiceName}
                onChange={(e) => setVoiceName(e.target.value)}
                placeholder="e.g. My Narrator Voice"
                className="w-full h-10 rounded-xl border border-zinc-200 px-3.5 text-sm text-zinc-900 focus:outline-none focus:border-[#1877F2]"
              />
            </div>

            <div>
              <label
                htmlFor="clone-base-timbre"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Base Vocal Timbre
              </label>
              <select
                id="clone-base-timbre"
                value={baseVoice}
                onChange={(e) => {
                  const id = e.target.value as BaseVoiceId;
                  setBaseVoice(id);
                  const found = TIMBRE_OPTIONS.find((t) => t.id === id);
                  if (found) setGender(found.gender);
                }}
                className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 focus:outline-none focus:border-[#1877F2]"
              >
                {TIMBRE_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="clone-accent"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Accent / Language Style
              </label>
              <input
                id="clone-accent"
                type="text"
                value={accent}
                onChange={(e) => setAccent(e.target.value)}
                className="w-full h-10 rounded-xl border border-zinc-200 px-3.5 text-sm text-zinc-900 focus:outline-none focus:border-[#1877F2]"
              />
            </div>
            <div>
              <label
                htmlFor="clone-audition"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Clone Test Line
              </label>
              <input
                id="clone-audition"
                type="text"
                value={auditionLine}
                onChange={(e) => setAuditionLine(e.target.value)}
                className="w-full h-10 rounded-xl border border-zinc-200 px-3.5 text-sm text-zinc-900 focus:outline-none focus:border-[#1877F2]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="clone-style-prompt"
              className="block text-xs font-semibold text-zinc-700 mb-1.5"
            >
              Vocal Characteristics &amp; Similarity Direction
            </label>
            <textarea
              id="clone-style-prompt"
              rows={2}
              value={stylePrompt}
              onChange={(e) => setStylePrompt(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 p-3 text-sm text-zinc-900 focus:outline-none focus:border-[#1877F2] resize-none"
            />
          </div>

          {/* Step 3: Mandatory Consent Verification */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#1877F2] rounded cursor-pointer"
              />
              <span className="text-xs text-zinc-700 leading-relaxed">
                <strong className="text-zinc-900 inline-flex items-center gap-1 mr-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1877F2]" />
                  Consent Verification Required:
                </strong>
                I confirm that this voice sample belongs to me or I hold explicit consent from the speaker. Unauthorized impersonation or deceptive use is strictly prohibited.
              </span>
            </label>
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

          {savedSuccess && (
            <div
              role="status"
              className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 flex items-center gap-2.5 text-sm text-green-800"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Voice profile saved to your Voice Library and selected for Create Voice.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handlePreview}
              disabled={isPreviewing}
              className="inline-flex items-center gap-2 px-4 h-11 rounded-xl border border-zinc-200 bg-white text-sm font-medium text-zinc-900 hover:bg-zinc-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {isPreviewing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>{isPreviewing ? 'Rendering Preview...' : 'Preview Clone'}</span>
            </button>

            <button
              type="submit"
              disabled={!consentChecked}
              className="px-6 h-11 rounded-xl bg-[#1877F2] text-sm font-semibold text-white hover:bg-[#166FE5] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              Save Voice Profile
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
