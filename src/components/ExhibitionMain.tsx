import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ExternalLink,
  Footprints,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  ARCHIVE_PLATES,
  CULTURAL_LINKS,
  CURATORIAL_CREDITS,
  ExhibitionTabId,
  NAV_ITEMS,
} from '../data/exhibitionData';
import { LanguageCode, UI_TEXT, useLanguage } from '../utils/i18n';
import { soundEngine } from '../utils/soundEngine';
import { InteractiveMap } from './InteractiveMap';
import { MountainLineWeather } from './MountainLineWeather';
import { ResilientImage } from './ResilientImage';

const WEB3FORMS_ACCESS_KEY = '8987e050-1a04-4391-b272-bf9391f5d83c';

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

const MAIN_UI: Record<
  LanguageCode,
  {
    archiveKicker: string;
    archiveTitle: string;
    archiveDesc: string;
    searchPlaceholder: string;
    searchAria: string;
    clearSearchAria: string;
    foundCount: (found: number, total: number) => string;
    totalCount: (total: number) => string;
    noMatchTitle: (q: string) => string;
    noMatchHint: string;
    showAllBtn: (total: number) => string;
    collapseLabel: string;
    expandLabel: string;
    storyHeading: string;
    walkingTipHeading: string;
    sourceLabel: string;
    visualNoteTitle: string;
    visualNoteBody: string;
    aboutKicker: string;
    aboutTitle: string;
    aboutSub: string;
    aboutP1: string;
    aboutQuote: string;
    aboutP2: string;
    teamHeading: string;
    feedbackHeading: string;
    feedbackSubtitle: string;
    feedbackOpenLabel: string;
    feedbackCloseLabel: string;
    feedbackDesc: string;
    feedbackNameLabel: string;
    feedbackNamePlaceholder: string;
    feedbackEmailLabel: string;
    feedbackEmailPlaceholder: string;
    feedbackMessageLabel: string;
    feedbackMessagePlaceholder: string;
    feedbackSubmitBtn: string;
    feedbackSubmittingBtn: string;
    feedbackSuccessTitle: string;
    feedbackSuccessBody: string;
    feedbackAnotherBtn: string;
    feedbackErrorMsg: string;
    linksKicker: string;
    linksTitle: string;
    linksDesc: string;
    visitLink: string;
    linkPending: string;
    footerCreditsTitle: string;
    footerAdvisorLabel: string;
    footerMembersLabel: string;
    footerCopyright: string;
  }
