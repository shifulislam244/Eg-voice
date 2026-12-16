import React, { useState } from 'react';
import {
  Download,
  Play,
  RotateCcw,
  Search,
  Trash2,
  AudioWaveform,
} from 'lucide-react';
import type { AudioHistoryItem } from '../types/studio';
import { base64ToUint8Array, formatDuration } from '../utils/studioLogic';

interface HistoryViewProps {
  items: AudioHistoryItem[];
  activeTrackId: string | null;
  onPlayItem: (item: AudioHistoryItem) => void;
  onReuseScript: (item: AudioHistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onGoToSynthesis: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  items,
  activeTrackId,
  onPlayItem,
  onReuseScript,
  onDeleteItem,
  onClearAll,
  onGoToSynthesis,
}) => {
  const [search, setSearch] = useState('');

  const filtered = items.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.voiceName.toLowerCase().includes(q) ||
      item.fullText.toLowerCase().includes(q)
    );
  });

  const handleDownload = (item: AudioHistoryItem) => {
    const bytes = base64ToUint8Array(item.audioBase64);
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: item.mimeType || 'audio/wav',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = item.voiceName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    link.href = url;
    link.download = `voxora-${safeName || 'clip'}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (items.length === 0) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1877F2] mx-auto mb-3">
          <AudioWaveform className="w-6 h-6" />
        </div>
        <h2 className="text-base font-semibold text-zinc-900">
          No generated audio clips yet
        </h2>
        <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
          Every speech, dialogue, or dubbed clip you create is saved locally in your library for instant replay and WAV download.
        </p>
        <button
          type="button"
          onClick={onGoToSynthesis}
          className="mt-5 px-5 h-10 rounded-xl bg-[#1877F2] text-xs font-semibold text-white hover:bg-[#166FE5] cursor-pointer"
        >
          Create First Voice
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="history-search" className="sr-only">
            Search generation history
          </label>
          <input
            id="history-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clips or voices..."
            className="w-full h-10 rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-blue-600"
          />
        </div>

        <button
          type="button"
          onClick={onClearAll}
          className="px-3.5 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Clear History
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-xs">
        {/* Mobile stacked list */}
        <div className="md:hidden divide-y divide-zinc-200">
          {filtered.map((item) => {
            const isActive = item.id === activeTrackId;
            return (
              <div
                key={item.id}
                className={`p-4 space-y-3 ${
                  isActive ? 'bg-blue-50/50' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onPlayItem(item)}
                    aria-label={`Play "${item.title}"`}
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#1877F2] text-white'
                        : 'bg-blue-50 text-[#1877F2] hover:bg-[#1877F2] hover:text-white'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {item.voiceName} · {formatDuration(item.durationSec)} ·{' '}
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  {item.mode === 'single' && (
                    <button
                      type="button"
                      onClick={() => onReuseScript(item)}
                      aria-label={`Reuse script "${item.title}"`}
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reuse</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDownload(item)}
                    aria-label={`Download "${item.title}"`}
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>WAV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Delete "${item.title}"`}
                    className="w-8 h-8 rounded-lg border border-zinc-200 flex items-center justify-center text-zinc-500 hover:text-red-600 hover:border-red-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500">
                <th className="py-3 px-4 w-12">Play</th>
                <th className="py-3 px-4">Script Excerpt</th>
                <th className="py-3 px-4">Voice</th>
                <th className="py-3 px-4 text-right">Duration</th>
                <th className="py-3 px-4 text-right">Created</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-sm">
              {filtered.map((item) => {
                const isActive = item.id === activeTrackId;
                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      isActive ? 'bg-blue-50/50' : 'hover:bg-zinc-50/70'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onPlayItem(item)}
                        aria-label={`Play "${item.title}"`}
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#1877F2] text-white'
                            : 'bg-blue-50 text-[#1877F2] hover:bg-[#1877F2] hover:text-white'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </button>
                    </td>
                    <td className="py-3 px-4 max-w-md">
                      <p className="font-medium text-zinc-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-zinc-500 truncate mt-0.5">
                        {item.mode === 'dialogue'
                          ? 'Dialogue'
                          : item.mode === 'dubbing'
                            ? 'Dubbed'
                            : 'Speech'}{' '}
                        · {item.characterCount} chars
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-700 whitespace-nowrap">
                      {item.voiceName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-zinc-600 tabular-nums whitespace-nowrap">
                      {formatDuration(item.durationSec)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        {item.mode === 'single' && (
                          <button
                            type="button"
                            onClick={() => onReuseScript(item)}
                            aria-label={`Reuse script "${item.title}"`}
                            title="Load script into editor"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDownload(item)}
                          aria-label={`Download "${item.title}"`}
                          title="Download WAV"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Delete "${item.title}"`}
                          title="Delete clip"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
