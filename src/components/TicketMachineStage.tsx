import { useCallback, useEffect, useRef, useState } from 'react';
import { HelpCircle, RotateCcw, X } from 'lucide-react';
import { LanguageCode, useLanguage } from '../utils/i18n';
import { soundEngine } from '../utils/soundEngine';

interface TicketMachineStageProps {
  onComplete: () => void;
  onSkip: () => void;
  onReplayPrologue: () => void;
}

const STATIONS_ROW_1 = [
  { zh: '台北', en: 'Taipei', ja: '台北' },
  { zh: '板橋', en: 'Banqiao', ja: '板橋' },
  { zh: '新竹', en: 'Hsinchu', ja: '新竹' },
  { zh: '苗栗', en: 'Miaoli', ja: '苗栗' },
  { zh: '三義', en: 'Sanyi', ja: '三義' },
] as const;

const STATIONS_ROW_2 = [
  { zh: '勝興', en: 'Shengxing', ja: '勝興', isTarget: true },
  { zh: '泰安', en: 'Tai’an', ja: '泰安', isTarget: false },
  { zh: '后里', en: 'Houli', ja: '后里', isTarget: false },
  { zh: '豐原', en: 'Fengyuan', ja: '豊原', isTarget: false },
  { zh: '台中', en: 'Taichung', ja: '台中', isTarget: false },
] as const;

const MACHINE_UI: Record<
  LanguageCode,
  {
    ariaLabel: string;
    replayBtn: string;
    stepCoinPrompt: string;
    stepLightPrompt: (step: number) => string;
    skipAria: string;
    billSlotTitle: string;
    billSlotSub: string;
    coinSlotTitle: string;
    coinActiveHint: string;
    coinIdleHint: string;
    step5Title: string;
    currencyUnit: string;
    fareActiveHint: string;
    fareIdleHint: string;
    step1Title: string;
    qty1: string;
    qtyOthers: [string, string, string];
    step2Title: string;
    class1: string;
    class2Target: string;
    classOthers: [string, string];
    step3Title: string;
    type1Target: string;
    typeOthers: [string, string, string];
    cancelBtn: string;
    callBtn: string;
    step4Title: string;
    step6Title: string;
    helpTitle: string;
    helpP1Prefix: string;
    helpP1Highlight: string;
    helpP1Suffix: string;
    helpP2: string;
    helpSkipBtn: string;
    helpContinueBtn: string;
  }
