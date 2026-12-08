import { useEffect, useState } from 'react';

export type LanguageCode = 'zh' | 'en' | 'ja';

const LANG_STORAGE_KEY = 'shengxing-167-lang';
const LANG_CHANGE_EVENT = 'shengxing-167-lang-change';

function detectBrowserLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') return 'zh';

  // 取得瀏覽器偏好語言清單（優先順序由高到低）
  const candidates: string[] = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? [...navigator.languages]
    : navigator.language
      ? [navigator.language]
      : [];

  for (const rawLang of candidates) {
    const normalized = rawLang.trim().toLowerCase();
    if (!normalized) continue;

    // 1. 任何中文語系（zh-TW, zh-CN, zh-HK, zh-Hant, zh-Hans 等）一律使用繁體中文
    if (normalized === 'zh' || normalized.startsWith('zh-')) {
      return 'zh';
    }

    // 2. 日文語系（ja, ja-JP 等）使用日文
    if (normalized === 'ja' || normalized.startsWith('ja-')) {
      return 'ja';
    }

    // 3. 若首要語言為中日文以外的其他語系（如 en, ko, fr, es 等），一律使用英文
    return 'en';
  }

  return 'en';
}

function syncHtmlLangAttribute(lang: LanguageCode) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang =
    lang === 'zh' ? 'zh-Hant-TW' : lang === 'en' ? 'en' : 'ja';
}

export function getStoredLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'zh';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'zh' || saved === 'en' || saved === 'ja') {
      syncHtmlLangAttribute(saved);
      return saved;
    }
  } catch {
    // Ignore storage access restrictions
  }

  const detected = detectBrowserLanguage();
  syncHtmlLangAttribute(detected);
  return detected;
}

export function setStoredLanguage(lang: LanguageCode) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore
  }
  syncHtmlLangAttribute(lang);
  window.dispatchEvent(new CustomEvent(LANG_CHANGE_EVENT, { detail: lang }));
}

export function useLanguage(): [LanguageCode, (lang: LanguageCode) => void] {
  const [lang, setLangState] = useState<LanguageCode>(getStoredLanguage);

  useEffect(() => {
    const handleLangChange = (e: Event) => {
      const customEvent = e as CustomEvent<LanguageCode>;
      if (customEvent.detail) {
        setLangState(customEvent.detail);
      } else {
        setLangState(getStoredLanguage());
      }
    };
    window.addEventListener(LANG_CHANGE_EVENT, handleLangChange);
    return () => window.removeEventListener(LANG_CHANGE_EVENT, handleLangChange);
  }, []);

  const updateLang = (next: LanguageCode) => {
    setLangState(next);
    setStoredLanguage(next);
  };

  return [lang, updateLang];
}

// 導覽列與全站基礎 UI 詞庫（後續可持續擴充）
export const UI_TEXT: Record<
  LanguageCode,
  {
    menu: string;
    siteTitle: string;
    siteSubtitle: string;
    darkMode: string;
    lightMode: string;
    soundOn: string;
    soundOff: string;
    currentPage: string;
    revisitTitle: string;
    replayPrologue: string;
    ticketMachine: string;
    nav: {
      explore: { label: string; subtitle: string };
      archive: { label: string; subtitle: string };
      about: { label: string; subtitle: string };
      links: { label: string; subtitle: string };
    };
  }
> = {
  zh: {
    menu: '選單',
    siteTitle: '山線未眠 167',
    siteSubtitle: '1998 勝興・回憶舊山線線上策展',
    darkMode: '深色',
    lightMode: '淺色',
    soundOn: '音效',
    soundOff: '靜音',
    currentPage: '當前頁',
    revisitTitle: '重溫序曲',
    replayPrologue: '重回序幕',
    ticketMachine: '自動售票機',
    nav: {
      explore: { label: '探索舊山線', subtitle: '1998.09.23末班莒光167與山線軌跡' },
      archive: { label: '沿線圖鑑', subtitle: '舊山線13個景點與鐵道設施介紹' },
      about: { label: '關於本展', subtitle: '策展論述與製作團隊' },
      links: { label: '山線連結', subtitle: '地方聚落與走讀資源' },
    },
  },
  en: {
    menu: 'Menu',
    siteTitle: 'Sleepless 167',
    siteSubtitle: '1998 Shengxing · Old Mountain Line Online Exhibition',
    darkMode: 'Dark',
    lightMode: 'Light',
    soundOn: 'Sound',
    soundOff: 'Muted',
    currentPage: 'Current',
    revisitTitle: 'Revisit Intro',
    replayPrologue: 'Prologue',
    ticketMachine: 'Ticket Machine',
    nav: {
      explore: { label: 'Explore Line', subtitle: 'Last Chu-Kuang 167 & Mountain Track' },
      archive: { label: 'Line Archive', subtitle: '13 Historic Sites & Railway Relics' },
      about: { label: 'About', subtitle: 'Curatorial Statement & Team' },
      links: { label: 'Local Links', subtitle: 'Heritage & Walking Resources' },
    },
  },
  ja: {
    menu: 'メニュー',
    siteTitle: '山線未眠 167',
    siteSubtitle: '1998 勝興・旧山線オンライン企画展',
    darkMode: 'ダーク',
    lightMode: 'ライト',
    soundOn: '音声',
    soundOff: '消音',
    currentPage: '現在地',
    revisitTitle: 'プロローグへ',
    replayPrologue: '序幕に戻る',
    ticketMachine: '自動券売機',
    nav: {
      explore: { label: '旧山線を巡る', subtitle: '1998.09.23 最終莒光167号の軌跡' },
      archive: { label: '沿線図鑑', subtitle: '旧山線13の名所と鉄道施設' },
      about: { label: '本展について', subtitle: 'キュレーションと制作チーム' },
      links: { label: '山線リンク', subtitle: '地域の集落と散策ガイド' },
    },
  },
};