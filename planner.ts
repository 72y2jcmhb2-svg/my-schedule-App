// محرك التخطيط: منقول حرفيًا من التطبيق الأصلي (layout + plan + fxd + why + nx ...)
import {
  SUB, TT, ENG, COEF, G, type SubjectKey, type Slot,
} from './data';
import type { AppState, LayoutItem, DayLayout, PlanResult } from './types';

export const INT = [1, 2, 4, 7, 16];

export const TYN: Record<string, string> = {
  fb: 'كرة القدم', run: 'الجري', fit: 'تمارين اللياقة', flex: 'تمارين المرونة', oth: 'نشاط آخر',
};

export function pd(s: string): Date {
  const a = s.split('-');
  return new Date(+a[0], +a[1] - 1, +a[2]);
}
export function z(n: number): string {
  return (n < 10 ? '0' : '') + n;
}
export function dk(d: Date): string {
  return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
}
export function hm(m: number): string {
  const h = Math.floor(m / 60) % 24, mi = m % 60;
  return (h < 10 ? '0' : '') + h + ':' + (mi < 10 ? '0' : '') + mi;
}
export function tmv(s: string): number {
  const a = s.split(':');
  return (+a[0] || 0) * 60 + (+a[1] || 0);
}

export function iso(d: number, woVal: number): string {
  const n = new Date();
  const m = new Date(
    n.getFullYear(), n.getMonth(),
    n.getDate() - ((n.getDay() + 6) % 7) + d + woVal
  );
  return m.getFullYear() + '-' + z(m.getMonth() + 1) + '-' + z(m.getDate());
}

export function ent(d: number, g: 'G1' | 'G2') {
  return TT[d].map((a: Slot) => {
    let k = a[2] as SubjectKey | Record<string, [SubjectKey, string]>;
    let r = a[3];
    if (typeof k === 'object') {
      const kk = k as Record<'G1' | 'G2', [SubjectKey, string]>;
      k = kk[g][0];
      r = kk[g][1];
    }
    return { s: a[0], e: a[1], k: k as SubjectKey, r };
  });
}

export function hrs(k: SubjectKey, g: 'G1' | 'G2'): number {
  let t = 0;
  for (let d = 0; d < 7; d++) ent(d, g).forEach((c) => {
    if (c.k === k) t += c.e - c.s;
  });
  return t;
}

export function nx(m: { d: string; r: string[] }): Date | null {
  if (m.r.length >= INT.length) return null;
  const d = pd(m.d);
  d.setDate(d.getDate() + INT[m.r.length]);
  return d;
}

export function wo(S: AppState): number {
  if (!S.vd) return 0;
  const v = pd(S.vd), n = new Date();
  n.setHours(0, 0, 0, 0);
  const a = new Date(v.getFullYear(), v.getMonth(), v.getDate() - ((v.getDay() + 6) % 7));
  const b = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7));
  return Math.round((a.getTime() - b.getTime()) / 864e5);
}

export function fxd(S: AppState, di: number): SubjectKey | null {
  const t = pd(iso(di, wo(S)));
  let b: SubjectKey | null = null, bn = 9;
  S.ex.forEach((x) => {
    const n = Math.round((pd(x.d).getTime() - t.getTime()) / 864e5);
    if (n >= 0 && n <= 3 && n < bn) { bn = n; b = x.k; }
  });
  return b;
}

export function dl(x: { d: string }): number {
  const n = new Date();
  n.setHours(0, 0, 0, 0);
  return Math.round((pd(x.d).getTime() - n.getTime()) / 864e5);
}

export function exn(S: AppState): string {
  const m = S.ex
    .map((x) => ({ x, n: dl(x) }))
    .filter((a) => a.n >= 0 && a.n <= 14)
    .sort((a, b) => a.n - b.n)[0];
  if (!m) return '';
  const n = m.n;
  return 'فرض ' + SUB[m.x.k].n + (n === 0 ? ' اليوم. ' : n === 1 ? ' غدًا. ' : ' بعد ' + n + ' أيام. ');
}

