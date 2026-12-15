import {
  Check,
  Copy,
  Download,
  Edit2,
  FileMusic,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GlassSlider } from '../components/GlassSlider';
import { INSTRUMENTS, INSTRUMENT_LIST } from '../data/instruments';
import { formatBytes, formatDuration } from '../storage/musicStorage';
import { InstrumentId, SavedTrack } from '../types/bandlab';

interface MusicFilesViewProps {
  tracks: SavedTrack[];
  onRenameTrack: (id: string, newName: string) => void;
  onToggleStar: (id: string) => void;
  onDuplicateTrack: (track: SavedTrack) => void;
  onDeleteTrack: (track: SavedTrack) => void;
  recentlyDeleted: SavedTrack | null;
  onUndoDelete: () => void;
  onGoRecordNew: () => void;
}

type FilterMode = 'all' | 'starred' | InstrumentId;
type SortMode = 'newest' | 'duration' | 'name';

export function MusicFilesView({
  tracks,
  onRenameTrack,
  onToggleStar,
  onDuplicateTrack,
  onDeleteTrack,
  recentlyDeleted,
  onUndoDelete,
  onGoRecordNew,
}: MusicFilesViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sortBy, setSortBy] = useState<SortMode>('newest');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === playingId) ?? null,
    [tracks, playingId]
  );

  // Manage audio playback element cleanly
  useEffect(() => {
    const audio = new Audio();
    audioElRef.current = audio;

    const onTime = () => setCurrentTime(audio.currentTime);
    const onMeta = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('ended', onEnded);
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const handlePlayToggle = (track: SavedTrack) => {
    const audio = audioElRef.current;
    if (!audio) return;

    if (playingId === track.id) {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        void audio.play();
        setIsPlaying(true);
      }
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(track.blob);
    objectUrlRef.current = url;
    audio.src = url;
    setPlayingId(track.id);
    setCurrentTime(0);
    setDuration(track.durationSec);
    void audio.play().then(() => setIsPlaying(true));
  };

  const handleScrub = (seconds: number) => {
    const audio = audioElRef.current;
    if (!audio) return;
    audio.currentTime = seconds;
    setCurrentTime(seconds);
  };

  const handleDownload = (track: SavedTrack) => {
    const url = URL.createObjectURL(track.blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = track.name.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim() || 'BandLab_X_Track';
    a.download = `${safeName}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const startEditing = (track: SavedTrack) => {
    setEditingId(track.id);
    setEditDraft(track.name);
  };

  const commitEdit = () => {
    if (editingId && editDraft.trim()) {
      onRenameTrack(editingId, editDraft.trim());
    }
    setEditingId(null);
  };

  const filteredTracks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tracks
      .filter((t) => {
        if (filter === 'starred' && !t.starred) return false;
        if (filter !== 'all' && filter !== 'starred' && t.instrument !== filter) return false;
        if (q && !t.name.toLowerCase().includes(q) && !INSTRUMENTS[t.instrument].name.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'duration') return b.durationSec - a.durationSec;
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return b.createdAt - a.createdAt;
      });
  }, [tracks, search, filter, sortBy]);

  const totalSize = useMemo(
    () => tracks.reduce((acc, t) => acc + t.fileSizeBytes, 0),
    [tracks]
  );

  return (
    <div className="flex flex-col gap-6 px-6 py-7 sm:px-10 lg:px-12">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/12 pb-5">
        <div>
          <div className="text-xs text-slate-400">
            Saved Music File Manager ·{' '}
            <span className="font-mono text-slate-200 tabular-nums">
              {tracks.length} {tracks.length === 1 ? 'File' : 'Files'}
            </span>{' '}
            · <span className="font-mono text-slate-200 tabular-nums">{formatBytes(totalSize)}</span>
          </div>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-white">
            Your Recordings
          </h2>
        </div>

        <button
          type="button"
          data-hand-interactive="true"
          data-hand-label="Record New Track"
          onClick={onGoRecordNew}
          className="flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#0B1217] transition-transform hover:bg-slate-100 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Recording</span>
        </button>
      </div>

      {/* Undo Delete Banner */}
      {recentlyDeleted && (
        <div className="glass-panel-dark flex flex-wrap items-center justify-between gap-3 rounded-2xl border-amber-400/35 px-4 py-3 text-xs">
          <span className="text-slate-200">
            Deleted <strong className="text-white">{recentlyDeleted.name}</strong>
          </span>
          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label="Undo Delete Track"
            onClick={onUndoDelete}
            className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-semibold text-[#0B1217] hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Undo</span>
          </button>
        </div>
      )}

      {/* Active Playback Deck with Pinch-Draggable Timeline Scrubber */}
      {activeTrack && (
        <div className="glass-panel-dark flex flex-col gap-4 rounded-[22px] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                data-hand-interactive="true"
                data-hand-label={isPlaying ? 'Pause Playback' : 'Resume Playback'}
                onClick={() => handlePlayToggle(activeTrack)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0B1217] hover:bg-slate-100"
              >
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-0.5" />}
              </button>
              <div>
                <div className="font-display text-base font-semibold text-white">
                  {activeTrack.name}
                </div>
                <div className="text-xs text-slate-400">
                  {INSTRUMENTS[activeTrack.instrument].name} · Stereo WAV ·{' '}
                  {Math.round(activeTrack.sampleRate / 1000)} kHz
                </div>
              </div>
            </div>

            <div className="font-mono text-xs text-slate-200 tabular-nums">
              {formatDuration(currentTime)} / {formatDuration(duration || activeTrack.durationSec)}
            </div>
          </div>

          {/* Waveform Visual Strip */}
          <div className="flex h-12 items-end gap-1 px-1">
            {activeTrack.waveform.map((amp, i) => {
              const progressRatio = (duration || activeTrack.durationSec) > 0
                ? currentTime / (duration || activeTrack.durationSec)
                : 0;
              const barRatio = i / Math.max(1, activeTrack.waveform.length);
              const passed = barRatio <= progressRatio;
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-colors ${
                    passed ? 'bg-sky-400' : 'bg-white/18'
                  }`}
                  style={{ height: `${Math.max(12, amp * 100)}%` }}
                />
              );
            })}
          </div>

          <GlassSlider
            label="Playback Timeline (Pinch & Drag to Scrub)"
            value={currentTime}
            min={0}
            max={Math.max(0.1, duration || activeTrack.durationSec)}
            step={0.1}
            unit="s"
            accentClass="bg-gradient-to-r from-sky-400 to-indigo-400"
            onChange={handleScrub}
          />
        </div>
      )}

      {/* Search, Filter Tabs, and Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'starred', label: 'Starred' },
              ...INSTRUMENT_LIST.map((i) => ({ id: i.id, label: i.shortName })),
            ] as Array<{ id: FilterMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-hand-interactive="true"
              data-hand-label={`Filter ${tab.label}`}
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-[#0B1217]'
                  : 'border border-white/12 bg-white/6 text-slate-300 hover:bg-white/14 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tracks…"
              className="h-9 w-48 rounded-xl border border-white/14 bg-white/7 pr-3 pl-8 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <select
            aria-label="Sort recordings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortMode)}
            className="h-9 rounded-xl border border-white/14 bg-[#101A22] px-3 text-xs text-white focus:border-sky-400 focus:outline-none"
          >
            <option value="newest">Newest First</option>
            <option value="duration">Longest Duration</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* File List / Empty State */}
      {filteredTracks.length === 0 ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-[24px] px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/8 text-sky-300">
            <FileMusic className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-display text-xl font-semibold text-white">
            {tracks.length === 0 ? 'No saved recordings yet' : 'No matching tracks found'}
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-300">
            {tracks.length === 0
              ? 'Choose an instrument and enable recording to capture lossless stereo WAV performances directly to your local library.'
              : 'Try clearing your search or switching the instrument filter.'}
          </p>
          {tracks.length === 0 && (
            <button
              type="button"
              data-hand-interactive="true"
              data-hand-label="Start First Recording"
              onClick={onGoRecordNew}
              className="mt-6 flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#0B1217] hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              <span>Record Your First Track</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filteredTracks.map((track) => {
            const isCurrent = playingId === track.id;
            const inst = INSTRUMENTS[track.instrument];
            const dateStr = new Date(track.createdAt).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={track.id}
                className={`glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl px-4 py-3.5 transition-colors ${
                  isCurrent ? 'border-sky-400/50 bg-sky-400/[0.08]' : 'hover:border-white/25'
                }`}
              >
                {/* Play + Name + Clean Unboxed Metadata */}
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <button
                    type="button"
                    data-hand-interactive="true"
                    data-hand-label={isCurrent && isPlaying ? `Pause ${track.name}` : `Play ${track.name}`}
                    onClick={() => handlePlayToggle(track)}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      isCurrent && isPlaying
                        ? 'bg-sky-400 text-[#0B1217]'
                        : 'border border-white/16 bg-white/10 text-white hover:bg-white hover:text-[#0B1217]'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4 translate-x-0.5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    {editingId === track.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit();
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="h-8 w-56 rounded-lg border border-sky-400/60 bg-[#0B1217] px-2.5 text-sm text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={commitEdit}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400 text-[#0B1217]"
                          aria-label="Save name"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white"
                          aria-label="Cancel rename"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="truncate font-display text-base font-semibold text-white">
                        {track.name}
                      </div>
                    )}

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                      <span className="text-slate-200">{inst.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatDuration(track.durationSec)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatBytes(track.fileSizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dateStr}</span>
                    </div>
                  </div>
                </div>

                {/* File Explorer Actions (all hand pinch-clickable) */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-hand-interactive="true"
                    data-hand-label={track.starred ? 'Unstar Track' : 'Star Track'}
                    onClick={() => onToggleStar(track.id)}
                    aria-label={track.starred ? 'Remove star' : 'Star track'}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                      track.starred
                        ? 'border-amber-400/45 bg-amber-400/18 text-amber-300'
                        : 'border-white/12 bg-white/6 text-slate-300 hover:bg-white/14 hover:text-white'
                    }`}
                  >
                    <Star className={`h-4 w-4 ${track.starred ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    data-hand-interactive="true"
                    data-hand-label="Rename Track"
                    onClick={() => startEditing(track)}
                    aria-label="Rename track"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/6 text-slate-300 hover:bg-white/14 hover:text-white"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    data-hand-interactive="true"
                    data-hand-label="Duplicate Track"
                    onClick={() => onDuplicateTrack(track)}
                    aria-label="Duplicate track"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/6 text-slate-300 hover:bg-white/14 hover:text-white"
                  >
                    <Copy className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    data-hand-interactive="true"
                    data-hand-label={`Download ${track.name} WAV`}
                    onClick={() => handleDownload(track)}
                    aria-label="Download WAV"
                    className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-medium text-white hover:bg-white hover:text-[#0B1217]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">WAV</span>
                  </button>

                  <button
                    type="button"
                    data-hand-interactive="true"
                    data-hand-label={`Delete ${track.name}`}
                    onClick={() => {
                      if (playingId === track.id && audioElRef.current) {
                        audioElRef.current.pause();
                        setPlayingId(null);
                        setIsPlaying(false);
                      }
                      onDeleteTrack(track);
                    }}
                    aria-label="Delete track"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-500/12 text-rose-300 hover:bg-rose-500 hover:text-white"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
