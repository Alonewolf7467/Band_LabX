import { AnimatePresence, motion } from 'motion/react';
import { Camera, CameraOff, CheckCircle2, Disc } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { HandCursorOverlay } from './components/HandCursorOverlay';
import { INSTRUMENTS } from './data/instruments';
import { audioEngine } from './engine/audioEngine';
import { useHandOS } from './hooks/useHandOS';
import {
  deleteTrackFromDB,
  formatDuration,
  loadAllTracks,
  saveTrackToDB,
} from './storage/musicStorage';
import { AppStep, InstrumentId, SavedTrack } from './types/bandlab';
import { GestureGuideView } from './views/GestureGuideView';
import { InstrumentPickerView } from './views/InstrumentPickerView';
import { LiveStageView } from './views/LiveStageView';
import { MusicFilesView } from './views/MusicFilesView';
import { PythonMLView } from './views/PythonMLView';
import { RecordPromptView } from './views/RecordPromptView';
import { WelcomeView } from './views/WelcomeView';

const NAV_ITEMS: Array<{ id: AppStep; label: string }> = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'instruments', label: 'Instruments' },
  { id: 'stage', label: 'Stage' },
  { id: 'files', label: 'Files' },
  { id: 'python', label: 'Python ML' },
];

export default function App() {
  const [step, setStep] = useState<AppStep>('welcome');
  const [selectedInstrument, setSelectedInstrument] = useState<InstrumentId>('guitar');
  const [autoRecord, setAutoRecord] = useState(false);
  const [masterVolume, setMasterVolume] = useState(82);

  // Recording & Persistent Music Library state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [tracks, setTracks] = useState<SavedTrack[]>([]);
  const [recentlyDeleted, setRecentlyDeleted] = useState<SavedTrack | null>(null);
  const [toast, setToast] = useState<{ message: string; actionLabel?: string; onAction?: () => void } | null>(
    null
  );

  const showToast = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void) => {
      setToast({ message, actionLabel, onAction });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Load saved tracks from IndexedDB on startup
  useEffect(() => {
    void loadAllTracks().then(setTracks);
  }, []);

  // Recording elapsed seconds timer
  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const id = window.setInterval(() => {
      setRecordingSeconds(audioEngine.getRecordingElapsedSec());
    }, 200);
    return () => window.clearInterval(id);
  }, [isRecording]);

  const handleVolumeChange = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    setMasterVolume(clamped);
    audioEngine.setVolume(clamped);
  }, []);

  const handleStartRecording = useCallback(() => {
    audioEngine.ensureContext();
    audioEngine.startRecording();
    setIsRecording(true);
    setRecordingSeconds(0);
    showToast(`Recording ${INSTRUMENTS[selectedInstrument].name} in stereo WAV…`);
  }, [selectedInstrument, showToast]);

  const handleStopRecording = useCallback(async () => {
    const result = audioEngine.stopRecording();
    setIsRecording(false);
    setRecordingSeconds(0);
    setAutoRecord(false);
    if (!result) return;

    const instName = INSTRUMENTS[selectedInstrument].shortName;
    const existingCount = tracks.filter((t) => t.instrument === selectedInstrument).length + 1;
    const newTrack: SavedTrack = {
      id: `trk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: `${instName} Session ${existingCount}`,
      instrument: selectedInstrument,
      durationSec: result.durationSec,
      fileSizeBytes: result.blob.size,
      createdAt: Date.now(),
      starred: false,
      sampleRate: result.sampleRate,
      waveform: result.waveform,
      blob: result.blob,
    };

    await saveTrackToDB(newTrack);
    setTracks((prev) => [newTrack, ...prev]);
    audioEngine.playUiTick('confirm');
    showToast(
      `Saved "${newTrack.name}" (${formatDuration(newTrack.durationSec)})`,
      'Open Files',
      () => setStep('files')
    );
  }, [selectedInstrument, showToast, tracks]);

  // Global persistent MediaPipe Hand-OS controller
  const { videoRef, handsRef, handOS, startCamera, stopCamera } = useHandOS({
    activeStep: step,
    isRecording,
    onStopRecordingGesture: () => {
      void handleStopRecording();
    },
    onAirVolumeChange: handleVolumeChange,
  });

  // File manager mutations
  const handleRenameTrack = async (id: string, newName: string) => {
    const target = tracks.find((t) => t.id === id);
    if (!target) return;
    const updated = { ...target, name: newName };
    await saveTrackToDB(updated);
    setTracks((prev) => prev.map((t) => (t.id === id ? updated : t)));
  };

  const handleToggleStar = async (id: string) => {
    const target = tracks.find((t) => t.id === id);
    if (!target) return;
    const updated = { ...target, starred: !target.starred };
    await saveTrackToDB(updated);
    setTracks((prev) => prev.map((t) => (t.id === id ? updated : t)));
  };

  const handleDuplicateTrack = async (track: SavedTrack) => {
    const copy: SavedTrack = {
      ...track,
      id: `trk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: `${track.name} Copy`,
      createdAt: Date.now(),
    };
    await saveTrackToDB(copy);
    setTracks((prev) => [copy, ...prev]);
    showToast(`Duplicated "${track.name}"`);
  };

  const handleDeleteTrack = async (track: SavedTrack) => {
    await deleteTrackFromDB(track.id);
    setTracks((prev) => prev.filter((t) => t.id !== track.id));
    setRecentlyDeleted(track);
  };

  const handleUndoDelete = async () => {
    if (!recentlyDeleted) return;
    await saveTrackToDB(recentlyDeleted);
    setTracks((prev) => [recentlyDeleted, ...prev].sort((a, b) => b.createdAt - a.createdAt));
    setRecentlyDeleted(null);
  };

  const isCamActive = handOS.cameraStatus === 'active';
  const isCamLoading = handOS.cameraStatus === 'initializing';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0B1217] p-2.5 sm:p-4 lg:p-6">
      {/* Persistent hidden webcam source shared seamlessly across all views */}
      <video ref={videoRef} playsInline muted className="hidden" />

      {/* Rich Atmospheric Backdrop behind the Frosted Glass Frame (inspired by reference depth) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 18% 18%, rgba(56, 189, 248, 0.22) 0%, transparent 45%), radial-gradient(circle at 82% 28%, rgba(99, 102, 241, 0.2) 0%, transparent 48%), radial-gradient(circle at 54% 88%, rgba(245, 158, 11, 0.16) 0%, transparent 44%), linear-gradient(155deg, #0D1B24 0%, #091218 55%, #070C11 100%)',
          }}
        />
      </div>

      {/* Main Flexible Floating Glassmorphism Application Frame */}
      <div className="glass-frame relative z-10 mx-auto flex min-h-[calc(100vh-1.25rem)] w-full max-w-[1440px] flex-col overflow-hidden rounded-[26px] sm:min-h-[calc(100vh-2rem)] lg:min-h-[calc(100vh-3rem)]">
        {/* Strict Three-Zone Top Bar Contract: [Brand] — [Nav Links] — [1 Primary CTA] */}
        <header className="flex items-center justify-between gap-8 border-b border-white/12 px-5 py-4 sm:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label="BandLab_X Home"
            onClick={() => setStep('welcome')}
            className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 hover:opacity-90"
          >
            BandLab_X
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm font-medium md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                step === item.id ||
                (item.id === 'instruments' && (step === 'record-prompt' || step === 'guide'));
              return (
                <button
                  key={item.id}
                  type="button"
                  data-hand-interactive="true"
                  data-hand-label={`Go to ${item.label}`}
                  onClick={() => setStep(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-slate-300/80 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute right-0 -bottom-0.5 left-0 h-0.5 rounded-full bg-white" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single High-Contrast Primary Action Button (Reference White Button) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              data-hand-interactive="true"
              data-hand-label={isCamActive ? 'Stop Hand Camera' : 'Enable Hand Control'}
              onClick={() => {
                void audioEngine.unlock();
                if (isCamActive) stopCamera();
                else void startCamera();
              }}
              disabled={isCamLoading}
              className={`flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                isCamActive
                  ? 'border border-emerald-300/40 bg-emerald-400/20 text-emerald-100 hover:bg-emerald-400/30'
                  : 'bg-white text-[#0B1217] hover:bg-slate-100'
              }`}
            >
              {isCamActive ? (
                <>
                  <CameraOff className="h-3.5 w-3.5" />
                  <span>Hand Control On</span>
                </>
              ) : (
                <>
                  <Camera className="h-3.5 w-3.5" />
                  <span>{isCamLoading ? 'Starting AI…' : 'Enable Hand Control'}</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Compact Mobile Navigation Strip (visible only below md breakpoint) */}
        <nav
          aria-label="Mobile Navigation"
          className="flex items-center gap-1 overflow-x-auto border-b border-white/10 px-4 py-2 md:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              step === item.id ||
              (item.id === 'instruments' && (step === 'record-prompt' || step === 'guide'));
            return (
              <button
                key={item.id}
                type="button"
                data-hand-interactive="true"
                onClick={() => setStep(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  active ? 'bg-white text-[#0B1217]' : 'text-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Smooth Animated View Container */}
        <main className="relative flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              {step === 'welcome' && (
                <WelcomeView
                  handOS={handOS}
                  masterVolume={masterVolume}
                  trackCount={tracks.length}
                  onVolumeChange={handleVolumeChange}
                  onStartCamera={startCamera}
                  onChooseInstruments={() => setStep('instruments')}
                  onOpenFiles={() => setStep('files')}
                />
              )}

              {step === 'instruments' && (
                <InstrumentPickerView
                  selectedInstrument={selectedInstrument}
                  onSelectInstrument={(id) => {
                    setSelectedInstrument(id);
                    setStep('record-prompt');
                  }}
                  onBack={() => setStep('welcome')}
                />
              )}

              {step === 'record-prompt' && (
                <RecordPromptView
                  instrumentId={selectedInstrument}
                  onChooseRecord={(shouldRec) => {
                    setAutoRecord(shouldRec);
                    setStep('guide');
                  }}
                  onBack={() => setStep('instruments')}
                />
              )}

              {step === 'guide' && (
                <GestureGuideView
                  instrumentId={selectedInstrument}
                  autoRecord={autoRecord}
                  handOS={handOS}
                  onStartCamera={startCamera}
                  onLaunchStage={() => setStep('stage')}
                  onBack={() => setStep('record-prompt')}
                />
              )}

              {step === 'stage' && (
                <LiveStageView
                  instrumentId={selectedInstrument}
                  onChangeInstrument={setSelectedInstrument}
                  autoRecord={autoRecord}
                  isRecording={isRecording}
                  recordingSeconds={recordingSeconds}
                  onStartRecording={handleStartRecording}
                  onStopRecording={() => void handleStopRecording()}
                  masterVolume={masterVolume}
                  onVolumeChange={handleVolumeChange}
                  handOS={handOS}
                  handsRef={handsRef}
                  videoRef={videoRef}
                  onStartCamera={startCamera}
                  onOpenFiles={() => setStep('files')}
                />
              )}

              {step === 'files' && (
                <MusicFilesView
                  tracks={tracks}
                  onRenameTrack={(id, name) => void handleRenameTrack(id, name)}
                  onToggleStar={(id) => void handleToggleStar(id)}
                  onDuplicateTrack={(t) => void handleDuplicateTrack(t)}
                  onDeleteTrack={(t) => void handleDeleteTrack(t)}
                  recentlyDeleted={recentlyDeleted}
                  onUndoDelete={() => void handleUndoDelete()}
                  onGoRecordNew={() => setStep('instruments')}
                />
              )}

              {step === 'python' && <PythonMLView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Non-Blocking Frosted Toast Confirmation */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            className="glass-panel-dark fixed right-6 bottom-6 z-40 flex items-center gap-3 rounded-2xl px-4 py-3 text-xs text-white shadow-2xl"
          >
            {isRecording ? (
              <Disc className="h-4 w-4 text-rose-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            )}
            <span>{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                data-hand-interactive="true"
                onClick={toast.onAction}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#0B1217] hover:bg-slate-100"
              >
                {toast.actionLabel}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Air-Hand Cursor, Air Volume & Stop-Hold Ring Overlay */}
      <HandCursorOverlay handOS={handOS} masterVolume={masterVolume} />
    </div>
  );
}
