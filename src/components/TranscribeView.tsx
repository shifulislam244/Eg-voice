import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  FileAudio,
  Loader2,
  Mic,
  Square,
  Upload,
} from 'lucide-react';
import { countWords, formatTimePrecise } from '../utils/studioLogic';

interface TranscribeViewProps {
  onSendToSpeech: (text: string) => void;
}

export const TranscribeView: React.FC<TranscribeViewProps> = ({
  onSendToSpeech,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('audio/wav');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state === 'recording') {
        recorderRef.current.stop();
      }
    };
  }, []);

  const readBlobAsBase64 = (blob: Blob, resolvedMime: string, label: string) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setAudioBase64(base64);
      setMimeType(resolvedMime);
      setFileName(label);
      setError(null);
    };
    reader.onerror = () => {
      setError('Could not read the selected audio file.');
    };
    reader.readAsDataURL(blob);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 18 * 1024 * 1024) {
      setError('Audio file is too large. Keep uploads under 18 MB.');
      return;
    }
    const inferredMime = file.type || 'audio/wav';
    readBlobAsBase64(file, inferredMime, file.name);
  };

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType: preferredMime });
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: preferredMime });
        readBlobAsBase64(
          blob,
          preferredMime,
          `microphone-recording.${preferredMime.includes('webm') ? 'webm' : 'm4a'}`
        );
      };

      recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError(
        'Microphone permission was denied. You can still upload an audio file instead.'
      );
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

  const handleTranscribe = async () => {
    if (!audioBase64) {
      setError('Upload an audio file or record a clip first.');
      return;
    }
    setError(null);
    setIsTranscribing(true);
    try {
      const res = await fetch('/api/tts/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Transcription failed.');
      }
      setTranscript(data.text || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transcription failed.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCopy = async () => {
    if (!transcript) return;
    try {
      await navigator.clipboard.writeText(transcript);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Input Source */}
      <section
        aria-label="Audio input"
        className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 space-y-5 shadow-xs"
      >
        <div>
          <h2 className="text-base font-semibold text-zinc-900">
            Audio Source
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Upload speech audio or record via microphone for transcription.
          </p>
        </div>

        <div className="border border-dashed border-zinc-300 rounded-xl p-6 text-center bg-zinc-50/70">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.wav,.mp3,.webm,.m4a,.ogg"
            onChange={handleFileChange}
            className="sr-only"
            id="audio-upload-input"
          />
          <FileAudio className="w-8 h-8 text-zinc-400 mx-auto mb-2.5" />
          {fileName ? (
            <div className="space-y-1">
              <p className="text-sm font-medium text-zinc-900 truncate">
                {fileName}
              </p>
              <p className="text-xs text-zinc-500 font-mono">{mimeType}</p>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Supports WAV, MP3, WebM, M4A, and OGG files up to 18 MB
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-900 hover:bg-zinc-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Choose Audio File</span>
            </button>

            {isRecording ? (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg bg-red-600 text-xs font-medium text-white hover:bg-red-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop ({formatTimePrecise(recordSeconds)})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-900 hover:bg-zinc-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Record Mic</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-red-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleTranscribe}
          disabled={!audioBase64 || isTranscribing}
          className="w-full h-11 rounded-xl bg-[#1877F2] text-sm font-semibold text-white hover:bg-[#166FE5] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
        >
          {isTranscribing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Transcribing Audio...</span>
            </>
          ) : (
            <span>Transcribe Audio</span>
          )}
        </button>
      </section>

      {/* Right: Transcript Result */}
      <section
        aria-label="Transcript output"
        className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col shadow-xs"
      >
        <div className="px-5 py-3.5 border-b border-zinc-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-zinc-900">Transcript</h2>
            <span className="text-xs text-zinc-500 font-mono tabular-nums">
              {countWords(transcript)} words
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!transcript}
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-green-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSendToSpeech(transcript)}
              disabled={!transcript.trim()}
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-[#1877F2] text-xs font-semibold text-white hover:bg-[#166FE5] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Send to Create Voice</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="p-5">
          <label htmlFor="transcript-editor" className="sr-only">
            Transcribed text
          </label>
          <textarea
            id="transcript-editor"
            rows={11}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Your transcribed audio will appear here. You can edit the text and send it straight to Create Voice to re-voice it."
            className="w-full min-h-[260px] text-[15px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none resize-y"
          />
        </div>
      </section>
    </div>
  );
};
