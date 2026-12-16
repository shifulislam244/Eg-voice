import React, { useState } from 'react';
import { Check, Globe, ShieldCheck, Trash2, User } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../data/voices';
import type { StudioTab, UserPreferences, VoiceGender } from '../types/studio';

interface ProfileViewProps {
  preferences: UserPreferences;
  onSavePreferences: (prefs: UserPreferences) => void;
  savedClipsCount: number;
  customVoicesCount: number;
  onClearCreations: () => void;
  onNavigate: (tab: StudioTab) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  preferences,
  onSavePreferences,
  savedClipsCount,
  customVoicesCount,
  onClearCreations,
  onNavigate,
}) => {
  const [displayName, setDisplayName] = useState(preferences.displayName);
  const [defaultLanguage, setDefaultLanguage] = useState(
    preferences.defaultLanguage
  );
  const [defaultGender, setDefaultGender] = useState<VoiceGender>(
    preferences.defaultGender
  );
  const [savedToast, setSavedToast] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreferences({
      displayName: displayName.trim() || 'Creator',
      defaultLanguage,
      defaultGender,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <section
        aria-labelledby="profile-heading"
        className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-6"
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1877F2]/10 text-[#1877F2] flex items-center justify-center shrink-0">
            <User className="w-7 h-7" />
          </div>
          <div>
            <h1
              id="profile-heading"
              className="font-display text-xl font-bold text-zinc-900"
            >
              {preferences.displayName}
            </h1>
            <p className="text-sm text-zinc-500">
              {savedClipsCount} saved creations · {customVoicesCount} custom voices
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-zinc-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="pref-display-name"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Workspace Name
              </label>
              <input
                id="pref-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-10 rounded-xl border border-zinc-200 px-3.5 text-sm text-zinc-900 focus:outline-none focus:border-[#1877F2]"
              />
            </div>

            <div>
              <label
                htmlFor="pref-default-language"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Default Language
              </label>
              <select
                id="pref-default-language"
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value)}
                className="w-full h-10 rounded-xl border border-zinc-200 bg-white px-3.5 text-sm text-zinc-900 focus:outline-none focus:border-[#1877F2]"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Default Voice Preference
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-xl max-w-xs h-10">
              <button
                type="button"
                onClick={() => setDefaultGender('Male')}
                className={`rounded-lg text-sm font-medium cursor-pointer ${
                  defaultGender === 'Male'
                    ? 'bg-white text-[#1877F2] shadow-sm font-semibold'
                    : 'text-zinc-600'
                }`}
              >
                Male
              </button>
              <button
                type="button"
                onClick={() => setDefaultGender('Female')}
                className={`rounded-lg text-sm font-medium cursor-pointer ${
                  defaultGender === 'Female'
                    ? 'bg-white text-[#1877F2] shadow-sm font-semibold'
                    : 'text-zinc-600'
                }`}
              >
                Female
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#1877F2] text-sm font-semibold text-white hover:bg-[#166FE5] cursor-pointer"
            >
              {savedToast ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Preferences Saved</span>
                </>
              ) : (
                <span>Save Preferences</span>
              )}
            </button>

            {savedClipsCount > 0 && (
              <button
                type="button"
                onClick={onClearCreations}
                className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-700 hover:text-red-600 hover:border-red-200 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Saved Clips</span>
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Quick Studio Shortcuts */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900">
          More Studio Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('cloning')}
            className="p-4 rounded-xl border border-zinc-200 hover:border-[#1877F2]/50 text-left flex items-center gap-3 cursor-pointer"
          >
            <ShieldCheck className="w-5 h-5 text-[#1877F2] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Voice Cloning
              </p>
              <p className="text-xs text-zinc-500">
                Consent-verified custom voice profiles
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dubbing')}
            className="p-4 rounded-xl border border-zinc-200 hover:border-[#1877F2]/50 text-left flex items-center gap-3 cursor-pointer"
          >
            <Globe className="w-5 h-5 text-[#1877F2] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                AI Dubbing &amp; Translation
              </p>
              <p className="text-xs text-zinc-500">
                Translate &amp; dub audio across languages
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
