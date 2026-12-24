'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import {
  areParticipantListsEqual,
  BACKGROUND_TEMPLATES,
  DEFAULT_TITLE,
  parseParticipants,
  type BackgroundTemplateId,
  type RaffleSettings,
} from '@/lib/raffle';

interface SettingsModalProps {
  open: boolean;
  currentSettings: RaffleSettings;
  hasWinners: boolean;
  onSave: (nextSettings: RaffleSettings, listChanged: boolean) => void;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

function ToggleSwitch({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-[#E6B856]/16 last:border-b-0">
      <label htmlFor={id} className="cursor-pointer flex-1 min-w-0">
        <span className="block text-sm font-bold text-[#FFF6DE] leading-snug">
          {label}
        </span>
        <span className="block text-[11px] sm:text-xs text-[#C9DDD0]/82 leading-snug truncate">
          {description}
        </span>
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D] ${
          checked
            ? 'bg-[#C81F2B] border-[#F4C95D]/70'
            : 'bg-[#072115] border-[#6F8E7B]/55'
        }`}
      >
        <span className="sr-only">
          {label} {checked ? '켜짐' : '꺼짐'}
        </span>
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-[#FFF7E2] shadow-md transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

function SettingsModalContent({
  currentSettings,
  hasWinners,
  onSave,
  onClose,
  onDirtyChange,
}: Omit<SettingsModalProps, 'open'>) {
  const [title, setTitle] = useState(currentSettings.title);
  const [subtitle, setSubtitle] = useState(currentSettings.subtitle);
  const [rawNames, setRawNames] = useState(() =>
    currentSettings.participants.join('\n')
  );
  const [backgroundTemplate, setBackgroundTemplate] =
    useState<BackgroundTemplateId>(currentSettings.backgroundTemplate);
  const [manualStop, setManualStop] = useState(currentSettings.manualStop);
  const [confettiEnabled, setConfettiEnabled] = useState(
    currentSettings.confettiEnabled
  );
  const [soundEnabled, setSoundEnabled] = useState(
    currentSettings.soundEnabled
  );

  const parsed = useMemo(() => parseParticipants(rawNames), [rawNames]);
  const normalizedTitle = title.trim() || DEFAULT_TITLE;
  const normalizedSubtitle = subtitle.trim();

  const listChanged = useMemo(
    () => !areParticipantListsEqual(parsed.names, currentSettings.participants),
    [parsed.names, currentSettings.participants]
  );

  const hasUnsavedChanges = useMemo(() => {
    const titleDirty = title.trim() !== currentSettings.title;
    const subtitleDirty = subtitle.trim() !== currentSettings.subtitle;
    const listDirty =
      listChanged || rawNames !== currentSettings.participants.join('\n');
    const bgDirty = backgroundTemplate !== currentSettings.backgroundTemplate;
    const toggleDirty =
      manualStop !== currentSettings.manualStop ||
      confettiEnabled !== currentSettings.confettiEnabled ||
      soundEnabled !== currentSettings.soundEnabled;
    return titleDirty || subtitleDirty || listDirty || bgDirty || toggleDirty;
  }, [
    title,
    subtitle,
    rawNames,
    backgroundTemplate,
    manualStop,
    confettiEnabled,
    soundEnabled,
    currentSettings,
    listChanged,
  ]);

  useEffect(() => {
    onDirtyChange(hasUnsavedChanges);
  }, [hasUnsavedChanges, onDirtyChange]);

  useEffect(() => {
    return () => onDirtyChange(false);
  }, [onDirtyChange]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const hasDuplicates = parsed.duplicates.length > 0;
  const isEmptyList = parsed.names.length === 0;
  const canSave = !hasDuplicates && !isEmptyList;
  const willResetWinners = hasWinners && listChanged && canSave;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;

    onSave(
      {
        title: normalizedTitle,
        subtitle: normalizedSubtitle,
        participants: parsed.names,
        backgroundTemplate,
        manualStop,
        confettiEnabled,
        soundEnabled,
      },
      listChanged
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-3 sm:p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <form
        onSubmit={handleSave}
        className="relative flex w-full max-w-5xl max-h-[92dvh] flex-col rounded-[22px] border border-[#E6B856]/55 bg-[#0C3120] text-[#FAF3E3] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
      >
        {/* Header (pinned) */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E6B856]/25 px-5 sm:px-6 py-3 shrink-0">
          <h2
            id="settings-modal-title"
            className="text-lg sm:text-xl font-extrabold text-[#FFF6DE]"
          >
            설정
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="설정 닫기"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#E9DEC7] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 2-Column Body: Left = Title, Templates, Toggles / Right = Participants List */}
        <div className="holiday-scroll flex-1 overflow-y-auto px-5 sm:px-6 py-4 min-h-0">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6 lg:h-full min-h-0">
            {/* Left Column */}
            <div className="flex flex-col gap-3 min-h-0">
              {/* 상단 보조 문구 (선택) */}
              <div>
                <label
                  htmlFor="raffle-subtitle-input"
                  className="mb-1 block text-sm font-bold text-[#FFF6DE]"
                >
                  상단 보조 문구{' '}
                  <span className="font-normal text-xs text-[#B9CEC1]">
                    (선택)
                  </span>
                </label>
                <input
                  id="raffle-subtitle-input"
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="비워두면 표시되지 않습니다 (예: 2026 연말 행사)"
                  maxLength={40}
                  className="w-full rounded-xl border border-[#E6B856]/35 bg-[#072115] px-3.5 py-2 text-sm sm:text-[0.95rem] text-[#FFF7E2] placeholder:text-[#8FB09C]/60 focus:border-[#F4C95D] focus:outline-none focus:ring-2 focus:ring-[#F4C95D]/40"
                />
              </div>

              {/* 6-1. 추첨 타이틀 */}
              <div>
                <label
                  htmlFor="raffle-title-input"
                  className="mb-1 block text-sm font-bold text-[#FFF6DE]"
                >
                  추첨 타이틀
                </label>
                <input
                  id="raffle-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={DEFAULT_TITLE}
                  maxLength={40}
                  className="w-full rounded-xl border border-[#E6B856]/35 bg-[#072115] px-3.5 py-2 text-sm sm:text-[0.95rem] text-[#FFF7E2] placeholder:text-[#8FB09C]/60 focus:border-[#F4C95D] focus:outline-none focus:ring-2 focus:ring-[#F4C95D]/40"
                />
              </div>

              {/* 배경 스타일 템플릿 */}
              <div>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-[#FFF6DE]">
                    배경 스타일
                  </span>
                  <span className="text-[11px] text-[#B9CEC1]/85">
                    변경해도 당첨 기록 유지
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BACKGROUND_TEMPLATES.map((tpl) => {
                    const isSelected = backgroundTemplate === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setBackgroundTemplate(tpl.id)}
                        aria-pressed={isSelected}
                        className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D] ${
                          isSelected
                            ? 'border-[#F4C95D] ring-1 ring-[#F4C95D]/70 shadow-[0_4px_12px_rgba(0,0,0,0.45)]'
                            : 'border-[#E6B856]/25 hover:border-[#E6B856]/60'
                        }`}
                      >
                        <div
                          className="relative h-10 w-full overflow-hidden"
                          style={{ background: tpl.previewGradient }}
                        >
                          {tpl.imageSrc && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={tpl.imageSrc}
                              alt=""
                              aria-hidden="true"
                              className="h-full w-full object-cover object-center transition-transform duration-200 group-hover:scale-105"
                            />
                          )}
                          {isSelected && (
                            <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#F4C95D] text-[#2F1800] shadow-sm">
                              <Check
                                className="h-3 w-3 stroke-[3]"
                                aria-hidden="true"
                              />
                            </span>
                          )}
                        </div>
                        <div className="bg-[#072115]/95 px-2 py-1.5">
                          <p className="text-[11px] font-extrabold text-[#FFF6DE] truncate">
                            {tpl.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Toggles */}
              <div className="rounded-xl border border-[#E6B856]/25 bg-[#082517]/75 px-3.5 py-0.5 mt-auto">
                <ToggleSwitch
                  id="toggle-manual-stop"
                  label="버튼으로 당첨 확정"
                  description={
                    manualStop
                      ? '수동: 버튼을 누를 때까지 무제한 회전'
                      : '자동: 약 5.2초 후 자동으로 확정'
                  }
                  checked={manualStop}
                  onChange={setManualStop}
                />
                <ToggleSwitch
                  id="toggle-confetti"
                  label="당첨 시 폭죽 효과"
                  description="당첨 순간 화면 전체에 폭죽과 색종이 표시"
                  checked={confettiEnabled}
                  onChange={setConfettiEnabled}
                />
                <ToggleSwitch
                  id="toggle-sound"
                  label="소리 효과"
                  description="드럼 소리와 당첨 팡파레 통합 제어"
                  checked={soundEnabled}
                  onChange={setSoundEnabled}
                />
              </div>
            </div>

