import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  HelpCircle,
  Layers,
  Move,
  RotateCcw,
  Stamp,
  TrainFront,
  X,
} from 'lucide-react';
import {
  ALL_EXHIBITION_OBJECTS,
  BLOCK_INSTRUMENT_DATA,
  BLOCK_SECTIONS,
  BlockSection,
  MAP_OBJECTS,
  MapObject,
  TRAIN_167_OBJECT,
} from '../data/exhibitionData';
import { PUBLIC_ASSETS } from '../utils/assetResolver';
import { soundEngine } from '../utils/soundEngine';
import { FireworksDurationMode, MapFireworksCanvas } from './MapFireworksCanvas';
import { MapIconImage } from './ResilientImage';
import { StoryCardModal } from './StoryCardModal';
import { TicketDaterModal } from './TicketDaterModal';

interface InteractiveMapProps {
  onSelectStation?: (stationId: string) => void;
  hasTicket?: boolean;
  onOpenTicketMachine?: () => void;
  activeModalId?: string | null;
  onOpenModal?: (modalId: string) => void;
  onCloseModal?: () => void;
}

const ROUTE_LENGTH_LANDSCAPE = 1800;
const ROUTE_LENGTH_PORTRAIT = 1100;
const TOTAL_EXPLORABLE_COUNT = 12; // 11 個沿線故事展品（不含軋日機）+ 莒光167次

let hasShownExploreOnboarding = false;

// 站務員復古提燈游標（暖光燈芯 + 莒光橘輪廓，熱點位於燈芯 16,12）
const LANTERN_CURSOR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
    <circle cx="16" cy="15" r="11" fill="rgba(255, 186, 132, 0.22)"/>
    <path d="M12 7 C12 4.2, 20 4.2, 20 7" fill="none" stroke="#FFBA84" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M10 9.5 L16 6.8 L22 9.5 Z" fill="#F05E1C" stroke="#FCFAF2" stroke-width="1" stroke-linejoin="round"/>
    <rect x="11.5" y="9.5" width="9" height="11" rx="1.5" fill="#FFF3D6" stroke="#26221F" stroke-width="1.2"/>
    <circle cx="16" cy="15" r="2.3" fill="#F05E1C"/>
    <line x1="14" y1="9.5" x2="14" y2="20.5" stroke="#26221F" stroke-width="0.9" opacity="0.65"/>
    <line x1="18" y1="9.5" x2="18" y2="20.5" stroke="#26221F" stroke-width="0.9" opacity="0.65"/>
    <rect x="10.5" y="20.5" width="11" height="2.6" rx="0.8" fill="#0B346E" stroke="#FCFAF2" stroke-width="0.9"/>
  </svg>`
);

// 滑過可互動展品／列車時的復古剪票鉗游標
const PUNCH_CURSOR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
    <circle cx="16" cy="16" r="12" fill="rgba(240, 94, 28, 0.2)"/>
    <circle cx="10.5" cy="9.5" r="3.2" fill="none" stroke="#FFBA84" stroke-width="1.7"/>
    <circle cx="21.5" cy="9.5" r="3.2" fill="none" stroke="#FFBA84" stroke-width="1.7"/>
    <path d="M12.5 12 L17.5 19.5 M19.5 12 L14.5 19.5" stroke="#FCFAF2" stroke-width="2" stroke-linecap="round"/>
    <rect x="12.5" y="19" width="7" height="5.5" rx="1" fill="#F05E1C" stroke="#FCFAF2" stroke-width="1"/>
  </svg>`
);

const ROUTE_MILESTONES = [
  { t: 0.0, label: '三義車站' },
  { t: 0.36, label: '勝興車站' },
  { t: 0.7, label: '泰安車站' },
  { t: 0.86, label: '后里車站' },
  { t: 1.0, label: '豐原車站' },
] as const;

function getTrackCrossPercent(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 50 + Math.sin(clamped * Math.PI * 2) * 3.5 * Math.sin(clamped * Math.PI);
}

