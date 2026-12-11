import { useState } from 'react';
import { useApp } from '../AppContext';
import { Card, Btn, Badge, Bar, inputCls, Empty } from './ui';
import { SUB, COEF, type SubjectKey } from '../lib/data';
import { ent, hrs, dk, wo } from '../lib/planner';
import type { CurLesson } from '../lib/types';

export function SubjectsView() {
  const { S, upd, save } = useApp();
  const [openK, setOpenK] = useState<Record<string, boolean>>({});
  const [fSub, setFSub] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fQ, setFQ] = useState('');
  const LV = ['', 'عادية', 'مهمة', 'قصوى'];

  function filterOk(k: SubjectKey, x: CurLesson): boolean {
    if (fQ && x.t.indexOf(fQ) < 0) return false;
    if (fStatus === 'done' && !x.d) return false;
    if (fStatus === 'todo' && x.d) return false;
    if (fStatus === 'mem' && !S.mem.some((m) => m.t === x.t && m.k === k)) return false;
    return true;
  }

  return (
    <div className="anim-in">
      <Card className="mb-3">
        <Btn
          className="w-full mb-3"
          onClick={() => {
            upd((s) => {
              (Object.keys(s.pr) as SubjectKey[]).forEach((k) => {
                const g = s.gr[k];
                if (g !== undefined) s.pr[k] = g < 8 ? 3 : g < 12 ? 2 : 1;
              });
            });
            save();
          }}
        >
          ضبط الأولويات تلقائيًا حسب النقط
        </Btn>
        {(Object.keys(S.pr) as SubjectKey[]).map((k) => {
          const rooms: Record<string, number> = {};
          for (let d = 0; d < 7; d++) ent(d, S.g).forEach((c) => { rooms[c.r] = 1; });
          const L = S.cur[k] || [];
          const doneC = L.filter((x) => x.d).length;
          return (
            <div
              key={k}
              className="rounded-xl p-3 mb-2"
              style={{ borderInlineStartWidth: 6, borderInlineStartColor: SUB[k].c, background: 'var(--surface2)', border: '1px solid var(--line)' }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="min-w-0 flex-1">
                  <b className="text-sm">{SUB[k].n}</b>
                  <small className="block text-xs text-app-muted">
                    المعامل {COEF[k]} · {hrs(k, S.g)} ساعات أسبوعيًا · {Object.keys(rooms).join('، ')}
                  </small>
                  <small className="block text-xs text-app-muted">{SUB[k].tip}</small>
                  <div className="mt-1"><Bar pct={L.length ? (doneC * 100) / L.length : 0} color={SUB[k].c} /></div>
                  <small className="block text-xs text-app-muted">{doneC}/{L.length} درس</small>
                </div>
                <button
                  className="rounded-full px-3 py-2 text-xs font-semibold min-h-[34px] text-white"
                  style={{ background: SUB[k].c }}
                  onClick={() => { upd((s) => { s.pr[k] = (s.pr[k] % 3) + 1; }); save(); }}
                >
                  الأولوية: {LV[S.pr[k]]}
                </button>
              </div>

              <input
                type="number" min={0} max={20} step={0.25}
                className={inputCls}
                placeholder="آخر نقطة من 20"
                value={S.gr[k] === undefined ? '' : S.gr[k]}
                onChange={(e) => {
                  upd((s) => {
                    if (e.target.value === '') delete s.gr[k];
                    else s.gr[k] = +e.target.value;
                  });
                  save();
                }}
              />

              {/* الفروض المنزلية للمادة */}
              <div className="mt-2 pt-2" style={{ borderTop: '1px dashed var(--line)' }}>
                <b className="text-xs">📝 الفروض المنزلية</b>
                <HwMini k={k} />
              </div>

              {/* المقرر */}
              <button
                className="w-full text-start text-xs font-semibold mt-2 py-1"
                onClick={() => setOpenK((o) => ({ ...o, [k]: !o[k] }))}
              >
                {openK[k] ? '▾' : '▸'} المقرر الدراسي ({doneC}/{L.length})
              </button>
              {openK[k] && (
                <div className="mt-1">
                  {L.filter((x) => filterOk(k, x)).map((x, i) => (
                    <div key={i} className="flex items-center gap-1.5 py-1 border-b border-app-line last:border-0">
                      <span className="flex-1 text-xs">{x.d ? '✓ ' : ''}{x.t}</span>
                      {x.u && (
                        <a href={x.u} target="_blank" rel="noreferrer" className="text-xs px-2 py-1 rounded-full bg-app-surface2 border border-app-line text-app-muted no-underline">
                          ▶ فيديو
                        </a>
                      )}
                      <button
                        className="text-xs px-2 py-1 rounded-full"
                        style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}
                        onClick={() => {
                          upd((s) => {
                            if (s.mem.some((m) => m.t === x.t && m.k === k)) return;
                            s.mem.push({ t: x.t, k, d: dk(new Date()), r: [] });
                          });
                          save();
                        }}
                      >
                        + ذاكرة
                      </button>
                      <button
                        className="text-xs px-2 py-1 rounded-full"
                        style={{ background: x.d ? 'var(--surface2)' : 'var(--green-soft)', color: x.d ? 'var(--muted)' : 'var(--green)' }}
                        onClick={() => {
                          upd((s) => {
                            const lesson = s.cur[k][i];
                            lesson.d = lesson.d ? 0 : 1;
                            if (lesson.d) { lesson.dd = dk(new Date()); s.xp += 2; }
                          });
                          save();
                        }}
                      >
                        {x.d ? 'تراجع' : 'أنجزت'}
                      </button>
                      <button
                        className="text-xs px-2 py-1 rounded-full text-app-red"
                        aria-label="حذف"
                        onClick={() => { upd((s) => { s.cur[k].splice(i, 1); }); save(); }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <AddLessons k={k} />
                </div>
              )}
            </div>
          );
        })}
        <p className="text-xs text-app-muted mt-2">
          اضغط على زر الأولوية لتغييرها (عادية، مهمة، قصوى). كلما ارتفعت الأولوية نالت المادة حصص مراجعة أكثر في خطتك.
        </p>
      </Card>

      <Card>
        <b className="block mb-2 text-sm">فلترة المقرر</b>
        <select className={inputCls} value={fSub} onChange={(e) => setFSub(e.target.value)}>
          <option value="">جميع المواد</option>
          {(Object.keys(SUB) as SubjectKey[]).filter((k) => k !== 'pe').map((k) => (
            <option key={k} value={k}>{SUB[k].n}</option>
          ))}
        </select>
        <select className={inputCls} value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
          <option value="">جميع الحالات</option>
          <option value="todo">غير منجز</option>
          <option value="done">منجز</option>
          <option value="mem">في الذاكرة</option>
        </select>
        <input className={inputCls} placeholder="ابحث عن درس (مثال: الاشتقاق، الشغل...)" value={fQ} onChange={(e) => setFQ(e.target.value.trim())} />
        {fSub && <p className="text-xs text-app-muted mt-2 mb-0">الفلتر يُطبَّق على القوائم المفتوحة أعلاه · {fSub ? SUB[fSub as SubjectKey].n : ''}</p>}
      </Card>
    </div>
  );
}

function AddLessons({ k }: { k: SubjectKey }) {
  const { upd, save } = useApp();
  const [v, setV] = useState('');
  return (
    <div className="mt-2">
      <textarea
        className={inputCls} rows={2}
        placeholder="ألصق دروسًا (سطر لكل درس)"
        value={v}
        onChange={(e) => setV(e.target.value)}
      />
      <Btn
        variant="muted"
        className="mt-1 text-xs"
        onClick={() => {
          upd((s) => {
            v.split('\n').forEach((t) => {
              t = t.trim();
              if (t) s.cur[k].push({ t, d: 0 });
            });
          });
          setV('');
          save();
        }}
      >
        أضف
      </Btn>
    </div>
  );
}

function HwMini({ k }: { k: SubjectKey }) {
  const { S, upd, save } = useApp();
  const [t, setT] = useState('');
  const [d, setD] = useState('');
  const list = S.hwl.filter((x) => x.k === k);
  return (
    <div>
      <div className="flex gap-1.5 mt-1 flex-wrap">
        <input className={inputCls + ' flex-1 min-w-[130px] !mt-0'} placeholder="اكتب الفرض" value={t} onChange={(e) => setT(e.target.value)} />
        <input type="date" className={inputCls + ' !mt-0 !w-auto'} value={d} onChange={(e) => setD(e.target.value)} aria-label="موعد التسليم" />
        <Btn
          variant="muted"
          className="!min-h-[42px] text-xs"
          onClick={() => {
            if (!t.trim()) return;
            upd((s) => { s.hwl.push({ k, t: t.trim(), d, x: 0 }); });
            setT(''); setD('');
            save();
          }}
        >
          أضف
        </Btn>
      </div>
      {list.map((x, i) => (
        <div key={i} className="flex items-center gap-2 py-1">
          <input
            type="checkbox" checked={!!x.x} className="w-5 h-5"
            style={{ accentColor: 'var(--teal)' }}
            aria-label="تم"
            onChange={(e) => { upd((s) => { s.hwl[i].x = e.target.checked ? 1 : 0; }); save(); }}
          />
          <span className="flex-1 text-xs" style={{ textDecoration: x.x ? 'line-through' : '', opacity: x.x ? 0.6 : 1 }}>
            {x.t} {x.d ? '· ' + x.d : ''}
          </span>
          <button
            className="text-app-red text-sm px-1" aria-label="حذف"
            onClick={() => { upd((s) => { s.hwl.splice(s.hwl.indexOf(x), 1); }); save(); }}
          >×</button>
        </div>
      ))}
      {!list.length && <p className="text-xs text-app-muted m-0">لا فروض لهذه المادة بعد.</p>}
    </div>
  );
}
