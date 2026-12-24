'use client';

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getSecureRandomInt, secureShuffle } from '@/lib/raffle';

export type SlotPhase =
  | 'idle'
  | 'auto_spinning'
  | 'manual_spinning'
  | 'manual_decelerating';

export interface SlotMachineHandle {
  startAutoDraw: (
    remaining: string[],
    allParticipants: string[],
    onComplete: (winner: string) => void
  ) => void;
  startManualSpin: (remaining: string[], allParticipants: string[]) => void;
  stopManualDraw: (
    remaining: string[],
    allParticipants: string[],
    onComplete: (winner: string) => void
  ) => void;
  resetDisplay: () => void;
  cancelAnimation: () => void;
}

interface SlotMachineProps {
  phase: SlotPhase;
  displayWinner: string | null;
  allParticipants: string[];
  onTick?: () => void;
}

const TOP_BOTTOM_BULB_COUNT = 12;
const SIDE_BULB_COUNT = 4;

/**
 * Computes bulb positions evenly distributed around the rounded rectangular bezel.
 * Sequential clockwise ordering guarantees strictly alternating odd/even bulbs.
 */
function buildMarqueeBulbs(): Array<{
  id: number;
  isOdd: boolean;
  style: React.CSSProperties;
}> {
  const bulbs: Array<{
    id: number;
    isOdd: boolean;
    style: React.CSSProperties;
  }> = [];
  let idx = 0;

  // Top edge (left to right)
  for (let i = 0; i < TOP_BOTTOM_BULB_COUNT; i++) {
    const pct = 5 + (90 * i) / (TOP_BOTTOM_BULB_COUNT - 1);
    bulbs.push({
      id: idx,
      isOdd: idx % 2 === 0,
      style: { top: '10px', left: `${pct}%`, transform: 'translate(-50%, -50%)' },
    });
    idx++;
  }

  // Right edge (top to bottom, excluding corners)
  for (let i = 1; i <= SIDE_BULB_COUNT; i++) {
    const pct = (100 * i) / (SIDE_BULB_COUNT + 1);
    bulbs.push({
      id: idx,
      isOdd: idx % 2 === 0,
      style: { top: `${pct}%`, right: '10px', transform: 'translate(50%, -50%)' },
    });
    idx++;
  }

  // Bottom edge (right to left)
  for (let i = TOP_BOTTOM_BULB_COUNT - 1; i >= 0; i--) {
    const pct = 5 + (90 * i) / (TOP_BOTTOM_BULB_COUNT - 1);
    bulbs.push({
      id: idx,
      isOdd: idx % 2 === 0,
      style: { bottom: '10px', left: `${pct}%`, transform: 'translate(-50%, 50%)' },
    });
    idx++;
  }

  // Left edge (bottom to top, excluding corners)
  for (let i = SIDE_BULB_COUNT; i >= 1; i--) {
    const pct = (100 * i) / (SIDE_BULB_COUNT + 1);
    bulbs.push({
      id: idx,
      isOdd: idx % 2 === 0,
      style: { top: `${pct}%`, left: '10px', transform: 'translate(-50%, -50%)' },
    });
    idx++;
  }

  return bulbs;
}

const MARQUEE_BULBS = buildMarqueeBulbs();

/**
 * Smooth non-linear ease-out tuned so the reel rockets initially
 * and visibly ticks through individual names in the final ~2 seconds.
 */
function dramaticSlotEase(t: number): number {
  const inv = 1 - Math.max(0, Math.min(1, t));
  return 1 - (0.75 * Math.pow(inv, 3.5) + 0.25 * Math.pow(inv, 2.2));
}

/**
 * Builds a visually rich pool for spinning while avoiding immediate duplicate neighbors.
 */
function buildReelSequence(
  visualPool: string[],
  length: number,
  seedOffset = 0
): string[] {
  const safePool = visualPool.length > 0 ? visualPool : ['행운의 주인공'];
  const result: string[] = [];
  let deck = secureShuffle(safePool);
  let cursor = seedOffset % deck.length;

  for (let i = 0; i < length; i++) {
    if (cursor >= deck.length) {
      deck = secureShuffle(safePool);
      // Avoid putting the exact same name back-to-back across deck boundaries
      if (deck.length > 1 && result.length > 0 && deck[0] === result[result.length - 1]) {
        const swapIdx = 1 + getSecureRandomInt(deck.length - 1);
        [deck[0], deck[swapIdx]] = [deck[swapIdx], deck[0]];
      }
      cursor = 0;
    }
    result.push(deck[cursor]);
    cursor++;
  }
  return result;
}

