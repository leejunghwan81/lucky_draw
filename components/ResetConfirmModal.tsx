'use client';

import React, { useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';

interface ResetConfirmModalProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ResetConfirmModal({
  open,
  onConfirm,
  onCancel,
}: ResetConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCancel();
        }
      }}
    >
      <div className="relative w-full max-w-md rounded-[24px] border border-[#E6B856]/55 bg-[#0C3120] p-6 text-[#FAF3E3] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={onCancel}
          aria-label="닫기"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl text-[#E9DEC7] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C81F2B]/35 border border-[#F4C95D]/40">
            <RotateCcw className="h-5 w-5 text-[#F4C95D]" aria-hidden="true" />
          </div>
          <h2
            id="reset-modal-title"
            className="text-xl font-extrabold text-[#FFF6DE]"
          >
            추첨 초기화
          </h2>
        </div>

        <p className="mt-4 text-[0.98rem] leading-relaxed text-[#E7EFE9]">
          당첨 기록을 지우고 전체 명단으로 다시 시작합니다.
        </p>
        <p className="mt-1.5 text-sm text-[#BDD3C5]/85">
          추첨 타이틀과 대상 명단, 효과 설정은 그대로 유지됩니다.
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-xl border border-[#E6B856]/35 bg-transparent px-5 py-2 text-sm sm:text-base font-bold text-[#EADFC6] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D] whitespace-nowrap"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="btn-crimson min-h-[44px] rounded-xl px-6 py-2 text-sm sm:text-base font-extrabold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB3A8]"
          >
            초기화
          </button>
        </div>
      </div>
    </div>
  );
}
