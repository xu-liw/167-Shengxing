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
import { ALL_EXHIBITION_OBJECTS, MAP_OBJECTS, MapObject } from '../data/exhibitionData';
import { useResolvedImage } from '../utils/assetResolver';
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

export function TicketDaterModal({
  isOpen,
  onClose,
  hasTicket = true,
  onOpenTicketMachine,
  onNavigateNext,
}: TicketDaterModalProps) {
  const [forceClosed, setForceClosed] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForceClosed(false);
    }
  }, [isOpen]);

  const handleClose = () => {
    setForceClosed(true);
    onClose();
  };

  const nextObject = useMemo(() => {
    const daterObj = MAP_OBJECTS.find(
      (item: MapObject) => item.id === 'dater-machine'
    );
    if (!daterObj?.nextStopId) return null;
    return (
      ALL_EXHIBITION_OBJECTS.find(
        (item: MapObject) => item.id === daterObj.nextStopId
      ) ?? null
    );
  }, []);

  const [selectedDateType, setSelectedDateType] = useState<'historical' | 'today'>('historical');
  const [isStamped, setIsStamped] = useState(false);
  const [stampFeedback, setStampFeedback] = useState<string | null>(null);

  // 由左至右滑動壓印狀態（0 ~ 1）
  const [slideProgress, setSlideProgress] = useState(0);
  const [isDraggingSlide, setIsDraggingSlide] = useState(false);
  const [trackTravelPx, setTrackTravelPx] = useState(0);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen || forceClosed) return;
    const measureTrack = () => {
      const el = trackRef.current;
      if (!el) return;
      // 軌道內扣掉左右各 4px 邊距與滑塊寬度 48px
      setTrackTravelPx(Math.max(0, el.clientWidth - 8 - 48));
    };
    measureTrack();
    window.addEventListener('resize', measureTrack);
    return () => window.removeEventListener('resize', measureTrack);
  }, [isOpen, forceClosed]);

  useEffect(() => {
    if (!isOpen || forceClosed) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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
  const activeDateDisplay = selectedDateType === 'historical' ? '87.09.23' : todayRocDate;

  // 渲染車票預覽（預留 ticket.png 圖面與日期鋼印位置）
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
      const offsetX = (width - drawW) / 2;
      const offsetY = (height - drawH) / 2;
      ctx.drawImage(loadedTicketArtwork, offsetX, offsetY, drawW, drawH);
    } else {
      // 車票圖面（ticket.png）尚未放入前的簡潔預留版面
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

    // 鋼印日期位置（依滑動進度或已壓印狀態呈現）
    const showStamp = isStamped || slideProgress >= 0.85;
    if (showStamp) {
      ctx.save();
      ctx.translate(width / 2, 650);
      ctx.rotate(-0.015);
      ctx.fillStyle = '#231834';
      ctx.font = '700 32px "Cactus Classical Serif", "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(40, 20, 60, 0.35)';
      ctx.shadowBlur = 2;
      ctx.shadowOffsetX = 0.5;
      ctx.shadowOffsetY = 0.5;
      ctx.fillText(`- ${activeDateString} -`, 0, 0);
      ctx.restore();
    } else {
      ctx.save();
      ctx.strokeStyle = 'rgba(240, 94, 28, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(width / 2 - 125, 616, 250, 48);
      ctx.fillStyle = 'rgba(240, 94, 28, 0.78)';
      ctx.font = '400 14px "Cactus Classical Serif", "Noto Serif TC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('【鋼印日期位置】', width / 2, 645);
      ctx.restore();
    }
  }, [isOpen, forceClosed, activeDateString, isStamped, slideProgress, loadedTicketArtwork]);

  const completeStamp = useCallback(() => {
    setSlideProgress(1);
    setIsDraggingSlide(false);
    setIsStamped(true);
    setStampFeedback(`已完成「${activeDateString}」鋼印壓印，可於下方下載紀念車票。`);
    soundEngine.playMechanicalStamp();
  }, [activeDateString]);

  const updateProgressFromClientX = useCallback((clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const knobWidth = 48;
    const usableWidth = Math.max(1, rect.width - 8 - knobWidth);
    const offset = Math.max(0, Math.min(usableWidth, clientX - rect.left - 4 - knobWidth / 2));
    const ratio = offset / usableWidth;
    setSlideProgress(ratio);
    return ratio;
  }, []);

  const handleSlidePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasTicket) {
      soundEngine.playRejectBuzz();
      return;
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingSlide(true);
    setStampFeedback(null);
    soundEngine.playSelectClick();

    const ratio = updateProgressFromClientX(e.clientX);
    if (ratio >= 0.92) {
      completeStamp();
    }
  };

  const handleSlidePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSlide || !hasTicket) return;
    const ratio = updateProgressFromClientX(e.clientX);
    if (ratio >= 0.92) {
      completeStamp();
    }
  };

  const handleSlidePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSlide) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDraggingSlide(false);
    const ratio = updateProgressFromClientX(e.clientX);
    if (ratio >= 0.85) {
      completeStamp();
    } else {
      setSlideProgress(0);
      setStampFeedback('請從左側一路滑動到右側完成壓印。');
    }
  };

  const handleDownloadTicketPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    soundEngine.playSelectClick();
    const link = document.createElement('a');
    link.download = `山線未眠 167_舊山線線上策展紀念車票_${activeDateString}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleResetStamp = () => {
    soundEngine.playSelectClick();
    setIsStamped(false);
    setSlideProgress(0);
    setStampFeedback(null);
  };

  if (!isOpen || forceClosed || typeof document === 'undefined') return null;

  const displayRatio = isStamped ? 1 : slideProgress;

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
        {/* 頂部莒光橘與暖杏票務雙色線 */}
        <div className="h-2.5 bg-[#F05E1C] shrink-0" />
        <div className="h-1 bg-[#FFBA84] shrink-0" />

        {/* 標題列 */}
        <div className="shrink-0 flex items-start justify-between gap-3 px-5 sm:px-8 pt-4 pb-3 border-b border-[#0C0C0C]/15 bg-[#FCFAF2]">
          <div className="min-w-0">
            <p className="text-xs tracking-[0.16em] text-[#0B346E]">
              勝興車站 · 日期壓印工作台
            </p>
            <h2
              id="dater-modal-title"
              className="mt-1 text-xl sm:text-3xl tracking-[0.12em] text-[#0C0C0C] font-normal"
            >
              台鐵鑄鐵軋日機
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="關閉軋日儀式"
            className="shrink-0 inline-flex items-center justify-center min-h-[40px] min-w-[40px] bg-[#FCFAF2] hover:bg-[#FFBA84]/30 text-[#0C0C0C] hover:text-[#F05E1C] transition-colors border border-[#0C0C0C]/20 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* 主內容區 */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-8 py-5 sm:py-6 space-y-6">
          {/* 精簡說明 */}
          <p className="text-sm leading-[1.85] text-[#0C0C0C]/80">
            選擇要壓印的日期後，由左至右滑動下方壓印軌跡，模擬鑄鐵軋日機將乘車日期壓印在紀念車票上。
          </p>

          {/* 尚未購票提示 */}
          {!hasTicket && (
            <div className="p-3.5 bg-[#FFBA84]/15 border-l-3 border-[#F05E1C] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs leading-[1.75] text-[#0C0C0C]/85">
              <p>
                <span className="font-semibold text-[#F05E1C]">尚未取得車票：</span>
                請先至售票機完成購票，再回來體驗左右滑動壓印。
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
                  前往售票機 →
                </button>
              )}
            </div>
          )}

          {/* 日期選擇列 */}
          <div className="p-3.5 bg-[#0B346E]/5 border border-[#0B346E]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-semibold tracking-[0.14em] text-[#0B346E] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#F05E1C]" aria-hidden="true" />
              <span>壓印日期：{activeDateDisplay}</span>
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDateType('historical');
                  setIsStamped(false);
                  setSlideProgress(0);
                  setStampFeedback(null);
                  soundEngine.playSelectClick();
                }}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm tracking-[0.08em] transition-colors cursor-pointer border ${
                  selectedDateType === 'historical'
                    ? 'bg-[#0B346E] text-[#FCFAF2] border-[#0B346E] font-medium'
                    : 'bg-[#FCFAF2] text-[#0C0C0C] border-[#0C0C0C]/25 hover:border-[#0B346E]'
                }`}
              >
                87.09.23（末班車當夜）
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDateType('today');
                  setIsStamped(false);
                  setSlideProgress(0);
                  setStampFeedback(null);
                  soundEngine.playSelectClick();
                }}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm tracking-[0.08em] transition-colors cursor-pointer border ${
                  selectedDateType === 'today'
                    ? 'bg-[#0B346E] text-[#FCFAF2] border-[#0B346E] font-medium'
                    : 'bg-[#FCFAF2] text-[#0C0C0C] border-[#0C0C0C]/25 hover:border-[#0B346E]'
                }`}
              >
                今日日期（{todayRocDate}）
              </button>
            </div>
          </div>

          {/* 中央：4:3 軋日機大圖 + 由左至右滑動壓印軌跡 */}
          <div className="p-4 sm:p-6 border border-[#0C0C0C]/15 bg-[#0C0C0C]/5 space-y-4">
            <div className="mx-auto w-full max-w-[420px] aspect-[4/3] overflow-hidden border border-[#0C0C0C]/20 bg-[#181512]">
              <ResilientImage
                src={DATER_MACHINE_IMAGE_ASSET}
                alt="台鐵鑄鐵軋日機"
                className="w-full h-full object-contain"
                fallbackTitle="台鐵鑄鐵軋日機"
                fallbackSubtitle="請放入 /public/images/dater-machine.png"
              />
            </div>

            {/* 由左至右滑動壓印軌跡 */}
            <div className="mx-auto w-full max-w-[420px] space-y-2">
              <div className="flex items-center justify-between text-xs tracking-[0.08em]">
                <span className="text-[#0C0C0C]/75 flex items-center gap-1.5">
                  <MoveRight className="w-4 h-4 text-[#F05E1C]" aria-hidden="true" />
                  <span>
                    {isStamped
                      ? '壓印完成'
                      : hasTicket
                        ? '由左至右滑動完成壓印'
                        : '需先購票才能滑動壓印'}
                  </span>
                </span>

                {isStamped && (
                  <button
                    type="button"
                    onClick={handleResetStamp}
                    className="inline-flex items-center gap-1 text-xs text-[#F05E1C] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>重新壓印</span>
                  </button>
                )}
              </div>

              <div
                ref={trackRef}
                role="slider"
                tabIndex={hasTicket ? 0 : -1}
                aria-label="由左至右滑動壓印日期"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(displayRatio * 100)}
                aria-disabled={!hasTicket}
                onPointerDown={handleSlidePointerDown}
                onPointerMove={handleSlidePointerMove}
                onPointerUp={handleSlidePointerUp}
                onPointerCancel={handleSlidePointerUp}
                className={`relative h-12 w-full border border-[#0C0C0C]/25 bg-[#FCFAF2] select-none touch-none overflow-hidden ${
                  hasTicket ? 'cursor-grab active:cursor-grabbing' : 'opacity-50 cursor-not-allowed'
                }`}
              >
                {/* 滑動進度底色 */}
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#FFBA84]/35"
                  style={{ width: `${displayRatio * 100}%` }}
                />

                {/* 軌跡提示文字 */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs tracking-[0.14em] text-[#0C0C0C]/55">
                  <span>
                    {isStamped
                      ? `已印上 ${activeDateString}`
                      : '滑動至最右側 →'}
                  </span>
                </div>

                {/* 可拖曳滑塊 */}
                <div
                  className={`pointer-events-none absolute top-1 bottom-1 left-1 w-12 flex items-center justify-center border border-[#FFBA84] shadow-sm ${
                    isStamped
                      ? 'bg-[#0B346E] text-[#FCFAF2]'
                      : 'bg-[#F05E1C] text-[#FCFAF2]'
                  } ${!isDraggingSlide ? 'transition-transform duration-200' : ''}`}
                  style={{
                    transform: `translateX(${displayRatio * trackTravelPx}px)`,
                  }}
                >
                  {isStamped ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>
              </div>
            </div>
          </div>

          {stampFeedback && (
            <div className="p-3 bg-[#FFBA84]/20 border border-[#FFBA84] text-xs font-medium text-[#0B346E] flex items-center gap-2 animate-notice-enter">
              <Check className="w-4 h-4 text-[#F05E1C] shrink-0" aria-hidden="true" />
              <span>{stampFeedback}</span>
            </div>
          )}

          {/* 車票預覽區（保留 ticket.png 位置） */}
          <div className="flex flex-col items-center">
            <div className="w-full max-w-[260px] sm:max-w-[280px]">
              <canvas
                ref={canvasRef}
                className="w-full h-auto aspect-[480/800] shadow-[0_12px_32px_rgba(12,12,12,0.22)] border border-[#0C0C0C]/25 bg-[#F8F5EC]"
              />
            </div>
          </div>

          {/* 下載與下一站動線 */}
          <div className="pt-5 border-t border-[#0C0C0C]/15 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-[#0C0C0C]/70 text-center sm:text-left">
                {isStamped ? (
                  <span className="text-[#0B346E] font-medium">
                    紀念車票已就緒，可下載儲存。
                  </span>
                ) : (
                  <span>完成左側至右側滑動壓印後即可下載紀念車票。</span>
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
                <span>下載紀念車票</span>
              </button>
            </div>

            {nextObject && (
              <div className="pt-4 border-t border-[#0C0C0C]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelectClick();
                    setForceClosed(true);
                    if (onNavigateNext) {
                      onNavigateNext(nextObject.id);
                    }
                  }}
                  className="group inline-flex items-center justify-between sm:justify-start gap-2 min-h-[40px] px-4 py-2 border border-[#F05E1C]/45 bg-[#FFBA84]/12 hover:bg-[#F05E1C] text-[#0C0C0C] hover:text-[#FCFAF2] transition-colors cursor-pointer tracking-[0.08em]"
                >
                  <span>
                    下一站，去看看<strong className="font-semibold">{nextObject.name}</strong>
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
                  返回地圖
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