> = {
  zh: {
    archiveKicker: '02. 沿線圖鑑',
    archiveTitle: '舊山線沿線物件介紹',
    archiveDesc: '點擊任一項目即可向下展開大圖、小故事與散步提示。',
    searchPlaceholder: '搜尋標題或任何關鍵字（如：勝興、402、路牌、隧道、樟腦…）',
    searchAria: '搜尋沿線圖鑑內容',
    clearSearchAria: '清除搜尋關鍵字',
    foundCount: (f, t) => `找到 ${f} / ${t} 筆符合項目`,
    totalCount: (t) => `共 ${t} 筆沿線圖鑑`,
    noMatchTitle: (q) => `找不到與「${q}」相符的圖鑑內容`,
    noMatchHint: '試試看其他車站名稱、鐵道設施或關鍵字',
    showAllBtn: (t) => `顯示全部 ${t} 個項目`,
    collapseLabel: '收合內容',
    expandLabel: '展開檔案',
    storyHeading: '故事簡介',
    walkingTipHeading: '散步提示',
    sourceLabel: '參考資料：',
    visualNoteTitle: '視覺與圖像說明',
    visualNoteBody:
      '本展全系列視覺均以手繪插畫風格呈現。結合實地踏查攝影與公開文史影像進行影像處理，在保留百年站體、工程遺跡與列車細節考據的同時，以一致的筆觸語彙串聯三義至豐原的舊山線地景記憶。',
    aboutKicker: '03. 關於本展',
    aboutTitle: '當末班列車駛離勝興，記憶仍停留在 21:10',
    aboutSub: '1998 勝興・回憶舊山線線上策展',
    aboutP1:
      '1998年9月23日晚間21:10，隨著山線雙軌新線完工通車，臺鐵167次南下莒光號成為最後一班停靠勝興車站的定期列車。自1908年縱貫線全線貫通以來，舊山線自三義攀升、穿越苗栗與台中交界的崇山峻嶺直至豐原，承載了九十年間無數旅人、林業物產與地方聚落的悲歡離合。',
    aboutQuote:
      '「鐵道停駛之後，月台並未真正沉寂；每一張車票、每一道磚拱與夜風，都替這座山城保存了時間的刻度。」',
    aboutP2:
      '《山線未眠 167》以線上互動策展為載體，將歷史檔案轉化為具身化的時間旅程：觀展者從漆黑夜色中的序幕啟程，走進記憶裡的台鐵舊式自動售票機，親手點選那張通往1998年秋夜的「臺北 → 勝興」車票。隨著車票緩緩吐出，邀請未曾親歷那個夜晚的我們，重新踏入舊山線的沿線地景與文化檔案，看見交通動脈退役後，依然在山城裡清醒著的百年記憶。',
    teamHeading: '策展製作團隊',
    feedbackHeading: '觀展回饋',
    feedbackSubtitle: '寫下您的觀展心得、建議或文史指正',
    feedbackOpenLabel: '展開填寫',
    feedbackCloseLabel: '收合表單',
    feedbackDesc: '歡迎留下觀展心得、建議或文史指正，訊息將直接寄送給策展團隊。',
    feedbackNameLabel: '稱呼',
    feedbackNamePlaceholder: '請輸入您的姓名或暱稱',
    feedbackEmailLabel: '聯絡信箱（選填）',
    feedbackEmailPlaceholder: '若希望收到回覆可留下 Email',
    feedbackMessageLabel: '留言內容',
    feedbackMessagePlaceholder: '寫下您對《山線未眠 167》的想法、回憶或建議…',
    feedbackSubmitBtn: '送出回饋',
    feedbackSubmittingBtn: '傳送中…',
    feedbackSuccessTitle: '已收到您的觀展回饋',
    feedbackSuccessBody: '感謝您搭乘 167 次列車走訪舊山線，我們已將您的訊息寄送給策展團隊。',
    feedbackAnotherBtn: '再寫一則',
    feedbackErrorMsg: '傳送時發生異常，請稍後再試一次。',
    linksKicker: '04. 山線連結',
    linksTitle: '地方聚落與走讀資源',
    linksDesc: '從線上策展走回舊山線現場。點擊以下連結了解更多。',
    visitLink: '前往連結',
    linkPending: '連結待補',
    footerCreditsTitle: '製作與策展',
    footerAdvisorLabel: '指導老師',
    footerMembersLabel: '成員',
    footerCopyright: '©2026《山線未眠 167》線上策展團隊 All Rights Reserved.',
  },
  en: {
    archiveKicker: '02. LINE ARCHIVE',
    archiveTitle: 'Historic Sites & Relics Along the Line',
    archiveDesc: 'Select any entry below to expand archival artwork, stories, and modern walking tips.',
    searchPlaceholder: 'Search stations or keywords (e.g. Shengxing, 402, Tablet, Tunnel, Camphor...)',
    searchAria: 'Search line archive',
    clearSearchAria: 'Clear search query',
    foundCount: (f, t) => `Showing ${f} of ${t} entries`,
    totalCount: (t) => `${t} Archival Entries`,
    noMatchTitle: (q) => `No entries found matching "${q}"`,
    noMatchHint: 'Try another station name, railway relic, or keyword',
    showAllBtn: (t) => `Show All ${t} Entries`,
    collapseLabel: 'Collapse',
    expandLabel: 'Expand File',
    storyHeading: 'Historical Story',
    walkingTipHeading: 'Walking Tip',
    sourceLabel: 'Source: ',
    visualNoteTitle: 'Visual & Illustration Note',
    visualNoteBody:
      'All exhibition visuals are rendered in a cohesive hand-drawn illustration style, combining field survey photography with public archival imagery to preserve authentic architectural and locomotive details from Sanyi to Fengyuan.',
    aboutKicker: '03. ABOUT THE EXHIBITION',
    aboutTitle: 'When the Final Train Left Shengxing, Memory Stayed at 21:10',
    aboutSub: '1998 Shengxing · Old Mountain Line Online Exhibition',
    aboutP1:
      'At 21:10 on the night of September 23, 1998, with the opening of the double-track New Mountain Line, southbound Chu-Kuang Express No. 167 became the last scheduled train to call at Shengxing Station. Since the completion of the Western Trunk Line in 1908, the Old Mountain Line climbed from Sanyi across rugged ridges to Fengyuan, carrying ninety years of travelers, forestry goods, and community stories.',
    aboutQuote:
      '"Even after the trains stopped running, the platform never truly fell silent; every ticket, brick arch, and mountain breeze preserves the pulse of time."',
    aboutP2:
      '"Sleepless 167" transforms historical archives into an embodied interactive journey: visitors begin in the dark prologue, operate a vintage TRA push-button ticket machine to issue a ticket from Taipei to Shengxing, and explore thirteen stations and engineering relics along the line.',
    teamHeading: 'Curatorial & Production Team',
    feedbackHeading: 'Visitor Feedback',
    feedbackSubtitle: 'Share your thoughts, memories, or historical notes with us',
    feedbackOpenLabel: 'Open Form',
    feedbackCloseLabel: 'Collapse',
    feedbackDesc: 'Share your thoughts, memories, or historical notes directly with the curatorial team.',
    feedbackNameLabel: 'Name',
    feedbackNamePlaceholder: 'Your name or nickname',
    feedbackEmailLabel: 'Email (Optional)',
    feedbackEmailPlaceholder: 'Leave your email if you would like a reply',
    feedbackMessageLabel: 'Message',
    feedbackMessagePlaceholder: 'Write your reflections or suggestions about Sleepless 167...',
    feedbackSubmitBtn: 'Send Feedback',
    feedbackSubmittingBtn: 'Sending...',
    feedbackSuccessTitle: 'Feedback Received',
    feedbackSuccessBody: 'Thank you for riding Train 167 with us. Your message has been sent to the curatorial team.',
    feedbackAnotherBtn: 'Send Another',
    feedbackErrorMsg: 'Failed to send message. Please try again shortly.',
    linksKicker: '04. LOCAL LINKS',
    linksTitle: 'Heritage & Walking Resources',
    linksDesc: 'Step from the digital exhibition back onto the historic Old Mountain Line.',
    visitLink: 'Visit Link',
    linkPending: 'Coming Soon',
    footerCreditsTitle: 'Curated & Produced By',
    footerAdvisorLabel: 'Advisor',
    footerMembersLabel: 'Team',
    footerCopyright: '©2026 Sleepless 167 Online Exhibition Team. All Rights Reserved.',
  },
  ja: {
    archiveKicker: '02. 沿線図鑑',
    archiveTitle: '旧山線 沿線の名所と鉄道遺産',
    archiveDesc: '各項目をクリックすると、イラスト・歴史ストーリー・散策ヒントが展開されます。',
    searchPlaceholder: '駅名やキーワードを検索（例：勝興、402、閉塞器、トンネル、樟脳…）',
    searchAria: '沿線図鑑を検索',
    clearSearchAria: '検索ワードをクリア',
    foundCount: (f, t) => `${t} 件中 ${f} 件を表示`,
    totalCount: (t) => `全 ${t} 件の沿線アーカイブ`,
    noMatchTitle: (q) => `「${q}」に一致する項目が見つかりませんでした`,
    noMatchHint: '別の駅名や鉄道設備、キーワードをお試しください',
    showAllBtn: (t) => `全 ${t} 件を表示する`,
    collapseLabel: '閉じる',
    expandLabel: '詳細を開く',
    storyHeading: 'ストーリー紹介',
    walkingTipHeading: '散策ヒント',
    sourceLabel: '参考文献：',
    visualNoteTitle: 'ビジュアル・図版について',
    visualNoteBody:
      '本展のすべてのビジュアルは統一された手描きイラスト調で制作されています。現地調査の写真と公的歴史資料をもとに、百年駅舎や土木遺産、車両の細部を考証しながら、三義から豊原までの旧山線の記憶を繋ぎました。',
    aboutKicker: '03. 本展について',
    aboutTitle: '最終列車が勝興を離れた夜も、記憶は 21:10 のまま眠らない',
    aboutSub: '1998 勝興・旧山線オンライン企画展',
    aboutP1:
      '1998年9月23日夜21時10分、複線化された新山線の開通に伴い、下り急行「莒光167次」が勝興駅に停車する最後の定期列車となりました。1908年の縦貫線全通以来、三義から険しい山々を越えて豊原へと至る旧山線は、90年間にわたり無数の旅人と林業物産、そして沿線集落の歩みを支え続けました。',
    aboutQuote:
      '「列車が去ったあとも、ホームが本当に静まり返ることはありませんでした。一枚の切符、レンガのアーチ、夜風のすべてがこの山の街の時間を刻み続けています。」',
    aboutP2:
      '『山線未眠 167』は歴史アーカイブを体感型の時間旅行へと再構成したオンライン企画展です。漆黒の序幕から始まり、懐かしの自動券売機で「台北 → 勝興」の硬券を発券し、廃線後も山あいで息づく13の駅と鉄道遺産の物語を巡ります。',
    teamHeading: 'キュレーション・制作チーム',
    feedbackHeading: 'ご感想・フィードバック',
    feedbackSubtitle: '展示のご感想やご意見をお寄せください',
    feedbackOpenLabel: 'フォームを開く',
    feedbackCloseLabel: '閉じる',
    feedbackDesc: '展示のご感想やご意見をお寄せください。制作チームへ直接メールで送信されます。',
    feedbackNameLabel: 'お名前',
    feedbackNamePlaceholder: 'お名前またはニックネーム',
    feedbackEmailLabel: 'メールアドレス（任意）',
    feedbackEmailPlaceholder: '返信をご希望の場合はご記入ください',
    feedbackMessageLabel: 'メッセージ',
    feedbackMessagePlaceholder: '『山線未眠 167』へのご感想や思い出をお書きください…',
    feedbackSubmitBtn: '送信する',
    feedbackSubmittingBtn: '送信中…',
    feedbackSuccessTitle: 'ご感想を受け付けました',
    feedbackSuccessBody: '莒光167次列車へのご乗車ありがとうございます。メッセージは制作チームへ送信されました。',
    feedbackAnotherBtn: '別のメッセージを送る',
    feedbackErrorMsg: '送信中にエラーが発生しました。時間をおいて再度お試しください。',
    linksKicker: '04. 山線リンク',
    linksTitle: '地域の集落と散策ガイド',
    linksDesc: 'オンライン展示から実際の旧山線の現地へ。以下のリンクから詳細をご覧いただけます。',
    visitLink: 'リンクを開く',
    linkPending: '準備中',
    footerCreditsTitle: '企画・制作',
    footerAdvisorLabel: '指導教員',
    footerMembersLabel: 'メンバー',
    footerCopyright: '©2026《山線未眠 167》オンライン企画展チーム All Rights Reserved.',
  },
};

