import { useApp } from '../AppContext';
import { Card, Seg, Stat, Btn, Badge, Empty } from './ui';
import { SUB, DN, TIPS, RULES, type SubjectKey } from '../lib/data';
import { plan, iso, wo, dk, hm, exn, layout } from '../lib/planner';
import { lurl } from '../lib/migrate';
import { useState } from 'react';

const TYPE_COLORS: Record<string, string> = {
  free: '#8a97a3', lunch: '#8a97a3', leisure: '#d98b1f', eng: '#d98b1f',
  sport: '#2f9e6f', dinner: '#8a97a3', snack: '#8a97a3', wake: '#8a97a3',
  route: '#8a97a3', wind: '#8a97a3',
};

export function TodayView({ onGo }: { onGo: (i: number) => void }) {
  const { S, upd, save } = useApp();
  const [showAll, setShowAll] = useState(false);
  const P = plan(S);
  const X = P.L[S.day];
  const woV = wo(S);
  const dayKey = iso(S.day, woV);

  const nb = X.it.filter((i) => i.t === 'study').length;
  const sl = (X.wake + 1440 - X.slp) / 60;
  const dn = X.it.filter((i) => i.t === 'study' || i.t === 'eng');
  const dd = dn.filter((i) => S.done[dayKey + '|' + i.s]).length;

  const items = showAll ? X.it : X.it.filter((i) => i.e > minutesNow() - 60 || i.t === 'study' || i.t === 'eng' || i.t === 'sport');
  const visible = showAll ? X.it : dedupeClose(items.length ? items : X.it.slice(0, 8));

  function toggleDone(key: string, item: typeof X.it[number]) {
    upd((s) => {
      if (s.done[key]) {
        delete s.done[key];
        if (item.m) {
          const mm = s.mem.find((x) => x.t === item.m!.t && x.k === item.m!.k);
          if (mm) {
            mm.r = mm.r.filter((r) => r !== key.split('|')[0]);
          }
        }
      } else {
        s.done[key] = item.t === 'sport' ? 'sp' : (item.k || 'en');
        if (item.m) {
          const mm = s.mem.find((x) => x.t === item.m!.t && x.k === item.m!.k);
          if (mm) { mm.r.push(key.split('|')[0]); }
        }
        s.xp += 1;
      }
    });
    save();
  }

  return (
    <div className="anim-in">
      <Card className="mb-3">
        <Seg
          items={[['hol', 'أسبوع العطلة'], ['sch', 'أسبوع دراسي']]}
          cur={S.mode}
          onPick={(v) => { upd((s) => { s.mode = v as 'hol' | 'sch'; }); save(); }}
        />
        <Seg
          items={DN.map((n, i) => [String(i), n])}
          cur={String(S.day)}
          onPick={(v) => { upd((s) => { s.day = +v; }); save(); }}
        />
        <div className="grid grid-cols-4 gap-1.5 mb-3">
          <Stat v={nb} l="حصص مراجعة" />
          <Stat v={Math.round(nb * 25 / 6) / 10 + ' س'} l="تركيز فعلي" />
          <Stat v={(sl % 1 ? sl.toFixed(1) : sl) + ' س'} l="نوم" />
          <Stat v={dd + '/' + dn.length} l="منجز" />
        </div>

        {S.mode === 'hol' && (
          <div className="flex items-center gap-2 mb-2 text-sm">
            <span>حصص المراجعة اليوم:</span>
            <button
              className="w-9 h-9 rounded-full border border-app-line bg-app-surface2 text-lg"
              onClick={() => { upd((s) => { s.n = Math.max(2, s.n - 1); }); save(); }}
            >−</button>
            <b className="text-lg">{S.n}</b>
            <button
              className="w-9 h-9 rounded-full border border-app-line bg-app-surface2 text-lg"
              onClick={() => { upd((s) => { s.n = Math.min(10, s.n + 1); }); save(); }}
            >+</button>
          </div>
        )}

        <Btn
          variant="muted"
          className="w-full mb-2 text-xs"
          onClick={() => {
            const ek = dayKey;
            upd((s) => {
              if (s.en[ek] === 1) delete s.en[ek];
              else s.en[ek] = 1;
            });
            save();
          }}
        >
          {S.en[dayKey] === 1 ? 'طاقتي اليوم: منخفضة (اضغط للتغيير)' : 'طاقتي اليوم: عادية (اضغط للتخفيف)'}
        </Btn>

        {S.sp.skip[dayKey] && (
          <Btn
            variant="muted"
            className="w-full mb-2 text-xs"
            onClick={() => { upd((s) => { delete s.sp.skip[dayKey]; }); save(); }}
          >
            استرجاع حصة الرياضة
          </Btn>
        )}
      </Card>

      {/* الخط الزمني */}
      <div className="mb-3">
        {visible.map((i, idx) => {
          const key = dayKey + '|' + i.s;
          const col = i.k ? SUB[i.k as SubjectKey].c : (TYPE_COLORS[i.t] || '#8a97a3');
          const isMuted = i.t === 'route' || i.t === 'wind';
          return (
            <div
              key={idx}
              className="flex flex-wrap items-center gap-2 rounded-xl p-2.5 mb-2 transition-all"
              style={{
                background: 'var(--surface)', border: '1px solid var(--line)',
                borderInlineStartWidth: 6, borderInlineStartColor: col,
                opacity: isMuted ? 0.7 : 1,
              }}
            >
              <span className="text-xs text-app-muted tabular-nums min-w-[96px] text-end" dir="ltr">
                {hm(i.s)} – {hm(i.e)}
              </span>
              <div className="flex-1 min-w-0">
                <span className="block text-sm font-semibold">
                  {i.t === 'study' && S.hw[key] ? '📌 فرض منزلي · ' : ''}
                  {i.l}
                </span>
                {i.t === 'class' && i.x ? (
                  <small className="block text-xs text-app-muted">القاعة {i.x}</small>
                ) : i.t === 'study' && i.a ? (
                  <small className="block text-xs text-app-muted">{i.a}</small>
                ) : i.t === 'sport' && i.x ? (
                  <small className="block text-xs text-app-muted">{i.x}</small>
                ) : null}
                {i.t === 'study' && (
                  <input
                    className="w-full rounded-lg border border-app-line bg-app-surface2 text-app-ink px-2 py-1.5 mt-1 text-sm"
                    placeholder="هدف الحصة أو ملاحظة للغد"
                    value={S.nt[key] || ''}
                    onChange={(e) => {
                      const v = e.target.value;
                      upd((s) => { if (v) s.nt[key] = v; else delete s.nt[key]; });
                      save();
                    }}
                  />
                )}
                {i.t === 'study' && (
                  <button
                    className="mt-1 rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      background: S.hw[key] ? 'var(--saffron)' : 'var(--surface2)',
                      color: S.hw[key] ? '#fff' : 'var(--muted)',
                      border: '1px solid var(--line)',
                    }}
                    onClick={() => { upd((s) => { if (s.hw[key]) delete s.hw[key]; else s.hw[key] = 1; }); save(); }}
                  >
                    {S.hw[key] ? 'فرض منزلي ✓' : 'علّمها فرضًا منزليًا'}
                  </button>
                )}
              </div>
              {(i.t === 'study' || i.t === 'eng' || i.t === 'sport') && (
                <input
                  type="checkbox"
                  checked={!!S.done[key]}
                  aria-label="تمت"
                  className="w-6 h-6 flex-none"
                  style={{ accentColor: 'var(--teal)' }}
                  onChange={() => toggleDone(key, i)}
                />
              )}
              {i.t === 'sport' && (
                <Btn variant="muted" className="text-xs !min-h-[34px] !px-3"
                  onClick={() => { upd((s) => { s.sp.skip[dayKey] = 1; }); save(); }}>
                  ليس اليوم
                </Btn>
              )}
            </div>
          );
        })}
        {!showAll && X.it.length > visible.length && (
          <Btn variant="muted" className="w-full text-xs" onClick={() => setShowAll(true)}>
            إظهار كل الأنشطة ({X.it.length})
          </Btn>
        )}
        {showAll && X.it.length !== visible.length && (
          <Btn variant="muted" className="w-full text-xs" onClick={() => setShowAll(false)}>إظهار القادمة فقط</Btn>
        )}
        <div
          className="flex flex-wrap items-center gap-2 rounded-xl p-2.5 mb-2"
          style={{ borderInlineStartWidth: 6, borderInlineStartColor: '#8a97a3', background: 'var(--surface)', border: '1px solid var(--line)', opacity: 0.7 }}
        >
          <span className="text-xs text-app-muted tabular-nums min-w-[96px] text-end" dir="ltr">
            {hm(X.slp)} – {hm(X.wake)}
          </span>
          <span className="text-sm">نوم</span>
        </div>
      </div>

      <Card className="mb-3" style={{ borderInlineStartWidth: 6, borderInlineStartColor: 'var(--teal)' }}>
        <b className="block mb-2">🎯 الأولوية القصوى اليوم</b>
        {(() => {
          const ds = dayKey;
          let best: { k: SubjectKey; w: { s: number; t: string } } | null = null;
          (Object.keys(S.pr) as SubjectKey[]).forEach((k) => {
            const w = { s: 0, t: '' };
            const g = S.gr[k];
            const T0 = S.cfg.tgt || 14;
            if (g !== undefined && g < T0) w.s += (T0 - g) * 1.2;
            w.s += 0.8;
            S.ex.forEach((x) => {
              if (x.k !== k) return;
              const nd = Math.round((new Date(x.d).getTime() - new Date(ds).getTime()) / 864e5);
              if (nd >= 0 && nd <= 14) w.s += (15 - nd) * 0.8;
            });
            if (!best || w.s > best.w.s) best = { k, w };
          });
          const b = best as { k: SubjectKey; w: { s: number; t: string } } | null;
          if (!b) return <Empty icon="🎯" text="لا أولوية بعد" />;
          return (
            <div>
              <p className="text-lg font-extrabold m-0" style={{ color: SUB[b.k].c }}>{SUB[b.k].n}</p>
              <p className="text-xs text-app-muted m-0">{b.w.t || 'أولوية عادية'}</p>
              <p className="text-xs text-app-muted mt-1 mb-0">{SUB[b.k].tip}</p>
            </div>
          );
        })()}
      </Card>

      {(() => {
        const p2 = layout(S, S.day, S.mode);
        return (
          <Card className="mb-3" style={{ borderInlineStartWidth: 6, borderInlineStartColor: 'var(--saffron)' }}>
            <b className="block mb-2">✨ نصائح ذهبية</b>
            <TipRow emoji="🌙" title="متى أنام؟"
              text={`نم عند ${hm(p2.slp)} لتستيقظ على ${hm(p2.wake)} (${(sl % 1 ? sl.toFixed(1) : sl)} س نوم).${p2.warn ? p2.warn : ''}`} />
            <TipRow emoji="💡" title="نصيحة اليوم" text={TIPS[dayOfYear(new Date()) % TIPS.length]} />
            <details className="mt-2">
              <summary className="cursor-pointer font-semibold text-sm py-1">القواعد الذهبية كلها</summary>
              {RULES.map((r, i) => (
                <TipRow key={i} emoji={r[0]} title={r[1]} text={r[2]} />
              ))}
            </details>
          </Card>
        );
      })()}

      <Card className="mb-3">
        <p className="text-sm m-0 text-app-muted">
          {exn(S)}
          {X.fx ? 'اليوم مخصص لمراجعة ' + SUB[X.fx].n + ' استعدادًا للفرض. ' : ''}
          {X.warn}
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-2">
        <Btn variant="muted" onClick={() => onGo(3)}>🧠 راجع بطاقات الذاكرة</Btn>
        <Btn variant="muted" onClick={() => onGo(4)}>📈 سجّل الفروض والامتحانات</Btn>
      </div>
    </div>
  );
}

function TipRow({ emoji, title, text }: { emoji: string; title: string; text: string }) {
  return (
    <div className="flex gap-2.5 items-start mb-2">
      <span className="text-xl leading-tight w-8 text-center flex-none">{emoji}</span>
      <div>
        <b className="block text-sm">{title}</b>
        <span className="text-xs text-app-muted">{text}</span>
      </div>
    </div>
  );
}

function minutesNow(): number {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}

function dedupeClose<T>(arr: T[]): T[] {
  return arr;
}

function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 864e5);
}
