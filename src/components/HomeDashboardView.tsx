import React from 'react';
import {
  ArrowRight,
  Download,
  Globe,
  Mic,
  Play,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../data/voices';
import type { AudioHistoryItem, StudioTab } from '../types/studio';
import { base64ToUint8Array, formatDuration } from '../utils/studioLogic';

interface HomeDashboardViewProps {
  recentItems: AudioHistoryItem[];
  activeTrackId: string | null;
  onNavigate: (tab: StudioTab) => void;
  onPlayItem: (item: AudioHistoryItem) => void;
  onReuseItem: (item: AudioHistoryItem) => void;
}

const QUICK_ACTIONS: Array<{
  tab: StudioTab;
  title: string;
  subtitle: string;
  icon: typeof Volume2;
  accentBg: string;
  accentText: string;
}> = [
  {
    tab: 'create',
    title: 'Text to Voice',
    subtitle: 'Write in any language and turn it into natural speech',
    icon: Volume2,
    accentBg: 'bg-blue-50',
    accentText: 'text-[#1877F2]',
  },
  {
    tab: 'cloning',
    title: 'Voice Cloning',
    subtitle: 'Record or upload a sample with consent verification',
    icon: ShieldCheck,
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-600',
  },
  {
    tab: 'dubbing',
    title: 'AI Dubbing',
    subtitle: 'Translate audio or scripts and generate dubbed voiceovers',
    icon: Globe,
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-600',
  },
  {
    tab: 'transcribe',
    title: 'Speech to Text',
    subtitle: 'Transcribe recordings or audio files into clean text',
    icon: Mic,
    accentBg: 'bg-teal-50',
    accentText: 'text-teal-600',
  },
];

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  recentItems,
  activeTrackId,
  onNavigate,
  onPlayItem,
  onReuseItem,
}) => {
  const getLanguageLabel = (code: string) => {
    const found = LANGUAGE_OPTIONS.find((l) => l.code === code);
    return found ? found.englishName : code;
  };

  const handleDownload = (item: AudioHistoryItem) => {
    const bytes = base64ToUint8Array(item.audioBase64);
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: item.mimeType || 'audio/wav',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `voxora-${item.id.slice(0, 10)}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Main Creation Card */}
      <section
        aria-labelledby="home-create-heading"
        className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-7"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h1
              id="home-create-heading"
              className="font-display text-xl sm:text-2xl font-bold text-zinc-900"
            >
              What do you want to create?
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Your Voice. Every Language. Pick a tool below to start right away.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-xl bg-[#1877F2] text-sm font-semibold text-white hover:bg-[#166FE5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Quick Create</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.tab}
                type="button"
                onClick={() => onNavigate(action.tab)}
                className="group text-left p-4 rounded-xl border border-zinc-200 bg-white hover:border-[#1877F2]/50 hover:bg-blue-50/30 transition-colors flex items-start gap-3.5 cursor-pointer"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${action.accentBg} ${action.accentText} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-zinc-900 group-hover:text-[#1877F2] transition-colors">
                      {action.title}
                    </h2>
                    <ArrowRight className="w-4 h-4 text-zinc-300 group-hover:text-[#1877F2] transition-colors shrink-0" />
                  </div>
                  <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                    {action.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Creations Feed */}
      <section
        aria-labelledby="recent-creations-heading"
        className="bg-white border border-zinc-200 rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
          <h2
            id="recent-creations-heading"
            className="text-base font-semibold text-zinc-900"
          >
            Recent creations
          </h2>
          {recentItems.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('creations')}
              className="text-xs font-semibold text-[#1877F2] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              View all ({recentItems.length})
            </button>
          )}
        </div>

        {recentItems.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-zinc-900">
              No voice creations yet
            </p>
            <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
              Write a sentence in Bengali, English, Hindi, or any supported language and generate your first audio clip.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="mt-4 px-5 h-10 rounded-xl bg-[#1877F2] text-sm font-semibold text-white hover:bg-[#166FE5] transition-colors cursor-pointer"
            >
              Create Your First Voice
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {recentItems.slice(0, 5).map((item) => {
              const isActive = item.id === activeTrackId;
              return (
                <div
                  key={item.id}
                  className={`px-6 py-4 flex items-center justify-between gap-4 transition-colors ${
                    isActive ? 'bg-blue-50/50' : 'hover:bg-zinc-50/70'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onPlayItem(item)}
                      aria-label={`Play "${item.title}"`}
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#1877F2] text-white'
                          : 'bg-zinc-100 text-zinc-800 hover:bg-[#1877F2] hover:text-white'
                      }`}
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5 truncate">
                        {getLanguageLabel(item.language)} · {item.voiceName} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatDuration(item.durationSec)}
                        </span>{' '}
                        · WAV
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.mode === 'single' && (
                      <button
                        type="button"
                        onClick={() => onReuseItem(item)}
                        className="hidden sm:inline-flex px-3 h-9 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
                      >
                        Edit Text
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDownload(item)}
                      aria-label={`Download "${item.title}"`}
                      className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Download</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
