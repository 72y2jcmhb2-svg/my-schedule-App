import { useState } from 'react';
import { useApp } from '../AppContext';
import { Card, Stat, Btn, Bar, inputCls, Empty, Badge, SectionTitle } from './ui';
import { SUB, type SubjectKey } from '../lib/data';
import { plan, dk, pd, dl, nx } from '../lib/planner';
import type { MatrixItem } from '../lib/types';

export function ProgressView() {
  const { S, upd, save } = useApp();
  const [k, setK] = useState<SubjectKey>((Object.keys(S.pr) as SubjectKey[])[0]);
  const [xd, setXd] = useState('');

  const P = plan(S);
  const cnt: Record<string, number> = {};
  let tot = 0, pl = 0, spc = 0;
  P.L.forEach((x) => x.it.forEach((i) => { if (i.t === 'study' || i.t === 'eng') pl++; }));
  for (let d = 0; d < 7; d++) {
    const kk = dkWeek(d) + '|';
    Object.keys(S.done).forEach((key) => {
      if (key.indexOf(kk) === 0) {
        const s = S.done[key];
        if (s === 'sp') { spc++; return; }
        cnt[s] = (cnt[s] || 0) + 1;
        tot++;
      }
    });
  }

  let streak = 0;
  for (let j = 0; j < 90; j++) {
    const dd = new Date();
    dd.setDate(dd.getDate() - j);
    const pre = dk(dd) + '|';
    const has = Object.keys(S.done).some((k2) => k2.indexOf(pre) === 0);
    if (has) streak++;
    else if (j > 0) break;
  }

  let dueMem = 0;
  const now0 = new Date(); now0.setHours(0, 0, 0, 0);
  S.mem.forEach((m) => { const n = nx(m); if (n && n <= now0) dueMem++; });

  const focusMin = (S.sessions || []).reduce((a, b) => a + b.min, 0);
  const focusH = Math.round((focusMin / 60) * 10) / 10;

  return (
    <div className="anim-in">
      {/* الفروض والامتحانات */}
      <Card className="mb-3">
        <SectionTitle>🎯 الفروض والامتحانات</SectionTitle>
        <select className={inputCls} value={k} onChange={(e) => setK(e.target.value as SubjectKey)}>
          {(Object.keys(S.pr) as SubjectKey[]).map((kk) => (
            <option key={kk} value={kk}>{SUB[kk].n}</option>
          ))}
        </select>
        <div className="flex gap-2 mt-2">
          <input type="date" className={inputCls + ' flex-1 !mt-0'} value={xd} onChange={(e) => setXd(e.target.value)} />
          <Btn
            onClick={() => {
              if (!xd) return;
              upd((s) => { s.ex.push({ k, d: xd }); });
              setXd('');
              save();
            }}
          >أضف</Btn>
        </div>
        <div className="mt-3">
          {S.ex.map((x, i) => ({ x, i, n: dl(x) })).filter((a) => a.n >= -30).sort((a, b) => a.n - b.n).map((a) => (
            <div
              key={a.i}
              className="flex items-center gap-2 rounded-xl p-2.5 mb-2"
              style={{ borderInlineStartWidth: 6, borderInlineStartColor: SUB[a.x.k].c, background: 'var(--surface2)', border: '1px solid var(--line)', opacity: a.n < 0 ? 0.6 : 1 }}
            >
              <div className="flex-1">
                <b className="text-sm block">فرض {SUB[a.x.k].n}</b>
                <small className="text-xs text-app-muted">
                  {a.x.d} · {a.n === 0 ? 'اليوم' : a.n === 1 ? 'غدًا' : a.n < 0 ? 'منذ ' + -a.n + ' يوم' : 'بعد ' + a.n + ' يومًا'}
                </small>
              </div>
              <button className="text-app-red px-1" aria-label="حذف"
                onClick={() => { upd((s) => { s.ex.splice(a.i, 1); }); save(); }}>×</button>
            </div>
          ))}
          {!S.ex.length && <Empty icon="🎯" text="لا فروض مسجّلة. أضف موعد الفرض القادم." />}
        </div>
      </Card>

      {/* الإحصائيات */}
      <Card className="mb-3">
        <SectionTitle>📈 إحصائيات الأسبوع</SectionTitle>
        <div className="grid grid-cols-4 gap-1.5 mb-3">
          <Stat v={tot + '/' + pl} l="حصص الأسبوع" />
          <Stat v={Math.round(tot * 25 / 6) / 10 + ' س'} l="تركيز فعلي" />
          <Stat v={streak} l="أيام متتالية" />
          <Stat v={spc + '/' + dueMem} l="رياضة / مستحقة" />
        </div>
        {(Object.keys(S.pr) as SubjectKey[]).map((kk) => {
          const want = P.cnt[kk] || 0;
          const got = cnt[kk] || 0;
          return (
            <div key={kk} className="mb-2">
              <div className="flex justify-between text-xs mb-0.5">
                <b>{SUB[kk].n}</b>
                <span className="text-app-muted">{got} من {want}</span>
              </div>
              <Bar pct={want ? (got * 100) / want : 0} color={SUB[kk].c} />
            </div>
          );
        })}
        {focusH > 0 && <p className="text-xs text-app-muted mt-2 mb-0">إجمالي جلسات التركيز المسجّلة: {focusH} ساعة ({(S.sessions || []).length} جلسة)</p>}
      </Card>

      <EisenhowerMatrix />

      <StudySessions />

      <RepeatTasks />

      <Card className="mb-3">
        <SectionTitle>📚 منهج الأسبوع</SectionTitle>
        {[
          '1. الاسترجاع النشط: أغلق الدفتر واكتب ما تتذكره قبل أن تراجع.',
          '2. التباعد: راجع الدروس المستحقة في تبويب الذاكرة كل يوم.',
          '3. تناوب المواد: لا تبقَ في مادة واحدة أكثر من ساعتين متواصلتين.',
          '4. دفتر الأخطاء: دوّن كل خطأ وسببه وتصحيحه، وأعد حل التمرين بعد أسبوع.',
          '5. مراجعة الأحد: ما أنجزته، وما تعثرت فيه، وهدف الأسبوع القادم.',
        ].map((t, i) => <p key={i} className="text-xs text-app-muted my-1">{t}</p>)}
      </Card>
    </div>
  );
}