> = {
  zh: {
    ariaLabel: '台鐵按鍵式自動售票機',
    replayBtn: '重溫序幕',
    stepCoinPrompt: '點擊硬幣孔付費 ➜',
    stepLightPrompt: (s) => `步驟 ${s} / 5 · 點選發光鍵`,
    skipAria: '略過購票',
    billSlotTitle: 'NT$100元紙鈔插入口',
    billSlotSub: '只接受NT$100元紙鈔',
    coinSlotTitle: '硬幣投入口',
    coinActiveHint: '點擊投幣啟程',
    coinIdleHint: '5 10 50 元',
    step5Title: '5 付費模式',
    currencyUnit: '元',
    fareActiveHint: '請投入 238 元',
    fareIdleHint: '應付票價',
    step1Title: '1 請按張數鍵',
    qty1: '一張',
    qtyOthers: ['二張', '三張', '四張'],
    step2Title: '2 請按車種鍵',
    class1: '自強',
    class2Target: '莒光',
    classOthers: ['復興', '平快'],
    step3Title: '3 請按票種鍵',
    type1Target: '全票',
    typeOthers: ['孩童', '敬老', '愛心'],
    cancelBtn: '取消',
    callBtn: '呼叫',
    step4Title: '4 請按到達站鍵後付費',
    step6Title: '6 車票及找零出口',
    helpTitle: '站務員提示',
    helpP1Prefix: '只要依照機台上',
    helpP1Highlight: '發亮的按鈕',
    helpP1Suffix: '依序操作並完成投幣，就能取得 167 次莒光號紀念車票，進入舊山線地圖後還有互動驚喜可以體驗喔！',
    helpP2: '若想先直接瀏覽展覽，也可以按下「取消」關閉售票機略過此環節。',
    helpSkipBtn: '取消並略過',
    helpContinueBtn: '繼續購票',
  },
  en: {
    ariaLabel: 'TRA Push-Button Ticket Machine',
    replayBtn: 'Prologue',
    stepCoinPrompt: 'Tap Coin Slot to Pay ➜',
    stepLightPrompt: (s) => `Step ${s} / 5 · Tap Lit Button`,
    skipAria: 'Skip Ticket Machine',
    billSlotTitle: 'NT$100 BILL SLOT',
    billSlotSub: 'NT$100 BILLS ONLY',
    coinSlotTitle: 'COIN SLOT',
    coinActiveHint: 'TAP TO INSERT COIN',
    coinIdleHint: 'NT$ 5 · 10 · 50',
    step5Title: '5 PAYMENT',
    currencyUnit: 'NTD',
    fareActiveHint: 'INSERT NT$238',
    fareIdleHint: 'TOTAL FARE',
    step1Title: '1 QUANTITY',
    qty1: '1 TKT',
    qtyOthers: ['2 TKTS', '3 TKTS', '4 TKTS'],
    step2Title: '2 TRAIN CLASS',
    class1: 'Tze-Chiang',
    class2Target: 'Chu-Kuang',
    classOthers: ['Fu-Hsing', 'Ordinary'],
    step3Title: '3 TICKET TYPE',
    type1Target: 'Adult',
    typeOthers: ['Child', 'Senior', 'Concess.'],
    cancelBtn: 'Cancel',
    callBtn: 'Help',
    step4Title: '4 SELECT DESTINATION & PAY',
    step6Title: '6 TICKET & CHANGE DISPENSER',
    helpTitle: 'Stationmaster Tip',
    helpP1Prefix: 'Simply tap the ',
    helpP1Highlight: 'glowing buttons',
    helpP1Suffix: ' in order and insert a coin to issue your Chu-Kuang 167 souvenir ticket—and unlock interactive surprises on the map!',
    helpP2: 'If you prefer to explore the exhibition right away, tap "Cancel" to skip the ticket machine.',
    helpSkipBtn: 'Skip Machine',
    helpContinueBtn: 'Continue',
  },
  ja: {
    ariaLabel: '台鉄 ボタン式自動券売機',
    replayBtn: '序幕に戻る',
    stepCoinPrompt: '硬貨投入口をタップ ➜',
    stepLightPrompt: (s) => `ステップ ${s} / 5 · 点灯ボタンを選択`,
    skipAria: '発券をスキップ',
    billSlotTitle: 'NT$100紙幣挿入口',
    billSlotSub: 'NT$100紙幣専用',
    coinSlotTitle: '硬貨投入口',
    coinActiveHint: 'タップして投入',
    coinIdleHint: '5・10・50元',
    step5Title: '5 お支払い',
    currencyUnit: '元',
    fareActiveHint: '238元を投入',
    fareIdleHint: '運賃表示',
    step1Title: '1 枚数を選択',
    qty1: '1枚',
    qtyOthers: ['2枚', '3枚', '4枚'],
    step2Title: '2 列車種別を選択',
    class1: '自強号',
    class2Target: '莒光号',
    classOthers: ['復興号', '普通'],
    step3Title: '3 券種を選択',
    type1Target: '大人',
    typeOthers: ['小児', '敬老', '割引'],
    cancelBtn: '取消',
    callBtn: '呼出',
    step4Title: '4 着駅を選択してお支払い',
    step6Title: '6 切符・お釣り取出口',
    helpTitle: '駅員からのご案内',
    helpP1Prefix: '券売機上で',
    helpP1Highlight: '点滅しているボタン',
    helpP1Suffix: 'を順番に押して硬貨を投入すると、莒光167次記念切符が発券され、マップ上での仕掛けも体験できます！',
    helpP2: 'すぐに展示をご覧になりたい場合は「取消」を押して券売機をスキップすることもできます。',
    helpSkipBtn: 'スキップする',
    helpContinueBtn: '発券を続ける',
  },
};