            {/* Right Column: Full-height Participant List */}
            <div className="flex flex-col min-h-0">
              <div className="mb-1 flex items-baseline justify-between gap-2 shrink-0">
                <label
                  htmlFor="raffle-participants-input"
                  className="text-sm font-bold text-[#FFF6DE]"
                >
                  추첨 대상 명단
                </label>
                <span className="text-xs sm:text-sm font-bold text-[#F4C95D] tabular-nums whitespace-nowrap">
                  유효 인원 {parsed.names.length}명
                </span>
              </div>
              <p className="mb-2 text-xs text-[#C9DDD0]/85 leading-snug shrink-0">
                한 줄에 한 명씩 입력하세요. 엑셀 붙여넣기 가능 (줄바꿈·쉼표·탭 구분).
              </p>

              <textarea
                id="raffle-participants-input"
                value={rawNames}
                onChange={(e) => setRawNames(e.target.value)}
                rows={10}
                placeholder="김민준&#10;이서연&#10;박도윤"
                className={`holiday-scroll w-full flex-1 min-h-[210px] lg:min-h-[280px] rounded-xl border bg-[#072115] px-4 py-3 text-sm sm:text-[0.95rem] leading-relaxed text-[#FFF7E2] placeholder:text-[#8FB09C]/60 focus:outline-none focus:ring-2 resize-none ${
                  hasDuplicates || isEmptyList
                    ? 'border-[#FF6B6B]/80 focus:border-[#FF6B6B] focus:ring-[#FF6B6B]/30'
                    : 'border-[#E6B856]/35 focus:border-[#F4C95D] focus:ring-[#F4C95D]/40'
                }`}
              />

