import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { LanguageCode, useLanguage } from '../utils/i18n';
import { soundEngine } from '../utils/soundEngine';

interface PrologueStageProps {
  onComplete: () => void;
}

const PROLOGUE_TEXT: Record<
  LanguageCode,
  {
    ariaLabel: string;
    line1: string;
    line2: string;
    line3: string;
    invite: string;
    title: string;
    skip: string;
  }
> = {
  zh: {
    ariaLabel: '開場序幕',
    line1: '1998年9月23日，',
    line2: '167次莒光號最後一次停靠勝興，',
    line3: '舊山線從此走入歷史。',
    invite: '這次，讓我們一起回到那一天晚上',
    title: '山線未眠167',
    skip: '略過',
  },
  en: {
    ariaLabel: 'Opening Prologue',
    line1: 'On September 23, 1998,',
    line2: 'Chu-Kuang Express No. 167 made its final stop at Shengxing,',
    line3: 'and the Old Mountain Line passed into history.',
    invite: 'Tonight, let us step back into that autumn evening...',
    title: 'Sleepless 167',
    skip: 'Skip',
  },
  ja: {
    ariaLabel: 'オープニングプロローグ',
    line1: '1998年9月23日、',
    line2: '莒光167次列車が勝興駅へ最後に停車し、',
    line3: '旧山線は歴史の幕を閉じた。',
    invite: '今宵、あの夜のプラットホームへ戻ろう',
    title: '山線未眠167',
    skip: 'スキップ',
  },
};

export function PrologueStage({ onComplete }: PrologueStageProps) {
  const [lang] = useLanguage();
  const ui = PROLOGUE_TEXT[lang];

  const [isFadingOut, setIsFadingOut] = useState(false);
  const completedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const triggerExit = useCallback(
    (isManualSkip = false) => {
      if (completedRef.current) return;
      completedRef.current = true;
      soundEngine.unlock();
      if (isManualSkip) {
        soundEngine.playRejectBuzz();
      }
      setIsFadingOut(true);
      exitTimerRef.current = window.setTimeout(() => {
        onComplete();
      }, 750);
    },
    [onComplete]
  );

  useEffect(() => {
    const autoTimer = window.setTimeout(() => triggerExit(false), 9800);
    return () => {
      window.clearTimeout(autoTimer);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [triggerExit]);

  const isVerticalScript = lang === 'zh' || lang === 'ja';

  return (
    <section
      aria-label={ui.ariaLabel}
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

      {/* 語言自適應文字主視覺：中日文為經典直排階梯、英文為橫排階梯 */}
      <div className="relative z-10 my-auto w-full flex items-center justify-center">
        {isVerticalScript ? (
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
                  {ui.line1}
                </span>
                <span
                  className="writing-vertical-rl block w-[1.35em] leading-[1.35] whitespace-nowrap tracking-[0.2em] sm:tracking-[0.22em]"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  {ui.line2}
                </span>
                <span
                  className="writing-vertical-rl block w-[1.35em] leading-[1.35] whitespace-nowrap tracking-[0.2em] sm:tracking-[0.22em]"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  {ui.line3}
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
                  {ui.invite}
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
                    {ui.title}
                  </span>
                </h1>
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-xl w-full space-y-8 text-left px-2">
            <div
              className="animate-prologue-line space-y-2 text-base sm:text-xl leading-[1.85] tracking-[0.06em] text-[#FCFAF2]/90"
              style={{ animationDelay: '0.4s' }}
            >
              <p>{ui.line1}</p>
              <p>{ui.line2}</p>
              <p>{ui.line3}</p>
            </div>

            <p
              className="animate-prologue-line pl-4 sm:pl-8 text-lg sm:text-2xl leading-[1.7] tracking-[0.06em] text-[#FFBA84]"
              style={{ animationDelay: '2.5s' }}
            >
              {ui.invite}
            </p>

            <div
              className="animate-prologue-line pl-8 sm:pl-16 flex items-center gap-4 pt-2"
              style={{ animationDelay: '4.6s' }}
            >
              <span
                aria-hidden="true"
                className="block w-10 sm:w-14 h-px bg-[#F05E1C]/80 shrink-0"
              />
              <h1 className="italic text-2xl sm:text-4xl tracking-[0.14em] text-[#FCFAF2] font-normal">
                {ui.title}
              </h1>
            </div>
          </div>
        )}
      </div>

      <div className="absolute bottom-6 right-6 sm:bottom-8 sm:right-10 z-10 flex items-center gap-6">
        <button
          type="button"
          onClick={() => triggerExit(true)}
          className="group inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm tracking-[0.18em] text-[#FCFAF2]/75 border border-[#FCFAF2]/25 hover:border-[#FFBA84] hover:text-[#FFBA84] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F05E1C] transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{ui.skip}</span>
          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
}