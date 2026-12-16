import React, { useState } from 'react';
import { Loader2, Play, Search, Trash2, Check } from 'lucide-react';
import type { VoiceCategory, VoiceGender, VoiceProfile } from '../types/studio';
import { filterVoices } from '../utils/studioLogic';

interface VoiceLibraryViewProps {
  voices: VoiceProfile[];
  selectedVoiceId: string;
  previewingVoiceId: string | null;
  onUseVoice: (voice: VoiceProfile) => void;
  onPreviewVoice: (voice: VoiceProfile) => void;
  onOpenDesignModal: () => void;
  onDeleteCustomVoice: (voiceId: string) => void;
}

const CATEGORIES: VoiceCategory[] = [
  'All',
  'Narration',
  'Conversational',
  'Broadcast',
  'Character',
  'Custom',
];

export const VoiceLibraryView: React.FC<VoiceLibraryViewProps> = ({
  voices,
  selectedVoiceId,
  previewingVoiceId,
  onUseVoice,
  onPreviewVoice,
  onOpenDesignModal,
  onDeleteCustomVoice,
}) => {
  const [category, setCategory] = useState<VoiceCategory>('All');
  const [genderFilter, setGenderFilter] = useState<'All' | VoiceGender>('All');
  const [query, setQuery] = useState('');

  const filtered = filterVoices(voices, category, query, genderFilter);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Voice category filters"
            className="flex items-center gap-1 p-1 bg-white border border-zinc-200 rounded-xl overflow-x-auto"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1877F2] text-white'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-zinc-200 rounded-xl">
            {(['All', 'Male', 'Female'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenderFilter(g)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  genderFilter === g
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="voice-search" className="sr-only">
            Search voices
          </label>
          <input
            id="voice-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search voices or tone..."
            className="w-full h-10 rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#1877F2]"
          />
        </div>
      </div>

      {/* Voice Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
          <p className="text-sm font-semibold text-zinc-900">
            {category === 'Custom'
              ? 'No custom or cloned voices yet'
              : 'No voices match your current filter'}
          </p>
          <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
            {category === 'Custom'
              ? 'Clone your voice with consent verification or design a custom persona.'
              : 'Try clearing your search query or switching back to All voices.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            {category === 'Custom' ? (
              <button
                type="button"
                onClick={onOpenDesignModal}
                className="px-4 h-9 rounded-xl bg-[#1877F2] text-xs font-semibold text-white hover:bg-[#166FE5] cursor-pointer"
              >
                Clone / Design Voice
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCategory('All');
                  setGenderFilter('All');
                  setQuery('');
                }}
                className="px-4 h-9 rounded-xl border border-zinc-200 bg-white text-xs font-medium text-zinc-900 hover:bg-zinc-50 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((voice) => {
            const isSelected = voice.id === selectedVoiceId;
            const isPreviewing = previewingVoiceId === voice.id;
            return (
              <article
                key={voice.id}
                className={`bg-white border rounded-2xl p-5 flex flex-col justify-between transition-colors ${
                  isSelected
                    ? 'border-[#1877F2] ring-1 ring-[#1877F2]/20'
                    : 'border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {voice.avatarUrl ? (
                        <img
                          src={voice.avatarUrl}
                          alt={voice.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover border border-zinc-200 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-[#1877F2] text-white font-display font-semibold text-sm flex items-center justify-center shrink-0">
                          {voice.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-zinc-900 truncate">
                          {voice.name}
                        </h3>
                        <p className="text-xs text-zinc-500 truncate mt-0.5">
                          {voice.accent} · {voice.gender} · {voice.category}
                        </p>
                      </div>
                    </div>

                    {voice.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomVoice(voice.id)}
                        aria-label={`Delete custom voice ${voice.name}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-zinc-600 leading-relaxed mt-3.5 line-clamp-2">
                    {voice.toneSummary}
                  </p>
                  <p className="text-xs text-zinc-400 italic mt-2 line-clamp-2">
                    &ldquo;{voice.sampleLine}&rdquo;
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onPreviewVoice(voice)}
                    disabled={isPreviewing}
                    aria-label={`Preview ${voice.name}`}
                    className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-zinc-200 bg-white text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isPreviewing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                    <span>{isPreviewing ? 'Loading...' : 'Preview'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUseVoice(voice)}
                    aria-label={`Use ${voice.name}`}
                    className={`inline-flex items-center gap-1.5 px-4 h-9 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#1877F2] text-white'
                        : 'bg-zinc-900 text-white hover:bg-zinc-800'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                    <span>{isSelected ? 'Selected' : 'Use Voice'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