              {/* Validation Errors / Reset Warning */}
              {isEmptyList && (
                <div className="mt-2 flex items-start gap-2 rounded-xl border border-[#FF6B6B]/55 bg-[#7C141D]/45 px-3 py-2 text-xs sm:text-sm text-[#FFE4E4] shrink-0">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A8A]"
                    aria-hidden="true"
                  />
                  <span>유효한 추첨 대상이 없습니다. 최소 1명 이상 입력해 주세요.</span>
                </div>
              )}

              {hasDuplicates && (
                <div className="mt-2 flex items-start gap-2 rounded-xl border border-[#FF6B6B]/55 bg-[#7C141D]/45 px-3 py-2 text-xs sm:text-sm text-[#FFE4E4] shrink-0">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A8A]"
                    aria-hidden="true"
                  />
                  <div className="leading-snug">
                    <p className="font-bold">
                      중복 이름: {parsed.duplicates.slice(0, 6).join(', ')}
                      {parsed.duplicates.length > 6
                        ? ` 외 ${parsed.duplicates.length - 6}명`
                        : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-[#FFD2D2]">
                      동명이인은 번호로 구분해 주세요. (예: 김민수1, 김민수2)
                    </p>
                  </div>
                </div>
              )}

              {willResetWinners && (
                <div className="mt-2 flex items-start gap-2 rounded-xl border border-[#F4C95D]/55 bg-[#6E4D08]/35 px-3 py-2 text-xs sm:text-sm text-[#FFF0C2] shrink-0">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#F4C95D]"
                    aria-hidden="true"
                  />
                  <span>
                    명단 변경 시 기존 당첨 기록이 초기화되고 &lsquo;???&rsquo;가 표시됩니다.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pinned Save Footer (always visible without scrolling) */}
        <div className="flex items-center justify-end gap-3 border-t border-[#E6B856]/22 bg-[#0A291B] px-5 sm:px-6 py-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-[#E6B856]/35 bg-transparent px-5 py-2 text-sm sm:text-base font-bold text-[#EADFC6] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D] whitespace-nowrap"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!canSave}
            className="btn-gold flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-6 py-2 text-sm sm:text-base font-extrabold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF0B3]"
          >
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>설정 저장</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SettingsModal({
  open,
  currentSettings,
  hasWinners,
  onSave,
  onClose,
  onDirtyChange,
}: SettingsModalProps) {
  if (!open) return null;
  return (
    <SettingsModalContent
      currentSettings={currentSettings}
      hasWinners={hasWinners}
      onSave={onSave}
      onClose={onClose}
      onDirtyChange={onDirtyChange}
    />
  );
}
