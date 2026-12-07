import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ExternalLink,
  Footprints,
  Search,
  X,
} from 'lucide-react';
import {
  ARCHIVE_PLATES,
  CULTURAL_LINKS,
  CURATORIAL_CREDITS,
  ExhibitionTabId,
  NAV_ITEMS,
} from '../data/exhibitionData';
import { InteractiveMap } from './InteractiveMap';
import { MountainLineWeather } from './MountainLineWeather';
import { ResilientImage } from './ResilientImage';

interface ExhibitionMainProps {
  activeTab: ExhibitionTabId;
  onSelectTab: (tab: ExhibitionTabId) => void;
  onReplayPrologue: () => void;
  onOpenTicketMachine: () => void;
  hasTicket: boolean;
  activeMapModalId: string | null;
  onOpenMapModal: (modalId: string) => void;
  onCloseMapModal: () => void;
}

export function ExhibitionMain({
  activeTab,
  onSelectTab,
  onOpenTicketMachine,
  hasTicket,
  activeMapModalId,
  onOpenMapModal,
  onCloseMapModal,
}: ExhibitionMainProps) {
  const [expandedPlateId, setExpandedPlateId] = useState<string>(
    ARCHIVE_PLATES[0]?.id ?? ''
  );
  const [archiveQuery, setArchiveQuery] = useState<string>('');
  const [visitedIds, setVisitedIds] = useState<string[]>([]);

  useEffect(() => {
    const handleVisitedUpdate = (e: Event) => {
      const detail = (e as CustomEvent<string[]>).detail;
      if (Array.isArray(detail)) setVisitedIds(detail);
    };
    window.addEventListener('shengxing-visited-updated', handleVisitedUpdate);
    return () => window.removeEventListener('shengxing-visited-updated', handleVisitedUpdate);
  }, []);

  const filteredPlates = useMemo(() => {
    const trimmed = archiveQuery.trim().toLowerCase();
    const indexed = ARCHIVE_PLATES.map((plate, index) => ({ plate, index }));
    if (!trimmed) return indexed;
    const keywords = trimmed.split(/\s+/).filter(Boolean);
    return indexed.filter(({ plate }) => {
      const searchableText = [
        plate.archiveNo,
        plate.locationCode,
        plate.categoryTag,
        plate.title,
        plate.story,
        plate.walkingTip,
        plate.source,
      ]
        .join(' ')
        .toLowerCase();
      return keywords.every((kw) => searchableText.includes(kw));
    });
  }, [archiveQuery]);

  const navigateTab = (tab: ExhibitionTabId) => {
    onSelectTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className={`theme-adaptive bg-[#FCFAF2] text-[#0C0C0C] pt-16 flex flex-col animate-stage-fade-in font-serif ${
        activeTab === 'explore' ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      }`}
    >
      <main
        className={`flex-1 ${
          activeTab === 'explore' ? 'h-[calc(100dvh-64px)] overflow-hidden' : ''
        }`}
      >
        {/* 01. 探索舊山線 */}
        {activeTab === 'explore' && (
          <div
            key="tab-explore"
            className="w-full h-full overflow-hidden animate-page-enter"
          >
            <InteractiveMap
              hasTicket={hasTicket}
              onOpenTicketMachine={onOpenTicketMachine}
              activeModalId={activeMapModalId}
              onOpenModal={onOpenMapModal}
              onCloseModal={onCloseMapModal}
            />
          </div>
        )}

        {/* 02. 沿線圖鑑 */}
        {activeTab === 'archive' && (
          <div
            key="tab-archive"
            className="animate-page-enter max-w-[1040px] mx-auto px-5 sm:px-8 py-12 lg:py-16"
          >
            <header className="pb-8 border-b border-[#0C0C0C]/15">
              <p className="text-xs tracking-[0.2em] text-[#F05E1C]">02. 沿線圖鑑</p>
              <h1 className="mt-2 text-3xl sm:text-4xl tracking-[0.14em] font-normal text-[#0C0C0C]">
                舊山線沿線物件介紹
              </h1>
              <p className="mt-3 text-sm sm:text-base leading-[1.8] text-[#0C0C0C]/70 max-w-2xl">
                點擊任一項目即可向下展開大圖、小故事與散步提示。
              </p>

              <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative flex-1 max-w-xl">
                  <Search
                    className="w-4 h-4 text-[#0C0C0C]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    inputMode="search"
                    value={archiveQuery}
                    onChange={(e) => setArchiveQuery(e.target.value)}
                    placeholder="搜尋標題或任何關鍵字（如：勝興、402、路牌、隧道、樟腦…）"
                    aria-label="搜尋沿線圖鑑內容"
                    className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-[#FCFAF2] border border-[#0C0C0C]/20 focus:border-[#F05E1C] focus:outline-none text-sm text-[#0C0C0C] placeholder:text-[#0C0C0C]/40 transition-colors"
                  />
                  {archiveQuery && (
                    <button
                      type="button"
                      onClick={() => setArchiveQuery('')}
                      aria-label="清除搜尋關鍵字"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#0C0C0C]/50 hover:text-[#F05E1C] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <p className="text-xs tabular-nums tracking-[0.08em] text-[#0C0C0C]/55">
                  {archiveQuery.trim()
                    ? `找到 ${filteredPlates.length} / ${ARCHIVE_PLATES.length} 筆符合項目`
                    : `共 ${ARCHIVE_PLATES.length} 筆沿線圖鑑`}
                </p>
              </div>
            </header>

            <div className="mt-6 border-t border-[#0C0C0C]/15">
              {filteredPlates.length === 0 ? (
                <div className="py-16 text-center border-b border-[#0C0C0C]/15">
                  <p className="text-base tracking-[0.1em] text-[#0C0C0C]/75">
                    找不到與「{archiveQuery.trim()}」相符的圖鑑內容
                  </p>
                  <p className="mt-2 text-xs text-[#0C0C0C]/50">
                    試試看其他車站名稱、鐵道設施或關鍵字
                  </p>
                  <button
                    type="button"
                    onClick={() => setArchiveQuery('')}
                    className="mt-5 min-h-[40px] px-5 py-2 border border-[#0C0C0C]/25 text-xs tracking-[0.14em] text-[#0C0C0C] hover:border-[#F05E1C] hover:text-[#F05E1C] transition-colors cursor-pointer"
                  >
                    顯示全部 {ARCHIVE_PLATES.length} 個項目
                  </button>
                </div>
              ) : (
                filteredPlates.map(({ plate, index }) => {
                  const isExpanded = expandedPlateId === plate.id;
                  const orderLabel = String(index + 1).padStart(2, '0');
                  const isVisited = plate.id !== 'dater-machine' && visitedIds.includes(plate.id);
                  return (
                    <article
                      key={plate.id}
                      className="border-b border-[#0C0C0C]/15 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedPlateId(isExpanded ? '' : plate.id)}
                        aria-expanded={isExpanded}
                        aria-controls={`archive-panel-${plate.id}`}
                        className={`w-full mx-0 box-border text-left py-4 px-4 sm:px-5 flex items-center justify-between gap-4 transition-colors duration-300 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#F05E1C] ${
                          isExpanded ? 'bg-[#FFBA84]/20' : 'hover:bg-[#FFBA84]/10'
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-md overflow-hidden border border-[#0C0C0C]/15 bg-[#0C0C0C]/5 shrink-0 p-1 flex items-center justify-center">
                            <ResilientImage
                              src={plate.thumbnail || plate.image}
                              fallbackSrc={plate.fallbackImage}
                              alt={plate.title}
                              className="w-full h-full object-contain"
                              fallbackTitle={orderLabel}
                              fallbackSubtitle=""
                            />
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums tracking-[0.06em] text-[#F05E1C]">
                              <span>{plate.archiveNo || orderLabel}</span>
                              {(plate.locationCode || plate.kmMark) && (
                                <>
                                  <span className="text-[#0C0C0C]/25">|</span>
                                  <span className="text-[#0C0C0C]/65">
                                    {plate.locationCode || plate.kmMark}
                                  </span>
                                </>
                              )}
                              {plate.categoryTag && (
                                <>
                                  <span className="text-[#0C0C0C]/25">|</span>
                                  <span className="text-[#0C0C0C]/65">{plate.categoryTag}</span>
                                </>
                              )}
                              {isVisited && (
                                <span
                                  className="inline-block w-1.5 h-1.5 rounded-full bg-[#F05E1C] ml-1"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <h2 className="mt-0.5 text-lg sm:text-xl tracking-[0.1em] font-normal text-[#0C0C0C] truncate">
                              {plate.title}
                            </h2>
                          </div>
                        </div>

                        <div className="inline-flex items-center gap-2 text-xs tracking-[0.14em] text-[#0C0C0C]/65 shrink-0">
                          <span className="hidden sm:inline">
                            {isExpanded ? '收合內容' : '展開檔案'}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isExpanded ? 'rotate-180 text-[#F05E1C]' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </button>

                      <div
                        id={`archive-panel-${plate.id}`}
                        aria-hidden={!isExpanded}
                        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isExpanded
                            ? 'grid-rows-[1fr] opacity-100'
                            : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div
                            className={`pt-5 pb-8 px-4 sm:px-5 grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isExpanded ? 'translate-y-0' : '-translate-y-3'
                            }`}
                          >
                            <div className="md:col-span-5">
                              <div className="aspect-[4/3] w-full overflow-hidden border border-[#0C0C0C]/15 bg-[#1C1A18]">
                                <ResilientImage
                                  src={plate.image}
                                  fallbackSrc={plate.fallbackImage}
                                  alt={plate.imageAlt || plate.title}
                                  className="w-full h-full object-cover"
                                  fallbackTitle={plate.title}
                                  fallbackSubtitle={`圖鑑 ${orderLabel}`}
                                />
                              </div>
                            </div>

                            <div className="md:col-span-7 flex flex-col justify-between gap-5">
                              <div>
                                <p className="text-xs font-semibold tracking-[0.16em] text-[#F05E1C]">
                                  故事簡介
                                </p>
                                <p className="mt-2 text-[15px] leading-[1.9] text-[#0C0C0C]/85 whitespace-pre-line">
                                  {plate.story}
                                </p>
                              </div>

                              {plate.walkingTip && (
                                <div className="p-4 bg-[#FFBA84]/15 border-l-3 border-[#F05E1C]">
                                  <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#F05E1C]">
                                    <Footprints className="w-4 h-4" aria-hidden="true" />
                                    <span>散步提示</span>
                                  </div>
                                  <p className="mt-2 text-xs sm:text-sm leading-[1.8] text-[#0C0C0C]/85 whitespace-pre-line">
                                    {plate.walkingTip}
                                  </p>
                                </div>
                              )}

                              {plate.source && (
                                <div className="pt-4 border-t border-[#0C0C0C]/15 flex items-start gap-2 text-xs text-[#0C0C0C]/65">
                                  <BookOpen
                                    className="w-3.5 h-3.5 text-[#F05E1C] shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <p className="leading-relaxed">
                                    <span className="text-[#0C0C0C]/85 font-medium">
                                      參考資料：
                                    </span>
                                    {plate.source}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            <footer className="mt-10 pt-6 border-t border-[#0C0C0C]/15 text-xs sm:text-sm leading-[1.9] text-[#0C0C0C]/65">
              <p className="font-semibold tracking-[0.16em] text-[#0C0C0C]/85">
                視覺與圖像說明
              </p>
              <p className="mt-1.5">
                本展視覺結合「團隊實地踏查攝影」、「原創手繪插畫」與「公開授權影像」：以實地攝影紀錄勝興核心現場，透過手繪插畫建立統一的視覺語彙，並針對此次未能親訪拍攝的沿線站點，選用標明出處的公開影像補齊舊山線全線脈絡。
              </p>
            </footer>
          </div>
        )}

        {/* 03. 關於本展 */}
        {activeTab === 'about' && (
          <div key="tab-about" className="animate-page-enter max-w-[1240px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
            <header className="pb-8 border-b border-[#0C0C0C]/15">
              <p className="text-xs tracking-[0.2em] text-[#F05E1C]">03. 關於本展</p>
              <h1 className="mt-2 text-3xl sm:text-4xl tracking-[0.14em] font-normal text-[#0C0C0C] max-w-2xl [text-wrap:balance]">
                當末班列車駛離勝興，記憶仍停留在 21:10
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs tracking-[0.14em] text-[#0C0C0C]/60">
                <span>1998 勝興・回憶舊山線線上策展</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">2026.12.15</span>
              </div>
            </header>

            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-7 space-y-6 text-base leading-[1.9] text-[#0C0C0C]/85 max-w-2xl">
                <p>
                  1998年9月23日晚間21:10，隨著山線雙軌新線完工通車，臺鐵167次南下平快車成為最後一班停靠勝興車站的定期列車。自1908年縱貫線全線貫通以來，舊山線自三義攀升、穿越苗栗與台中交界的崇山峻嶺直至豐原，承載了九十年間無數旅人、林業物產與地方聚落的悲歡離合。
                </p>

                <blockquote className="my-8 py-6 border-t border-b border-[#0C0C0C]/20 text-xl sm:text-2xl leading-[1.65] tracking-[0.1em] text-[#0C0C0C]">
                  「鐵道停駛之後，月台並未真正沉寂；每一張車票、每一道磚拱與夜風，都替這座山城保存了時間的刻度。」
                </blockquote>

                <p>
                  《山線未眠 167》以線上互動策展為載體，將歷史檔案轉化為具身化的時間旅程：觀展者從漆黑夜色中的序幕啟程，走進記憶裡的台鐵舊式自動售票機，親手點選那張通往1998年秋夜的「臺北 → 勝興」車票。隨著車票緩緩吐出，邀請未曾親歷那個夜晚的我們，重新踏入舊山線的沿線地景與文化檔案，看見交通動脈退役後，依然在山城裡清醒著的百年記憶。
                </p>
              </div>

              <aside className="lg:col-span-5 space-y-8">
                <div className="border-t border-[#0C0C0C] pt-5">
                  <h2 className="text-sm tracking-[0.2em] text-[#F05E1C]">策展製作團隊</h2>
                  <dl className="mt-5 divide-y divide-[#0C0C0C]/12">
                    {CURATORIAL_CREDITS.map((credit) => (
                      <div key={credit.role} className="py-4 first:pt-0">
                        <dt className="text-xs tracking-[0.16em] text-[#0C0C0C]/55">
                          {credit.role}
                        </dt>
                        {credit.memberDetails ? (
                          <dd className="mt-3 space-y-3.5">
                            {credit.memberDetails.map((member) => (
                              <div key={member.name}>
                                <p className="text-xl tracking-[0.14em] text-[#0C0C0C]">
                                  {member.name}
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-[#0C0C0C]/65">
                                  {member.task}
                                </p>
                              </div>
                            ))}
                          </dd>
                        ) : (
                          <>
                            <dd className="mt-1.5 text-xl tracking-[0.14em] text-[#0C0C0C]">
                              {credit.members.join('、')}
                            </dd>
                            {credit.note && (
                              <dd className="mt-1 text-xs leading-relaxed text-[#0C0C0C]/65">
                                {credit.note}
                              </dd>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </dl>
                </div>
              </aside>
            </div>
          </div>
        )}

        {/* 04. 山線連結 */}
        {activeTab === 'links' && (
          <div key="tab-links" className="animate-page-enter max-w-[1040px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
            <header className="pb-8 border-b border-[#0C0C0C]/15 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-5">
                <p className="text-xs tracking-[0.2em] text-[#F05E1C]">04. 山線連結</p>
                <h1 className="mt-2 text-3xl sm:text-4xl tracking-[0.14em] font-normal text-[#0C0C0C]">
                  地方聚落與走讀資源
                </h1>
                <p className="mt-3 text-sm sm:text-base leading-[1.8] text-[#0C0C0C]/70">
                  從線上策展走回舊山線現場。點擊以下連結了解更多。
                </p>
              </div>

              <div className="lg:col-span-7">
                <MountainLineWeather />
              </div>
            </header>

            <div className="mt-8 border-t border-[#0C0C0C]/15">
              {CULTURAL_LINKS.map((item, idx) => {
                const hasUrl = Boolean(item.url);
                const content = (
                  <div className="w-full mx-0 box-border py-6 px-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors group-hover:bg-[#FFBA84]/12">
                    <div className="flex items-baseline gap-4 min-w-0">
                      <span className="text-xs tabular-nums text-[#F05E1C] shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-lg sm:text-xl tracking-[0.1em] font-normal text-[#0C0C0C] group-hover:text-[#F05E1C] transition-colors">
                          {item.title}
                        </h2>
                        <p className="mt-1.5 text-sm leading-[1.8] text-[#0C0C0C]/70">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] shrink-0 pl-8 sm:pl-0">
                      {hasUrl ? (
                        <span className="inline-flex items-center gap-1.5 text-[#0B346E] group-hover:text-[#F05E1C] transition-colors">
                          <span>前往連結</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="text-[#0C0C0C]/40">連結待補</span>
                      )}
                    </div>
                  </div>
                );

                return (
                  <div key={item.id} className="border-b border-[#0C0C0C]/15">
                    {hasUrl ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group block w-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#F05E1C]"
                      >
                        {content}
                      </a>
                    ) : (
                      <div className="group w-full">{content}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {activeTab !== 'explore' && (
        <footer className="bg-[#0C0C0C] text-[#FCFAF2] border-t border-[#FCFAF2]/10 mt-16">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#FCFAF2]/15">
              <div className="md:col-span-3">
                <p className="italic text-xl tracking-[0.22em] text-[#FCFAF2]">
                  山線未眠 167
                </p>
                <p className="mt-2 text-xs tracking-[0.16em] text-[#FFBA84]">
                  1998 勝興・回憶舊山線線上策展
                </p>
              </div>

              <div className="md:col-span-5 space-y-2.5 text-sm">
                <p className="text-xs tracking-[0.2em] text-[#FFBA84]">製作與策展</p>
                <p className="text-[#FCFAF2]/90 tracking-[0.08em]">
                  <span className="text-[#FCFAF2]/55 mr-2">指導老師</span>
                  涂卉 副教授
                </p>
                <p className="text-[#FCFAF2]/90 tracking-[0.08em] leading-relaxed">
                  <span className="text-[#FCFAF2]/55 mr-2">成員</span>
                  徐立威、陳主卉、陳宏倫、謝妮霓
                </p>
              </div>

              <div className="md:col-span-4 flex flex-col items-start md:items-end justify-start gap-4">
                <div className="flex flex-wrap md:justify-end gap-x-5 gap-y-2 text-xs tracking-[0.14em] text-[#FCFAF2]/75">
                  {NAV_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTab(item.id)}
                      className={`hover:text-[#FFBA84] transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === item.id ? 'text-[#FFBA84]' : ''
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs tracking-[0.1em] text-[#FCFAF2]/50">
              <p>©2026《山線未眠 167》線上策展團隊 All Rights Reserved.</p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}