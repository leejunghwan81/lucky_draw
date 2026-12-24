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
    <div className="flex items-center justify-between gap-4 py-3 border-b border-[#E6B856]/16 last:border-b-0">
      <label htmlFor={id} className="cursor-pointer flex-1 min-w-0">
        <span className="block text-[0.95rem] sm:text-base font-bold text-[#FFF6DE]">
          {label}
        </span>
        <span className="mt-0.5 block text-xs sm:text-sm text-[#C9DDD0]/85 leading-snug">
          {description}
        </span>
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D] ${
          checked
            ? 'bg-[#C81F2B] border-[#F4C95D]/70'
            : 'bg-[#072115] border-[#6F8E7B]/55'
        }`}
      >
        <span className="sr-only">
          {label} {checked ? '켜짐' : '꺼짐'}
        </span>
        <span
          className={`inline-block h-6 w-6 transform rounded-full bg-[#FFF7E2] shadow-md transition-transform ${
            checked ? 'translate-x-7' : 'translate-x-1'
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

  const listChanged = useMemo(
    () => !areParticipantListsEqual(parsed.names, currentSettings.participants),
    [parsed.names, currentSettings.participants]
  );

  const hasUnsavedChanges = useMemo(() => {
    const titleDirty = title.trim() !== currentSettings.title;
    const listDirty =
      listChanged || rawNames !== currentSettings.participants.join('\n');
    const bgDirty = backgroundTemplate !== currentSettings.backgroundTemplate;
    const toggleDirty =
      manualStop !== currentSettings.manualStop ||
      confettiEnabled !== currentSettings.confettiEnabled ||
      soundEnabled !== currentSettings.soundEnabled;
    return titleDirty || listDirty || bgDirty || toggleDirty;
  }, [
    title,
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
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative flex w-full max-w-xl max-h-[90dvh] flex-col rounded-[24px] border border-[#E6B856]/55 bg-[#0C3120] text-[#FAF3E3] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E6B856]/25 px-6 py-4 shrink-0">
          <h2
            id="settings-modal-title"
            className="text-xl sm:text-2xl font-extrabold text-[#FFF6DE]"
          >
            설정
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="설정 닫기"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#E9DEC7] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSave}
          className="holiday-scroll flex flex-1 flex-col overflow-y-auto px-6 py-5 gap-5 min-h-0"
        >
          {/* 6-1. 추첨 타이틀 */}
          <div>
            <label
              htmlFor="raffle-title-input"
              className="mb-2 block text-sm sm:text-base font-bold text-[#FFF6DE]"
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
              className="w-full rounded-xl border border-[#E6B856]/35 bg-[#072115] px-4 py-3 text-base text-[#FFF7E2] placeholder:text-[#8FB09C]/60 focus:border-[#F4C95D] focus:outline-none focus:ring-2 focus:ring-[#F4C95D]/40"
            />
          </div>

          {/* 배경 스타일 템플릿 */}
          <div>
            <span className="mb-2 block text-sm sm:text-base font-bold text-[#FFF6DE]">
              배경 스타일
            </span>
            <p className="mb-2.5 text-xs sm:text-sm text-[#C9DDD0]/85 leading-relaxed">
              행사 분위기에 맞는 배경 템플릿을 선택하세요. 배경만 변경하면 기존
              당첨 기록은 그대로 유지됩니다.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                        ? 'border-[#F4C95D] ring-1 ring-[#F4C95D]/70 shadow-[0_6px_16px_rgba(0,0,0,0.45)]'
                        : 'border-[#E6B856]/25 hover:border-[#E6B856]/60'
                    }`}
                  >
                    <div
                      className="relative h-14 w-full overflow-hidden"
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
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#F4C95D] text-[#2F1800] shadow-sm">
                          <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="bg-[#072115]/95 px-2.5 py-2">
                      <p className="text-xs font-extrabold text-[#FFF6DE] truncate">
                        {tpl.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#B9CEC1]/80 truncate">
                        {tpl.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6-2. 추첨 대상 명단 */}
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <label
                htmlFor="raffle-participants-input"
                className="text-sm sm:text-base font-bold text-[#FFF6DE]"
              >
                추첨 대상 명단
              </label>
              <span className="text-xs sm:text-sm font-bold text-[#F4C95D] tabular-nums whitespace-nowrap">
                유효 인원 {parsed.names.length}명
              </span>
            </div>
            <p className="mb-2 text-xs sm:text-sm text-[#C9DDD0]/85 leading-relaxed">
              한 줄에 한 명씩 입력하세요. 엑셀이나 구글 스프레드시트에서 복사해
              붙여넣을 수 있으며, 줄바꿈·쉼표·탭으로 자동 구분됩니다.
            </p>
            <textarea
              id="raffle-participants-input"
              value={rawNames}
              onChange={(e) => setRawNames(e.target.value)}
              rows={7}
              placeholder="김민준&#10;이서연&#10;박도윤"
              className={`holiday-scroll w-full rounded-xl border bg-[#072115] px-4 py-3 text-sm sm:text-base leading-relaxed text-[#FFF7E2] placeholder:text-[#8FB09C]/60 focus:outline-none focus:ring-2 resize-y ${
                hasDuplicates || isEmptyList
                  ? 'border-[#FF6B6B]/80 focus:border-[#FF6B6B] focus:ring-[#FF6B6B]/30'
                  : 'border-[#E6B856]/35 focus:border-[#F4C95D] focus:ring-[#F4C95D]/40'
              }`}
            />

            {/* Validation Errors */}
            {isEmptyList && (
              <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-[#FF6B6B]/55 bg-[#7C141D]/45 px-3.5 py-2.5 text-sm text-[#FFE4E4]">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A8A]"
                  aria-hidden="true"
                />
                <span>유효한 추첨 대상이 없습니다. 최소 1명 이상 입력해 주세요.</span>
              </div>
            )}

            {hasDuplicates && (
              <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-[#FF6B6B]/55 bg-[#7C141D]/45 px-3.5 py-2.5 text-sm text-[#FFE4E4]">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A8A]"
                  aria-hidden="true"
                />
                <div className="leading-relaxed">
                  <p className="font-bold">
                    중복된 이름이 있습니다:{' '}
                    {parsed.duplicates.slice(0, 6).join(', ')}
                    {parsed.duplicates.length > 6
                      ? ` 외 ${parsed.duplicates.length - 6}명`
                      : ''}
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm text-[#FFD2D2]">
                    동명이인은 번호를 붙여 구분한 뒤 저장해 주세요. (예: 김민수1, 김민수2)
                  </p>
                </div>
              </div>
            )}

            {/* Notice when list change will reset existing winner history */}
            {willResetWinners && (
              <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-[#F4C95D]/55 bg-[#6E4D08]/35 px-3.5 py-2.5 text-sm text-[#FFF0C2]">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#F4C95D]"
                  aria-hidden="true"
                />
                <span>
                  명단이 변경되어 저장 시 기존 당첨 기록이 초기화되고 슬롯 중앙에
                  &lsquo;???&rsquo;가 표시됩니다.
                </span>
              </div>
            )}
          </div>

          {/* Toggles */}
          <div className="rounded-2xl border border-[#E6B856]/25 bg-[#082517]/75 px-4 py-1">
            <ToggleSwitch
              id="toggle-manual-stop"
              label="버튼으로 당첨 확정"
              description={
                manualStop
                  ? '수동 추첨: 직접 추첨 버튼을 누를 때까지 무제한 회전합니다.'
                  : '자동 추첨: 시작 버튼을 누르면 약 5.2초 후 자동으로 확정됩니다.'
              }
              checked={manualStop}
              onChange={setManualStop}
            />
            <ToggleSwitch
              id="toggle-confetti"
              label="당첨 시 폭죽 효과"
              description="당첨 확정 순간 화면 전체에 화려한 폭죽과 색종이를 표시합니다."
              checked={confettiEnabled}
              onChange={setConfettiEnabled}
            />
            <ToggleSwitch
              id="toggle-sound"
              label="소리 효과"
              description="추첨 중 드럼 소리와 당첨 순간 팡파레 효과음을 함께 재생합니다."
              checked={soundEnabled}
              onChange={setSoundEnabled}
            />
          </div>

          {/* Save Button Footer */}
          <div className="flex items-center justify-end gap-3 pt-1 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] rounded-xl border border-[#E6B856]/35 bg-transparent px-5 py-2.5 text-sm sm:text-base font-bold text-[#EADFC6] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D] whitespace-nowrap"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className="btn-gold flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm sm:text-base font-extrabold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF0B3]"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>설정 저장</span>
            </button>
          </div>
        </form>
      </div>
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
