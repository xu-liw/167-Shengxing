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