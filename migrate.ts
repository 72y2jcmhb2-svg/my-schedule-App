// تهيئة الحالة: ترحيل البيانات القديمة + إضافة الحقول الجديدة دون فقدان شيء
import { CUR0, CUR1, CUR2, CUR3, type SubjectKey } from './data';
import type { AppState, CurLesson } from './types';

function pdz(s: string): string {
  const a = String(s).split('-');
  return a.length === 3 ? a[0] + '-' + ('0' + a[1]).slice(-2) + '-' + ('0' + a[2]).slice(-2) : s;
}

function kk(o: Record<string, unknown> | undefined): Record<string, unknown> {
  const n: Record<string, unknown> = {};
  Object.keys(o || {}).forEach((k) => {
    const a = k.split('|');
    n[pdz(a[0]) + (a[1] !== undefined ? '|' + a[1] : '')] = (o as Record<string, unknown>)[k];
  });
  return n;
}

export const defaultState = (): AppState => {
  const td = (new Date().getDay() + 6) % 7;
  return {
    mode: 'hol',
    g: 'G1',
    n: 8,
    day: td,
    done: {},
    pr: { fr: 3, pc: 3, ma: 2, svt: 2, en: 2, ar: 1, so: 1, ph: 1, is: 1, pe: 1 },
    mem: [],
    ex: [],
    vd: '',
    gr: { pc: 1.25, fr: 9, svt: 12.75 },
    sp: { on: true, ty: 'run', oth: '', days: [2, 5, 6], t: 1020, dur: 45, warm: 8, cool: 7, skip: {} },
    en: {},
    cfg: { slp: 1350, wake: 450, leis: 120, rec: 45 },
    nt: {},
    hw: {},
    hwl: [],
    th: 'auto',
    lw: {},
    sc: {},
    xp: 0,
    tk: 0,
    cl: {},
    cm: {},
    cur: {},
    pet: { name: 'رفيق', xp: 0, fed: '', played: '', slept: '', egg: true },
    sessions: [],
    repeat: [],
    matrix: [],
    calendarNotes: {},
    name: '',
  };
};

const YT = 'https://www.youtube.com/results?search_query=';

export function migrate(S: AppState): AppState {
  const d = defaultState();
  Object.keys(d).forEach((k) => {
    const key = k as keyof AppState;
    if (S[key] === undefined) (S as Record<string, unknown>)[key] = d[key];
  });
  S.done = kk(S.done) as Record<string, string>;
  S.en = kk(S.en) as Record<string, number>;
  S.sp.skip = kk(S.sp.skip) as Record<string, number>;
  S.nt = kk(S.nt) as Record<string, string>;
  S.hw = kk(S.hw) as Record<string, number>;
  S.lw = kk(S.lw) as Record<string, number>;
  S.sc = kk(S.sc) as Record<string, string>;
  S.mem.forEach((m) => {
    m.d = pdz(m.d);
    m.r = (m.r || []).map(pdz);
  });
  S.ex.forEach((x) => { x.d = pdz(x.d); });
  S.hwl = S.hwl || [];
  S.xp = S.xp || 0;
  S.tk = S.tk || 0;
  S.cl = S.cl || {};
  S.cm = S.cm || {};
  if (!S.cur || !Object.keys(S.cur).length) {
    S.cur = {};
    (Object.keys(CUR0) as ('ma' | 'pc')[]).forEach((k) => {
      S.cur[k] = CUR0[k].map((t) => ({ t, d: 0 }));
    });
  }
  return S;
}

export function migrate2(S: AppState): AppState {
  if ((S.cv as number) >= 2) return S;
  const OLD = ['الشغل الميكانيكي والطاقة', 'الدوران: شغل وقدرة قوة', 'الكهرباء', 'البصريات: الصورة بعدسة رقيقة مجمعة', 'القياس في الكيمياء: المقادير المرتبطة بكمية المادة'];
  (Object.keys(CUR1) as ('pc' | 'ma' | 'svt')[]).forEach((k) => {
    const sf = k === 'svt' ? ' 1bac SVT maroc' : ' 1bac maroc';
    const L = S.cur[k] || [];
    const n = CUR1[k].map((p) => {
      const x = L.filter((y) => y.t === p[0])[0];
      return { t: p[0], d: x ? x.d : 0, u: YT + encodeURIComponent(p[1] + sf) };
    });
    L.forEach((y) => {
      if (!n.some((z) => z.t === y.t) && (y.d || OLD.indexOf(y.t) < 0)) n.push({ t: y.t, d: y.d, u: y.u ?? '' });
    });
    S.cur[k] = n;
  });
  S.cv = 2;
  return S;
}

export function migrate3(S: AppState): AppState {
  if (S.cv3) return S;
  (Object.keys(CUR2) as ('so' | 'is')[]).forEach((k) => {
    const L = S.cur[k] || [];
    const n = CUR2[k].map((t) => {
      const x = L.filter((y) => y.t === t)[0];
      return { t, d: x ? x.d : 0 };
    });
    L.forEach((y) => {
      if (!n.some((z) => z.t === y.t)) n.push(y);
    });
    S.cur[k] = n;
  });
  S.cv3 = 1;
  return S;
}

export function migrate4(S: AppState): AppState {
  if (S.cv4) return S;
  (Object.keys(CUR3) as ('fr' | 'ar' | 'so' | 'is')[]).forEach((k) => {
    const L = S.cur[k] || [];
    const old = (CUR2 as Record<string, string[]>)[k] || [];
    const n = CUR3[k].map((t) => {
      const x = L.filter((y) => y.t === t)[0];
      return { t, d: x ? x.d : 0 };
    });
    L.forEach((y) => {
      if (n.some((z) => z.t === y.t)) return;
      if (y.d || old.indexOf(y.t) < 0) n.push(y);
    });
    S.cur[k] = n;
  });
  S.cv4 = 1;
  return S;
}

export function lurl(S: AppState, k: SubjectKey, t: string): string {
  const L = S.cur[k] || [];
  for (let i = 0; i < L.length; i++) if (L[i].t === t) return L[i].u || '';
  return '';
}
