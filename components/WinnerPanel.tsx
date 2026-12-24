'use client';

import Image from 'next/image';
import React, { useEffect, useRef, useState } from 'react';
import { Gift, RotateCcw, Trophy } from 'lucide-react';
import type { WinnerRecord } from '@/lib/raffle';

interface WinnerPanelProps {
  winners: WinnerRecord[];
  isBusy: boolean;
  onRequestReset: () => void;
  panelBg?: string;
  panelRowBg?: string;
  isClassicGreen?: boolean;
}

export default function WinnerPanel({
  winners,
  isBusy,
  onRequestReset,
  panelBg,
  panelRowBg,
  isClassicGreen = true,
}: WinnerPanelProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const prevCountRef = useRef(winners.length);

  // Auto-scroll to the newest winner whenever a new winner is added
  useEffect(() => {
    if (winners.length > prevCountRef.current && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      });
    }
    prevCountRef.current = winners.length;
  }, [winners.length]);

  return (
    <aside
      className="winner-panel flex flex-col rounded-[24px] p-5 sm:p-6 h-full min-h-[340px] lg:min-h-0"
      style={panelBg ? { background: panelBg } : undefined}
    >
      {/* Header: Trophy + Title + Winner count */}
      <div className="flex items-center justify-between gap-3 border-b border-[#E6B856]/25 pb-3.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Trophy
            className="h-6 w-6 shrink-0 text-[#F4C95D]"
            aria-hidden="true"
          />
          <h2 className="text-xl sm:text-[1.35rem] font-extrabold tracking-tight text-[#FFF6DE] truncate">
            당첨자 목록
          </h2>
        </div>
        <span className="text-sm sm:text-base font-bold text-[#F4C95D] tabular-nums whitespace-nowrap shrink-0">
          {winners.length}명
        </span>
      </div>

      {/* Content Area: Empty gift illustration OR scrollable winner list */}
      <div
        ref={scrollContainerRef}
        className="holiday-scroll relative mt-4 flex-1 overflow-y-auto pr-1 min-h-0"
      >
        {winners.length === 0 ? (
          <div className="flex h-full min-h-[210px] flex-col items-center justify-center text-center px-3 py-4">
            {!imgFailed ? (
              <div
                className={`relative mb-3 w-36 h-36 sm:w-40 sm:h-40 overflow-hidden rounded-2xl ${
                  isClassicGreen ? '' : 'border border-[#E6B856]/30 shadow-lg'
                }`}
              >
                <Image
                  src="/images/christmas-gift.jpg"
                  alt="크리스마스 선물상자 일러스트"
                  fill
                  sizes="160px"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="object-cover"
                  style={
                    isClassicGreen
                      ? {
                          maskImage:
                            'radial-gradient(circle, black 55%, transparent 98%)',
                          WebkitMaskImage:
                            'radial-gradient(circle, black 55%, transparent 98%)',
                        }
                      : undefined
                  }
                />
              </div>
            ) : (
              <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-2xl bg-[#9E1621]/45 border border-[#E6B856]/35">
                <Gift
                  className="h-12 w-12 text-[#F4C95D]"
                  aria-hidden="true"
                />
              </div>
            )}
            <p className="text-base sm:text-lg font-bold text-[#FAF2DE]">
              아직 당첨자가 없습니다
            </p>
            <p className="mt-1.5 text-sm text-[#E5E8E3]/80 leading-relaxed">
              추첨 버튼을 눌러 행운의 주인공을 뽑아보세요.
            </p>
          </div>
        ) : (
          <ol className="flex flex-col gap-2 pb-1">
            {winners.map((winner, index) => {
              const isLatest = index === winners.length - 1;
              return (
                <li
                  key={`${winner.order}-${winner.name}`}
                  className={`flex items-center gap-3.5 rounded-xl px-4 py-3 transition-colors ${
                    isLatest
                      ? 'bg-[#C81F2B]/32 border border-[#F4C95D]/65 shadow-[0_4px_14px_rgba(0,0,0,0.28)]'
                      : 'border border-[#E6B856]/18'
                  }`}
                  style={
                    !isLatest
                      ? { backgroundColor: panelRowBg ?? 'rgba(8, 34, 22, 0.65)' }
                      : undefined
                  }
                >
                  <span
                    className={`flex h-8 min-w-[2.1rem] shrink-0 items-center justify-center rounded-lg px-1.5 text-sm font-extrabold tabular-nums ${
                      isLatest
                        ? 'bg-[#F4C95D] text-[#2F1800]'
                        : 'bg-[#174A31] text-[#F2DC9B]'
                    }`}
                  >
                    {winner.order}
                  </span>
                  <span
                    className={`truncate font-extrabold tracking-tight ${
                      isLatest
                        ? 'text-xl sm:text-[1.4rem] text-[#FFF6DC]'
                        : 'text-lg sm:text-[1.2rem] text-[#F3EBDC]'
                    }`}
                  >
                    {winner.name}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* Footer: Reset Draw Button */}
      <div className="mt-4 pt-3.5 border-t border-[#E6B856]/20 shrink-0">
        <button
          type="button"
          onClick={onRequestReset}
          disabled={isBusy || winners.length === 0}
          className="flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#E6B856]/40 bg-[#0D3321] px-4 py-2.5 text-sm sm:text-base font-bold text-[#F5E6C4] transition-colors hover:bg-[#164A32] hover:border-[#F4C95D]/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4C95D] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#0D3321] disabled:hover:border-[#E6B856]/40 whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>추첨 초기화</span>
        </button>
      </div>
    </aside>
  );
}
