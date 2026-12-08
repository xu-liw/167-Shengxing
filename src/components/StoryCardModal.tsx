import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, BookOpen, Footprints, X } from 'lucide-react';
import {
  ALL_EXHIBITION_OBJECTS,
  getLocalizedObject,
  MapObject,
} from '../data/exhibitionData';
import { LanguageCode, useLanguage } from '../utils/i18n';
import { soundEngine } from '../utils/soundEngine';
import { ResilientImage } from './ResilientImage';

interface StoryCardModalProps {
  object: MapObject | null;
  onClose: () => void;
  onNavigateNext?: (nextId: string) => void;
  isVisited?: boolean;
}

const MODAL_UI: Record<
  LanguageCode,
  {
    closeAria: string;
    walkingTipTitle: string;
    sourceLabel: string;
    nextStopPrefix: string;
    nextStopSuffix: string;
    backToMap: string;
  }
> = {
  zh: {
    closeAria: '關閉故事視窗',
    walkingTipTitle: '現代散步提示',
    sourceLabel: '參考資料：',
    nextStopPrefix: '下一站，去看看',
    nextStopSuffix: '',
    backToMap: '返回地圖',
  },
  en: {
    closeAria: 'Close story modal',
    walkingTipTitle: 'Modern Walking Tip',
    sourceLabel: 'Source: ',
    nextStopPrefix: 'Next stop: ',
    nextStopSuffix: '',
    backToMap: 'Back to Map',
  },
  ja: {
    closeAria: 'ストーリーを閉じる',
    walkingTipTitle: '現代の散策ヒント',
    sourceLabel: '参考文献：',
    nextStopPrefix: '次のスポット「',
    nextStopSuffix: '」へ',
    backToMap: 'マップに戻る',
  },
};

export function StoryCardModal({
  object,
  onClose,
  onNavigateNext,
  isVisited = false,
}: StoryCardModalProps) {
  const [lang] = useLanguage();
  const ui = MODAL_UI[lang];

  const [dismissedId, setDismissedId] = useState<string | null>(null);

  useEffect(() => {
    setDismissedId(null);
  }, [object?.id]);

  const handleClose = () => {
    soundEngine.playRejectBuzz();
    if (object) setDismissedId(object.id);
    onClose();
  };

  useEffect(() => {
    if (!object || dismissedId === object.id) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundEngine.playRejectBuzz();
        setDismissedId(object.id);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [object, dismissedId, onClose]);

  const localizedObject = useMemo(
    () => (object ? getLocalizedObject(object, lang) : null),
    [object, lang]
  );

  const nextObject = useMemo(() => {
    if (!object?.nextStopId) return null;
    const found =
      ALL_EXHIBITION_OBJECTS.find(
        (item: MapObject) => item.id === object.nextStopId
      ) ?? null;
    return found ? getLocalizedObject(found, lang) : null;
  }, [object?.nextStopId, lang]);

  if (!localizedObject || dismissedId === localizedObject.id || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-[#0C0C0C]/80 backdrop-blur-xs animate-stage-fade-in font-serif"
      onClick={handleClose}
    >
      <div
        className="theme-adaptive relative flex flex-col bg-[#FCFAF2] text-[#0C0C0C] w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[90dvh] overflow-hidden border-3 border-[#FFBA84] shadow-[0_20px_60px_rgba(0,0,0,0.6)] font-serif"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-2.5 bg-[#FFBA84] shrink-0" />
        <div className="h-1 bg-[#F05E1C] shrink-0" />

        {/* 檔案標頭與關閉列 */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-8 pt-4 pb-3 border-b border-[#0C0C0C]/15 bg-[#FCFAF2]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums tracking-[0.08em] text-[#0C0C0C]/75 min-w-0">
            {localizedObject.archiveNo && (
              <span className="text-[#F05E1C] font-semibold">
                {localizedObject.archiveNo}
              </span>
            )}
            {localizedObject.locationCode && (
              <>
                <span className="text-[#0C0C0C]/30">|</span>
                <span>{localizedObject.locationCode}</span>
              </>
            )}
            {localizedObject.categoryTag && (
              <>
                <span className="text-[#0C0C0C]/30">|</span>
                <span>{localizedObject.categoryTag}</span>
              </>
            )}
            {isVisited && (
              <span
                className="inline-block w-2 h-2 rounded-full bg-[#F05E1C] ml-1 shrink-0"
                aria-hidden="true"
              />
            )}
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

        {/* 內容滾動區 */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-8 py-5 sm:py-6">
          <h2
            id="story-modal-title"
            className="text-2xl sm:text-3xl tracking-[0.12em] text-[#0C0C0C] font-normal"
          >
            {localizedObject.name}
          </h2>
          {localizedObject.subtitle && (
            <p className="mt-1.5 text-sm sm:text-base tracking-[0.14em] text-[#F05E1C] font-medium">
              {localizedObject.subtitle}
            </p>
          )}

          <div className="mt-4 sm:mt-5 aspect-[4/3] w-full overflow-hidden border border-[#0C0C0C]/15 bg-[#1C1A18] shadow-sm relative">
            <ResilientImage
              src={localizedObject.image || ''}
              fallbackSrc={localizedObject.fallbackImage}
              alt={localizedObject.imageAlt || localizedObject.name}
              className="w-full h-full object-cover"
              fallbackTitle={localizedObject.name}
              fallbackSubtitle={localizedObject.kmMark || ''}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C0C0C]/60 via-transparent to-transparent"
            />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] tracking-[0.08em] text-[#FCFAF2]/90">
              <span>{localizedObject.locationCode || localizedObject.kmMark}</span>
              <span className="text-[#FFBA84]">{localizedObject.shortName}</span>
            </div>
          </div>

          <div className="mt-5 sm:mt-6 space-y-3.5">
            <p className="text-sm sm:text-base leading-[1.9] text-[#0C0C0C]/85">
              {localizedObject.story || localizedObject.detail}
            </p>
          </div>

          {localizedObject.walkingTip && (
            <div className="mt-6 p-4 bg-[#FFBA84]/15 border-l-3 border-[#F05E1C] rounded-none">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#F05E1C]">
                <Footprints className="w-4 h-4" aria-hidden="true" />
                <span>{ui.walkingTipTitle}</span>
              </div>
              <p className="mt-2 text-xs sm:text-sm leading-[1.8] text-[#0C0C0C]/85">
                {localizedObject.walkingTip}
              </p>
            </div>
          )}

          {localizedObject.source && (
            <div className="mt-6 pt-4 border-t border-[#0C0C0C]/15 flex items-start gap-2 text-xs text-[#0C0C0C]/60">
              <BookOpen className="w-3.5 h-3.5 text-[#F05E1C] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                <span className="text-[#0C0C0C]/80 font-medium">{ui.sourceLabel}</span>
                {localizedObject.source}
              </p>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-[#0C0C0C]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            {nextObject ? (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelectClick();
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
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={handleClose}
              className="min-h-[40px] px-5 py-2 bg-[#0C0C0C] text-[#FCFAF2] hover:bg-[#F05E1C] transition-colors cursor-pointer tracking-[0.1em] shrink-0 self-end sm:self-auto"
            >
              {ui.backToMap}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}