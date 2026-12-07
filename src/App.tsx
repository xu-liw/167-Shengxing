import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ExhibitionMain } from './components/ExhibitionMain';
import { PrologueStage } from './components/PrologueStage';
import { TicketMachineStage } from './components/TicketMachineStage';
import { TopNavbar } from './components/TopNavbar';
import {
  ALL_EXHIBITION_OBJECTS,
  ExhibitionTabId,
  MAINTENANCE_MODE,
  MapObject,
} from './data/exhibitionData';
import { PUBLIC_ASSETS, useResolvedImage } from './utils/assetResolver';
import {
  AppRoute,
  INITIAL_ROUTE,
  isSameRoute,
  isValidRoute,
} from './utils/router';
import { soundEngine } from './utils/soundEngine';

const NOOP = () => {};

function SingleAssetPreloader({
  src,
  fallbackSrc,
}: {
  src?: string;
  fallbackSrc?: string;
}) {
  useResolvedImage(src, fallbackSrc);
  return null;
}

function BackgroundAssetPreloader() {
  const [preloadStoryImages, setPreloadStoryImages] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setPreloadStoryImages(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const iconFiles = useMemo(() => {
    const set = new Set<string>([PUBLIC_ASSETS.images.uiTrain167]);
    ALL_EXHIBITION_OBJECTS.forEach((obj: MapObject) => {
      if (obj.mapIcon) set.add(obj.mapIcon);
    });
    return Array.from(set);
  }, []);

  const storyAssets = useMemo(
    () =>
      ALL_EXHIBITION_OBJECTS.filter((obj: MapObject) =>
        Boolean(obj.image || obj.fallbackImage)
      ).map((obj: MapObject) => ({
        id: obj.id,
        src: obj.image,
        fallbackSrc: obj.fallbackImage,
      })),
    []
  );

  return (
    <div aria-hidden="true" className="hidden">
      {iconFiles.map((file) => (
        <SingleAssetPreloader key={`icon-${file}`} src={file} />
      ))}
      {preloadStoryImages &&
        storyAssets.map((item, index) => (
          <SingleAssetPreloader
            key={`story-${item.id}-${index}`}
            src={item.src}
            fallbackSrc={item.fallbackSrc}
          />
        ))}
    </div>
  );
}

export default function App() {
  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

  const isBypassPreview = searchParams?.get('preview') === '1';
  const isDirectMap = searchParams?.get('map') === '1';

  const startingRoute: AppRoute = isDirectMap
    ? { stage: 'main', tab: 'explore', modalId: null }
    : INITIAL_ROUTE;

  const isUnderMaintenance = Boolean(MAINTENANCE_MODE) && !isBypassPreview;
  const [showMaintenanceAbout, setShowMaintenanceAbout] = useState(false);

  const [route, setRoute] = useState<AppRoute>(startingRoute);
  const routeRef = useRef<AppRoute>(route);
  routeRef.current = route;

  const [prologueRunId, setPrologueRunId] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hasTicket, setHasTicket] = useState(false);
  const [shouldNudgeMenu, setShouldNudgeMenu] = useState(false);
  const [hasClickedMenu, setHasClickedMenu] = useState(false);
  const hasClickedMenuRef = useRef(false);

  useEffect(() => {
    document.title = isUnderMaintenance
      ? '展覽調整中｜《山線未眠 167》1998 勝興・回憶舊山線線上策展'
      : '山線未眠 167｜1998 勝興・回憶舊山線線上策展';
  }, [isUnderMaintenance]);

  // 瀏覽器上一頁／下一頁同步
  useEffect(() => {
    if (typeof window === 'undefined' || isUnderMaintenance) return;

    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState({ route: startingRoute }, '', cleanUrl);

    const handlePopState = (event: PopStateEvent) => {
      const next = isValidRoute(event.state?.route) ? event.state.route : startingRoute;
      const prev = routeRef.current;

      setIsMenuOpen(false);

      if (!isSameRoute(prev, next)) {
        if (next.stage === 'prologue' && prev.stage !== 'prologue') {
          setPrologueRunId((id) => id + 1);
        }
        setRoute(next);
        if (next.stage !== 'main' || next.tab !== prev.tab) {
          window.scrollTo({ top: 0 });
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      soundEngine.dispose();
    };
  }, [isUnderMaintenance, startingRoute]);

  // 停留 1 分鐘未開啟選單時顯示橘點提示
  useEffect(() => {
    if (isUnderMaintenance || hasClickedMenu) {
      setShouldNudgeMenu(false);
      return;
    }

    const timer = window.setTimeout(() => {
      if (!hasClickedMenuRef.current) setShouldNudgeMenu(true);
    }, 60_000);

    return () => window.clearTimeout(timer);
  }, [hasClickedMenu, isUnderMaintenance]);

  useEffect(() => {
    if (route.stage === 'main' && route.tab !== 'explore' && !hasClickedMenuRef.current) {
      hasClickedMenuRef.current = true;
      setHasClickedMenu(true);
      setShouldNudgeMenu(false);
    }
  }, [route.stage, route.tab]);

  const navigateTo = useCallback(
    (next: AppRoute, options?: { replace?: boolean; fromModal?: boolean }) => {
      const prev = routeRef.current;
      if (isSameRoute(prev, next)) return;

      if (typeof window !== 'undefined') {
        const statePayload = { route: next, fromModal: Boolean(options?.fromModal) };
        if (options?.replace) {
          window.history.replaceState(statePayload, '');
        } else {
          window.history.pushState(statePayload, '');
        }
      }

      if (next.stage === 'prologue') {
        setPrologueRunId((id) => id + 1);
      }

      setRoute(next);

      if (next.stage !== 'main' || next.tab !== prev.tab) {
        window.scrollTo({ top: 0 });
      }
    },
    []
  );

  const handlePrologueComplete = useCallback(() => {
    navigateTo({ stage: 'ticket-machine', tab: 'explore', modalId: null });
  }, [navigateTo]);

  const handleTicketComplete = useCallback(() => {
    setHasTicket(true);
    soundEngine.startAmbient();
    soundEngine.playTrainWhistle();
    navigateTo({ stage: 'main', tab: 'explore', modalId: null });
  }, [navigateTo]);

  const handleTicketSkip = useCallback(() => {
    soundEngine.startAmbient();
    navigateTo({ stage: 'main', tab: 'explore', modalId: null });
  }, [navigateTo]);

  const handleSelectTab = useCallback(
    (tab: ExhibitionTabId) => {
      navigateTo({ stage: 'main', tab, modalId: null });
    },
    [navigateTo]
  );

  const handleReplayPrologue = useCallback(() => {
    setIsMenuOpen(false);
    navigateTo({ stage: 'prologue', tab: 'explore', modalId: null });
  }, [navigateTo]);

  const handleOpenTicketMachine = useCallback(() => {
    setIsMenuOpen(false);
    navigateTo({ stage: 'ticket-machine', tab: 'explore', modalId: null });
  }, [navigateTo]);

  const handleOpenMapModal = useCallback(
    (modalId: string) => {
      navigateTo({ stage: 'main', tab: 'explore', modalId }, { fromModal: true });
    },
    [navigateTo]
  );

  const handleCloseMapModal = useCallback(() => {
    const current = routeRef.current;
    if (!current.modalId) return;
    navigateTo({ stage: 'main', tab: current.tab, modalId: null }, { replace: true });
  }, [navigateTo]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  // 施工維護畫面
  if (isUnderMaintenance) {
    if (showMaintenanceAbout) {
      return (
        <div className="min-h-screen bg-[#FCFAF2] text-[#0C0C0C]">
          <header className="fixed top-0 inset-x-0 z-40 h-16 bg-[#0C0C0C] text-[#FCFAF2] border-b border-[#FCFAF2]/15">
            <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-full flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setShowMaintenanceAbout(false);
                  window.scrollTo({ top: 0 });
                }}
                className="inline-flex items-center gap-2 text-xs sm:text-sm tracking-[0.16em] text-[#FFBA84] hover:text-[#FCFAF2] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>返回</span>
              </button>
              <span className="text-xs tracking-[0.2em] text-[#FCFAF2]/60">
                山線未眠 167｜1998 勝興・回憶舊山線線上策展
              </span>
            </div>
          </header>

          <ExhibitionMain
            activeTab="about"
            onSelectTab={NOOP}
            onReplayPrologue={NOOP}
            onOpenTicketMachine={NOOP}
            hasTicket={false}
            activeMapModalId={null}
            onOpenMapModal={NOOP}
            onCloseMapModal={NOOP}
          />
        </div>
      );
    }

    return (
      <main className="min-h-[100dvh] bg-[#0C0C0C] text-[#FCFAF2] flex flex-col items-center justify-center px-6 text-center select-none animate-stage-fade-in">
        <div className="space-y-6">
          <p className="text-xs sm:text-sm tracking-[0.28em] text-[#FFBA84]/85">
            《山線未眠 167｜1998 勝興・回憶舊山線》
          </p>
          <h1 className="text-2xl sm:text-4xl font-normal tracking-[0.24em] text-[#FCFAF2]">
            ·····鐵路施工中·····
          </h1>
          <div className="pt-4">
            <button
              type="button"
              onClick={() => {
                setShowMaintenanceAbout(true);
                window.scrollTo({ top: 0 });
              }}
              className="min-h-[42px] px-7 py-2 border border-[#FCFAF2]/30 hover:border-[#F05E1C] text-xs sm:text-sm tracking-[0.2em] text-[#FCFAF2]/85 hover:text-[#FFBA84] transition-colors cursor-pointer"
            >
              關於本展
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#0C0C0C] text-[#0C0C0C]">
      <BackgroundAssetPreloader />

      {route.stage === 'prologue' && (
        <PrologueStage
          key={`prologue-${prologueRunId}`}
          onComplete={handlePrologueComplete}
        />
      )}

      {route.stage === 'ticket-machine' && (
        <TicketMachineStage
          onComplete={handleTicketComplete}
          onSkip={handleTicketSkip}
          onReplayPrologue={handleReplayPrologue}
        />
      )}

      {route.stage === 'main' && (
        <>
          <TopNavbar
            activeTab={route.tab}
            onSelectTab={handleSelectTab}
            isMenuOpen={isMenuOpen}
            onToggleMenu={() => {
              hasClickedMenuRef.current = true;
              setHasClickedMenu(true);
              setShouldNudgeMenu(false);
              setIsMenuOpen((prev) => !prev);
            }}
            onCloseMenu={() => setIsMenuOpen(false)}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onReplayPrologue={handleReplayPrologue}
            onOpenTicketMachine={handleOpenTicketMachine}
            shouldNudgeMenu={shouldNudgeMenu && !hasClickedMenu && route.tab === 'explore'}
          />
          <ExhibitionMain
            activeTab={route.tab}
            onSelectTab={handleSelectTab}
            onReplayPrologue={handleReplayPrologue}
            onOpenTicketMachine={handleOpenTicketMachine}
            hasTicket={hasTicket}
            activeMapModalId={route.modalId}
            onOpenMapModal={handleOpenMapModal}
            onCloseMapModal={handleCloseMapModal}
          />
        </>
      )}
    </div>
  );
}