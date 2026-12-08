import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Calendar,
  Check,
  Download,
  MoveRight,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  ALL_EXHIBITION_OBJECTS,
  getLocalizedObject,
  MAP_OBJECTS,
  MapObject,
} from '../data/exhibitionData';
import { useResolvedImage } from '../utils/assetResolver';
import { LanguageCode, useLanguage } from '../utils/i18n';
import { soundEngine } from '../utils/soundEngine';
import { ResilientImage } from './ResilientImage';

interface TicketDaterModalProps {
  isOpen: boolean;
  onClose: () => void;
  hasTicket?: boolean;
  onOpenTicketMachine?: () => void;
  onNavigateNext?: (nextId: string) => void;
}

const CUSTOM_VERTICAL_TICKET_ASSET = '/images/ticket.png';
const DATER_MACHINE_IMAGE_ASSET = '/images/dater-machine.png';

const TICKET_WIDTH_PX = 104;
const VISIBLE_TICKET_HEIGHT_PX = 135;
const SLOT_TOP_PERCENT = 80;
const STAMP_Y_POSITION = 700;

const DATER_UI: Record<
  LanguageCode,
  {
    kicker: string;
    title: string;
    closeAria: string;
    intro: string;
    noTicketPrefix: string;
    noTicketBody: string;
    goMachineBtn: string;
    stampDateLabel: (d: string) => string;
    histDateBtn: string;
    todayDateBtn: (d: string) => string;
    stampedStatus: (d: string) => string;
    slidePrompt: string;
    needTicketPrompt: string;
    resetBtn: string;
    draggingHint: string;
    idleHint: string;
    feedbackSuccess: (d: string) => string;
    feedbackIncomplete: string;
    feedbackShare: string;
    feedbackLongPress: string;
    longPressCaption: string;
    readyMsg: string;
    notReadyMsg: string;
    downloadBtn: string;
    nextStopPrefix: string;
    nextStopSuffix: string;
    backToMap: string;
  }
