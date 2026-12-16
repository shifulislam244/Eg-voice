import React from 'react';
import { AlertCircle, Loader2, Plus, Trash2, Users, Volume2 } from 'lucide-react';
import { VOCAL_CUES } from '../data/voices';
import type { BaseVoiceId, DialogueLine } from '../types/studio';
import {
  countWords,
  estimateSpeechSeconds,
  formatDuration,
  MAX_DIALOGUE_LINES,
} from '../utils/studioLogic';

interface DialogueStudioViewProps {
  lines: DialogueLine[];
  onChangeLines: (lines: DialogueLine[]) => void;
  isGenerating: boolean;
  error: string | null;
  onGenerate: () => void;
}

const VOICE_OPTIONS: Array<{ id: BaseVoiceId; label: string }> = [
  { id: 'Puck', label: 'Puck (Male · Upbeat)' },
  { id: 'Kore', label: 'Kore (Female · Warm)' },
  { id: 'Charon', label: 'Charon (Male · Deep)' },
  { id: 'Fenrir', label: 'Fenrir (Male · Textured)' },
  { id: 'Zephyr', label: 'Zephyr (Female · Bright)' },
];

export const DialogueStudioView: React.FC<DialogueStudioViewProps> = ({
  lines,
  onChangeLines,
  isGenerating,
  error,
  onGenerate,
}) => {
  const updateLine = (id: string, patch: Partial<DialogueLine>) => {
    onChangeLines(
      lines.map((line) => (line.id === id ? { ...line, ...patch } : line))
    );
  };

  const addLine = () => {
    if (lines.length >= MAX_DIALOGUE_LINES) return;
    const lastLine = lines[lines.length - 1];
    const nextSpeaker = lastLine?.speaker === 'Alex' ? 'Clara' : 'Alex';
    const nextVoice: BaseVoiceId = nextSpeaker === 'Alex' ? 'Puck' : 'Kore';
    onChangeLines([
      ...lines,
      {
        id: `line-${Date.now()}`,
        speaker: nextSpeaker,
        voice: nextVoice,
        style: 'Natural conversational flow',
        text: '',
      },
    ]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 1) return;
    onChangeLines(lines.filter((line) => line.id !== id));
  };

  const appendCueToLine = (id: string, cue: string) => {
    const target = lines.find((l) => l.id === id);
    if (!target) return;
    const spacer = target.text && !/\s$/.test(target.text) ? ' ' : '';
    updateLine(id, { text: `${target.text}${spacer}${cue} ` });
  };

  const combinedText = lines.map((l) => l.text).join(' ');
  const totalWords = countWords(combinedText);
  const totalChars = combinedText.length;
  const estDuration = estimateSpeechSeconds(combinedText);

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-xs">
      <div className="px-6 py-4 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-900">
            Multi-Speaker Dialogue &amp; Podcast Script
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Assign distinct voices and performance cues per turn using Flash TTS.
          </p>
        </div>

        <button
          type="button"
          onClick={addLine}
          disabled={lines.length >= MAX_DIALOGUE_LINES}
          className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-900 hover:bg-zinc-50 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Dialogue Turn</span>
        </button>
      </div>

      <div className="divide-y divide-zinc-200">
        {lines.map((line, index) => (
          <div key={line.id} className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-xs text-zinc-400 tabular-nums w-6">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <label className="sr-only" htmlFor={`speaker-${line.id}`}>
                  Speaker name for turn {index + 1}
                </label>
                <input
                  id={`speaker-${line.id}`}
                  type="text"
                  value={line.speaker}
                  onChange={(e) =>
                    updateLine(line.id, { speaker: e.target.value })
                  }
                  placeholder="Speaker name"
                  className="h-9 w-36 rounded-lg border border-zinc-200 px-3 text-sm font-medium text-zinc-900 focus:outline-none focus:border-blue-600"
                />

                <label className="sr-only" htmlFor={`voice-${line.id}`}>
                  Voice for turn {index + 1}
                </label>
                <select
                  id={`voice-${line.id}`}
                  value={line.voice}
                  onChange={(e) =>
                    updateLine(line.id, {
                      voice: e.target.value as BaseVoiceId,
                    })
                  }
                  className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 focus:outline-none focus:border-blue-600"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>

                <label className="sr-only" htmlFor={`style-${line.id}`}>
                  Direction for turn {index + 1}
                </label>
                <input
                  id={`style-${line.id}`}
                  type="text"
                  value={line.style}
                  onChange={(e) =>
                    updateLine(line.id, { style: e.target.value })
                  }
                  placeholder="Delivery style (e.g. Curious, amused)"
                  className="h-9 w-56 rounded-lg border border-zinc-200 px-3 text-xs text-zinc-700 focus:outline-none focus:border-blue-600"
                />
              </div>

              <button
                type="button"
                onClick={() => removeLine(line.id)}
                disabled={lines.length <= 1}
                aria-label={`Remove dialogue turn ${index + 1}`}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="pl-0 sm:pl-9 space-y-2">
              <label className="sr-only" htmlFor={`line-text-${line.id}`}>
                Spoken text for turn {index + 1}
              </label>
              <textarea
                id={`line-text-${line.id}`}
                rows={2}
                value={line.text}
                onChange={(e) => updateLine(line.id, { text: e.target.value })}
                placeholder="Write spoken dialogue... Use <laugh>, <breath>, or |yeah| for natural interaction."
                className="w-full rounded-lg border border-zinc-200 p-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600 resize-y"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-zinc-400 mr-1">Cue:</span>
                {VOCAL_CUES.map((cue) => (
                  <button
                    key={cue.tag}
                    type="button"
                    onClick={() => appendCueToLine(line.id, cue.tag)}
                    className="px-2 py-0.5 rounded border border-zinc-200 bg-zinc-50 text-[11px] font-mono text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                  >
                    {cue.tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mx-6 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            {lines.length} turns
          </span>
          <span aria-hidden="true">·</span>
          <span>{totalWords} words</span>
          <span aria-hidden="true">·</span>
          <span>{totalChars.toLocaleString()} chars</span>
          <span aria-hidden="true">·</span>
          <span>~{formatDuration(estDuration)} est.</span>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="inline-flex items-center justify-center gap-2 px-6 h-10 rounded-xl bg-[#1877F2] text-sm font-semibold text-white hover:bg-[#166FE5] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Rendering Dialogue...</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4" />
              <span>Generate Dialogue</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