export function InteractiveMap({
  onSelectStation,
  hasTicket = true,
  onOpenTicketMachine,
  activeModalId = null,
  onOpenModal,
  onCloseModal,
}: InteractiveMapProps) {
  const [objects, setObjects] = useState<MapObject[]>(() =>
    JSON.parse(JSON.stringify(MAP_OBJECTS))
  );

  // 僅保存在當次記憶體中，重新整理網頁即自動歸零清空
  const [visitedIds, setVisitedIds] = useState<string[]>([]);
  const [fireworksState, setFireworksState] = useState<{
    key: number;
    mode: FireworksDurationMode;
  }>({ key: 0, mode: 'standard' });

  const hasCelebratedAllVisitedRef = useRef<boolean>(false);

  useEffect(() => {
    const handleTriggerFireworks = () => {
      setFireworksState((prev) => ({ key: prev.key + 1, mode: 'standard' }));
    };
    window.addEventListener('trigger-map-fireworks', handleTriggerFireworks);
    return () => window.removeEventListener('trigger-map-fireworks', handleTriggerFireworks);
  }, []);

  useEffect(() => {
    if (visitedIds.length >= TOTAL_EXPLORABLE_COUNT && !hasCelebratedAllVisitedRef.current) {
      hasCelebratedAllVisitedRef.current = true;
      const timer = window.setTimeout(() => {
        setFireworksState((prev) => ({ key: prev.key + 1, mode: 'finale' }));
      }, 350);
      return () => window.clearTimeout(timer);
    }
  }, [visitedIds.length]);

  const markAsVisited = useCallback((id: string) => {
    if (!id || id === 'dater-machine') return;
    setVisitedIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      window.dispatchEvent(new CustomEvent('shengxing-visited-updated', { detail: next }));
      return next;
    });
  }, []);

  // 破曉進度（0 = 深夜繁星，1 = 山嵐晨霧與暖橘曙光）
  const dawnProgress = useMemo(() => {
    return Math.min(1, visitedIds.length / TOTAL_EXPLORABLE_COUNT);
  }, [visitedIds.length]);

  const [isLandscape, setIsLandscape] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth > window.innerHeight;
    }
    return true;
  });

  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? Math.max(480, window.innerHeight - 64) : 720,
  }));

  const [scrollProgress, setScrollProgress] = useState<number>(0.36);

  const [isDebugMode, setIsDebugMode] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const [localModalId, setLocalModalId] = useState<string | null>(null);
  const resolvedModalId = onOpenModal ? activeModalId : localModalId;

  const openModalById = useCallback(
    (id: string) => {
      markAsVisited(id);
      if (onOpenModal) {
        onOpenModal(id);
      } else {
        setLocalModalId(id);
      }
    },
    [onOpenModal, markAsVisited]
  );

  const closeActiveModal = useCallback(() => {
    if (onCloseModal) {
      onCloseModal();
    } else {
      setLocalModalId(null);
    }
  }, [onCloseModal]);

  const isDaterOpen = resolvedModalId === 'dater-machine';
  const activeStoryObject: MapObject | null = useMemo(() => {
    if (!resolvedModalId || resolvedModalId === 'dater-machine') return null;
    if (resolvedModalId === TRAIN_167_OBJECT.id) return TRAIN_167_OBJECT;
    if (resolvedModalId === BLOCK_INSTRUMENT_DATA.id) return BLOCK_INSTRUMENT_DATA;
    return objects.find((item) => item.id === resolvedModalId) ?? null;
  }, [resolvedModalId, objects]);

  useEffect(() => {
    if (resolvedModalId) {
      markAsVisited(resolvedModalId);
    }
  }, [resolvedModalId, markAsVisited]);

  const [currentSectionIndex, setCurrentSectionIndex] = useState<number>(1);
  const prevSectionIndexRef = useRef<number>(1);
  const hasInitializedScrollRef = useRef<boolean>(false);

  const [showNorthHint, setShowNorthHint] = useState<boolean>(true);
  const [showSouthHint, setShowSouthHint] = useState<boolean>(true);
  const introHintTimerRef = useRef<number | null>(null);
  const lastScrollProgressRef = useRef<number>(0.36);
  const ignoreDirectionScrollRef = useRef<boolean>(true);
  const ignoreDirectionTimerRef = useRef<number | null>(null);
  const isUserInteractingRef = useRef<boolean>(false);

  const [onboardingPhase, setOnboardingPhase] = useState<'hidden' | 'entering' | 'visible' | 'leaving'>(
    () => (hasShownExploreOnboarding ? 'hidden' : 'entering')
  );
  const onboardingTimersRef = useRef<number[]>([]);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(pointer: coarse)').matches ?? false;
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const activeRouteRef = useRef<HTMLDivElement | null>(null);
  const trainButtonRef = useRef<HTMLButtonElement | null>(null);
  const trainOverlayRef = useRef<HTMLDivElement | null>(null);

  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });

  const activeBlockSection: BlockSection = useMemo(() => {
    return BLOCK_SECTIONS[currentSectionIndex] || BLOCK_SECTIONS[1];
  }, [currentSectionIndex]);

  const halfW = viewportSize.width / 2;
  const halfH = viewportSize.height / 2;

  const canvasWidth = isLandscape
    ? ROUTE_LENGTH_LANDSCAPE + viewportSize.width
    : viewportSize.width;
  const canvasHeight = isLandscape
    ? viewportSize.height
    : ROUTE_LENGTH_PORTRAIT + viewportSize.height;

  const syncTrainDomPosition = useCallback((t: number, landscape: boolean) => {
    const container = scrollContainerRef.current;
    const trainBtn = trainButtonRef.current;
    const overlay = trainOverlayRef.current;
    if (!container || !trainBtn) return;

    const w = container.clientWidth;
    const h = container.clientHeight;
    if (overlay) {
      overlay.style.width = `${w}px`;
      overlay.style.height = `${h}px`;
    }

    const crossFrac = getTrackCrossPercent(t) / 100;
    if (landscape) {
      trainBtn.style.left = `${w / 2}px`;
      trainBtn.style.top = `${crossFrac * h}px`;
    } else {
      trainBtn.style.left = `${crossFrac * w}px`;
      trainBtn.style.top = `${h / 2}px`;
    }
  }, []);

  useLayoutEffect(() => {
    const container = scrollContainerRef.current;
    const updateSize = () => {
      const nextLandscape = window.innerWidth > window.innerHeight;
      setIsLandscape(nextLandscape);
      setIsTouchDevice(window.matchMedia?.('(pointer: coarse)').matches ?? false);

      if (container) {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || Math.max(480, window.innerHeight - 64);
        setViewportSize({ width: w, height: h });

        const rawT = nextLandscape
          ? container.scrollLeft / ROUTE_LENGTH_LANDSCAPE
          : container.scrollTop / ROUTE_LENGTH_PORTRAIT;
        const clampedT = Math.max(0, Math.min(1, rawT));
        syncTrainDomPosition(clampedT, nextLandscape);
      }
    };

    updateSize();
    const observer =
      typeof ResizeObserver !== 'undefined' && container
        ? new ResizeObserver(() => updateSize())
        : null;
    if (observer && container) {
      observer.observe(container);
    }
    window.addEventListener('resize', updateSize);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [syncTrainDomPosition]);

  const clearOnboardingTimers = useCallback(() => {
    onboardingTimersRef.current.forEach((id) => window.clearTimeout(id));
    onboardingTimersRef.current = [];
  }, []);

  useEffect(() => {
    if (hasShownExploreOnboarding) {
      setOnboardingPhase('hidden');
      return;
    }

    hasShownExploreOnboarding = true;

    const enterTimer = window.setTimeout(() => {
      setOnboardingPhase('visible');
    }, 200);

    const leaveTimer = window.setTimeout(() => {
      setOnboardingPhase('leaving');
    }, 6200);

    const hideTimer = window.setTimeout(() => {
      setOnboardingPhase('hidden');
    }, 6900);

    onboardingTimersRef.current = [enterTimer, leaveTimer, hideTimer];

    return () => {
      clearOnboardingTimers();
    };
  }, [clearOnboardingTimers]);

  const dismissOnboarding = useCallback(() => {
    clearOnboardingTimers();
    setOnboardingPhase('leaving');
    const hideTimer = window.setTimeout(() => {
      setOnboardingPhase('hidden');
    }, 500);
    onboardingTimersRef.current = [hideTimer];
  }, [clearOnboardingTimers]);

  const toggleOnboardingGuide = useCallback(() => {
    soundEngine.playSelectClick();
    if (onboardingPhase === 'visible' || onboardingPhase === 'entering') {
      dismissOnboarding();
      return;
    }
    clearOnboardingTimers();
    hasShownExploreOnboarding = true;
    setOnboardingPhase('entering');
    const enterTimer = window.setTimeout(() => {
      setOnboardingPhase('visible');
    }, 20);
    onboardingTimersRef.current = [enterTimer];
  }, [onboardingPhase, clearOnboardingTimers, dismissOnboarding]);

  useEffect(() => {
    setShowNorthHint(true);
    setShowSouthHint(true);
    ignoreDirectionScrollRef.current = true;
    isUserInteractingRef.current = false;

    if (introHintTimerRef.current !== null) {
      window.clearTimeout(introHintTimerRef.current);
    }
    introHintTimerRef.current = window.setTimeout(() => {
      setShowNorthHint(false);
      setShowSouthHint(false);
      introHintTimerRef.current = null;
    }, 4000);

    return () => {
      if (introHintTimerRef.current !== null) {
        window.clearTimeout(introHintTimerRef.current);
        introHintTimerRef.current = null;
      }
      if (ignoreDirectionTimerRef.current !== null) {
        window.clearTimeout(ignoreDirectionTimerRef.current);
        ignoreDirectionTimerRef.current = null;
      }
    };
  }, []);

  const scrollToProgress = useCallback(
    (targetT: number, smooth = true) => {
      const container = scrollContainerRef.current;
      if (!container) return;
      const clampedT = Math.max(0, Math.min(1, targetT));

      if (isLandscape) {
        container.scrollTo({
          left: Math.round(clampedT * ROUTE_LENGTH_LANDSCAPE),
          behavior: smooth ? 'smooth' : 'auto',
        });
      } else {
        container.scrollTo({
          top: Math.round(clampedT * ROUTE_LENGTH_PORTRAIT),
          behavior: smooth ? 'smooth' : 'auto',
        });
      }
    },
    [isLandscape]
  );

  const centerOnShengxing = useCallback(
    (smooth = true) => {
      const shengxingT = 0.36;
      ignoreDirectionScrollRef.current = true;
      isUserInteractingRef.current = false;
      if (ignoreDirectionTimerRef.current !== null) {
        window.clearTimeout(ignoreDirectionTimerRef.current);
      }

      scrollToProgress(shengxingT, smooth);

      setScrollProgress(shengxingT);
      lastScrollProgressRef.current = shengxingT;
      prevSectionIndexRef.current = 1;
      setCurrentSectionIndex(1);
      syncTrainDomPosition(shengxingT, isLandscape);

      ignoreDirectionTimerRef.current = window.setTimeout(
        () => {
          ignoreDirectionScrollRef.current = false;
          ignoreDirectionTimerRef.current = null;
        },
        smooth ? 750 : 500
      );
    },
    [isLandscape, scrollToProgress, syncTrainDomPosition]
  );

  const handleNavigateNextObject = useCallback(
    (nextId: string) => {
      const targetObj = ALL_EXHIBITION_OBJECTS.find(
        (item: MapObject) => item.id === nextId
      );
      if (targetObj) {
        const targetT = isLandscape
          ? targetObj.landscapePos.x / 100
          : targetObj.portraitPos.y / 100;
        scrollToProgress(targetT, true);
        if (onSelectStation) {
          onSelectStation(targetObj.id);
        }
      }
      openModalById(nextId);
    },
    [isLandscape, scrollToProgress, onSelectStation, openModalById]
  );

  useLayoutEffect(() => {
    centerOnShengxing(false);
    hasInitializedScrollRef.current = true;
  }, [isLandscape, centerOnShengxing]);

  useEffect(() => {
    const handleCenterEvent = () => {
      centerOnShengxing(true);
    };
    window.addEventListener('center-shengxing', handleCenterEvent);
    return () => window.removeEventListener('center-shengxing', handleCenterEvent);
  }, [centerOnShengxing]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const markUserInteracting = () => {
      isUserInteractingRef.current = true;
    };

    const handleWheel = (e: WheelEvent) => {
      markUserInteracting();
      if (hasInitializedScrollRef.current && ignoreDirectionScrollRef.current) {
        ignoreDirectionScrollRef.current = false;
        if (ignoreDirectionTimerRef.current !== null) {
          window.clearTimeout(ignoreDirectionTimerRef.current);
          ignoreDirectionTimerRef.current = null;
        }
      }
      if (!isLandscape) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        container.scrollLeft += e.deltaY * 1.15;
      }
    };

    const handleTouchMove = () => {
      markUserInteracting();
      if (hasInitializedScrollRef.current && ignoreDirectionScrollRef.current) {
        ignoreDirectionScrollRef.current = false;
        if (ignoreDirectionTimerRef.current !== null) {
          window.clearTimeout(ignoreDirectionTimerRef.current);
          ignoreDirectionTimerRef.current = null;
        }
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('touchmove', handleTouchMove, { passive: true });
    return () => {
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('touchmove', handleTouchMove);
    };
  }, [isLandscape]);

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const rawT = isLandscape
      ? container.scrollLeft / ROUTE_LENGTH_LANDSCAPE
      : container.scrollTop / ROUTE_LENGTH_PORTRAIT;
    const clampedT = Math.max(0, Math.min(1, rawT));
    const percent = clampedT * 100;

    syncTrainDomPosition(clampedT, isLandscape);
    setScrollProgress(clampedT);

    if (
      hasInitializedScrollRef.current &&
      (!ignoreDirectionScrollRef.current || isUserInteractingRef.current)
    ) {
      const delta = clampedT - lastScrollProgressRef.current;
      if (Math.abs(delta) > 0.003) {
        if (introHintTimerRef.current !== null) {
          window.clearTimeout(introHintTimerRef.current);
          introHintTimerRef.current = null;
        }
        if (delta > 0) {
          setShowNorthHint(true);
          setShowSouthHint(false);
        } else {
          setShowNorthHint(false);
          setShowSouthHint(true);
        }
        lastScrollProgressRef.current = clampedT;
      }
    } else {
      lastScrollProgressRef.current = clampedT;
    }

    const matchedSecIdx = BLOCK_SECTIONS.findIndex((sec) => {
      const range = isLandscape ? sec.rangeLandscape : sec.rangePortrait;
      return percent >= range[0] && percent < range[1];
    });

    if (matchedSecIdx !== -1 && matchedSecIdx !== prevSectionIndexRef.current) {
      prevSectionIndexRef.current = matchedSecIdx;
      setCurrentSectionIndex(matchedSecIdx);
      if (hasInitializedScrollRef.current) {
        soundEngine.playBlockBell();
      }
    }
  }, [isLandscape, syncTrainDomPosition]);

  const handleContainerMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDebugMode || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('[data-map-interactive="true"]')) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    isUserInteractingRef.current = true;
    if (hasInitializedScrollRef.current && ignoreDirectionScrollRef.current) {
      ignoreDirectionScrollRef.current = false;
      if (ignoreDirectionTimerRef.current !== null) {
        window.clearTimeout(ignoreDirectionTimerRef.current);
        ignoreDirectionTimerRef.current = null;
      }
    }

    isPanningRef.current = true;
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop,
    };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isPanningRef.current || !scrollContainerRef.current) return;
      if (isLandscape) {
        const dx = moveEvent.clientX - panStartRef.current.x;
        scrollContainerRef.current.scrollLeft = panStartRef.current.scrollLeft - dx;
      } else {
        const dy = moveEvent.clientY - panStartRef.current.y;
        scrollContainerRef.current.scrollTop = panStartRef.current.scrollTop - dy;
      }
    };

    const handleMouseUp = () => {
      isPanningRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setIsDebugMode((prev) => !prev);
        soundEngine.playSelectClick();
      } else if (e.key === 'Escape') {
        if (isDebugMode && !activeStoryObject && !isDaterOpen) {
          setIsDebugMode(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDebugMode, activeStoryObject, isDaterOpen]);

  const handlePointerDown = (e: React.PointerEvent, objId: string) => {
    if (!isDebugMode) return;
    e.stopPropagation();
    e.preventDefault();
    setDraggingId(objId);

    const routeBox = activeRouteRef.current;
    if (!routeBox) return;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const rect = routeBox.getBoundingClientRect();
      const rawX = ((moveEvent.clientX - rect.left) / rect.width) * 100;
      const rawY = ((moveEvent.clientY - rect.top) / rect.height) * 100;

      const clampedX = Math.round(Math.max(0, Math.min(100, rawX)) * 10) / 10;
      const clampedY = Math.round(Math.max(5, Math.min(95, rawY)) * 10) / 10;

      setObjects((prev) =>
        prev.map((item) => {
          if (item.id !== objId) return item;
          if (isLandscape) {
            return { ...item, landscapePos: { x: clampedX, y: clampedY } };
          }
          return { ...item, portraitPos: { x: clampedX, y: clampedY } };
        })
      );
    };

    const handlePointerUp = () => {
      setDraggingId(null);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleCopyJSON = async () => {
    soundEngine.playSelectClick();
    const jsonString = JSON.stringify(objects, null, 2);
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopyFeedback('✓ 座標 JSON 已複製到剪貼簿！');
    } catch {
      setCopyFeedback('無法自動寫入剪貼簿，請於控制台查看。');
      console.log('Updated MAP_OBJECTS JSON:', jsonString);
    }
    setTimeout(() => setCopyFeedback(null), 3000);
  };

  const handleResetCoordinates = () => {
    soundEngine.playSelectClick();
    setObjects(JSON.parse(JSON.stringify(MAP_OBJECTS)));
    setCopyFeedback('已重設為預設座標');
    setTimeout(() => setCopyFeedback(null), 2500);
  };

  const handleTrainClick = () => {
    soundEngine.playTrainWhistle();
    openModalById(TRAIN_167_OBJECT.id);
  };

  const trackGeometry = useMemo(() => {
    const steps = 200;
    const activePoints: string[] = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const crossFrac = getTrackCrossPercent(t) / 100;
      if (isLandscape) {
        const px = halfW + t * ROUTE_LENGTH_LANDSCAPE;
        const py = crossFrac * canvasHeight;
        activePoints.push(`${px.toFixed(2)},${py.toFixed(2)}`);
      } else {
        const px = crossFrac * canvasWidth;
        const py = halfH + t * ROUTE_LENGTH_PORTRAIT;
        activePoints.push(`${px.toFixed(2)},${py.toFixed(2)}`);
      }
    }

    const activePathD = `M ${activePoints.join(' L ')}`;

    const northExtensionD = isLandscape
      ? `M 0,${(canvasHeight * 0.5).toFixed(2)} L ${halfW.toFixed(2)},${(canvasHeight * 0.5).toFixed(2)}`
      : `M ${(canvasWidth * 0.5).toFixed(2)},0 L ${(canvasWidth * 0.5).toFixed(2)},${halfH.toFixed(2)}`;

    const southExtensionD = isLandscape
      ? `M ${(halfW + ROUTE_LENGTH_LANDSCAPE).toFixed(2)},${(canvasHeight * 0.5).toFixed(2)} L ${canvasWidth.toFixed(2)},${(canvasHeight * 0.5).toFixed(2)}`
      : `M ${(canvasWidth * 0.5).toFixed(2)},${(halfH + ROUTE_LENGTH_PORTRAIT).toFixed(2)} L ${(canvasWidth * 0.5).toFixed(2)},${canvasHeight.toFixed(2)}`;

    const milestonePoints = ROUTE_MILESTONES.map((m) => {
      const crossFrac = getTrackCrossPercent(m.t) / 100;
      return isLandscape
        ? { x: halfW + m.t * ROUTE_LENGTH_LANDSCAPE, y: crossFrac * canvasHeight, label: m.label }
        : { x: crossFrac * canvasWidth, y: halfH + m.t * ROUTE_LENGTH_PORTRAIT, label: m.label };
    });

    return { activePathD, northExtensionD, southExtensionD, milestonePoints };
  }, [isLandscape, halfW, halfH, canvasWidth, canvasHeight]);

  const trainCrossPx =
    (getTrackCrossPercent(scrollProgress) / 100) * (isLandscape ? canvasHeight : canvasWidth);

  const isTrainVisited = visitedIds.includes(TRAIN_167_OBJECT.id);

  // 三階段區間判斷：只有滑到該區段時才觸發「從右向左漸淡入」，離開後「由左至右淡出」
  const isNorthZoneActive = scrollProgress >= 0.0 && scrollProgress < 0.25;
  const isCenterZoneActive = scrollProgress >= 0.25 && scrollProgress < 0.62;
  const isSouthZoneActive = scrollProgress >= 0.62 && scrollProgress <= 1.0;

  // 清晨來臨時星點完全退場（1 -> 0），經緯網格與流星也隨之淡出
  const starOpacity = Math.max(0, 1 - dawnProgress * 1.15);
  const gridOpacity = Math.max(0.18, 1 - dawnProgress * 0.82);

  return (
    <div className="relative w-full h-full bg-[#040617] text-[#FCFAF2] overflow-hidden select-none font-serif">
      {/* 連點 5 下 Navbar 標題或全探索完成時觸發的質感煙火彩蛋 */}
      <MapFireworksCanvas triggerKey={fireworksState.key} mode={fireworksState.mode} />

      {/* 電腦版提燈游標與可互動展品剪票鉗游標樣式 */}
      <style>{`
        @media (hover: hover) and (pointer: fine) {
          .lantern-map-stage {
            cursor: url("data:image/svg+xml;utf8,${LANTERN_CURSOR_SVG}") 16 12, grab;
          }
          .lantern-map-stage:active {
            cursor: url("data:image/svg+xml;utf8,${LANTERN_CURSOR_SVG}") 16 12, grabbing;
          }
          .lantern-map-stage [data-map-interactive="true"],
          .lantern-map-stage [data-map-interactive="true"] button {
            cursor: url("data:image/svg+xml;utf8,${PUNCH_CURSOR_SVG}") 16 12, pointer;
          }
        }
        @keyframes morningMistDrift {
          0%, 100% {
            transform: translate3d(0%, 0%, 0) scale(1);
          }
          50% {
            transform: translate3d(-1.5%, 1%, 0) scale(1.03);
          }
        }
      `}</style>

      {/* ================= FLOATING TOP-LEFT MAP GUIDE BUTTON ('?') ================= */}
      <button
        type="button"
        onClick={toggleOnboardingGuide}
        aria-expanded={onboardingPhase === 'visible' || onboardingPhase === 'entering'}
        aria-label="開啟地圖導覽指南"
        title="地圖導覽指南"
        className={`absolute top-4 left-4 z-30 inline-flex items-center justify-center w-8 h-8 rounded-full backdrop-blur-md border shadow-lg transition-all cursor-pointer hover:scale-105 active:scale-95 ${
          onboardingPhase === 'visible' || onboardingPhase === 'entering'
            ? 'bg-[#F05E1C] border-[#FFBA84] text-[#FCFAF2]'
            : 'bg-[#040617]/80 hover:bg-[#F05E1C] border-[#FCFAF2]/20 text-[#FFBA84] hover:text-[#FCFAF2]'
        }`}
      >
        <HelpCircle className="w-4 h-4" aria-hidden="true" />
      </button>

      {/* ================= FLOATING LIGHTWEIGHT CENTER SHENGXING BUTTON ================= */}
      <button
        type="button"
        onClick={() => {
          centerOnShengxing(true);
          soundEngine.playSelectClick();
        }}
        className="absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#040617]/80 hover:bg-[#F05E1C] text-[#FCFAF2] text-xs tracking-wider backdrop-blur-md border border-[#FCFAF2]/20 shadow-lg transition-all cursor-pointer hover:scale-105 active:scale-95"
        title="視角立即置中勝興車站"
      >
        <RotateCcw className="w-3.5 h-3.5 text-[#FFBA84]" aria-hidden="true" />
        <span>置中勝興</span>
      </button>

      {/* ================= DEBUG MODE FLOATING BANNER ================= */}
      {isDebugMode && (
        <div className="absolute top-4 left-14 z-30 px-3.5 py-2 bg-[#FFBA84] text-[#0C0C0C] border border-[#0C0C0C]/40 rounded shadow-xl flex items-center gap-2.5 text-xs animate-notice-enter">
          <div className="flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 text-[#0B346E]" aria-hidden="true" />
            <span className="font-semibold">[DEBUG 拖曳模式]</span>
            <span className="text-[11px] text-[#0C0C0C]/75">
              {isLandscape ? '橫式' : '直式'}
            </span>
          </div>

          {copyFeedback && (
            <span className="text-[#0B346E] font-semibold text-[11px]">
              {copyFeedback}
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyJSON}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0C0C0C] text-[#FCFAF2] hover:bg-[#0B346E] transition-colors rounded text-[11px] cursor-pointer"
            >
              <Copy className="w-3 h-3" aria-hidden="true" />
              <span>複製 JSON</span>
            </button>
            <button
              type="button"
              onClick={handleResetCoordinates}
              className="px-2 py-1 border border-[#0C0C0C]/40 hover:bg-[#0C0C0C]/10 transition-colors rounded text-[11px] cursor-pointer"
            >
              重設
            </button>
            <button
              type="button"
              onClick={() => setIsDebugMode(false)}
              className="px-1.5 py-0.5 text-[#0C0C0C]/65 hover:text-[#0C0C0C] cursor-pointer font-bold"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* ================= DIRECTION INDICATORS AT VIEWPORT EDGES ================= */}
      {isLandscape ? (
        <>
          <div
            aria-hidden={!showNorthHint}
            className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 z-20 px-2 py-3 bg-[#040617]/85 backdrop-blur-xs border border-[#FCFAF2]/15 text-[11px] tracking-[0.16em] text-[#FFBA84] writing-vertical-rl flex items-center justify-center transition-opacity duration-700 ease-out ${
              showNorthHint ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span>← 北 · 三義起點</span>
          </div>
          <div
            aria-hidden={!showSouthHint}
            className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 z-20 px-2 py-3 bg-[#040617]/85 backdrop-blur-xs border border-[#FCFAF2]/15 text-[11px] tracking-[0.16em] text-[#FFBA84] writing-vertical-rl flex items-center justify-center transition-opacity duration-700 ease-out ${
              showSouthHint ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span>南 · 豐原終點 →</span>
          </div>
        </>
      ) : (
        <>
          <div
            aria-hidden={!showNorthHint}
            className={`pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20 px-3 py-1 bg-[#040617]/85 backdrop-blur-xs border border-[#FCFAF2]/15 text-[11px] tracking-[0.16em] text-[#FFBA84] whitespace-nowrap transition-opacity duration-700 ease-out ${
              showNorthHint ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span>↑ 北 · 三義起點</span>
          </div>
          <div
            aria-hidden={!showSouthHint}
            className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 bg-[#040617]/85 backdrop-blur-xs border border-[#FCFAF2]/15 text-[11px] tracking-[0.16em] text-[#FFBA84] whitespace-nowrap transition-opacity duration-700 ease-out ${
              showSouthHint ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <span>↓ 南 · 豐原終點</span>
          </div>
        </>
      )}

      {/* ================= FIRST-VISIT EXPLORATION ONBOARDING DIALOG ================= */}
      {onboardingPhase !== 'hidden' && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 z-40 w-[min(90vw,360px)] sm:w-[min(86vw,420px)] bg-[#040617]/92 backdrop-blur-md border border-[#FFBA84]/50 text-[#FCFAF2] shadow-[0_14px_40px_rgba(0,0,0,0.8)] transition-all duration-700 ease-out ${
            isLandscape ? 'top-5' : 'top-14'
          } ${
            onboardingPhase === 'visible'
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 -translate-y-2 pointer-events-none'
          }`}
        >
          <div className="h-[2px] bg-[#F05E1C]" />
          <div className="px-4 py-3 flex items-start gap-3">
            <HelpCircle className="w-4 h-4 text-[#FFBA84] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs sm:text-[13px] leading-[1.7] tracking-[0.06em] text-[#FCFAF2]">
                {!isLandscape || isTouchDevice
                  ? '上下滑動畫面，沿著舊山線探索沿途風景。'
                  : '滑動滑鼠滾輪或拖曳畫面，沿著舊山線探索沿途風景。'}
              </p>
              <p className="text-[11px] sm:text-xs leading-[1.65] tracking-[0.05em] text-[#FFBA84]/90">
                點擊站牌與物件，發掘歷史故事與小彩蛋！
              </p>
            </div>
            <button
              type="button"
              onClick={dismissOnboarding}
              aria-label="關閉探索提示"
              className="shrink-0 inline-flex items-center justify-center w-6 h-6 text-[#FCFAF2]/55 hover:text-[#FFBA84] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* ================= ⑫ CENTERED MOVING TRAIN ================= */}
      <div
        ref={trainOverlayRef}
        className="pointer-events-none absolute top-0 left-0 z-25 overflow-hidden"
        style={{
          width: `${viewportSize.width}px`,
          height: `${viewportSize.height}px`,
        }}
        aria-live="off"
      >
        <button
          ref={trainButtonRef}
          type="button"
          data-map-interactive="true"
          onClick={handleTrainClick}
          title="莒光167次（點擊鳴笛並閱讀列車故事）"
          className="pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center p-0 m-0 border-0 leading-none cursor-pointer transition-transform duration-150 hover:scale-115 active:scale-95 drop-shadow-[0_6px_16px_rgba(0,0,0,0.9)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFBA84]"
          style={
            isLandscape
              ? { left: `${halfW}px`, top: `${trainCrossPx}px` }
              : { left: `${trainCrossPx}px`, top: `${halfH}px` }
          }
        >
          {isTrainVisited && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-0.5 -right-0.5 z-10 w-2 h-2 rounded-full bg-[#F05E1C] ring-2 ring-[#040617]"
            />
          )}
          <MapIconImage
            iconFile={TRAIN_167_OBJECT.mapIcon || PUBLIC_ASSETS.images.uiTrain167}
            alt="莒光167次"
            className="block w-14 h-14 sm:w-16 sm:h-16 object-contain filter contrast-110"
            fallback={
              <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-[#F05E1C] border-2 border-[#FFBA84] text-[#FCFAF2] shadow-[0_0_20px_rgba(240,94,28,0.85)] group-hover:bg-[#d85014] transition-colors">
                <TrainFront className="w-6 h-6 text-[#FCFAF2]" aria-hidden="true" />
              </div>
            }
          />
        </button>
      </div>

      {/* ================= SCROLLABLE MAP VIEWPORT ================= */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        onMouseDown={handleContainerMouseDown}
        className={`lantern-map-stage w-full h-full ${
          isLandscape ? 'overflow-x-auto overflow-y-hidden' : 'overflow-y-auto overflow-x-hidden'
        }`}
      >
        {/* Full Map Canvas — 由深夜繁星漸變至山嵐晨霧與暖橘曙光的畫布 */}
        <div
          className="relative night-sky-canvas overflow-hidden"
          style={{
            width: `${canvasWidth}px`,
            height: `${canvasHeight}px`,
          }}
        >
          {/* 1. 山嵐晨霧藍底層（深靛藍 → 霧藍 → 微暖晨嵐灰藍） */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-out"
            style={{
              opacity: dawnProgress,
              background: isLandscape
                ? 'linear-gradient(105deg, #071124 0%, #10213D 42%, #1E3252 74%, #2F384E 100%)'
                : 'linear-gradient(180deg, #2F384E 0%, #1E3252 34%, #10213D 72%, #071124 100%)',
            }}
          />

          {/* 2. 穿過山稜邊緣的柔和暖橘曙光（像天邊剛透出微光，邊界化開不生硬） */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-out"
            style={{
              opacity: dawnProgress,
              background: isLandscape
                ? 'radial-gradient(ellipse 52% 90% at 100% 32%, rgba(240, 94, 28, 0.24) 0%, rgba(255, 186, 132, 0.14) 38%, rgba(45, 62, 92, 0.05) 72%, transparent 100%)'
                : 'radial-gradient(ellipse 100% 44% at 50% 0%, rgba(240, 94, 28, 0.24) 0%, rgba(255, 186, 132, 0.14) 38%, rgba(45, 62, 92, 0.05) 72%, transparent 100%)',
            }}
          />

          {/* 3. 山谷薄霧與呼吸光感（讓晨光推移帶有空氣濕氣與層次） */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-out"
            style={{
              opacity: dawnProgress * 0.85,
              animation: 'morningMistDrift 14s ease-in-out infinite',
              background:
                'radial-gradient(ellipse 85% 65% at 58% 62%, rgba(166, 194, 224, 0.08) 0%, rgba(255, 186, 132, 0.05) 50%, transparent 85%)',
            }}
          />

          {/* 細微經緯度網狀格子（清晨來臨時退淡） */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 starfield-grid transition-opacity duration-1000 ease-out"
            style={{ opacity: gridOpacity }}
          />

          {/* 三層固定位置閃爍繁星（清晨來臨時完全隱入晨光退場） */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 starfield-layer-1 transition-opacity duration-1000 ease-out"
            style={{ opacity: starOpacity }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 starfield-layer-2 transition-opacity duration-1000 ease-out"
            style={{ opacity: starOpacity }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 starfield-layer-3 transition-opacity duration-1000 ease-out"
            style={{ opacity: starOpacity }}
          />

          {/* 偶爾劃過夜空的流星（破曉後完全淡出） */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-1000 ease-out"
            style={{ opacity: starOpacity }}
          >
            <span className="shooting-star" style={{ top: '16%', left: '28%', animationDelay: '1.5s' }} />
            <span className="shooting-star" style={{ top: '24%', left: '62%', animationDelay: '6.2s' }} />
            <span className="shooting-star" style={{ top: '68%', left: '84%', animationDelay: '9.4s' }} />
          </div>

          {/* ================= CONTINUOUS RAILWAY TRACK SVG ================= */}
          <svg
            width={canvasWidth}
            height={canvasHeight}
            className="pointer-events-none absolute inset-0 w-full h-full z-10"
            viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          >
            <defs>
              <filter
                id="track-shadow"
                filterUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={canvasWidth}
                height={canvasHeight}
              >
                <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#010208" floodOpacity="0.85" />
              </filter>

              <linearGradient
                id="north-casing-fade"
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="0"
                x2={isLandscape ? halfW : 0}
                y2={isLandscape ? 0 : halfH}
              >
                <stop offset="0%" stopColor="#02030D" stopOpacity="0.05" />
                <stop offset="65%" stopColor="#02030D" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#02030D" stopOpacity="0.68" />
              </linearGradient>
              <linearGradient
                id="north-dash-fade"
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="0"
                x2={isLandscape ? halfW : 0}
                y2={isLandscape ? 0 : halfH}
              >
                <stop offset="0%" stopColor="#F7F3E8" stopOpacity="0.05" />
                <stop offset="65%" stopColor="#F7F3E8" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#F7F3E8" stopOpacity="0.48" />
              </linearGradient>

              <linearGradient
                id="south-casing-fade"
                gradientUnits="userSpaceOnUse"
                x1={isLandscape ? halfW + ROUTE_LENGTH_LANDSCAPE : 0}
                y1={isLandscape ? 0 : halfH + ROUTE_LENGTH_PORTRAIT}
                x2={isLandscape ? canvasWidth : 0}
                y2={isLandscape ? 0 : canvasHeight}
              >
                <stop offset="0%" stopColor="#02030D" stopOpacity="0.68" />
                <stop offset="35%" stopColor="#02030D" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#02030D" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient
                id="south-dash-fade"
                gradientUnits="userSpaceOnUse"
                x1={isLandscape ? halfW + ROUTE_LENGTH_LANDSCAPE : 0}
                y1={isLandscape ? 0 : halfH + ROUTE_LENGTH_PORTRAIT}
                x2={isLandscape ? canvasWidth : 0}
                y2={isLandscape ? 0 : canvasHeight}
              >
                <stop offset="0%" stopColor="#F7F3E8" stopOpacity="0.48" />
                <stop offset="35%" stopColor="#F7F3E8" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#F7F3E8" stopOpacity="0.05" />
              </linearGradient>
            </defs>

            <path
              d={trackGeometry.northExtensionD}
              fill="none"
              stroke="url(#north-casing-fade)"
              strokeWidth="11"
              strokeLinecap="butt"
            />
            <path
              d={trackGeometry.northExtensionD}
              fill="none"
              stroke="url(#north-dash-fade)"
              strokeWidth="6"
              strokeDasharray="16 16"
              strokeLinecap="butt"
            />

            <path
              d={trackGeometry.southExtensionD}
              fill="none"
              stroke="url(#south-casing-fade)"
              strokeWidth="11"
              strokeLinecap="butt"
            />
            <path
              d={trackGeometry.southExtensionD}
              fill="none"
              stroke="url(#south-dash-fade)"
              strokeWidth="6"
              strokeDasharray="16 16"
              strokeLinecap="butt"
            />

            <path
              d={trackGeometry.activePathD}
              fill="none"
              stroke="rgba(186, 218, 255, 0.16)"
              strokeWidth="12.5"
              strokeLinecap="butt"
              strokeLinejoin="round"
            />

            <path
              d={trackGeometry.activePathD}
              fill="none"
              stroke="#02030D"
              strokeWidth="11"
              strokeLinecap="butt"
              strokeLinejoin="round"
              filter="url(#track-shadow)"
            />

            <path
              d={trackGeometry.activePathD}
              fill="none"
              stroke="#F7F3E8"
              strokeWidth="6"
              strokeDasharray="16 16"
              strokeLinecap="butt"
              strokeLinejoin="round"
            />

            {trackGeometry.milestonePoints.map((pt) => (
              <g key={pt.label}>
                <circle cx={pt.x} cy={pt.y} r="7" fill="#02030D" stroke="#FFBA84" strokeWidth="2" />
                <circle cx={pt.x} cy={pt.y} r="2.5" fill="#F05E1C" />
              </g>
            ))}
          </svg>

          {/* ================= ACTIVE ROUTE CONTAINER ================= */}
          <div
            ref={activeRouteRef}
            className="absolute z-20"
            style={
              isLandscape
                ? {
                    left: `${halfW}px`,
                    top: 0,
                    width: `${ROUTE_LENGTH_LANDSCAPE}px`,
                    height: `${canvasHeight}px`,
                  }
                : {
                    left: 0,
                    top: `${halfH}px`,
                    width: `${canvasWidth}px`,
                    height: `${ROUTE_LENGTH_PORTRAIT}px`,
                  }
            }
          >
            {/* 三階段背景歷史註記（無外框、滑到該區段才「從右向左漸淡入」，離開後「由左至右淡出」） */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 overflow-hidden"
            >
              {/* 北段水印：1908 陡坡爬升 */}
              <div
                className={`absolute -translate-x-1/2 -translate-y-1/2 text-center transition-all duration-700 ease-out ${
                  isNorthZoneActive
                    ? 'opacity-[0.22] translate-x-0'
                    : 'opacity-0 translate-x-10'
                }`}
                style={
                  isLandscape
                    ? { left: '13%', top: '76%' }
                    : { left: '50%', top: '11%' }
                }
              >
                <p className="text-[11px] sm:text-xs tracking-[0.26em] text-[#FFBA84]">
                  1908 · 縱貫線最後一哩路
                </p>
                <p className="mt-1 text-base sm:text-xl tracking-[0.22em] text-[#FCFAF2] whitespace-nowrap">
                  千分之二十五陡坡爬升
                </p>
              </div>

              {/* 中段水印：勝興最高點 */}
              <div
                className={`absolute -translate-x-1/2 -translate-y-1/2 text-center transition-all duration-700 ease-out ${
                  isCenterZoneActive
                    ? 'opacity-[0.24] translate-x-0'
                    : 'opacity-0 translate-x-10'
                }`}
                style={
                  isLandscape
                    ? { left: '47%', top: '16%' }
                    : { left: '50%', top: '64%' }
                }
              >
                <p className="text-[11px] sm:text-xs tracking-[0.26em] text-[#FFBA84]">
                  海拔 402.326M
                </p>
                <p className="mt-1 text-base sm:text-xl tracking-[0.22em] text-[#FCFAF2] whitespace-nowrap">
                  西部縱貫鐵路最高點
                </p>
              </div>

              {/* 南段水印：1998.09.23 末班駛離 */}
              <div
                className={`absolute -translate-x-1/2 -translate-y-1/2 text-center transition-all duration-700 ease-out ${
                  isSouthZoneActive
                    ? 'opacity-[0.22] translate-x-0'
                    : 'opacity-0 translate-x-10'
                }`}
                style={
                  isLandscape
                    ? { left: '82%', top: '20%' }
                    : { left: '50%', top: '79%' }
                }
              >
                <p className="text-[11px] sm:text-xs tracking-[0.26em] text-[#FFBA84]">
                  1998.09.23 · 21:10
                </p>
                <p className="mt-1 text-base sm:text-xl tracking-[0.22em] text-[#FCFAF2] whitespace-nowrap">
                  莒光 167 次末班駛離
                </p>
              </div>
            </div>

            {objects.map((obj) => {
              const pos = isLandscape ? obj.landscapePos : obj.portraitPos;
              const isDragging = draggingId === obj.id;
              const isDater = obj.id === 'dater-machine';
              const isSignpost = Boolean(obj.isSignpost);
              const isObjVisited = !isDater && visitedIds.includes(obj.id);

              return (
                <div
                  key={obj.id}
                  data-map-interactive="true"
                  onPointerDown={(e) => handlePointerDown(e, obj.id)}
                  onClick={() => {
                    if (isDebugMode) return;
                    soundEngine.playSelectClick();
                    openModalById(obj.id);
                    if (!isDater && onSelectStation) onSelectStation(obj.id);
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 ${
                    isDebugMode
                      ? 'cursor-move ring-2 ring-dashed ring-[#FFBA84] p-1.5 bg-[#040617]/85 backdrop-blur-xs rounded'
                      : 'hover:scale-115 active:scale-95 drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]'
                  } ${isDragging ? 'scale-125 z-40' : ''}`}
                  style={{
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                  }}
                >
                  {/* 已探訪小橘圓點（軋日機不顯示） */}
                  {!isDebugMode && !isDater && isObjVisited && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-0.5 -right-0.5 z-10 w-2 h-2 rounded-full bg-[#F05E1C] ring-2 ring-[#040617]"
                    />
                  )}

                  {isDebugMode && (
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-[#040617]/95 text-[#FFBA84] text-[10px] whitespace-nowrap border border-[#FFBA84] rounded-xs shadow-lg pointer-events-none z-30">
                      {obj.id} ({pos.x}%, {pos.y}%)
                    </div>
                  )}

                  {isSignpost ? (
                    <div
                      className="w-[70px] sm:w-[104px] shrink-0 flex flex-col items-center select-none drop-shadow-md"
                      title={`${obj.name}（點擊閱讀介紹）`}
                    >
                      <MapIconImage
                        iconFile={obj.mapIcon}
                        alt={obj.name}
                        className="w-[70px] sm:w-[104px] h-auto max-w-none shrink-0 object-contain drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
                        fallback={
                          <>
                            <div className="bg-[#FCFAF2] border-2 border-[#0B346E] px-2.5 py-1 text-center min-w-[60px] shadow-md">
                              <p className="text-[11px] font-bold tracking-[0.12em] text-[#0C0C0C]">
                                {obj.shortName}
                              </p>
                            </div>
                            <div className="w-1 h-3 bg-[#423832]" />
                          </>
                        }
                      />
                    </div>
                  ) : isDater ? (
                    <div
                      className="group relative flex items-center justify-center"
                      title="軋日機（點擊壓印紀念車票）"
                    >
                      <MapIconImage
                        iconFile={obj.mapIcon}
                        alt={obj.name}
                        className="w-13 h-13 sm:w-12 sm:h-12 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                        fallback={
                          <div className="relative flex items-center justify-center w-11 h-11 rounded-sm bg-[#1A251E] border-2 border-[#FFBA84] text-[#FFBA84] shadow-[0_4px_16px_rgba(0,0,0,0.85)] group-hover:border-[#F05E1C] group-hover:bg-[#25362b] transition-all">
                            <Stamp className="w-5 h-5 text-[#FFBA84]" aria-hidden="true" />
                          </div>
                        }
                      />
                    </div>
                  ) : obj.id === 'shengxing' ? (
                    <div
                      className="group relative flex items-center justify-center"
                      title="勝興木造車站 · 402.326m（點擊閱讀故事）"
                    >
                      <MapIconImage
                        iconFile={obj.mapIcon}
                        alt={obj.name}
                        className="w-23 h-23 sm:w-30 sm:h-30 object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
                        fallback={
                          <>
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute -inset-2 rounded-full bg-[#F05E1C]/25 animate-pulse"
                            />
                            <div className="relative flex items-center justify-center w-9 h-9 rounded-full bg-[#FCFAF2] border-3 border-[#0C0C0C] shadow-[0_0_16px_rgba(240,94,28,0.85)] group-hover:scale-110 transition-transform">
                              <div className="w-4 h-4 rounded-full bg-[#F05E1C]" />
                            </div>
                          </>
                        }
                      />
                    </div>
                  ) : obj.id === 'switchback-track' ? (
                    <div
                      className="group relative flex items-center justify-center"
                      title="折返式軌道與加掛補機（點擊閱讀故事）"
                    >
                      <MapIconImage
                        iconFile={obj.mapIcon}
                        alt={obj.name}
                        className="w-13 h-13 sm:w-20 sm:h-20 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                        fallback={
                          <div className="flex items-center justify-center w-8 h-8 rounded bg-[#3A2A1E] border border-[#FFBA84] text-[#FFBA84] shadow-md group-hover:bg-[#4E3726] transition-colors">
                            <Layers className="w-4 h-4 text-[#FFBA84]" aria-hidden="true" />
                          </div>
                        }
                      />
                    </div>
                  ) : obj.id === 'elevation-monument' ? (
                    <div
                      className="group relative flex items-center justify-center"
                      title="海拔 402.326m 紀念碑（點擊閱讀故事）"
                    >
                      <MapIconImage
                        iconFile={obj.mapIcon}
                        alt={obj.name}
                        className="w-16 h-16 sm:w-18 sm:h-18 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                        fallback={
                          <div className="flex items-center justify-center w-8 h-8 bg-[#242322] border-2 border-[#FFBA84] text-[#FFBA84] shadow-md group-hover:border-[#F05E1C] transition-colors">
                            <span className="text-[11px] font-bold">碑</span>
                          </div>
                        }
                      />
                    </div>
                  ) : obj.id === 'camphor-lodge' ? (
                    <div
                      className="group relative flex items-center justify-center"
                      title="樟腦寮（點擊閱讀故事）"
                    >
                      <MapIconImage
                        iconFile={obj.mapIcon}
                        alt={obj.name}
                        className="w-13 h-13 sm:w-15 sm:h-15 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                        fallback={
                          <div className="flex items-center justify-center w-8 h-8 rounded-sm bg-[#1E3022] border border-[#FFBA84] text-[#FFBA84] shadow-md group-hover:bg-[#28422E] transition-colors">
                            <span className="text-[11px]">寮</span>
                          </div>
                        }
                      />
                    </div>
                  ) : obj.id === 'block-instrument' ? (
                    <div
                      className="group relative flex items-center justify-center"
                      title={`${obj.name}（點擊閱讀故事）`}
                    >
                      <MapIconImage
                        iconFile={obj.mapIcon}
                        alt={obj.name}
                        className={`w-14 h-14 sm:w-16 sm:h-16 object-contain transition-all duration-300 ${
                          activeBlockSection.status === 'occupied'
                            ? 'block-graphic-img-occupied'
                            : 'block-graphic-img-clear'
                        }`}
                        fallback={
                          <div
                            className={`w-14 h-14 rounded-lg bg-[#040617]/80 backdrop-blur-xs border-2 border-dashed flex flex-col items-center justify-center text-center transition-all duration-300 ${
                              activeBlockSection.status === 'occupied'
                                ? 'block-graphic-occupied'
                                : 'block-graphic-clear'
                            }`}
                          >
                            <span
                              className={`w-3 h-3 rounded-full ${
                                activeBlockSection.status === 'occupied'
                                  ? 'bg-[#EF4444] shadow-[0_0_12px_#EF4444]'
                                  : 'bg-[#4ADE80] shadow-[0_0_12px_#4ADE80]'
                              }`}
                            />
                          </div>
                        }
                      />
                    </div>
                  ) : (
                    <div
                      className="group relative flex items-center justify-center"
                      title={`${obj.name}（點擊閱讀故事）`}
                    >
                      <MapIconImage
                        iconFile={obj.mapIcon}
                        alt={obj.name}
                        className="w-13 h-13 sm:w-15 sm:h-15 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                        fallback={
                          <div className="flex items-center justify-center w-8 h-8 rounded-t-full bg-[#1A1816] border border-[#FFBA84]/70 text-[#FCFAF2] shadow-md group-hover:border-[#F05E1C] transition-colors">
                            <span className="text-[10px] text-[#FFBA84]">洞</span>
                          </div>
                        }
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= MODAL 1: STORY OBJECTS ================= */}
      <StoryCardModal
        object={activeStoryObject}
        onClose={closeActiveModal}
        onNavigateNext={handleNavigateNextObject}
        isVisited={activeStoryObject ? visitedIds.includes(activeStoryObject.id) : false}
      />

      {/* ================= MODAL 2: TICKET DATER MACHINE ================= */}
      <TicketDaterModal
        isOpen={isDaterOpen}
        onClose={closeActiveModal}
        hasTicket={hasTicket}
        onOpenTicketMachine={onOpenTicketMachine}
        onNavigateNext={handleNavigateNextObject}
      />
    </div>
  );
}