> = {
  zh: {
    kicker: '勝興車站 · 軋日機',
    title: '台鐵車票軋日機',
    closeAria: '關閉軋日儀式',
    intro: '早期在沒有電腦售票的年代，是用來在「名片式硬票」上壓印乘車日期的鑄鐵機器。軋日機使用方式可於下方體驗。',
    noTicketPrefix: '提示：',
    noTicketBody: '請先至售票機完成購票，再回來體驗軋日。',
    goMachineBtn: '前往售票機 →',
    stampDateLabel: (d) => `壓印日期：${d}`,
    histDateBtn: '87.09.23（末班車當夜）',
    todayDateBtn: (d) => `今日日期（${d}）`,
    stampedStatus: (d) => `已完成壓印（${d}）`,
    slidePrompt: '按住車票從左側滑動至右側完成壓印',
    needTicketPrompt: '需先購票才能滑動壓印',
    resetBtn: '重新壓印',
    draggingHint: '往右滑動 →',
    idleHint: '按住右滑 →',
    feedbackSuccess: (d) => `已完成「${d}」鋼印壓印，可於下方下載紀念車票。`,
    feedbackIncomplete: '請按住車票從軋日機左側一路滑動到右側完成壓印。',
    feedbackShare: '已開啟系統分享選單，請點選「儲存影像」存入相簿。',
    feedbackLongPress: '若未自動下載，請直接「長按下方車票圖片 → 儲存到照片」。',
    longPressCaption: '長按上方車票圖片即可「儲存到照片」',
    readyMsg: '紀念車票已就緒，可下載完整直式車票。',
    notReadyMsg: '將車票從左側滑動至右側完成壓印後，即可下載紀念車票。',
    downloadBtn: '下載紀念車票',
    nextStopPrefix: '下一站，去看看',
    nextStopSuffix: '',
    backToMap: '返回地圖',
  },
  en: {
    kicker: 'SHENGXING STATION · TICKET DATER',
    title: 'TRA Cast-Iron Ticket Dater',
    closeAria: 'Close ticket dater modal',
    intro: 'Before computerized ticketing, station clerks used this heavy cast-iron dating machine to emboss travel dates onto Edmondson cardboard tickets. Try sliding your ticket below.',
    noTicketPrefix: 'Tip: ',
    noTicketBody: 'Please purchase a ticket from the ticket machine first before stamping.',
    goMachineBtn: 'Go to Ticket Machine →',
    stampDateLabel: (d) => `Stamp Date: ${d}`,
    histDateBtn: '87.09.23 (Final Train Night)',
    todayDateBtn: (d) => `Today (${d})`,
    stampedStatus: (d) => `Stamped (${d})`,
    slidePrompt: 'Hold & slide the ticket from left to right to stamp',
    needTicketPrompt: 'Purchase a ticket first to unlock stamping',
    resetBtn: 'Re-stamp',
    draggingHint: 'Slide right →',
    idleHint: 'Drag right →',
    feedbackSuccess: (d) => `Date "${d}" embossed! You can now download your souvenir ticket below.`,
    feedbackIncomplete: 'Hold and slide the ticket all the way from left to right to stamp.',
    feedbackShare: 'Share sheet opened—tap "Save Image" to save to your Photos.',
    feedbackLongPress: 'If download did not start automatically, press & hold the ticket image below to save.',
    longPressCaption: 'Press & hold the ticket image above to Save to Photos',
    readyMsg: 'Your souvenir ticket is ready to download.',
    notReadyMsg: 'Slide the ticket from left to right to emboss the date before downloading.',
    downloadBtn: 'Download Souvenir Ticket',
    nextStopPrefix: 'Next stop: ',
    nextStopSuffix: '',
    backToMap: 'Back to Map',
  },
  ja: {
    kicker: '勝興駅 · ダッチングマシン（軋日機）',
    title: '台鉄 硬券日付印字機（軋日機）',
    closeAria: '軋日機モーダルを閉じる',
    intro: '自動券売機が普及する前、厚紙の「硬券」に乗車日を刻印するために使われた鋳鉄製の印字機です。下のワークベンチで実際に体験できます。',
    noTicketPrefix: 'ヒント：',
    noTicketBody: '先に自動券売機で切符を購入してから、日付印字をお試しください。',
    goMachineBtn: '自動券売機へ →',
    stampDateLabel: (d) => `印字日付：${d}`,
    histDateBtn: '87.09.23（最終列車当夜）',
    todayDateBtn: (d) => `本日の日付（${d}）`,
    stampedStatus: (d) => `印字完了（${d}）`,
    slidePrompt: '切符を押さえたまま左から右へスライドして印字',
    needTicketPrompt: '先に切符を購入すると印字できます',
    resetBtn: 'やり直す',
    draggingHint: '右へスライド →',
    idleHint: '右へドラッグ →',
    feedbackSuccess: (d) => `「${d}」の日付刻印が完了しました。下から記念切符をダウンロードできます。`,
    feedbackIncomplete: '切符を押さえたまま、左端から右端までスライドして印字してください。',
    feedbackShare: '共有メニューを開きました。「画像を保存」をタップして保存してください。',
    feedbackLongPress: '自動保存されない場合は、下の切符画像を長押しして「写真に保存」してください。',
    longPressCaption: '上の切符画像を長押しすると写真に保存できます',
    readyMsg: '記念切符の準備が整いました。ダウンロードできます。',
    notReadyMsg: '切符を左から右へスライドして日付を刻印するとダウンロードできます。',
    downloadBtn: '記念切符をダウンロード',
    nextStopPrefix: '次のスポット「',
    nextStopSuffix: '」へ',
    backToMap: 'マップに戻る',
  },
};