export function why(k: SubjectKey, ds: string, S: AppState) {
  const P: string[] = [];
  let s = 0;
  const g = S.gr[k];
  const T0 = S.cfg.tgt || 14;
  if (g !== undefined && g < T0) {
    const gp = T0 - g;
    s += gp * 1.2;
    P.push('فجوة ' + (Math.round(gp * 4) / 4) + ' نقاط عن الهدف');
  }
  const c = COEF[k] || 1;
  s += c * 0.8;
  if (c >= 5) P.push('معامل مرتفع (' + c + ')');
  S.ex.forEach((x) => {
    if (x.k !== k) return;
    const n = Math.round((pd(x.d).getTime() - pd(ds).getTime()) / 864e5);
    if (n >= 0 && n <= 14) {
      s += (15 - n) * 0.8;
      P.push('فرض ' + (n === 0 ? 'اليوم' : n === 1 ? 'غدًا' : 'بعد ' + n + ' أيام'));
    }
  });
  const du = S.mem.filter((m) => {
    const n = nx(m);
    return m.k === k && n && dk(n) <= ds;
  }).length;
  if (du) { s += du * 1.5; P.push(du + ' بطاقة مستحقة'); }
  if (S.pr[k] === 3) { s += 3; P.push('أولوية يدوية: قصوى'); }
  return { s, t: P.join(' · ') };
}

