// أدوات مشتركة: تواريخ واسترجاع روابط المقرر
import type { AppState, MemCard } from './types';
import type { SubjectKey } from './data';
import { INT, pd, dk } from './planner';

export { pd, dk, INT };

export function nx(m: { d: string; r: string[] }): Date | null {
  if (m.r.length >= INT.length) return null;
  const d = pd(m.d);
  d.setDate(d.getDate() + INT[m.r.length]);
  return d;
}

export function lurl(S: AppState, k: SubjectKey, t: string): string {
  const L = S.cur[k] || [];
  for (let i = 0; i < L.length; i++) if (L[i].t === t) return L[i].u || '';
  return '';
}

export type MemCardT = MemCard;