export function ExhibitionMain({
  activeTab,
  onSelectTab,
  onOpenTicketMachine,
  hasTicket,
  activeMapModalId,
  onOpenMapModal,
  onCloseMapModal,
}: ExhibitionMainProps) {
  const [lang] = useLanguage();
  const ui = MAIN_UI[lang];
  const globalUi = UI_TEXT[lang];

  const [expandedPlateId, setExpandedPlateId] = useState<string>(
    ARCHIVE_PLATES[0]?.id ?? ''
  );
  const [archiveQuery, setArchiveQuery] = useState<string>('');
  const [visitedIds, setVisitedIds] = useState<string[]>([]);

  // 觀展回饋下拉展開與表單狀態
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [fbName, setFbName] = useState('');
  const [fbEmail, setFbEmail] = useState('');
  const [fbMessage, setFbMessage] = useState('');
  const [fbStatus, setFbStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  const handleToggleFeedback = () => {
    if (isFeedbackOpen) {
      soundEngine.playRejectBuzz();
    } else {
      soundEngine.playSelectClick();
    }
    setIsFeedbackOpen((prev) => !prev);
  };

  const handleFeedbackSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!fbName.trim() || !fbMessage.trim() || fbStatus === 'submitting') return;

    soundEngine.playSelectClick();
    setFbStatus('submitting');

    try {
      const trimmedEmail = fbEmail.trim();
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `【山線未眠 167 觀展回饋】來自 ${fbName.trim()} 的留言`,
          from_name: '山線未眠 167 線上策展',
          name: fbName.trim(),
          email: trimmedEmail || 'visitor-noreply@sleepless167.local',
          replyto: trimmedEmail || undefined,
          message: `${fbMessage.trim()}\n\n---\n觀展語系：${lang.toUpperCase()}${trimmedEmail ? '' : '（訪客未填寫聯絡信箱）'}`,
          botcheck: false,
        }),
      });

      const result = await response.json();
      if (result.success) {
        soundEngine.playMechanicalStamp();
        setFbStatus('success');
        setFbName('');
        setFbEmail('');
        setFbMessage('');
      } else {
        soundEngine.playRejectBuzz();
        setFbStatus('error');
      }
    } catch {
      soundEngine.playRejectBuzz();
      setFbStatus('error');
    }
  };

  useEffect(() => {
    const handleVisitedUpdate = (e: Event) => {
      const detail = (e as CustomEvent<string[]>).detail;
      if (Array.isArray(detail)) setVisitedIds(detail);
    };
    window.addEventListener('shengxing-visited-updated', handleVisitedUpdate);
    return () => window.removeEventListener('shengxing-visited-updated', handleVisitedUpdate);
  }, []);

  const localizedPlates = useMemo(() => {
    return ARCHIVE_PLATES.map((plate) => {
      const loc = lang !== 'zh' ? (plate as Record<string, any>)[lang] : null;
      return {
        ...plate,
        categoryTag: loc?.categoryTag ?? plate.categoryTag,
        title: loc?.name ?? plate.title,
        subtitle: loc?.subtitle ?? plate.subtitle,
        story: loc?.story ?? plate.story,
        walkingTip: loc?.walkingTip ?? plate.walkingTip,
      };
    });
  }, [lang]);

  const filteredPlates = useMemo(() => {
    const trimmed = archiveQuery.trim().toLowerCase();
    const indexed = localizedPlates.map((plate, index) => ({ plate, index }));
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
  }, [archiveQuery, localizedPlates]);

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
              <p className="text-xs tracking-[0.2em] text-[#F05E1C]">{ui.archiveKicker}</p>
              <h1 className="mt-2 text-3xl sm:text-4xl tracking-[0.14em] font-normal text-[#0C0C0C]">
                {ui.archiveTitle}
              </h1>
              <p className="mt-3 text-sm sm:text-base leading-[1.8] text-[#0C0C0C]/70 max-w-2xl">
                {ui.archiveDesc}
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
                    placeholder={ui.searchPlaceholder}
                    aria-label={ui.searchAria}
                    className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-[#FCFAF2] border border-[#0C0C0C]/20 focus:border-[#F05E1C] focus:outline-none text-sm text-[#0C0C0C] placeholder:text-[#0C0C0C]/40 transition-colors"
                  />
                  {archiveQuery && (
                    <button
                      type="button"
                      onClick={() => setArchiveQuery('')}
                      aria-label={ui.clearSearchAria}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#0C0C0C]/50 hover:text-[#F05E1C] transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <p className="text-xs tabular-nums tracking-[0.08em] text-[#0C0C0C]/55">
                  {archiveQuery.trim()
                    ? ui.foundCount(filteredPlates.length, localizedPlates.length)
                    : ui.totalCount(localizedPlates.length)}
                </p>
              </div>
            </header>

            <div className="mt-6 border-t border-[#0C0C0C]/15">
              {filteredPlates.length === 0 ? (
                <div className="py-16 text-center border-b border-[#0C0C0C]/15">
                  <p className="text-base tracking-[0.1em] text-[#0C0C0C]/75">
                    {ui.noMatchTitle(archiveQuery.trim())}
                  </p>
                  <p className="mt-2 text-xs text-[#0C0C0C]/50">{ui.noMatchHint}</p>
                  <button
                    type="button"
                    onClick={() => setArchiveQuery('')}
                    className="mt-5 min-h-[40px] px-5 py-2 border border-[#0C0C0C]/25 text-xs tracking-[0.14em] text-[#0C0C0C] hover:border-[#F05E1C] hover:text-[#F05E1C] transition-colors cursor-pointer"
                  >
                    {ui.showAllBtn(localizedPlates.length)}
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
                            {isExpanded ? ui.collapseLabel : ui.expandLabel}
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
                                  fallbackSubtitle={`#${orderLabel}`}
                                />
                              </div>
                            </div>

                            <div className="md:col-span-7 flex flex-col justify-between gap-5">
                              <div>
                                <p className="text-xs font-semibold tracking-[0.16em] text-[#F05E1C]">
                                  {ui.storyHeading}
                                </p>
                                <p className="mt-2 text-[15px] leading-[1.9] text-[#0C0C0C]/85 whitespace-pre-line">
                                  {plate.story}
                                </p>
                              </div>

                              {plate.walkingTip && (
                                <div className="p-4 bg-[#FFBA84]/15 border-l-3 border-[#F05E1C]">
                                  <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#F05E1C]">
                                    <Footprints className="w-4 h-4" aria-hidden="true" />
                                    <span>{ui.walkingTipHeading}</span>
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
                                      {ui.sourceLabel}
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
                {ui.visualNoteTitle}
              </p>
              <p className="mt-1.5">{ui.visualNoteBody}</p>
            </footer>
          </div>
        )}

        {/* 03. 關於本展 */}
        {activeTab === 'about' && (
          <div key="tab-about" className="animate-page-enter max-w-[1240px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
            <header className="pb-8 border-b border-[#0C0C0C]/15">
              <p className="text-xs tracking-[0.2em] text-[#F05E1C]">{ui.aboutKicker}</p>
              <h1 className="mt-2 text-3xl sm:text-4xl tracking-[0.14em] font-normal text-[#0C0C0C] max-w-2xl [text-wrap:balance]">
                {ui.aboutTitle}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs tracking-[0.14em] text-[#0C0C0C]/60">
                <span>{ui.aboutSub}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">2026.12.15</span>
              </div>
            </header>

            {/* 上半部：策展論述（左）與策展團隊（右） */}
            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-7 space-y-6 text-base leading-[1.9] text-[#0C0C0C]/85 max-w-2xl">
                <p>{ui.aboutP1}</p>

                <blockquote className="my-8 py-6 border-t border-b border-[#0C0C0C]/20 text-xl sm:text-2xl leading-[1.65] tracking-[0.1em] text-[#0C0C0C]">
                  {ui.aboutQuote}
                </blockquote>

                <p>{ui.aboutP2}</p>
              </div>

              <aside className="lg:col-span-5">
                <div className="border-t border-[#0C0C0C] pt-5">
                  <h2 className="text-sm tracking-[0.2em] text-[#F05E1C]">{ui.teamHeading}</h2>
                  <dl className="mt-5 divide-y divide-[#0C0C0C]/12">
                    {CURATORIAL_CREDITS.map((credit: Record<string, any>) => {
                      const roleLabel =
                        lang === 'en'
                          ? credit.roleEn ?? credit.role
                          : lang === 'ja'
                            ? credit.roleJa ?? credit.role
                            : credit.role;
                      const membersList =
                        lang === 'en'
                          ? credit.membersEn ?? credit.members
                          : lang === 'ja'
                            ? credit.membersJa ?? credit.members
                            : credit.members;
                      const noteLabel =
                        lang === 'en'
                          ? credit.noteEn ?? credit.note
                          : lang === 'ja'
                            ? credit.noteJa ?? credit.note
                            : credit.note;

                      return (
                        <div key={credit.role} className="py-4 first:pt-0">
                          <dt className="text-xs tracking-[0.16em] text-[#0C0C0C]/55">
                            {roleLabel}
                          </dt>
                          {credit.memberDetails ? (
                            <dd className="mt-3 space-y-3.5">
                              {credit.memberDetails.map((member: Record<string, any>) => {
                                const memberName =
                                  lang === 'en'
                                    ? member.nameEn ?? member.name
                                    : lang === 'ja'
                                      ? member.nameJa ?? member.name
                                      : member.name;
                                const memberTask =
                                  lang === 'en'
                                    ? member.taskEn ?? member.task
                                    : lang === 'ja'
                                      ? member.taskJa ?? member.task
                                      : member.task;
                                return (
                                  <div key={member.name}>
                                    <p className="text-xl tracking-[0.14em] text-[#0C0C0C]">
                                      {memberName}
                                    </p>
                                    <p className="mt-1 text-xs leading-relaxed text-[#0C0C0C]/65">
                                      {memberTask}
                                    </p>
                                  </div>
                                );
                              })}
                            </dd>
                          ) : (
                            <>
                              <dd className="mt-1.5 text-xl tracking-[0.14em] text-[#0C0C0C]">
                                {membersList.join(lang === 'en' ? ', ' : '、')}
                              </dd>
                              {noteLabel && (
                                <dd className="mt-1 text-xs leading-relaxed text-[#0C0C0C]/65">
                                  {noteLabel}
                                </dd>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </dl>
                </div>
              </aside>
            </div>

            {/* 下半部：全寬橫向可收合「觀展回饋」下拉區塊（避免左右留白不均） */}
            <section
              aria-label={ui.feedbackHeading}
              className="mt-14 border-t border-b border-[#0C0C0C]/20"
            >
              <button
                type="button"
                onClick={handleToggleFeedback}
                aria-expanded={isFeedbackOpen}
                aria-controls="visitor-feedback-drawer"
                className={`w-full py-5 px-4 sm:px-6 flex items-center justify-between gap-4 text-left transition-colors duration-300 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#F05E1C] ${
                  isFeedbackOpen ? 'bg-[#FFBA84]/15' : 'hover:bg-[#FFBA84]/10'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <MessageSquarePlus
                    className="w-5 h-5 text-[#F05E1C] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg tracking-[0.16em] font-normal text-[#0C0C0C]">
                      {ui.feedbackHeading}
                    </h2>
                    <p className="mt-0.5 text-xs tracking-[0.08em] text-[#0C0C0C]/65 truncate">
                      {ui.feedbackSubtitle}
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 text-xs tracking-[0.14em] text-[#0C0C0C]/70 shrink-0">
                  <span className="hidden sm:inline">
                    {isFeedbackOpen ? ui.feedbackCloseLabel : ui.feedbackOpenLabel}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isFeedbackOpen ? 'rotate-180 text-[#F05E1C]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </button>

              <div
                id="visitor-feedback-drawer"
                aria-hidden={!isFeedbackOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isFeedbackOpen
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="px-4 sm:px-6 pt-4 pb-8 border-t border-[#0C0C0C]/12">
                    <p className="text-xs sm:text-sm leading-[1.8] text-[#0C0C0C]/70 max-w-2xl">
                      {ui.feedbackDesc}
                    </p>

                    {fbStatus === 'success' ? (
                      <div className="mt-5 p-5 bg-[#FFBA84]/15 border border-[#FFBA84] space-y-3 max-w-2xl animate-notice-enter">
                        <div className="flex items-center gap-2 text-sm font-semibold tracking-[0.1em] text-[#F05E1C]">
                          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{ui.feedbackSuccessTitle}</span>
                        </div>
                        <p className="text-xs sm:text-sm leading-[1.8] text-[#0C0C0C]/80">
                          {ui.feedbackSuccessBody}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playSelectClick();
                            setFbStatus('idle');
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 text-xs tracking-[0.12em] border border-[#0C0C0C]/25 text-[#0C0C0C] hover:border-[#F05E1C] hover:text-[#F05E1C] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{ui.feedbackAnotherBtn}</span>
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleFeedbackSubmit} className="mt-5 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="visitor-fb-name"
                              className="block text-xs tracking-[0.14em] text-[#0C0C0C]/75 mb-1.5"
                            >
                              {ui.feedbackNameLabel} <span className="text-[#F05E1C]">*</span>
                            </label>
                            <input
                              id="visitor-fb-name"
                              type="text"
                              required
                              maxLength={80}
                              value={fbName}
                              onChange={(e) => setFbName(e.target.value)}
                              placeholder={ui.feedbackNamePlaceholder}
                              className="w-full min-h-[42px] px-3.5 py-2 bg-[#FCFAF2] border border-[#0C0C0C]/20 focus:border-[#F05E1C] focus:outline-none text-sm text-[#0C0C0C] transition-colors"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="visitor-fb-email"
                              className="block text-xs tracking-[0.14em] text-[#0C0C0C]/75 mb-1.5"
                            >
                              {ui.feedbackEmailLabel}
                            </label>
                            <input
                              id="visitor-fb-email"
                              type="email"
                              maxLength={120}
                              value={fbEmail}
                              onChange={(e) => setFbEmail(e.target.value)}
                              placeholder={ui.feedbackEmailPlaceholder}
                              className="w-full min-h-[42px] px-3.5 py-2 bg-[#FCFAF2] border border-[#0C0C0C]/20 focus:border-[#F05E1C] focus:outline-none text-sm text-[#0C0C0C] transition-colors"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="visitor-fb-message"
                            className="block text-xs tracking-[0.14em] text-[#0C0C0C]/75 mb-1.5"
                          >
                            {ui.feedbackMessageLabel} <span className="text-[#F05E1C]">*</span>
                          </label>
                          <textarea
                            id="visitor-fb-message"
                            required
                            rows={3}
                            maxLength={2000}
                            value={fbMessage}
                            onChange={(e) => setFbMessage(e.target.value)}
                            placeholder={ui.feedbackMessagePlaceholder}
                            className="w-full px-3.5 py-2.5 bg-[#FCFAF2] border border-[#0C0C0C]/20 focus:border-[#F05E1C] focus:outline-none text-sm leading-[1.8] text-[#0C0C0C] resize-y transition-colors"
                          />
                        </div>

                        {fbStatus === 'error' && (
                          <p className="text-xs text-[#F05E1C] leading-relaxed">
                            {ui.feedbackErrorMsg}
                          </p>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={fbStatus === 'submitting' || !fbName.trim() || !fbMessage.trim()}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[42px] px-6 py-2 bg-[#0C0C0C] text-[#FCFAF2] hover:bg-[#F05E1C] disabled:opacity-45 disabled:pointer-events-none text-xs sm:text-sm tracking-[0.16em] transition-colors cursor-pointer"
                          >
                            {fbStatus === 'submitting' ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                <span>{ui.feedbackSubmittingBtn}</span>
                              </>
                            ) : (
                              <>
                                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{ui.feedbackSubmitBtn}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* 04. 山線連結 */}
        {activeTab === 'links' && (
          <div key="tab-links" className="animate-page-enter max-w-[1040px] mx-auto px-5 sm:px-8 py-12 lg:py-16">
            <header className="pb-8 border-b border-[#0C0C0C]/15 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-5">
                <p className="text-xs tracking-[0.2em] text-[#F05E1C]">{ui.linksKicker}</p>
                <h1 className="mt-2 text-3xl sm:text-4xl tracking-[0.14em] font-normal text-[#0C0C0C]">
                  {ui.linksTitle}
                </h1>
                <p className="mt-3 text-sm sm:text-base leading-[1.8] text-[#0C0C0C]/70">
                  {ui.linksDesc}
                </p>
              </div>

              <div className="lg:col-span-7">
                <MountainLineWeather />
              </div>
            </header>

            <div className="mt-8 border-t border-[#0C0C0C]/15">
              {CULTURAL_LINKS.map((item: Record<string, any>, idx) => {
                const hasUrl = Boolean(item.url);
                const linkTitle =
                  lang === 'en'
                    ? item.titleEn ?? item.title
                    : lang === 'ja'
                      ? item.titleJa ?? item.title
                      : item.title;
                const linkDesc =
                  lang === 'en'
                    ? item.descriptionEn ?? item.description
                    : lang === 'ja'
                      ? item.descriptionJa ?? item.description
                      : item.description;

                const content = (
                  <div className="w-full mx-0 box-border py-6 px-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors group-hover:bg-[#FFBA84]/12">
                    <div className="flex items-baseline gap-4 min-w-0">
                      <span className="text-xs tabular-nums text-[#F05E1C] shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-lg sm:text-xl tracking-[0.1em] font-normal text-[#0C0C0C] group-hover:text-[#F05E1C] transition-colors">
                          {linkTitle}
                        </h2>
                        <p className="mt-1.5 text-sm leading-[1.8] text-[#0C0C0C]/70">
                          {linkDesc}
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] shrink-0 pl-8 sm:pl-0">
                      {hasUrl ? (
                        <span className="inline-flex items-center gap-1.5 text-[#0B346E] group-hover:text-[#F05E1C] transition-colors">
                          <span>{ui.visitLink}</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      ) : (
                        <span className="text-[#0C0C0C]/40">{ui.linkPending}</span>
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
                  {globalUi.siteTitle}
                </p>
                <p className="mt-2 text-xs tracking-[0.16em] text-[#FFBA84]">
                  {globalUi.siteSubtitle}
                </p>
              </div>

              <div className="md:col-span-5 space-y-2.5 text-sm">
                <p className="text-xs tracking-[0.2em] text-[#FFBA84]">
                  {ui.footerCreditsTitle}
                </p>
                <p className="text-[#FCFAF2]/90 tracking-[0.08em]">
                  <span className="text-[#FCFAF2]/55 mr-2">{ui.footerAdvisorLabel}</span>
                  {lang === 'en'
                    ? 'Assoc. Prof. Hui Tu'
                    : lang === 'ja'
                      ? '涂卉 准教授'
                      : '涂卉 副教授'}
                </p>
                <p className="text-[#FCFAF2]/90 tracking-[0.08em] leading-relaxed">
                  <span className="text-[#FCFAF2]/55 mr-2">{ui.footerMembersLabel}</span>
                  {lang === 'en'
                    ? 'Li-Wei Hsu, Chu-Hui Chen, Hung-Lun Chen, Ni-Ni Hsieh'
                    : '徐立威、陳主卉、陳宏倫、謝妮霓'}
                </p>
              </div>

              <div className="md:col-span-4 flex flex-col items-start md:items-end justify-start gap-4">
                <div className="flex flex-wrap md:justify-end gap-x-5 gap-y-2 text-xs tracking-[0.14em] text-[#FCFAF2]/75">
                  {NAV_ITEMS.map((item) => {
                    const localizedNav =
                      globalUi.nav[item.id as keyof typeof globalUi.nav];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigateTab(item.id)}
                        className={`hover:text-[#FFBA84] transition-colors cursor-pointer whitespace-nowrap ${
                          activeTab === item.id ? 'text-[#FFBA84]' : ''
                        }`}
                      >
                        {localizedNav?.label ?? item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs tracking-[0.1em] text-[#FCFAF2]/50">
              <p>{ui.footerCopyright}</p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