export function layout(S: AppState, d: number, mode: 'hol' | 'sch'): DayLayout {
  const it: LayoutItem[] = [];
  const A = (s: number, e: number, t: string, l: string, x = '', k: SubjectKey | null = null) => {
    it.push({ s, e, t, l, x, k });
  };
  let warn = '', wake: number, slp: number, opts;
  const cl = mode === 'sch' ? ent(d, S.g) : [];

  const blk = (s: number) => A(s, s + 25, 'study', 'حصة مراجعة');

  if (!cl.length) {
    let nb = mode === 'hol' ? S.n : 6;
    if (S.en[iso(d, wo(S))] === 1) nb = Math.max(2, Math.round(nb * 0.75));
    const mb = Math.ceil(nb * 0.6), ab = nb - mb;
    wake = Math.min(S.cfg.wake, 520);
    slp = S.cfg.slp + 30;
    A(wake, wake + 45, 'wake', 'استيقاظ وفطور');
    for (let i = 0; i < mb; i++) blk(540 + 30 * i);
    A(540 + 30 * mb, 810, 'lunch', 'غداء وراحة');
    for (let i = 0; i < ab; i++) blk(900 + 30 * i);
    const ls = Math.max(1020, 900 + 30 * ab + 10);
    const le = Math.min(ls + S.cfg.leis, 1170);
    A(ls, le, 'leisure', 'وقت شخصي وترفيه (' + (le - ls) + ' د)');
    A(1170, 1215, 'dinner', 'العشاء');
    let c = 1215;
    if (S.en[iso(d, wo(S))] === 1) { A(c, c + 15, 'eng', 'إنجليزية 15 دقيقة'); c += 15; }
    A(slp - 60, slp, 'wind', 'تحضير النوم');
  } else {
    const first = Math.min(...cl.map((x) => x.s)) * 60;
    const last = Math.max(...cl.map((x) => x.e)) * 60;
    wake = Math.max(390, first - 90);
    slp = S.cfg.slp;
    A(wake, wake + 45, 'wake', 'استيقاظ وفطور');
    const leave = first - 30;
    const mb2 = Math.max(0, Math.min(6, Math.floor((leave - wake - 55) / 30)));
    for (let j = 0; j < mb2; j++) blk(wake + 45 + 30 * j);
    A(leave, first, 'route', 'التنقل إلى الثانوية');
    let h = first / 60;
    while (h < last / 60) {
      const cc = cl.filter((x) => x.s === h)[0];
      if (cc) {
        A(h * 60, cc.e * 60, 'class', SUB[cc.k].n, cc.r, cc.k);
        h = cc.e;
      } else if (h === 12) {
        A(720, 840, 'lunch', 'استراحة الغداء');
        h = 14;
      } else {
        let e = h + 1;
        while (e < last / 60 && e !== 12 && !cl.some((x) => x.s === e)) e++;
        A(h * 60, e * 60, 'free', 'ساعة فراغ: فرصة للمراجعة');
        h = e;
      }
    }
    A(last, last + 30, 'route', 'العودة إلى المنزل');
    let cur = last + 30;
    A(cur, cur + 30, 'snack', 'وجبة خفيفة وراحة');
    cur += 30;
    let n2 = Math.max(0, Math.min(4, Math.floor((1170 - cur) / 30)));
    if (S.en[iso(d, wo(S))] === 1) n2 = Math.floor(n2 * 0.75);
    for (let q = 0; q < n2; q++) blk(cur + 30 * q);
    const din = Math.max(1170, cur + 30 * n2);
    A(din, din + 45, 'dinner', 'العشاء');
    let c2 = din + 45;
    if (S.en[iso(d, wo(S))] === 1) { A(c2, c2 + 15, 'eng', 'إنجليزية 15 دقيقة'); c2 += 15; }
    const lz = Math.max(0, Math.min(S.cfg.leis, slp - 15 - c2));
    if (lz >= 30) A(c2, c2 + lz, 'leisure', 'وقت شخصي وترفيه (' + lz + ' د)');
    if (lz < S.cfg.leis) warn = 'يوم مزدحم: الوقت الشخصي أقل من ساعتين، فاجعل المراجعة خفيفة.';
    A(slp - 15, slp, 'wind', 'تحضير النوم');
  }

  const wk0 = wake;
  const K1 = iso(d, wo(S));
  const aw = S.lw[K1];
  if (aw != null && aw > wake + 30 && aw < slp - 120) {
    const cnt0 = it.filter((x) => x.t === 'study').length;
    const ni0: LayoutItem[] = [];
    it.forEach((x) => {
      if (x.t === 'wake' || x.t === 'study' || x.t === 'leisure') return;
      if (x.e <= aw) {
        if (x.t === 'class') {
          x.l += ' (فاتت)';
          x.x = 'استيقظت بعد نهايتها: اطلب الدرس من زميل';
          ni0.push(x);
        }
        return;
      }
      if (x.t === 'class' && x.s < aw) x.l += ' (بدأت قبل استيقاظك)';
      ni0.push(x);
    });
    it.length = 0; ni0.forEach((x) => it.push(x));
    const inpr = ni0.some((x) => x.s <= aw && x.e > aw);
    const ns = Math.min(
      ...ni0.filter((x) => x.s > aw).map((x) => x.s).concat([aw + 45])
    );
    const cu0 = inpr ? aw : Math.min(aw + 45, ns);
    if (!inpr && ns - aw >= 15) A(aw, cu0, 'wake', 'استيقاظ متأخر وفطور', 'أُعيد ترتيب اليوم من هذه الساعة');
    it.sort((a, b) => a.s - b.s || a.e - b.e);
    const gp: [number, number][] = [];
    let cu = cu0;
    it.forEach((x) => {
      if (x.t !== 'wake' && x.s > cu) gp.push([cu, x.s]);
      cu = Math.max(cu, x.e);
    });
    let T0 = 0, cap = 0;
    gp.forEach((g2) => { const l = g2[1] - g2[0]; T0 += l; cap += Math.floor(l / 30); });
    const SC: [string, string, number, number][] = [
      ['int', 'مكثّفة', 60, 1],
      ['bal', 'متوازنة', S.cfg.leis, 0.75],
      ['lite', 'خفيفة', S.cfg.leis + 60, 0.4],
    ];
    opts = SC.map((o) => {
      let n = Math.max(0, Math.min(cap, Math.floor((T0 - o[2]) / 30)));
      n = Math.min(n, Math.max(1, Math.round(cnt0 * o[3])));
      return { id: o[0], l: o[1], n, lz: o[2] };
    });
    const pick = opts.filter((o) => o.id === (S.sc[K1] || 'bal'))[0] || opts[1];
    let left = pick.n;
    gp.forEach((g2) => {
      let t = g2[0];
      while (left > 0 && t + 30 <= g2[1]) { blk(t); t += 30; left--; }
      if (g2[1] - t >= 20) A(t, g2[1], 'leisure', 'وقت شخصي وترفيه (' + (g2[1] - t) + ' د)');
    });
    wake = aw;
    warn += ' نهضت على ' + hm(aw) + ': أُعيد توزيع باقي اليوم، اختر خطة من الخيارات.';
  }

  const SP = S.sp;
  const k0 = iso(d, wo(S));
  if (SP.on && SP.days.indexOf(d) > -1) {
    if (SP.skip[k0]) {
      warn += ' لا بأس بتفويت الرياضة اليوم؛ الراحة جزء من التدريب.';
    } else {
      let du = +SP.dur, nt = '';
      if (S.en[k0] === 1) {
        du = Math.max(20, Math.round(du / 2));
        nt = ' · خُفّفت لأن طاقتك منخفضة';
      }
      const FXT: Record<string, number> = { wake: 1, route: 1, class: 1, lunch: 1, dinner: 1, snack: 1, wind: 1, eng: 1, free: 1 };
      const clLen = cl.length;
      const lastT = clLen ? Math.max(...cl.map((x) => x.e)) * 60 : 0;
      let st = Math.max(SP.t, clLen ? lastT + 30 + S.cfg.rec : wake + 45);
      let mv = st > SP.t;
      for (let g2 = 0; g2 < 40; g2++) {
        const o = it.filter((x) => FXT[x.t] && st < x.e && st + du > x.s)[0];
        if (!o) break;
        st = o.e;
        mv = true;
      }
      const en = st + du;
      if (en <= slp - (clLen ? 15 : 60) - 15) {
        const ni: LayoutItem[] = [];
        it.forEach((x) => {
          if (x.t === 'study' && st < x.e && en > x.s) return;
          if (x.t === 'leisure' && st < x.e && en > x.s) {
            if (st - x.s >= 15) ni.push({ s: x.s, e: st, t: 'leisure', l: 'وقت شخصي وترفيه (' + (st - x.s) + ' د)', x: '', k: null });
            if (x.e - en >= 15) ni.push({ s: en, e: x.e, t: 'leisure', l: 'وقت شخصي وترفيه (' + (x.e - en) + ' د)', x: '', k: null });
            return;
          }
          ni.push(x);
        });
        it.length = 0; ni.forEach((x) => it.push(x));
        it.push({
          s: st, e: en, t: 'sport',
          l: 'الرياضة: ' + (SP.ty === 'oth' ? (SP.oth || TYN.oth) : TYN[SP.ty]),
          x: SP.warm + ' د إحماء · ' + Math.max(0, du - SP.warm - SP.cool) + ' د نشاط · ' + SP.cool + ' د تهدئة' + (mv ? ' · نُقلت لتفادي التعارض أو للتعافي' : '') + nt,
          k: null,
        });
      } else {
        warn += ' لا يتسع الوقت للرياضة اليوم دون المساس بالنوم؛ تُرحَّل دون ضغط.';
      }
    }
  }

  const sh = (((wk0 || wake) + 1440 - slp) / 60);
  if (sh < 8) warn += ' النوم ' + sh.toFixed(1) + ' س فقط (أقل من 8 س): قدّم وقت النوم.';
  it.sort((a, b) => a.s - b.s);
  return { it, wake, slp, warn, opts };
}

