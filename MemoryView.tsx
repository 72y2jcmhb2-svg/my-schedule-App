import { useState } from 'react';
import { useApp } from '../AppContext';
import { Card, Btn, inputCls, Empty, Badge } from './ui';
import { SUB, type SubjectKey } from '../lib/data';
import { dk, nx, lurl } from '../lib/helpers';

export function MemoryView() {
  const { S, upd, save } = useApp();
  const [t, setT] = useState('');
  const [k, setK] = useState<SubjectKey>((Object.keys(S.pr) as SubjectKey[])[0]);

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const due: [typeof S.mem[number], number][] = [];
  const up: [typeof S.mem[number], number, Date][] = [];
  S.mem.forEach((m, i) => {
    const n = nx(m);
    if (!n) return;
    if (n <= now) due.push([m, i]);
    else up.push([m, i, n]);
  });
  up.sort((a, b) => a[2].getTime() - b[2].getTime());

  function review(m: typeof S.mem[number]) {
    upd((s) => {
      const mm = s.mem.find((x) => x.t === m.t && x.k === m.k);
      if (mm) { mm.r.push(dk(now)); s.xp += 3; }
      void 0;
    });
    save();
  }

  return (
    <div className="anim-in">
      <Card className="mb-3">
        <select className={inputCls + ' !mt-0 mb-2'} value={k} onChange={(e) => setK(e.target.value as SubjectKey)}>
          {(Object.keys(S.pr) as SubjectKey[]).map((kk) => (
            <option key={kk} value={kk}>{SUB[kk].n}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <input className={inputCls + ' flex-1 !mt-0'} placeholder="عنوان الدرس الذي درسته اليوم" value={t} onChange={(e) => setT(e.target.value)} />
          <Btn
            onClick={() => {
              if (!t.trim()) return;
              upd((s) => { s.mem.push({ t: t.trim(), k, d: dk(now), r: [] }); s.xp += 2; });
              setT('');
              save();
            }}
          >
            أضف
          </Btn>
        </div>
        <p className="text-xs text-app-muted mt-2 mb-0">
          أضف هنا كل درس تدرسه. يحدّد لك المنظّم تواريخ مراجعته: بعد يوم، ثم 3 أيام، ثم 7، ثم 14، ثم 30 — طريقة التكرار المتباعد التي تنقل المعلومة إلى الذاكرة طويلة المدى.
        </p>
      </Card>

      <Card>
        <div className="flex items-center gap-2 mb-2">
          <b className="text-sm">مستحقة اليوم</b>
          <Badge color="var(--red)">{due.length}</Badge>
        </div>
        {due.length === 0 && <Empty icon="✅" text="لا مراجعات مستحقة اليوم. أحسنت!" />}
        {due.map(([m], i) => (
          <MemRow key={i} m={m} due onReview={() => review(m)} />
        ))}

        <div className="flex items-center gap-2 mt-4 mb-2">
          <b className="text-sm">قادمة</b>
          <Badge>{up.length}</Badge>
        </div>
        {up.map(([m, , n], i) => (
          <MemRow key={i} m={m} when={n.getDate() + '/' + (n.getMonth() + 1)} />
        ))}
        {!S.mem.length && <Empty icon="🧠" text="أضف أول بطاقة مراجعة أعلاه." />}
      </Card>
    </div>
  );
}

function MemRow({ m, due, when, onReview }: {
  m: { t: string; k: SubjectKey; d: string; r: string[]; u?: string };
  due?: boolean;
  when?: string;
  onReview?: () => void;
}) {
  const { S, upd, save } = useApp();
  const u = lurl(S, m.k, m.t);
  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-xl p-2.5 mb-2"
      style={{ borderInlineStartWidth: 6, borderInlineStartColor: SUB[m.k].c, background: 'var(--surface2)', border: '1px solid var(--line)' }}
    >
      <div className="flex-1 min-w-0">
        <b className="block text-sm">{m.t}</b>
        <small className="text-xs text-app-muted">
          {SUB[m.k].n} · المرحلة {m.r.length + 1}/5{when ? ' · ' + when : ''}
        </small>
      </div>
      {u && (
        <a
          href={u} target="_blank" rel="noreferrer"
          className="rounded-full px-3 py-1.5 text-xs no-underline"
          style={{ background: 'var(--surface)', color: 'var(--muted)', border: '1px solid var(--line)' }}
        >
          ▶
        </a>
      )}
      {due && onReview && (
        <button
          className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
          style={{ background: SUB[m.k].c }}
          onClick={() => onReview()}
        >
          راجعت
        </button>
      )}
      <button
        className="text-app-red text-sm px-1" aria-label="حذف"
        onClick={() => { upd((s) => { s.mem = s.mem.filter((x) => !(x.t === m.t && x.k === m.k)); }); save(); }}
      >×</button>
    </div>
  );
}
