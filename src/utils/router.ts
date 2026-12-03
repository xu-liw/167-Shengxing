import { ExhibitionTabId } from '../data/exhibitionData';

export type ExhibitionStage = 'prologue' | 'ticket-machine' | 'main';

export interface AppRoute {
  stage: ExhibitionStage;
  tab: ExhibitionTabId;
  modalId: string | null;
}

const VALID_STAGES: readonly ExhibitionStage[] = ['prologue', 'ticket-machine', 'main'];
const VALID_TABS: readonly ExhibitionTabId[] = ['explore', 'archive', 'about', 'links'];

export const INITIAL_ROUTE: AppRoute = {
  stage: 'prologue',
  tab: 'explore',
  modalId: null,
};

export function isValidRoute(value: unknown): value is AppRoute {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppRoute>;
  if (!candidate.stage || !VALID_STAGES.includes(candidate.stage)) return false;
  if (!candidate.tab || !VALID_TABS.includes(candidate.tab)) return false;
  if (candidate.modalId !== null && typeof candidate.modalId !== 'string') return false;
  return true;
}

export function isSameRoute(a: AppRoute, b: AppRoute): boolean {
  return a.stage === b.stage && a.tab === b.tab && a.modalId === b.modalId;
}

export function getDocumentTitle(route: AppRoute): string {
  if (route.stage === 'prologue') {
    return '山線未眠 167｜1998 勝興・回憶舊山線線上策展';
  }
  if (route.stage === 'ticket-machine') {
    return '自動售票機｜山線未眠 167';
  }
  switch (route.tab) {
    case 'explore':
      return '探索舊山線｜山線未眠 167';
    case 'archive':
      return '沿線圖鑑｜山線未眠 167';
    case 'about':
      return '關於本展｜山線未眠 167';
    case 'links':
      return '勝興連結｜山線未眠 167';
    default:
      return '山線未眠 167｜1998 勝興・回憶舊山線線上策展';
  }
}