export function plan(S: AppState): PlanResult {
  const L: DayLayout[] = [];
  for (let d = 0; d < 7; d++) L.push(layout(S, d, S.mode));
  const ks = Object.keys(S.pr) as SubjectKey[];
  const w: Record<string, number> = {}, sum: number = ks.reduce((a, k) => {
    w[k] = S.pr[k] + hrs(k, S.g) / 4 + (COEF[k] || 1) / 4;
    return a + w[k];
  }, 0);
  let tot = 0;
  L.forEach((x) => x.it.forEach((i) => { if (i.t === 'study') tot++; }));
  const need: Record<string, number> = {}, cnt: Record<string, number> = {};
  ks.forEach((k) => { need[k] = (tot * w[k]) / sum; cnt[k] = 0; });
  let prev: SubjectKey | null = null;
  const ACT = [
    'استرجاع نشط: اكتب الدرس من ذاكرتك ثم قارنه بالدفتر',
    'تمارين تطبيقية: حاول الحل قبل النظر إلى التصحيح',
    'تصحيح الأخطاء: دوّن كل خطأ وسببه في دفتر الأخطاء',
    'فرض تجريبي بزمن محدد، ثم صحّحه بصرامة',
  ];
  L.forEach((x, di) => {
    const tod: Record<string, number> = {};
    let fi = 0, fc = 0;
    x.fx = fxd(S, di);
    const duel: Record<string, number[]> = {};
    S.mem.forEach((m, mi) => {
      const n = nx(m);
      if (n && dk(n) <= iso(di, wo(S))) (duel[m.k] = duel[m.k] || []).push(mi);
    });
    x.it.forEach((i) => {
      if (i.t !== 'study') return;
      let best: SubjectKey | null = null, bs = -1e9, fo = false;
      if (x.fx) {
        fo = fi++ % 3 !== 2;
        if (fo) { best = x.fx; i.a = ACT[fc++ % ACT.length]; }
      }
      if (!fo) {
        ks.forEach((k) => {
          const score = need[k]
            - (tod[k] || 0) * 0.9
            - (k === prev ? 5 : 0)
            - (k === x.fx ? 99 : 0)
            + ((duel[k] || []).length ? 1.5 : 0);
          if (score > bs) { bs = score; best = k; }
        });
      }
      i.k = best!;
      i.l = SUB[best!].n;
      const dArr = duel[best!];
      const dm = dArr?.length ? S.mem[dArr.shift()!] : undefined;
      if (dm && !i.a) { i.a = 'مراجعة متباعدة: ' + dm.t; i.m = dm; }
      tod[best!] = (tod[best!] || 0) + 1;
      need[best!]--;
      cnt[best!]++;
      prev = best;
    });
  });
  return { L, cnt };
}

export function topK(S: AppState, ds: string): SubjectKey | null {
  let b: SubjectKey | null = null, bs = -1;
  (Object.keys(S.pr) as SubjectKey[]).forEach((k) => {
    const w = why(k, ds, S);
    if (w.s > bs) { bs = w.s; b = k; }
  });
  return b;
}