export function TicketMachineStage({
  onComplete,
  onSkip,
  onReplayPrologue,
}: TicketMachineStageProps) {
  const [lang] = useLanguage();
  const ui = MACHINE_UI[lang];

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isExiting, setIsExiting] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  const playClickSound = useCallback(() => {
    soundEngine.startAmbient();
    soundEngine.playSelectClick();
  }, []);

  const handleLockedClick = useCallback(() => {
    soundEngine.startAmbient();
    soundEngine.playRejectBuzz();
  }, []);

  const advanceStep = (expectedStep: number) => {
    if (isExiting) return;
    if (currentStep !== expectedStep) {
      handleLockedClick();
      return;
    }
    playClickSound();
    setCurrentStep(expectedStep + 1);
  };

  const handleInsertCoin = () => {
    if (isExiting) return;
    if (currentStep !== 5) {
      handleLockedClick();
      return;
    }
    playClickSound();
    soundEngine.playTicketDispense();
    setIsExiting(true);
    exitTimerRef.current = window.setTimeout(onComplete, 350);
  };

  const handleSkipMachine = useCallback(() => {
    if (isExiting) return;
    soundEngine.startAmbient();
    soundEngine.playRejectBuzz();
    setIsHelpOpen(false);
    setIsExiting(true);
    exitTimerRef.current = window.setTimeout(onSkip, 350);
  }, [isExiting, onSkip]);

  const handleReplay = useCallback(() => {
    if (isExiting) return;
    soundEngine.startAmbient();
    soundEngine.playRejectBuzz();
    setIsHelpOpen(false);
    setIsExiting(true);
    exitTimerRef.current = window.setTimeout(onReplayPrologue, 350);
  }, [isExiting, onReplayPrologue]);

  useEffect(() => {
    if (!isHelpOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundEngine.playRejectBuzz();
        setIsHelpOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isHelpOpen]);

  return (
    <main
      aria-label={ui.ariaLabel}
      className={`fixed inset-0 z-50 w-full h-[100dvh] bg-[#0C0C0C] text-[#FCFAF2] overflow-y-auto overscroll-contain select-none transition-opacity duration-300 ease-out ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="min-h-full w-full flex flex-col items-center justify-start sm:justify-center px-2.5 py-3 sm:p-4">
        <div className="w-full max-w-[480px] flex items-center justify-between gap-4 mb-2 px-1 text-[11px] tracking-[0.14em] text-[#FCFAF2]/60 shrink-0">
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 min-h-[36px] hover:text-[#FFBA84] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{ui.replayBtn}</span>
          </button>
          <span className="font-mono text-[#FFBA84]">
            {currentStep === 5 ? ui.stepCoinPrompt : ui.stepLightPrompt(currentStep)}
          </span>
        </div>

        {/* 售票機機身 */}
        <div className="relative w-full max-w-[480px] flex flex-col gap-2 sm:gap-2.5 bg-[#0B346E] border-4 border-[#C8CCD4] shadow-[0_0_0_2px_#343842,0_20px_50px_rgba(0,0,0,0.95)] rounded-lg p-2.5 sm:p-3 shrink-0">
          <header className="bg-[#082652] border border-[#FCFAF2]/20 rounded-t-sm px-3 py-1.5 flex items-center justify-between text-[#FCFAF2] shrink-0">
            <button
              type="button"
              onClick={handleSkipMachine}
              aria-label={ui.skipAria}
              title={ui.skipAria}
              className="group w-3.5 h-3.5 rounded-full bg-[#F05E1C] shadow-[0_0_6px_#F05E1C] inline-flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#FFBA84]"
            >
              <X
                className="w-2.5 h-2.5 text-[#082652]/55 group-hover:text-[#0C0C0C]/90 transition-colors"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            </button>
          </header>

          {/* 5. 付款與金額顯示 */}
          <section
            aria-label={ui.step5Title}
            className="bg-[#FCFAF2] text-[#0C0C0C] rounded-md p-2 shadow-inner border border-[#082652]/40 shrink-0"
          >
            <div className="grid grid-cols-12 gap-2 items-center">
              <div className="col-span-4 flex flex-col items-center">
                <span className="text-[9px] font-bold text-[#0B346E] tracking-[0.04em] mb-1 text-center">
                  {ui.billSlotTitle}
                </span>
                <div className="w-full h-4 bg-[#181818] rounded-xs border border-[#0C0C0C] flex items-center justify-center shadow-inner">
                  <div className="w-3/4 h-1 bg-[#2C2C2C] rounded-full" />
                </div>
                <span className="text-[8px] font-mono text-[#0C0C0C]/50 mt-0.5 text-center">
                  {ui.billSlotSub}
                </span>
              </div>

              <div className="col-span-4 flex flex-col items-center">
                <span className="text-[9px] font-bold text-[#0B346E] tracking-[0.04em] mb-1">
                  {ui.coinSlotTitle}
                </span>
                <button
                  type="button"
                  onClick={handleInsertCoin}
                  aria-disabled={currentStep !== 5 || isExiting}
                  aria-label={ui.coinSlotTitle}
                  className={`relative w-11 h-11 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${
                    currentStep === 5
                      ? 'bg-[#F05E1C] border-[#FFBA84] ring-4 ring-[#F05E1C]/60 shadow-[0_0_18px_#F05E1C] animate-pulse cursor-pointer scale-105'
                      : 'bg-[#9BA3AF] border-[#5E6470] shadow-inner cursor-not-allowed opacity-80'
                  }`}
                >
                  <div className="w-1.5 h-6 bg-[#161616] rounded-xs shadow-inner" />
                  {currentStep === 5 && (
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FFBA84] opacity-80" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-[#FFBA84]" />
                    </span>
                  )}
                </button>
                <span
                  className={`text-[9px] font-bold tracking-tight mt-0.5 text-center ${
                    currentStep === 5 ? 'text-[#F05E1C] animate-pulse' : 'text-[#0C0C0C]/50 font-mono'
                  }`}
                >
                  {currentStep === 5 ? ui.coinActiveHint : ui.coinIdleHint}
                </span>
              </div>

              <div className="col-span-4 flex flex-col items-end">
                <span className="text-[9px] font-bold text-[#0B346E] tracking-[0.04em] mb-1">
                  {ui.step5Title}
                </span>
                <div className="w-full bg-[#120000] border-2 border-[#330000] rounded-xs px-2 py-1 text-right shadow-[inset_0_0_8px_rgba(255,0,0,0.4)]">
                  <span className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-[#FF1A1A] drop-shadow-[0_0_6px_#FF0000]">
                    {currentStep >= 5 ? '238' : '000'}
                  </span>
                  <span className="text-[9px] font-mono text-[#FF8080] ml-1">
                    {ui.currencyUnit}
                  </span>
                </div>
                <span className="text-[8px] font-mono text-[#0C0C0C]/50 mt-0.5">
                  {currentStep >= 5 ? ui.fareActiveHint : ui.fareIdleHint}
                </span>
              </div>
            </div>
          </section>

          {/* 1. 張數 & 2. 車種 */}
          <div className="grid grid-cols-2 gap-2 shrink-0">
            <section
              aria-label={ui.step1Title}
              className="bg-[#FCFAF2] text-[#0C0C0C] rounded-md p-2 shadow-inner border border-[#082652]/40"
            >
              <div className="flex items-center justify-between pb-1 mb-1.5 border-b border-[#0C0C0C]/15">
                <span className="text-[10px] font-bold text-[#0B346E] tracking-[0.06em]">
                  {ui.step1Title}
                </span>
                <span className="text-[8px] font-mono text-[#0C0C0C]/50">QTY</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => advanceStep(1)}
                  aria-disabled={currentStep !== 1}
                  className={`min-h-[42px] rounded-xs text-[11px] sm:text-xs font-bold transition-all flex flex-col items-center justify-center px-0.5 text-center leading-tight ${
                    currentStep === 1
                      ? 'bg-[#FFF8E7] text-[#0C0C0C] border-2 border-[#F05E1C] shadow-[0_0_12px_rgba(240,94,28,0.85)] animate-pulse cursor-pointer scale-105'
                      : currentStep > 1
                        ? 'bg-[#0B346E] text-[#FCFAF2] border border-[#FFBA84] shadow-sm font-semibold'
                        : 'bg-[#181818] text-[#666666] border border-[#2A2A2A] opacity-60 cursor-not-allowed'
                  }`}
                >
                  <span>{ui.qty1}</span>
                </button>

                {ui.qtyOthers.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={handleLockedClick}
                    aria-disabled="true"
                    className="min-h-[42px] rounded-xs text-[10px] sm:text-xs bg-[#181818] text-[#555555] border border-[#2A2A2A] opacity-50 cursor-not-allowed active:scale-95 transition-transform flex items-center justify-center px-0.5 text-center leading-tight"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            <section
              aria-label={ui.step2Title}
              className="bg-[#FCFAF2] text-[#0C0C0C] rounded-md p-2 shadow-inner border border-[#082652]/40"
            >
              <div className="flex items-center justify-between pb-1 mb-1.5 border-b border-[#0C0C0C]/15">
                <span className="text-[10px] font-bold text-[#0B346E] tracking-[0.06em]">
                  {ui.step2Title}
                </span>
                <span className="text-[8px] font-mono text-[#0C0C0C]/50">CLASS</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={handleLockedClick}
                  aria-disabled="true"
                  className="min-h-[42px] rounded-xs text-[10px] sm:text-xs bg-[#181818] text-[#555555] border border-[#2A2A2A] opacity-50 cursor-not-allowed active:scale-95 transition-transform flex items-center justify-center px-0.5 text-center leading-tight"
                >
                  {ui.class1}
                </button>

                <button
                  type="button"
                  onClick={() => advanceStep(2)}
                  aria-disabled={currentStep !== 2}
                  className={`min-h-[42px] rounded-xs text-[10px] sm:text-xs font-bold transition-all flex flex-col items-center justify-center px-0.5 text-center leading-tight ${
                    currentStep === 2
                      ? 'bg-[#FFF8E7] text-[#0C0C0C] border-2 border-[#F05E1C] shadow-[0_0_12px_rgba(240,94,28,0.85)] animate-pulse cursor-pointer scale-105'
                      : currentStep > 2
                        ? 'bg-[#F05E1C] text-[#FCFAF2] border border-[#FFBA84] shadow-sm font-semibold'
                        : 'bg-[#181818] text-[#666666] border border-[#2A2A2A] opacity-60 cursor-not-allowed'
                  }`}
                >
                  <span>{ui.class2Target}</span>
                </button>

                {ui.classOthers.map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={handleLockedClick}
                    aria-disabled="true"
                    className="min-h-[42px] rounded-xs text-[10px] sm:text-xs bg-[#181818] text-[#555555] border border-[#2A2A2A] opacity-50 cursor-not-allowed active:scale-95 transition-transform flex items-center justify-center px-0.5 text-center leading-tight"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* 3. 票種 */}
          <section
            aria-label={ui.step3Title}
            className="bg-[#FCFAF2] text-[#0C0C0C] rounded-md p-2 shadow-inner border border-[#082652]/40 shrink-0"
          >
            <div className="flex items-center justify-between pb-1 mb-1.5 border-b border-[#0C0C0C]/15">
              <span className="text-[10px] font-bold text-[#0B346E] tracking-[0.06em]">
                {ui.step3Title}
              </span>
              <span className="text-[8px] font-mono text-[#0C0C0C]/50">TICKET TYPE</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              <button
                type="button"
                onClick={() => advanceStep(3)}
                aria-disabled={currentStep !== 3}
                className={`min-h-[42px] rounded-xs text-[11px] sm:text-xs font-bold transition-all flex flex-col items-center justify-center px-0.5 text-center leading-tight ${
                  currentStep === 3
                    ? 'bg-[#FFF8E7] text-[#0C0C0C] border-2 border-[#F05E1C] shadow-[0_0_12px_rgba(240,94,28,0.85)] animate-pulse cursor-pointer scale-105'
                    : currentStep > 3
                      ? 'bg-[#0B346E] text-[#FCFAF2] border border-[#FFBA84] shadow-sm font-semibold'
                      : 'bg-[#181818] text-[#666666] border border-[#2A2A2A] opacity-60 cursor-not-allowed'
                }`}
              >
                <span>{ui.type1Target}</span>
              </button>

              {ui.typeOthers.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={handleLockedClick}
                  aria-disabled="true"
                  className="min-h-[42px] rounded-xs text-[10px] sm:text-xs bg-[#181818] text-[#555555] border border-[#2A2A2A] opacity-50 cursor-not-allowed active:scale-95 transition-transform flex items-center justify-center px-0.5 text-center leading-tight"
                >
                  {label}
                </button>
              ))}

              <button
                type="button"
                onClick={handleSkipMachine}
                className="min-h-[42px] rounded-xs text-[10px] bg-[#9E2A2B] hover:bg-[#B83233] text-[#FCFAF2] border border-[#721C24] cursor-pointer active:scale-95 transition-all flex items-center justify-center font-medium px-0.5"
                title={ui.skipAria}
              >
                {ui.cancelBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isExiting) return;
                  playClickSound();
                  setIsHelpOpen(true);
                }}
                className="min-h-[42px] rounded-xs text-[10px] bg-[#2E4A62] hover:bg-[#3A5D7B] text-[#FCFAF2] border border-[#1C3042] cursor-pointer active:scale-95 transition-all flex items-center justify-center font-medium px-0.5"
                title={ui.helpTitle}
              >
                {ui.callBtn}
              </button>
            </div>
          </section>

          {/* 4. 到達站 */}
          <section
            aria-label={ui.step4Title}
            className="bg-[#FCFAF2] text-[#0C0C0C] rounded-md p-2.5 shadow-inner border border-[#082652]/40 flex flex-col"
          >
            <div className="flex items-center justify-between pb-1 mb-2 border-b border-[#0C0C0C]/15 shrink-0">
              <span className="text-[11px] font-bold text-[#0B346E] tracking-[0.06em]">
                {ui.step4Title}
              </span>
              <span className="text-[8px] font-mono text-[#0C0C0C]/50">DESTINATION</span>
            </div>

            <div className="grid grid-rows-2 gap-2">
              <div className="grid grid-cols-5 gap-1.5">
                {STATIONS_ROW_1.map((st) => (
                  <button
                    key={st.zh}
                    type="button"
                    onClick={handleLockedClick}
                    aria-disabled="true"
                    className="w-full h-full min-h-[44px] rounded-xs text-[11px] sm:text-xs font-serif bg-[#181818] text-[#555555] border border-[#2A2A2A] opacity-50 cursor-not-allowed active:scale-95 transition-transform flex flex-col items-center justify-center px-0.5 text-center leading-tight"
                  >
                    <span>{st[lang]}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {STATIONS_ROW_2.map((st) => {
                  const isShengxing = st.isTarget;
                  return (
                    <button
                      key={st.zh}
                      type="button"
                      onClick={isShengxing ? () => advanceStep(4) : handleLockedClick}
                      aria-disabled={!isShengxing || currentStep !== 4}
                      className={`w-full h-full min-h-[44px] rounded-xs text-[11px] sm:text-xs font-serif transition-all flex flex-col items-center justify-center px-0.5 text-center leading-tight ${
                        isShengxing && currentStep === 4
                          ? 'bg-[#FFF8E7] text-[#0C0C0C] border-2 border-[#F05E1C] shadow-[0_0_14px_rgba(240,94,28,0.9)] animate-pulse cursor-pointer scale-105 font-bold'
                          : isShengxing && currentStep > 4
                            ? 'bg-[#F05E1C] text-[#FCFAF2] border border-[#FFBA84] shadow-sm font-bold'
                            : 'bg-[#181818] text-[#555555] border border-[#2A2A2A] opacity-50 cursor-not-allowed active:scale-95'
                      }`}
                    >
                      <span>{st[lang]}</span>
                      {isShengxing && currentStep >= 4 && (
                        <span className="text-[9px] font-mono text-[#FFBA84] mt-0.5">
                          136.3km
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 6. 出票口 */}
          <section
            aria-label={ui.step6Title}
            className="bg-[#071F42] border-2 border-[#051733] rounded-md p-2 text-[#FCFAF2] shrink-0"
          >
            <div className="flex items-center justify-between text-[9px] tracking-[0.08em] text-[#FFBA84] mb-1">
              <span>{ui.step6Title}</span>
              <span className="font-mono text-[#FCFAF2]/50">TICKETS & CHANGE</span>
            </div>
            <div className="h-8 bg-[#0C0C0C] rounded-xs border border-[#1A1A1A] shadow-[inset_0_4px_10px_rgba(0,0,0,0.95)]" />
          </section>
        </div>
      </div>

      {/* 站務員提示彈窗 */}
      {isHelpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-help-title"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0C0C0C]/80 backdrop-blur-xs animate-stage-fade-in"
          onClick={() => {
            soundEngine.playRejectBuzz();
            setIsHelpOpen(false);
          }}
        >
          <div
            className="w-full max-w-sm bg-[#FCFAF2] text-[#0C0C0C] border-2 border-[#FFBA84] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-2 bg-[#0B346E]" />
            <div className="h-1 bg-[#F05E1C]" />
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-[#0B346E]">
                  <HelpCircle className="w-4 h-4 text-[#F05E1C] shrink-0" aria-hidden="true" />
                  <h2
                    id="ticket-help-title"
                    className="text-base font-serif font-semibold tracking-[0.12em]"
                  >
                    {ui.helpTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playRejectBuzz();
                    setIsHelpOpen(false);
                  }}
                  aria-label="關閉提示視窗"
                  className="inline-flex items-center justify-center w-8 h-8 text-[#0C0C0C]/65 hover:text-[#F05E1C] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-3 text-sm leading-[1.85] text-[#0C0C0C]/85">
                {ui.helpP1Prefix}
                <span className="font-semibold text-[#F05E1C]">{ui.helpP1Highlight}</span>
                {ui.helpP1Suffix}
              </p>
              <p className="mt-2 text-xs leading-[1.7] text-[#0C0C0C]/65">
                {ui.helpP2}
              </p>

              <div className="mt-5 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleSkipMachine}
                  className="min-h-[38px] px-3.5 py-1.5 text-xs tracking-[0.1em] border border-[#0C0C0C]/25 text-[#0C0C0C]/75 hover:border-[#9E2A2B] hover:text-[#9E2A2B] transition-colors cursor-pointer"
                >
                  {ui.helpSkipBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setIsHelpOpen(false);
                  }}
                  className="min-h-[38px] px-4 py-1.5 text-xs tracking-[0.12em] bg-[#0B346E] hover:bg-[#F05E1C] text-[#FCFAF2] transition-colors cursor-pointer font-medium"
                >
                  {ui.helpContinueBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}