import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  Volume2,
  VolumeX,
  AudioWaveform,
} from 'lucide-react';
import type { AudioHistoryItem } from '../types/studio';
import { base64ToUint8Array, formatTimePrecise } from '../utils/studioLogic';

interface AudioPlayerBarProps {
  track: AudioHistoryItem | null;
  autoPlaySignal: number;
  avatarUrl?: string;
}

const SPEED_OPTIONS = [0.85, 1, 1.15, 1.35] as const;

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  track,
  autoPlaySignal,
  avatarUrl,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    const audio = audioRef.current;
    if (!track || !audio) {
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      return;
    }

    try {
      const bytes = base64ToUint8Array(track.audioBase64);
      const blob = new Blob([bytes.buffer as ArrayBuffer], {
        type: track.mimeType || 'audio/wav',
      });
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      audio.src = url;
      audio.playbackRate = playbackRate;
      audio.muted = isMuted;
      setCurrentTime(0);
      setDuration(track.durationSec || 0);

      if (autoPlaySignal > 0) {
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    } catch {
      setIsPlaying(false);
    }

    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [track, autoPlaySignal]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleSeek = (ratio: number) => {
    const audio = audioRef.current;
    const total = duration || track?.durationSec || 0;
    if (!audio || !total) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const targetTime = clamped * total;
    audio.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  const handleCycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(
      playbackRate as (typeof SPEED_OPTIONS)[number]
    );
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(next);
  };

  const handleDownload = () => {
    if (!track) return;
    const bytes = base64ToUint8Array(track.audioBase64);
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: track.mimeType || 'audio/wav',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = track.voiceName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    link.href = url;
    link.download = `cadence-${safeName || 'audio'}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const effectiveDuration = duration || track?.durationSec || 0;
  const progressRatio =
    effectiveDuration > 0 ? Math.min(1, currentTime / effectiveDuration) : 0;
  const peaks =
    track?.waveformPeaks && track.waveformPeaks.length > 0
      ? track.waveformPeaks
      : Array.from({ length: 48 }, () => 0.2);

  return (
    <footer
      aria-label="Audio playback bar"
      className="h-16 sm:h-20 shrink-0 border-t border-zinc-200 bg-white px-4 lg:px-6 flex items-center gap-4"
    >
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (
            audioRef.current &&
            Number.isFinite(audioRef.current.duration) &&
            audioRef.current.duration > 0
          ) {
            setDuration(audioRef.current.duration);
          }
        }}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {!track ? (
        <div className="flex items-center justify-between w-full text-sm text-zinc-500">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1877F2]">
              <AudioWaveform className="w-5 h-5" />
            </div>
            <div>
              <p className="font-medium text-zinc-800 text-xs sm:text-sm">
                No audio clip loaded
              </p>
              <p className="hidden sm:block text-xs text-zinc-500">
                Generate a voice or preview a speaker to listen here.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            00:00 / 00:00
          </span>
        </div>
      ) : (
        <div className="relative flex items-center gap-3 sm:gap-4 w-full">
          {/* Mobile slim progress bar along top edge of footer */}
          <div
            aria-hidden="true"
            className="sm:hidden absolute -top-[13px] -left-4 -right-4 h-1 bg-zinc-200"
          >
            <div
              className="h-full bg-[#1877F2] transition-all"
              style={{ width: `${Math.round(progressRatio * 100)}%` }}
            />
          </div>

          {/* Track info */}
          <div className="flex items-center gap-3 min-w-0 flex-1 sm:flex-none sm:w-56 shrink-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={track.voiceName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg object-cover border border-zinc-200 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1877F2] shrink-0">
                <AudioWaveform className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-900 truncate">
                {track.title}
              </p>
              <p className="text-xs text-zinc-500 truncate">
                {track.voiceName} · {track.mode === 'dubbing' ? 'Dubbed' : track.mode === 'dialogue' ? 'Dialogue' : 'Voice'}
              </p>
            </div>
          </div>

          {/* Play / Pause & Waveform Scrubber */}
          <div className="sm:flex-1 flex items-center gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
              className="w-10 h-10 rounded-full bg-[#1877F2] text-white hover:bg-[#166FE5] flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <span className="hidden md:inline font-mono text-xs text-zinc-600 tabular-nums w-11 text-right shrink-0">
              {formatTimePrecise(currentTime)}
            </span>

            <div className="hidden sm:flex relative flex-1 h-10 items-center">
              <div
                aria-hidden="true"
                className="w-full h-8 flex items-center gap-[3px] pointer-events-none"
              >
                {peaks.map((peak, idx) => {
                  const barRatio = (idx + 0.5) / peaks.length;
                  const active = barRatio <= progressRatio;
                  return (
                    <span
                      key={idx}
                      className={`flex-1 rounded-full transition-colors ${
                        active ? 'bg-[#1877F2]' : 'bg-zinc-300'
                      }`}
                      style={{ height: `${Math.round(peak * 100)}%` }}
                    />
                  );
                })}
              </div>
              <input
                type="range"
                min={0}
                max={1000}
                value={Math.round(progressRatio * 1000)}
                onChange={(e) => handleSeek(Number(e.target.value) / 1000)}
                aria-label="Seek audio position"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>

            <span className="hidden md:inline font-mono text-xs text-zinc-500 tabular-nums w-11 shrink-0">
              {formatTimePrecise(effectiveDuration)}
            </span>
          </div>

          {/* Speed, Mute, Download */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCycleSpeed}
              aria-label={`Playback speed ${playbackRate}x`}
              className="hidden sm:inline-flex items-center justify-center px-2.5 h-9 rounded-lg border border-zinc-200 text-xs font-mono font-medium text-zinc-700 hover:bg-zinc-100 transition-colors tabular-nums cursor-pointer whitespace-nowrap shrink-0"
            >
              {playbackRate}x
            </button>
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="hidden sm:inline-flex w-9 h-9 rounded-lg border border-zinc-200 items-center justify-center text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              aria-label="Download WAV audio"
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download WAV</span>
            </button>
          </div>
        </div>
      )}
    </footer>
  );
};