export function TicketDaterModal({
  isOpen,
  onClose,
  hasTicket = true,
  onOpenTicketMachine,
  onNavigateNext,
}: TicketDaterModalProps) {
  const [lang] = useLanguage();
  const ui = DATER_UI[lang];

  const [forceClosed, setForceClosed] = useState(false);

  useEffect(() => {
    if (isOpen) setForceClosed(false);
  }, [isOpen]);

  const handleClose = () => {
    soundEngine.playRejectBuzz();
    setForceClosed(true);
    onClose();
  };

  const nextObject = useMemo(() => {
    const daterObj = MAP_OBJECTS.find(
      (item: MapObject) => item.id === 'dater-machine'
    );
    if (!daterObj?.nextStopId) return null;
    const found =
      ALL_EXHIBITION_OBJECTS.find(
        (item: MapObject) => item.id === daterObj.nextStopId
      ) ?? null;
    return found ? getLocalizedObject(found, lang) : null;
  }, [lang]);

  const [selectedDateType, setSelectedDateType] = useState<'historical' | 'today'>('historical');
  const [isStamped, setIsStamped] = useState(false);
  const [stampFeedback, setStampFeedback] = useState<string | null>(null);
  const [exportedMobileImageUrl, setExportedMobileImageUrl] = useState<string | null>(null);
  const [slideProgress, setSlideProgress] = useState(0);
  const [isDraggingSlide, setIsDraggingSlide] = useState(false);
  const [maxTravelPx, setMaxTravelPx] = useState(280);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen || forceClosed) return;
    const measureStage = () => {
      const stageEl = stageRef.current;
      if (!stageEl) return;
      setMaxTravelPx(Math.max(80, stageEl.clientWidth - TICKET_WIDTH_PX - 24));
    };

    measureStage();
    window.addEventListener('resize', measureStage);
    return () => window.removeEventListener('resize', measureStage);
  }, [isOpen, forceClosed]);

  useEffect(() => {
    if (!isOpen || forceClosed) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundEngine.playRejectBuzz();
        setForceClosed(true);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, forceClosed, onClose]);

  const { resolvedUrl: customTicketUrl } = useResolvedImage(CUSTOM_VERTICAL_TICKET_ASSET);
  const [loadedTicketArtwork, setLoadedTicketArtwork] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!customTicketUrl) {
      setLoadedTicketArtwork(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) setLoadedTicketArtwork(img);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedTicketArtwork(null);
    };
    img.src = customTicketUrl;
    return () => {
      cancelled = true;
    };
  }, [customTicketUrl]);

  const todayRocDate = (() => {
    const now = new Date();
    const rocYear = now.getFullYear() - 1911;
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${rocYear}.${month}.${day}`;
  })();

  const activeDateString = selectedDateType === 'historical' ? '87.09.23' : todayRocDate;

  // 背景合成可下載紀念車票 PNG
  useEffect(() => {
    if (!isOpen || forceClosed) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 480;
    const height = 800;
    canvas.width = width;
    canvas.height = height;

    if (loadedTicketArtwork) {
      ctx.fillStyle = '#F8F5EC';
      ctx.fillRect(0, 0, width, height);
      const scale = Math.max(
        width / loadedTicketArtwork.width,
        height / loadedTicketArtwork.height
      );
      const drawW = loadedTicketArtwork.width * scale;
      const drawH = loadedTicketArtwork.height * scale;
      ctx.drawImage(
        loadedTicketArtwork,
        (width - drawW) / 2,
        (height - drawH) / 2,
        drawW,
        drawH
      );
    } else {
      ctx.fillStyle = '#F8F5EC';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = '#26221F';
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 14, width - 28, height - 28);

      ctx.fillStyle = '#F05E1C';
      ctx.fillRect(14, 14, width - 28, 24);
      ctx.fillStyle = '#FFBA84';
      ctx.fillRect(14, 38, width - 28, 8);

      ctx.fillStyle = 'rgba(12, 12, 12, 0.72)';
      ctx.font = '600 22px "Cactus Classical Serif", "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('車票圖面預留區（ticket.png）', width / 2, 230);

      ctx.fillStyle = 'rgba(12, 12, 12, 0.48)';
      ctx.font = '400 15px "Cactus Classical Serif", "Noto Serif TC", serif';
      ctx.fillText('放入 /public/images/ticket.png 後自動套用', width / 2, 266);
    }

    if (isStamped || slideProgress >= 0.88) {
      ctx.save();
      ctx.translate(width / 2, STAMP_Y_POSITION);
      ctx.rotate(-0.015);
      ctx.fillStyle = '#231834';
      ctx.font = '700 50px "Cactus Classical Serif", "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(40, 20, 60, 0.35)';
      ctx.shadowBlur = 2;
      ctx.shadowOffsetX = 0.5;
      ctx.shadowOffsetY = 0.5;
      ctx.fillText(`- ${activeDateString} -`, 0, 0);
      ctx.restore();
    }
  }, [isOpen, forceClosed, activeDateString, isStamped, slideProgress, loadedTicketArtwork]);

  const completeStamp = useCallback(() => {
    setSlideProgress(1);
    setIsDraggingSlide(false);
    setIsStamped(true);
    setExportedMobileImageUrl(null);
    setStampFeedback(ui.feedbackSuccess(activeDateString));
    soundEngine.playMechanicalStamp();
  }, [activeDateString, ui]);

  const dragStartClientXRef = useRef(0);
  const dragStartProgressRef = useRef(0);

  const handleTicketPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasTicket) {
      soundEngine.playRejectBuzz();
      return;
    }
    if (isStamped) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingSlide(true);
    setStampFeedback(null);
    dragStartClientXRef.current = e.clientX;
    dragStartProgressRef.current = slideProgress;
    soundEngine.playSelectClick();
  };

  const handleTicketPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSlide || !hasTicket || isStamped) return;
    const deltaX = e.clientX - dragStartClientXRef.current;
    const nextProgress = Math.max(
      0,
      Math.min(1, dragStartProgressRef.current + deltaX / maxTravelPx)
    );
    setSlideProgress(nextProgress);

    if (nextProgress >= 0.92) completeStamp();
  };

  const handleTicketPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSlide) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDraggingSlide(false);

    if (slideProgress >= 0.88) {
      completeStamp();
    } else {
      setSlideProgress(0);
      setStampFeedback(ui.feedbackIncomplete);
    }
  };

  // 相容 iPhone Safari / Android 與桌面瀏覽器的車票下載函式
  const handleDownloadTicketPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    soundEngine.playSelectClick();

    const filename = `山線未眠 167_舊山線線上策展紀念車票_${activeDateString}.png`;
    const isMobile =
      typeof navigator !== 'undefined' &&
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    canvas.toBlob(async (blob) => {
      if (!blob) return;

      if (isMobile && typeof navigator !== 'undefined' && navigator.share) {
        try {
          const file = new File([blob], filename, { type: 'image/png' });
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: '《山線未眠 167》紀念車票',
            });
            setStampFeedback(ui.feedbackShare);
            return;
          }
        } catch (err) {
          if ((err as Error)?.name === 'AbortError') return;
        }
      }

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (isMobile) {
        setExportedMobileImageUrl(canvas.toDataURL('image/png'));
        setStampFeedback(ui.feedbackLongPress);
      }

      window.setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 15_000);
    }, 'image/png');
  };

  const handleResetStamp = () => {
    soundEngine.playRejectBuzz();
    setIsStamped(false);
    setSlideProgress(0);
    setStampFeedback(null);
    setExportedMobileImageUrl(null);
  };

  if (!isOpen || forceClosed || typeof document === 'undefined') return null;

  const displayRatio = isStamped ? 1 : slideProgress;
  const translateXPx = displayRatio * maxTravelPx;
  const fullTicketHeightPx = Math.round((TICKET_WIDTH_PX * 800) / 480);
  const isInsertedInMachine = isDraggingSlide && !isStamped;
  const currentTicketHeightPx = isInsertedInMachine
    ? VISIBLE_TICKET_HEIGHT_PX
    : fullTicketHeightPx;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dater-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-[#0C0C0C]/85 backdrop-blur-xs animate-stage-fade-in font-serif"
      onClick={handleClose}
    >
      <div
        className="theme-adaptive relative flex flex-col bg-[#FCFAF2] text-[#0C0C0C] w-full max-w-3xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh] overflow-hidden border-3 border-[#0B346E] shadow-2xl font-serif"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-2.5 bg-[#F05E1C] shrink-0" />
        <div className="h-1 bg-[#FFBA84] shrink-0" />

        <div className="shrink-0 flex items-start justify-between gap-3 px-5 sm:px-8 pt-4 pb-3 border-b border-[#0C0C0C]/15 bg-[#FCFAF2]">
          <div className="min-w-0">
            <p className="text-xs tracking-[0.16em] text-[#0B346E]">{ui.kicker}</p>
            <h2
              id="dater-modal-title"
              className="mt-1 text-xl sm:text-3xl tracking-[0.12em] text-[#0C0C0C] font-normal"
            >
              {ui.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={ui.closeAria}
            className="shrink-0 inline-flex items-center justify-center min-h-[40px] min-w-[40px] bg-[#FCFAF2] hover:bg-[#FFBA84]/30 text-[#0C0C0C] hover:text-[#F05E1C] transition-colors border border-[#0C0C0C]/20 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-8 py-5 sm:py-6 space-y-5">
          <p className="text-sm leading-[1.85] text-[#0C0C0C]/80 whitespace-pre-line">
            {ui.intro}
          </p>

          {!hasTicket && (
            <div className="p-3.5 bg-[#FFBA84]/15 border-l-3 border-[#F05E1C] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs leading-[1.75] text-[#0C0C0C]/85">
              <p>
                <span className="font-semibold text-[#F05E1C]">{ui.noTicketPrefix}</span>
                {ui.noTicketBody}
              </p>
              {onOpenTicketMachine && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectClick();
                    setForceClosed(true);
                    onOpenTicketMachine();
                  }}
                  className="shrink-0 self-start sm:self-center px-3.5 py-1.5 bg-[#0B346E] hover:bg-[#F05E1C] text-[#FCFAF2] text-xs tracking-[0.08em] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {ui.goMachineBtn}
                </button>
              )}
            </div>
          )}

          {/* 日期選擇 */}
          <div className="p-3.5 bg-[#0B346E]/5 border border-[#0B346E]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-semibold tracking-[0.14em] text-[#0B346E] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#F05E1C]" aria-hidden="true" />
              <span>{ui.stampDateLabel(activeDateString)}</span>
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDateType('historical');
                  setIsStamped(false);
                  setSlideProgress(0);
                  setStampFeedback(null);
                  setExportedMobileImageUrl(null);
                  soundEngine.playSelectClick();
                }}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm tracking-[0.08em] transition-colors cursor-pointer border ${
                  selectedDateType === 'historical'
                    ? 'bg-[#0B346E] text-[#FCFAF2] border-[#0B346E] font-medium'
                    : 'bg-[#FCFAF2] text-[#0C0C0C] border-[#0C0C0C]/25 hover:border-[#0B346E]'
                }`}
              >
                {ui.histDateBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDateType('today');
                  setIsStamped(false);
                  setSlideProgress(0);
                  setStampFeedback(null);
                  setExportedMobileImageUrl(null);
                  soundEngine.playSelectClick();
                }}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm tracking-[0.08em] transition-colors cursor-pointer border ${
                  selectedDateType === 'today'
                    ? 'bg-[#0B346E] text-[#FCFAF2] border-[#0B346E] font-medium'
                    : 'bg-[#FCFAF2] text-[#0C0C0C] border-[#0C0C0C]/25 hover:border-[#0B346E]'
                }`}
              >
                {ui.todayDateBtn(todayRocDate)}
              </button>
            </div>
          </div>

          {/* 軋日互動工作台 */}
          <div className="p-4 sm:p-5 border border-[#0C0C0C]/15 bg-[#0C0C0C]/5 space-y-3">
            <div className="flex items-center justify-between text-xs tracking-[0.08em]">
              <span className="text-[#0C0C0C]/80 flex items-center gap-1.5">
                <MoveRight className="w-4 h-4 text-[#F05E1C]" aria-hidden="true" />
                <span>
                  {isStamped
                    ? ui.stampedStatus(activeDateString)
                    : hasTicket
                      ? ui.slidePrompt
                      : ui.needTicketPrompt}
                </span>
              </span>

              {isStamped && (
                <button
                  type="button"
                  onClick={handleResetStamp}
                  className="inline-flex items-center gap-1 text-xs text-[#F05E1C] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{ui.resetBtn}</span>
                </button>
              )}
            </div>

            <div
              ref={stageRef}
              className="relative mx-auto w-full max-w-[460px] aspect-[4/3] overflow-hidden border border-[#0C0C0C]/20 select-none"
              style={{ perspective: '900px' }}
            >
              <ResilientImage
                src={DATER_MACHINE_IMAGE_ASSET}
                alt={ui.title}
                className="w-full h-full object-contain pointer-events-none"
                fallbackTitle={ui.title}
                fallbackSubtitle="/public/images/dater-machine.png"
              />

              {/* 可拖曳直式車票 */}
              <div
                role="slider"
                tabIndex={hasTicket ? 0 : -1}
                aria-label={ui.slidePrompt}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(displayRatio * 100)}
                aria-disabled={!hasTicket}
                onPointerDown={handleTicketPointerDown}
                onPointerMove={handleTicketPointerMove}
                onPointerUp={handleTicketPointerUp}
                onPointerCancel={handleTicketPointerUp}
                className={`absolute left-3 z-10 touch-none select-none transition-[height,transform] duration-200 ease-out ${
                  isDraggingSlide ? '!transition-[height] duration-150' : ''
                } ${
                  !hasTicket
                    ? 'opacity-50 cursor-not-allowed'
                    : isStamped
                      ? 'cursor-default'
                      : 'cursor-grab active:cursor-grabbing'
                }`}
                style={{
                  top: `${SLOT_TOP_PERCENT}%`,
                  width: `${TICKET_WIDTH_PX}px`,
                  height: `${currentTicketHeightPx}px`,
                  transform: `translate3d(${translateXPx}px, -50%, 0) rotateX(22deg) ${
                    isDraggingSlide ? 'translateY(-4px) scale(1.03)' : ''
                  }`,
                  transformStyle: 'preserve-3d',
                }}
              >
                <div
                  className={`relative w-full h-full border-x border-b border-[#26221F]/65 bg-[#F8F5EC] overflow-hidden transition-shadow duration-200 ${
                    isInsertedInMachine ? 'rounded-b-[2px]' : 'rounded-[2px] border-t'
                  } ${
                    isDraggingSlide
                      ? 'shadow-[0_12px_20px_rgba(12,12,12,0.38),0_2px_0_#C9BEA6]'
                      : 'shadow-[0_6px_12px_rgba(12,12,12,0.26),0_2px_0_#C9BEA6]'
                  }`}
                >
                  <div
                    className="absolute bottom-0 inset-x-0 rotate-180"
                    style={{ height: `${fullTicketHeightPx}px` }}
                  >
                    {customTicketUrl ? (
                      <img
                        src={customTicketUrl}
                        alt="紀念車票"
                        draggable={false}
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col justify-between bg-[#F8F5EC] text-[#26221F]">
                        <div>
                          <div className="h-2 bg-[#F05E1C]" />
                          <div className="h-1 bg-[#FFBA84]" />
                          <div className="px-1.5 pt-2 text-center space-y-0.5">
                            <p className="text-[8px] tracking-[0.12em] text-[#0B346E] font-semibold">
                              臺灣鐵路局
                            </p>
                            <p className="text-[10px] font-bold tracking-[0.08em]">
                              167次莒光
                            </p>
                            <p className="text-[9px] text-[#0C0C0C]/75">
                              臺北 → 勝興
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {isStamped && (
                      <div
                        className="pointer-events-none absolute inset-x-0 flex justify-center -translate-y-1/2"
                        style={{ top: `${(STAMP_Y_POSITION / 800) * 100}%` }}
                      >
                        <span className="-rotate-[0.8deg] whitespace-nowrap text-[10px] font-bold tracking-[0.04em] text-[#231834] drop-shadow-[0_0_1px_rgba(40,20,60,0.4)]">
                          - {activeDateString} -
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {!isStamped && hasTicket && (
                  <div className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap">
                    <span className="px-1.5 py-0.5 bg-[#0C0C0C]/80 text-[#FCFAF2] text-[10px] tracking-[0.1em]">
                      {isDraggingSlide ? ui.draggingHint : ui.idleHint}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

          {stampFeedback && (
            <div className="p-3 bg-[#FFBA84]/20 border border-[#FFBA84] text-xs font-medium text-[#0B346E] flex items-center gap-2 animate-notice-enter">
              <Check className="w-4 h-4 text-[#F05E1C] shrink-0" aria-hidden="true" />
              <span>{stampFeedback}</span>
            </div>
          )}

          {exportedMobileImageUrl && (
            <div className="flex flex-col items-center gap-2 p-4 bg-[#0C0C0C]/5 border border-[#0C0C0C]/15">
              <img
                src={exportedMobileImageUrl}
                alt={`山線未眠 167 紀念車票 ${activeDateString}`}
                className="w-full max-w-[220px] h-auto aspect-[480/800] shadow-md border border-[#0C0C0C]/25 bg-[#F8F5EC]"
              />
              <span className="text-xs text-[#0B346E]">{ui.longPressCaption}</span>
            </div>
          )}

          <div className="pt-4 border-t border-[#0C0C0C]/15 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-[#0C0C0C]/70 text-center sm:text-left">
                {isStamped ? (
                  <span className="text-[#0B346E] font-medium">{ui.readyMsg}</span>
                ) : (
                  <span>{ui.notReadyMsg}</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleDownloadTicketPNG}
                disabled={!isStamped}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-2.5 min-h-[46px] px-6 py-2.5 text-sm tracking-[0.14em] font-medium transition-all duration-200 cursor-pointer whitespace-nowrap shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05E1C] ${
                  isStamped
                    ? 'bg-[#F05E1C] text-[#FCFAF2] hover:bg-[#d85014] active:scale-98'
                    : 'bg-[#0C0C0C]/25 text-[#0C0C0C]/40 cursor-not-allowed border border-[#0C0C0C]/20 shadow-none'
                }`}
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{ui.downloadBtn}</span>
              </button>
            </div>

            {nextObject && (
              <div className="pt-4 border-t border-[#0C0C0C]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectClick();
                    setForceClosed(true);
                    onNavigateNext?.(nextObject.id);
                  }}
                  className="group inline-flex items-center justify-between sm:justify-start gap-2 min-h-[40px] px-4 py-2 border border-[#F05E1C]/45 bg-[#FFBA84]/12 hover:bg-[#F05E1C] text-[#0C0C0C] hover:text-[#FCFAF2] transition-colors cursor-pointer tracking-[0.08em]"
                >
                  <span>
                    {ui.nextStopPrefix}
                    <strong className="font-semibold">{nextObject.name}</strong>
                    {ui.nextStopSuffix}
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#F05E1C] group-hover:text-[#FCFAF2] group-hover:translate-x-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[40px] px-5 py-2 bg-[#0C0C0C] text-[#FCFAF2] hover:bg-[#F05E1C] transition-colors cursor-pointer tracking-[0.1em] shrink-0 self-end sm:self-auto"
                >
                  {ui.backToMap}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}