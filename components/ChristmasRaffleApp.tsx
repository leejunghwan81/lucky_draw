'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  CheckCircle2,
  Play,
  Settings,
  Square,
} from 'lucide-react';
import SlotMachine, {
  type SlotMachineHandle,
  type SlotPhase,
} from '@/components/SlotMachine';
import WinnerPanel from '@/components/WinnerPanel';
import SettingsModal from '@/components/SettingsModal';
import ResetConfirmModal from '@/components/ResetConfirmModal';
import { RaffleAudioEngine } from '@/lib/audio';
import { FireworksController } from '@/lib/confetti';
import {
  createDefaultState,
  getBackgroundTemplate,
  getRemainingParticipants,
  loadRaffleState,
  saveRaffleState,
  type RaffleSettings,
  type RaffleState,
} from '@/lib/raffle';

export default function ChristmasRaffleApp() {
  const [state, setState] = useState<RaffleState>(() => createDefaultState());
  const [hydrated, setHydrated] = useState(false);
  const [phase, setPhase] = useState<SlotPhase>('idle');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);

  const slotRef = useRef<SlotMachineHandle | null>(null);
  const audioRef = useRef<RaffleAudioEngine | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fireworksRef = useRef<FireworksController | null>(null);
  const actionLockRef = useRef(false);
  const stateRef = useRef<RaffleState>(state);
  const storageFailedRef = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Helper that commits next state and persists immediately to localStorage (pure React updater)
  const commitState = useCallback(
    (updater: (prev: RaffleState) => RaffleState) => {
      const prev = stateRef.current;
      const next = updater(prev);
      if (next === prev) return;
      stateRef.current = next;
      setState(next);
      const ok = saveRaffleState(next);
      storageFailedRef.current = !ok;
      setStorageFailed(!ok);
    },
    []
  );

  // Hydrate persisted state from localStorage asynchronously on client mount
  useEffect(() => {
    let active = true;
    const loaded = loadRaffleState();
    queueMicrotask(() => {
      if (!active) return;
      setState(loaded.state);
      storageFailedRef.current = loaded.storageFailed;
      setStorageFailed(loaded.storageFailed);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Initialize audio & fireworks controllers once
  useEffect(() => {
    const audio = new RaffleAudioEngine();
    audioRef.current = audio;

    let fw: FireworksController | null = null;
    if (canvasRef.current) {
      try {
        fw = new FireworksController(canvasRef.current);
        fireworksRef.current = fw;
      } catch {
        fireworksRef.current = null;
      }
    }

    const handleResize = () => {
      fireworksRef.current?.resize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      audio.dispose();
      audioRef.current = null;
      fw?.dispose();
      fireworksRef.current = null;
    };
  }, []);

  // Sync audio enabled setting
  useEffect(() => {
    audioRef.current?.setEnabled(state.soundEnabled);
  }, [state.soundEnabled]);

  // Keep browser tab title synced with user custom raffle title
  useEffect(() => {
    if (!hydrated) return;
    document.title = state.title;
  }, [state.title, hydrated]);

  // beforeunload warning for active draw, existing winners, unsaved settings, or storage failure
  const isDrawing = phase !== 'idle';
  useEffect(() => {
    const shouldWarn =
      isDrawing || state.winners.length > 0 || settingsDirty || storageFailed;
    if (!shouldWarn) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDrawing, state.winners.length, settingsDirty, storageFailed]);

  const remaining = useMemo(
    () => getRemainingParticipants(state.participants, state.winners),
    [state.participants, state.winners]
  );

  const isCompleted = state.participants.length > 0 && remaining.length === 0;

  const finalizeWinner = useCallback(
    (winnerName: string) => {
      commitState((prev) => {
        // Final duplicate safety check
        if (prev.winners.some((w) => w.name === winnerName)) {
          return prev;
        }
        const nextWinners = [
          ...prev.winners,
          {
            order: prev.winners.length + 1,
            name: winnerName,
            drawnAt: new Date().toISOString(),
          },
        ];
        return {
          ...prev,
          winners: nextWinners,
          lastWinner: winnerName,
        };
      });

      setPhase('idle');
      actionLockRef.current = false;

      if (stateRef.current.soundEnabled) {
        audioRef.current?.playFanfare();
      } else {
        audioRef.current?.stopDrumRoll();
      }

      if (stateRef.current.confettiEnabled) {
        fireworksRef.current?.launch();
      }
    },
    [commitState]
  );

  const handleSlotTick = useCallback(() => {
    if (stateRef.current.soundEnabled) {
      audioRef.current?.playSlotTick(0.45);
    }
  }, []);

  const handlePrimaryAction = useCallback(() => {
    if (actionLockRef.current) return;

    const current = stateRef.current;
    const currentRemaining = getRemainingParticipants(
      current.participants,
      current.winners
    );

    // Manual Mode: user clicks '추첨' while wheel is spinning infinitely
    if (phase === 'manual_spinning') {
      if (currentRemaining.length === 0) return;
      actionLockRef.current = true;
      setPhase('manual_decelerating');

      if (current.soundEnabled) {
        audioRef.current?.switchDrumToCrescendo(3000);
      }

      slotRef.current?.stopManualDraw(
        currentRemaining,
        current.participants,
        finalizeWinner
      );
      return;
    }

    // Ignore clicks while busy or when all participants have already won
    if (phase !== 'idle' || currentRemaining.length === 0) return;

    // Unlock Web Audio cleanly on user interaction
    audioRef.current?.unlock();

    if (current.manualStop) {
      // Manual Mode: start unlimited spinning with sustained drumroll
      setPhase('manual_spinning');
      if (current.soundEnabled) {
        audioRef.current?.startDrumRoll({ mode: 'sustain' });
      }
      slotRef.current?.startManualSpin(currentRemaining, current.participants);
    } else {
      // Auto Mode: 5.2s spin with building drumroll crescendo
      actionLockRef.current = true;
      setPhase('auto_spinning');
      if (current.soundEnabled) {
        audioRef.current?.startDrumRoll({
          mode: 'crescendo',
          durationMs: 5200,
        });
      }
      slotRef.current?.startAutoDraw(
        currentRemaining,
        current.participants,
        finalizeWinner
      );
    }
  }, [phase, finalizeWinner]);

  const handleSaveSettings = useCallback(
    (nextSettings: RaffleSettings, listChanged: boolean) => {
      audioRef.current?.setEnabled(nextSettings.soundEnabled);
      commitState((prev) => {
        if (listChanged) {
          return {
            ...nextSettings,
            winners: [],
            lastWinner: null,
          };
        }
        return {
          ...prev,
          ...nextSettings,
        };
      });

      if (listChanged) {
        slotRef.current?.resetDisplay();
      }

      setSettingsDirty(false);
      setSettingsOpen(false);
    },
    [commitState]
  );

  const handleCloseSettings = useCallback(() => {
    setSettingsDirty(false);
    setSettingsOpen(false);
  }, []);

  const handleConfirmReset = useCallback(() => {
    audioRef.current?.stopAll();
    slotRef.current?.resetDisplay();
    setPhase('idle');
    actionLockRef.current = false;
    commitState((prev) => ({
      ...prev,
      winners: [],
      lastWinner: null,
    }));
    setResetOpen(false);
  }, [commitState]);

  // Determine exact Korean CTA button label based on mode, phase, and completion state
  let buttonLabel = '추첨 시작';
  let buttonDisabled = false;
  let isStopButton = false;

  if (isCompleted) {
    buttonLabel = '추첨 완료';
    buttonDisabled = true;
  } else if (phase === 'auto_spinning' || phase === 'manual_decelerating') {
    buttonLabel = '추첨 중...';
    buttonDisabled = true;
  } else if (phase === 'manual_spinning') {
    buttonLabel = '추첨';
    buttonDisabled = false;
    isStopButton = true;
  } else if (state.manualStop) {
    buttonLabel = state.winners.length === 0 ? '회전 시작' : '다음 회전 시작';
  } else {
    buttonLabel = state.winners.length === 0 ? '추첨 시작' : '다음 추첨';
  }

  const activeTemplate = useMemo(
    () => getBackgroundTemplate(state.backgroundTemplate),
    [state.backgroundTemplate]
  );

  const isClassicGreen =
    activeTemplate.id === 'christmas-vintage' ||
    activeTemplate.id === 'simple-forest';

  return (
    <div
      className="relative min-h-dvh lg:h-dvh w-full overflow-x-hidden lg:overflow-hidden text-[#FAF3E3] transition-colors duration-300"
      style={{ backgroundColor: activeTemplate.baseColor }}
    >
      {/* Fixed Stage Background (Template Illustration or Clean Gradient) */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-300"
        style={{ background: activeTemplate.previewGradient }}
      >
        {activeTemplate.imageSrc && !bgFailed && (
          <Image
            key={activeTemplate.imageSrc}
            src={activeTemplate.imageSrc}
            alt=""
            aria-hidden="true"
            fill
            priority
            sizes="100vw"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="object-cover object-center opacity-100"
          />
        )}
        {/* Measured center vignette so slot machine & text remain ultra-legible */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: activeTemplate.vignette }}
        />
      </div>

      {/* Fullscreen Fireworks & Confetti Canvas Overlay (non-blocking) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50"
      />

      {/* Main Layout Container (fits single viewport on desktop) */}
      <div className="relative z-10 mx-auto flex min-h-dvh lg:h-dvh w-full max-w-[1440px] flex-col px-4 pb-6 pt-5 sm:px-8 sm:pt-7 lg:px-12 lg:pb-8 lg:pt-6">
        {/* Top Header */}
        <header className="relative flex flex-col items-center justify-center shrink-0 mb-5 sm:mb-6 lg:mb-5">
          {/* Top-Right Settings Button */}
          <div className="absolute right-0 top-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              disabled={isDrawing}
              aria-label="설정 열기"
              className="flex min-h-[42px] items-center gap-1.5 sm:gap-2 rounded-xl border border-[#E6B856]/50 bg-[#0A2F1E]/85 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-[#FFF3CF] shadow-[0_6px_16px_rgba(0,0,0,0.35)] backdrop-blur-[2px] transition-colors hover:bg-[#134730] hover:border-[#F4C95D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Settings className="h-4 w-4 sm:h-[18px] sm:w-[18px] text-[#F4C95D]" aria-hidden="true" />
              <span>설정</span>
            </button>
          </div>

          {/* Optional Golden Italic Subtitle */}
          {state.subtitle && (
            <p className="merry-christmas-text text-xl sm:text-2xl lg:text-[2rem] font-bold italic tracking-wide leading-tight select-none pr-12 pl-12 sm:px-20 text-center">
              {state.subtitle}
            </p>
          )}

          {/* Large Custom Raffle Title */}
          <h1
            className="mt-1 sm:mt-1.5 text-center font-extrabold tracking-tight text-[#FFF8E8] drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)] px-10 sm:px-24"
            style={{
              fontSize: 'clamp(1.75rem, 3.6vw, 3.25rem)',
              lineHeight: 1.18,
              textWrap: 'balance',
            }}
          >
            {state.title}
          </h1>
        </header>

        {/* Main Content: Desktop 65% Slot / 35% Winners, Mobile Stacked */}
        <main className="flex flex-1 flex-col gap-6 lg:flex-row lg:items-stretch lg:gap-8 min-h-0">
          {/* Left Stage: Slot Machine + Counts + Prominent Golden CTA (~65%) */}
          <section className="flex flex-col items-center justify-center lg:w-[65%] lg:pr-1 min-w-0">
            {/* Slot Machine Frame */}
            <div className="w-full max-w-[780px]">
              <SlotMachine
                ref={slotRef}
                phase={phase}
                displayWinner={state.lastWinner}
                allParticipants={state.participants}
                onTick={handleSlotTick}
              />
            </div>

            {/* Clean Unboxed Participant Counts */}
            <div className="mt-5 sm:mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-base sm:text-lg lg:text-[1.2rem] font-bold text-[#F6ECD6] drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)] tabular-nums">
              <span>
                추첨 대상{' '}
                <strong className="font-extrabold text-[#FFE69A]">
                  {state.participants.length}명
                </strong>
              </span>
              <span aria-hidden="true" className="text-[#E6B856]/70">
                ·
              </span>
              <span>
                남은 인원{' '}
                <strong
                  className={`font-extrabold ${
                    isCompleted ? 'text-[#8EE3AE]' : 'text-[#FFE69A]'
                  }`}
                >
                  {remaining.length}명
                </strong>
              </span>
            </div>

            {/* Prominent Golden Draw Button */}
            <div className="mt-5 sm:mt-6 w-full max-w-[380px]">
              <button
                type="button"
                onClick={handlePrimaryAction}
                disabled={buttonDisabled}
                className={`${
                  isStopButton ? 'btn-crimson' : 'btn-gold'
                } flex w-full min-h-[64px] sm:min-h-[72px] items-center justify-center gap-3 rounded-2xl px-8 py-4 text-2xl sm:text-[1.75rem] font-extrabold tracking-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFF0B3]/70 whitespace-nowrap`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-7 w-7 shrink-0" aria-hidden="true" />
                ) : isStopButton ? (
                  <Square className="h-6 w-6 fill-current shrink-0" aria-hidden="true" />
                ) : phase === 'idle' ? (
                  <Play className="h-6 w-6 fill-current shrink-0" aria-hidden="true" />
                ) : null}
                <span>{buttonLabel}</span>
              </button>
            </div>
          </section>

          {/* Right Panel: Winner List (~35%) */}
          <div className="w-full lg:w-[35%] flex flex-col min-h-0">
            <WinnerPanel
              winners={state.winners}
              isBusy={isDrawing}
              onRequestReset={() => setResetOpen(true)}
              panelBg={activeTemplate.panelBg}
              panelRowBg={activeTemplate.panelRowBg}
              isClassicGreen={isClassicGreen}
            />
          </div>
        </main>
      </div>

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        currentSettings={{
          title: state.title,
          subtitle: state.subtitle,
          participants: state.participants,
          backgroundTemplate: state.backgroundTemplate,
          manualStop: state.manualStop,
          confettiEnabled: state.confettiEnabled,
          soundEnabled: state.soundEnabled,
        }}
        hasWinners={state.winners.length > 0}
        onSave={(nextSettings, listChanged) => {
          setBgFailed(false);
          handleSaveSettings(nextSettings, listChanged);
        }}
        onClose={handleCloseSettings}
        onDirtyChange={setSettingsDirty}
      />

      {/* Reset Confirmation Modal */}
      <ResetConfirmModal
        open={resetOpen}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
