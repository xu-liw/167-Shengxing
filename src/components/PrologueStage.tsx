import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

interface PrologueStageProps {
  onComplete: () => void;
}

export function PrologueStage({ onComplete }: PrologueStageProps) {
  const [isFadingOut, setIsFadingOut] = useState(false);
  const completedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const triggerExit = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundEngine.unlock();
    setIsFadingOut(true);
    exitTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, 750);
  }, [onComplete]);

  useEffect(() => {
    const autoTimer = window.setTimeout(triggerExit, 9800);
    return () => {
      window.clearTimeout(autoTimer);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [triggerExit]);

  return (
    <section
      aria-label="開場序幕"
      className={`fixed inset-0 z-50 h-[100dvh] flex flex-col items-center bg-[#0C0C0C] text-[#FCFAF2] px-6 pt-16 pb-20 sm:pt-20 sm:pb-24 overflow-y-auto transition-opacity duration-700 ease-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(240,94,28,0.08)_0%,rgba(12,12,12,0.96)_62%,#0C0C0C_100%)]"
      />

      <div className="absolute top-6 left-6 sm:top-8 sm:left-10 z-10 flex items-center gap-3 text-xs tracking-[0.22em] text-[#FCFAF2]/55 font-mono tabular-nums">
        <span>1998.09.23</span>
        <span aria-hidden="true">/</span>
        <span>21:10</span>
      </div>

      {/* 直排階梯文字主視覺 */}
      <div className="relative z-10 my-auto w-full flex items-center justify-center">
        <div className="flex flex-row-reverse items-start justify-center gap-8 sm:gap-12 md:gap-16">
          <div className="pt-0 shrink-0">
            <p
              className="animate-prologue-line flex flex-row-reverse items-start gap-3 sm:gap-5 text-[15px] sm:text-lg md:text-[21px] text-[#FCFAF2]/90"
              style={{ animationDelay: '0.4s' }}
            >
              <span
                className="writing-vertical-rl block w-[1.35em] leading-[1.35] whitespace-nowrap tracking-[0.2em] sm:tracking-[0.22em]"
                style={{ writingMode: 'vertical-rl' }}
              >
                1998年9月23日，
              </span>
              <span
                className="writing-vertical-rl block w-[1.35em] leading-[1.35] whitespace-nowrap tracking-[0.2em] sm:tracking-[0.22em]"
                style={{ writingMode: 'vertical-rl' }}
              >
                167次莒光號最後一次停靠勝興，
              </span>
              <span
                className="writing-vertical-rl block w-[1.35em] leading-[1.35] whitespace-nowrap tracking-[0.2em] sm:tracking-[0.22em]"
                style={{ writingMode: 'vertical-rl' }}
              >
                舊山線從此走入歷史。
              </span>
            </p>
          </div>

          <div className="pt-10 sm:pt-12 md:pt-12 shrink-0">
            <p
              className="animate-prologue-line flex flex-col items-center w-[1.4em] text-base sm:text-xl md:text-2xl text-[#FFBA84]"
              style={{ animationDelay: '2.5s' }}
            >
              <span
                className="writing-vertical-rl block w-[1.4em] leading-[1.4] whitespace-nowrap tracking-[0.22em] sm:tracking-[0.26em]"
                style={{ writingMode: 'vertical-rl' }}
              >
                這次，讓我們一起回到那一天晚上
              </span>
              <span className="sr-only">……</span>
              <span
                aria-hidden="true"
                className="flex flex-col items-center justify-center gap-[3.5px] sm:gap-[4.5px] mt-1.5 shrink-0"
              >
                {[0, 1, 2, 3, 4, 5].map((dot) => (
                  <span
                    key={dot}
                    className="block w-[2.5px] h-[2.5px] sm:w-[3px] sm:h-[3px] rounded-full bg-current"
                  />
                ))}
              </span>
            </p>
          </div>

          <div className="pt-20 sm:pt-24 md:pt-24 shrink-0">
            <div
              className="animate-prologue-line flex flex-col items-center gap-4 w-[1.4em]"
              style={{ animationDelay: '4.6s' }}
            >
              <span
                aria-hidden="true"
                className="block w-px h-10 sm:h-14 bg-[#F05E1C]/80 shrink-0"
              />
              <h1 className="flex flex-col items-center text-2xl sm:text-3xl md:text-4xl text-[#FCFAF2] font-normal">
                <span
                  className="italic writing-vertical-rl block w-[1.4em] leading-[1.4] whitespace-nowrap tracking-[0.25em]"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  山線未眠167
                </span>
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 right-6 sm:bottom-8 sm:right-10 z-10 flex items-center gap-6">
        <button
          type="button"
          onClick={triggerExit}
          className="group inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm tracking-[0.18em] text-[#FCFAF2]/75 border border-[#FCFAF2]/25 hover:border-[#FFBA84] hover:text-[#FFBA84] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F05E1C] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>略過</span>
          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
}