function dkWeek(d: number): string {
  const n = new Date();
  const m = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7) + d);
  return m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0') + '-' + String(m.getDate()).padStart(2, '0');
}

const QUADS: { q: 1 | 2 | 3 | 4; t: string; c: string; d: string }[] = [
  { q: 1, t: 'عاجل ومهم', c: 'var(--red)', d: 'أنجزه الآن' },
  { q: 2, t: 'مهم وغير عاجل', c: 'var(--teal)', d: 'خطط له' },
  { q: 3, t: 'عاجل وغير مهم', c: 'var(--saffron)', d: 'فوّضه أو اختصره' },
  { q: 4, t: 'غير عاجل وغير مهم', c: '#8a97a3', d: 'أجّله أو احذفه' },
];

function EisenhowerMatrix() {
  const { S, upd, save } = useApp();
  const [t, setT] = useState('');
  const [q, setQ] = useState<1 | 2 | 3 | 4>(2);
  const M = S.matrix || [];
  return (
    <Card className="mb-3">
      <SectionTitle extra={<Badge>مصفوفة أيزنهاور</Badge>}>🗂️ ترتيب المهام</SectionTitle>
      <div className="flex gap-1.5 mb-2 flex-wrap">
        <input className={inputCls + ' flex-1 min-w-[140px] !mt-0'} placeholder="مهمة جديدة (مثال: حل تمرين 3 صفحة 12)" value={t} onChange={(e) => setT(e.target.value)} />
        <select className={inputCls + ' !mt-0 !w-auto'} value={q} onChange={(e) => setQ(+e.target.value as 1 | 2 | 3 | 4)}>
          {QUADS.map((x) => <option key={x.q} value={x.q}>{x.t}</option>)}
        </select>
        <Btn
          onClick={() => {
            if (!t.trim()) return;
            upd((s) => {
              s.matrix = s.matrix || [];
              s.matrix.push({ id: Date.now().toString(36), t: t.trim(), q, done: 0 });
            });
            setT('');
            save();
          }}
        >أضف</Btn>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {QUADS.map((qd) => {
          const items = M.filter((m) => m.q === qd.q && !m.done);
          return (
            <div key={qd.q} className="rounded-xl p-2.5" style={{ background: 'var(--surface2)', border: '1px solid var(--line)', borderInlineStartWidth: 5, borderInlineStartColor: qd.c }}>
              <b className="text-xs block" style={{ color: qd.c }}>{qd.t}</b>
              <small className="text-[0.65rem] text-app-muted block mb-1">{qd.d}</small>
              {items.map((m) => (
                <div key={m.id} className="flex items-center gap-1.5 py-1 border-t border-app-line">
                  <input
                    type="checkbox" className="w-4 h-4" style={{ accentColor: qd.c }}
                    aria-label="تم"
                    onChange={() => { upd((s) => { const x = s.matrix!.find((y) => y.id === m.id); if (x) x.done = 1; s.xp += 2; }); save(); }}
                  />
                  <span className="flex-1 text-xs">{m.t}</span>
                  <button className="text-app-red text-xs" aria-label="حذف"
                    onClick={() => { upd((s) => { s.matrix = s.matrix!.filter((y) => y.id !== m.id); }); save(); }}>×</button>
                </div>
              ))}
              {!items.length && <p className="text-[0.7rem] text-app-muted m-0">لا شيء هنا</p>}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function StudySessions() {
  const { S, upd, save } = useApp();
  const sessions = S.sessions || [];
  const today = dk(new Date());
  const todayMin = sessions.filter((x) => x.d === today).reduce((a, b) => a + b.min, 0);
  const weekMin = sessions.filter((x) => {
    const n = new Date();
    return (Date.now() - pd(x.d).getTime()) < 7 * 864e5;
  }).reduce((a, b) => a + b.min, 0);
  const [manual, setManual] = useState('');

  return (
    <Card className="mb-3">
      <SectionTitle extra={<Badge>اليوم: {Math.round(todayMin / 6) / 10} س</Badge>}>⏱️ جلسات الدراسة</SectionTitle>
      <div className="grid grid-cols-3 gap-1.5 mb-3">
        <Stat v={Math.round(todayMin / 6) / 10 + ' س'} l="اليوم" />
        <Stat v={Math.round(weekMin / 6) / 10 + ' س'} l="هذا الأسبوع" />
        <Stat v={sessions.length} l="عدد الجلسات" />
      </div>
      <div className="flex gap-2 mb-2">
        <input className={inputCls + ' flex-1 !mt-0'} type="number" min={1} max={480} placeholder="أضف جلسة يدويًا (دقائق)" value={manual} onChange={(e) => setManual(e.target.value)} />
        <Btn
          onClick={() => {
            const m = +manual;
            if (!m || m < 1) return;
            upd((s) => {
              s.sessions = s.sessions || [];
              s.sessions.push({ d: today, min: m, subject: '', kind: 'focus' });
              s.xp += Math.round(m / 10);
            });
            setManual('');
            save();
          }}
        >سجّل</Btn>
      </div>
      {sessions.slice(-7).reverse().map((x, i) => (
        <div key={i} className="flex justify-between text-xs py-1 border-b border-app-line last:border-0">
          <span>{x.d}</span>
          <span className="text-app-muted">{x.min} دقيقة تركيز</span>
        </div>
      ))}
      {!sessions.length && <Empty icon="⏱️" text="ابدأ مؤقت التركيز من الرئيسية وستظهر جلساتك هنا." />}
    </Card>
  );
}

function RepeatTasks() {
  const { S, upd, save } = useApp();
  const R = S.repeat || [];
  const [t, setT] = useState('');
  const [freq, setFreq] = useState<'daily' | 'weekly'>('daily');
  const [days, setDays] = useState<number[]>([]);
  const today = dk(new Date());

  function isDue(r: typeof R[number]): boolean {
    if (r.lastDone === today) return false;
    if (r.freq === 'daily') return true;
    const dow = (new Date().getDay() + 6) % 7;
    return r.days.indexOf(dow) > -1;
  }

  return (
    <Card className="mb-3">
      <SectionTitle extra={<Badge>{R.filter(isDue).length} مستحقة اليوم</Badge>}>🔁 المهام المتكررة</SectionTitle>
      <div className="flex gap-1.5 flex-wrap mb-2">
        <input className={inputCls + ' flex-1 min-w-[140px] !mt-0'} placeholder="مهمة (مثال: مراجعة مفردات إنجليزية)" value={t} onChange={(e) => setT(e.target.value)} />
        <select className={inputCls + ' !mt-0 !w-auto'} value={freq} onChange={(e) => setFreq(e.target.value as 'daily' | 'weekly')}>
          <option value="daily">يوميًا</option>
          <option value="weekly">أسبوعيًا</option>
        </select>
        <Btn
          onClick={() => {
            if (!t.trim()) return;
            upd((s) => {
              s.repeat = s.repeat || [];
              s.repeat.push({ id: Date.now().toString(36), t: t.trim(), k: '', freq, days, lastDone: '' });
            });
            setT('');
            save();
          }}
        >أضف</Btn>
      </div>
      {freq === 'weekly' && (
        <div className="flex gap-1 flex-wrap mb-2">
          {['إث', 'ثل', 'أر', 'خم', 'جم', 'سب', 'أح'].map((n, i) => (
            <button
              key={i}
              className="rounded-full px-2.5 py-1 text-xs border"
              style={
                days.indexOf(i) > -1
                  ? { background: 'var(--teal)', color: '#fff', borderColor: 'var(--teal)' }
                  : { background: 'var(--surface2)', color: 'var(--muted)', borderColor: 'var(--line)' }
              }
              onClick={() => setDays((d) => (d.indexOf(i) > -1 ? d.filter((x) => x !== i) : [...d, i]))}
            >{n}</button>
          ))}
        </div>
      )}
      {R.map((r) => (
        <div key={r.id} className="flex items-center gap-2 py-1.5 border-b border-app-line last:border-0">
          <input
            type="checkbox" className="w-5 h-5" style={{ accentColor: 'var(--teal)' }}
            checked={r.lastDone === today}
            aria-label="أنجزت اليوم"
            onChange={(e) => {
              upd((s) => {
                const x = s.repeat!.find((y) => y.id === r.id);
                if (x) { x.lastDone = e.target.checked ? today : ''; if (e.target.checked) s.xp += 2; }
              });
              save();
            }}
          />
          <span className="flex-1 text-xs">
            {r.t}
            <small className="text-app-muted"> · {r.freq === 'daily' ? 'يوميًا' : 'أسبوعيًا'}</small>
          </span>
          <button className="text-app-red text-sm" aria-label="حذف"
            onClick={() => { upd((s) => { s.repeat = s.repeat!.filter((y) => y.id !== r.id); }); save(); }}>×</button>
        </div>
      ))}
      {!R.length && <Empty icon="🔁" text="أضف مهامًا تتكرر يوميًا أو أسبوعيًا لتتابع عليها." />}
    </Card>
  );
}