const SlotMachine = forwardRef<SlotMachineHandle, SlotMachineProps>(
  function SlotMachine({ phase, displayWinner, allParticipants, onTick }, ref) {
    const [rowHeight, setRowHeight] = useState(112);
    const [isReelActive, setIsReelActive] = useState(false);
    const [reelItems, setReelItems] = useState<string[]>([]);
    const [settledNeighbors, setSettledNeighbors] = useState<{
      prev: string;
      next: string;
    }>({ prev: '', next: '' });
    const [winnerPopKey, setWinnerPopKey] = useState(0);

    const trackRef = useRef<HTMLDivElement | null>(null);
    const rafRef = useRef<number | null>(null);
    const lastIndexRef = useRef<number>(-1);
    const manualStateRef = useRef<{
      pool: string[];
      offsetPx: number;
      lastTime: number;
      speedPxPerSec: number;
    } | null>(null);
    const currentRowHeightRef = useRef(112);
    const onTickRef = useRef(onTick);
    const reelItemsRef = useRef<string[]>([]);

    useEffect(() => {
      onTickRef.current = onTick;
    }, [onTick]);

    useEffect(() => {
      const updateHeight = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        let next = 112;
        if (w < 640) {
          next = 84;
        } else if (w < 1024) {
          next = 98;
        } else if (h < 760) {
          next = 94;
        } else {
          next = 114;
        }
        currentRowHeightRef.current = next;
        setRowHeight(next);
      };
      updateHeight();
      window.addEventListener('resize', updateHeight);
      return () => window.removeEventListener('resize', updateHeight);
    }, []);

    const stopRaf = useCallback(() => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    }, []);

    useEffect(() => {
      return () => stopRaf();
    }, [stopRaf]);

    const applyTrackOffset = useCallback((centerItemIndexFloat: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rh = currentRowHeightRef.current;
      // Visible window is 3 * rh tall; row index `centerItemIndexFloat` aligns in the middle slot (top offset = rh)
      const translateY = rh - centerItemIndexFloat * rh;
      track.style.transform = `translate3d(0, ${translateY}px, 0)`;
    }, []);

    // Compute calm blurred neighbor names when sitting on a settled winner
    const computedNeighbors = useMemo(() => {
      if (!displayWinner) return { prev: '', next: '' };
      if (settledNeighbors.prev || settledNeighbors.next) {
        return settledNeighbors;
      }
      if (allParticipants.length < 2) {
        return { prev: '', next: '' };
      }
      const idx = allParticipants.indexOf(displayWinner);
      if (idx === -1) return { prev: '', next: '' };
      const prev =
        allParticipants[(idx - 1 + allParticipants.length) % allParticipants.length];
      const next = allParticipants[(idx + 1) % allParticipants.length];
      return { prev, next };
    }, [displayWinner, settledNeighbors, allParticipants]);

    useImperativeHandle(
      ref,
      () => ({
        cancelAnimation: () => {
          stopRaf();
          manualStateRef.current = null;
          setIsReelActive(false);
        },

        resetDisplay: () => {
          stopRaf();
          manualStateRef.current = null;
          setIsReelActive(false);
          setSettledNeighbors({ prev: '', next: '' });
          setReelItems([]);
          reelItemsRef.current = [];
        },

        startAutoDraw: (remaining, all, onComplete) => {
          stopRaf();
          manualStateRef.current = null;

          if (remaining.length === 0) return;

          // Unbiased Web Crypto RNG selects the exact winner ONCE before animation starts
          const winnerIndex = getSecureRandomInt(remaining.length);
          const winner = remaining[winnerIndex];

          // Use remaining names primarily; if few remain, mix in full list for thrilling spin variety
          const visualPool = remaining.length >= 6 ? remaining : all.length >= 2 ? all : remaining;

          const startIdx = 2;
          const travelItems = 50; // Dramatic number of names spinning past over ~5.2s
          const targetIdx = startIdx + travelItems;
          const totalLen = targetIdx + 5;

          const strip = buildReelSequence(visualPool, totalLen);

          // Lock exact winner at targetIdx so animation ALWAYS matches result 100%
          strip[targetIdx] = winner;

          // Ensure immediate neighbors around winner look clean and distinct when multiple names exist
          if (visualPool.length > 1) {
            if (strip[targetIdx - 1] === winner) {
              const alt = visualPool.find((n) => n !== winner);
              if (alt) strip[targetIdx - 1] = alt;
            }
            if (strip[targetIdx + 1] === winner) {
              const others = visualPool.filter((n) => n !== winner);
              strip[targetIdx + 1] = others[getSecureRandomInt(others.length)];
            }
          }

          reelItemsRef.current = strip;
          setReelItems(strip);
          setIsReelActive(true);
          lastIndexRef.current = startIdx;

          const durationMs = 5200;
          const startTime = performance.now();

          // Kick off after React commits the reel DOM
          requestAnimationFrame(() => {
            applyTrackOffset(startIdx);

            const step = (now: number) => {
              const elapsed = now - startTime;
              const t = Math.min(1, elapsed / durationMs);
              const eased = dramaticSlotEase(t);
              const currentIdx = startIdx + travelItems * eased;

              applyTrackOffset(currentIdx);

              const roundedIdx = Math.floor(currentIdx + 0.5);
              if (roundedIdx !== lastIndexRef.current) {
                lastIndexRef.current = roundedIdx;
                // Gentle audible detent tick during deceleration when names become individually visible
                if (t > 0.45 && onTickRef.current) {
                  onTickRef.current();
                }
              }

              if (t < 1) {
                rafRef.current = window.requestAnimationFrame(step);
              } else {
                applyTrackOffset(targetIdx);
                rafRef.current = null;
                setSettledNeighbors({
                  prev: strip[targetIdx - 1] ?? '',
                  next: strip[targetIdx + 1] ?? '',
                });
                setIsReelActive(false);
                setWinnerPopKey((k) => k + 1);
                onComplete(winner);
              }
            };

            rafRef.current = window.requestAnimationFrame(step);
          });
        },

        startManualSpin: (remaining, all) => {
          stopRaf();
          if (remaining.length === 0) return;

          const visualPool =
            remaining.length >= 6 ? remaining : all.length >= 2 ? all : remaining;
          const loopLen = Math.max(visualPool.length, 16);
          const loopItems = buildReelSequence(visualPool, loopLen);
          // Append head elements to wrap seamlessly without visual jump
          const extended = [...loopItems, ...loopItems.slice(0, 6)];

          reelItemsRef.current = extended;
          setReelItems(extended);
          setIsReelActive(true);

          const speedItemsPerSec = 13.5;
          manualStateRef.current = {
            pool: loopItems,
            offsetPx: 1,
            lastTime: performance.now(),
            speedPxPerSec: speedItemsPerSec,
          };

          requestAnimationFrame(() => {
            const step = (now: number) => {
              const st = manualStateRef.current;
              if (!st) return;

              const dt = Math.min(0.05, Math.max(0.001, (now - st.lastTime) / 1000));
              st.lastTime = now;

              st.offsetPx += st.speedPxPerSec * dt;
              const modLen = st.pool.length;
              // Wrap cleanly in range [1, 1 + modLen)
              while (st.offsetPx >= 1 + modLen) {
                st.offsetPx -= modLen;
              }

              applyTrackOffset(st.offsetPx);
              rafRef.current = window.requestAnimationFrame(step);
            };

            rafRef.current = window.requestAnimationFrame(step);
          });
        },

        stopManualDraw: (remaining, all, onComplete) => {
          stopRaf();
          const st = manualStateRef.current;
          manualStateRef.current = null;

          if (remaining.length === 0) {
            setIsReelActive(false);
            return;
          }

          // Unbiased Web Crypto RNG selects winner at the exact moment user clicks '추첨'
          const winnerIndex = getSecureRandomInt(remaining.length);
          const winner = remaining[winnerIndex];

          const visualPool =
            remaining.length >= 6 ? remaining : all.length >= 2 ? all : remaining;

          // Capture currently displayed names so transition into deceleration is completely seamless
          const currentStrip = reelItemsRef.current;
          const currentPos = st ? st.offsetPx : 2;
          const baseIdx = Math.floor(currentPos);
          const frac = currentPos - baseIdx;

          const startIdx = 2;
          const travelItems = 24; // Thrilling 3.0s deceleration!
          const targetIdx = startIdx + travelItems;
          const totalLen = targetIdx + 5;

          const strip = buildReelSequence(visualPool, totalLen);

          // Seed the visible starting frame with the exact names that were on screen
          for (let k = -2; k <= 2; k++) {
            const srcIdx = baseIdx + k;
            const dstIdx = startIdx + k;
            if (
              srcIdx >= 0 &&
              srcIdx < currentStrip.length &&
              dstIdx >= 0 &&
              dstIdx < strip.length
            ) {
              strip[dstIdx] = currentStrip[srcIdx];
            }
          }

          // Guarantee exact winner lands in the center window
          strip[targetIdx] = winner;
          if (visualPool.length > 1) {
            if (strip[targetIdx - 1] === winner) {
              const alt = visualPool.find((n) => n !== winner);
              if (alt) strip[targetIdx - 1] = alt;
            }
            if (strip[targetIdx + 1] === winner) {
              const others = visualPool.filter((n) => n !== winner);
              strip[targetIdx + 1] = others[getSecureRandomInt(others.length)];
            }
          }

          reelItemsRef.current = strip;
          setReelItems(strip);
          setIsReelActive(true);

          const startPos = startIdx + frac;
          const distance = targetIdx - startPos;
          const durationMs = 3000;
          const startTime = performance.now();
          lastIndexRef.current = Math.floor(startPos + 0.5);

          requestAnimationFrame(() => {
            applyTrackOffset(startPos);

            const step = (now: number) => {
              const elapsed = now - startTime;
              const t = Math.min(1, elapsed / durationMs);
              const eased = dramaticSlotEase(t);
              const currentIdx = startPos + distance * eased;

              applyTrackOffset(currentIdx);

              const roundedIdx = Math.floor(currentIdx + 0.5);
              if (roundedIdx !== lastIndexRef.current) {
                lastIndexRef.current = roundedIdx;
                if (t > 0.25 && onTickRef.current) {
                  onTickRef.current();
                }
              }

              if (t < 1) {
                rafRef.current = window.requestAnimationFrame(step);
              } else {
                applyTrackOffset(targetIdx);
                rafRef.current = null;
                setSettledNeighbors({
                  prev: strip[targetIdx - 1] ?? '',
                  next: strip[targetIdx + 1] ?? '',
                });
                setIsReelActive(false);
                setWinnerPopKey((k) => k + 1);
                onComplete(winner);
              }
            };

            rafRef.current = window.requestAnimationFrame(step);
          });
        },
      }),
      [applyTrackOffset, stopRaf]
    );

    const isSpinning = phase !== 'idle';
    const windowHeight = rowHeight * 3;

    // Responsive name sizing based on character length for clear auditorium legibility
    const getNameFontClass = (text: string, isCenter: boolean) => {
      const len = text.length;
      if (!isCenter) {
        if (len > 12) return 'text-lg sm:text-xl lg:text-2xl';
        if (len > 8) return 'text-xl sm:text-2xl lg:text-3xl';
        return 'text-2xl sm:text-3xl lg:text-[2.15rem]';
      }
      if (len > 14) return 'text-2xl sm:text-3xl lg:text-4xl';
      if (len > 10) return 'text-3xl sm:text-4xl lg:text-[2.75rem]';
      if (len > 6) return 'text-4xl sm:text-5xl lg:text-[3.4rem]';
      return 'text-5xl sm:text-6xl lg:text-[4.2rem]';
    };

    return (
      <div className="relative w-full select-none">
        {/* Outer Thick 3D Crimson Bezel */}
        <div className="slot-bezel relative rounded-[28px] sm:rounded-[36px] p-[22px] sm:p-[26px]">
          {/* Alternating Marquee Bulbs around entire perimeter (3.6s cycle / 1.8s offset) */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {MARQUEE_BULBS.map((bulb) => (
              <span
                key={bulb.id}
                className={`marquee-bulb absolute h-[11px] w-[11px] sm:h-[13px] sm:w-[13px] ${
                  bulb.isOdd ? 'marquee-bulb-odd' : 'marquee-bulb-even'
                } ${isSpinning ? 'marquee-bulb-fast' : ''}`}
                style={bulb.style}
              />
            ))}
          </div>

          {/* Inner Antique Gold Trim Ring */}
          <div className="slot-gold-trim relative rounded-[18px] sm:rounded-[22px] p-[6px] sm:p-[8px]">
            {/* Cylindrical Ivory Slot Window */}
            <div
              className="slot-drum-surface relative overflow-hidden rounded-[12px] sm:rounded-[15px]"
              style={{ height: `${windowHeight}px` }}
            >
              {/* Center Selection Highlight Band */}
              <div
                className="slot-center-band pointer-events-none absolute inset-x-0 z-10"
                style={{
                  top: `${rowHeight}px`,
                  height: `${rowHeight}px`,
                }}
              />

              {/* Left Red Triangle Pointer */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1.5 sm:left-3 z-20 -translate-y-1/2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
                style={{ top: '50%' }}
              >
                <div className="h-0 w-0 border-y-[14px] sm:border-y-[18px] border-y-transparent border-l-[22px] sm:border-l-[28px] border-l-[#C81F2B]" />
              </div>

              {/* Right Red Triangle Pointer */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-1.5 sm:right-3 z-20 -translate-y-1/2 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
                style={{ top: '50%' }}
              >
                <div className="h-0 w-0 border-y-[14px] sm:border-y-[18px] border-y-transparent border-r-[22px] sm:border-r-[28px] border-r-[#C81F2B]" />
              </div>

              {/* Scrolling Reel Track (active during spin / deceleration) */}
              {isReelActive && (
                <div
                  ref={trackRef}
                  className="absolute inset-x-0 top-0 will-change-transform px-10 sm:px-14"
                >
                  {reelItems.map((name, idx) => (
                    <div
                      key={`${idx}-${name}`}
                      className="flex items-center justify-center overflow-hidden"
                      style={{ height: `${rowHeight}px` }}
                    >
                      <span
                        className={`block max-w-full truncate font-extrabold tracking-tight text-[#1E140B] ${getNameFontClass(
                          name,
                          true
                        )}`}
                      >
                        {name}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Settled Display State (Before first draw: crimson '???', After draw: Winner + blurred neighbors) */}
              {!isReelActive && (
                <div className="flex h-full flex-col px-10 sm:px-14">
                  {/* Top Faded Previous Name */}
                  <div
                    className="flex items-center justify-center overflow-hidden"
                    style={{ height: `${rowHeight}px` }}
                  >
                    {displayWinner && computedNeighbors.prev && (
                      <span
                        className={`block max-w-full truncate font-bold tracking-tight text-[#4A3826]/38 blur-[0.8px] ${getNameFontClass(
                          computedNeighbors.prev,
                          false
                        )}`}
                      >
                        {computedNeighbors.prev}
                      </span>
                    )}
                  </div>

                  {/* Center Active Name or Initial Red ??? */}
                  <div
                    className="relative z-10 flex items-center justify-center overflow-hidden"
                    style={{ height: `${rowHeight}px` }}
                  >
                    {displayWinner ? (
                      <span
                        key={winnerPopKey}
                        className={`animate-winner-pop block max-w-full truncate font-extrabold tracking-tight text-[#1A1008] drop-shadow-[0_1px_0_rgba(255,255,255,0.6)] ${getNameFontClass(
                          displayWinner,
                          true
                        )}`}
                      >
                        {displayWinner}
                      </span>
                    ) : (
                      <span className="text-5xl sm:text-6xl lg:text-[4.8rem] font-extrabold tracking-[0.14em] text-[#C81F2B] drop-shadow-[0_2px_0_rgba(255,255,255,0.75)]">
                        ???
                      </span>
                    )}
                  </div>

                  {/* Bottom Faded Next Name */}
                  <div
                    className="flex items-center justify-center overflow-hidden"
                    style={{ height: `${rowHeight}px` }}
                  >
                    {displayWinner && computedNeighbors.next && (
                      <span
                        className={`block max-w-full truncate font-bold tracking-tight text-[#4A3826]/38 blur-[0.8px] ${getNameFontClass(
                          computedNeighbors.next,
                          false
                        )}`}
                      >
                        {computedNeighbors.next}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Top & Bottom Cylindrical Gradient Shadows */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[34%] bg-gradient-to-b from-[#6B5438]/60 via-[#B8A17F]/28 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[34%] bg-gradient-to-t from-[#6B5438]/60 via-[#B8A17F]/28 to-transparent"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }
);

export default SlotMachine;
