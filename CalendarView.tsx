import { useState } from 'react';
import { useApp } from '../AppContext';
import { Card, Btn, Badge, inputCls, SectionTitle } from './ui';
import { SUB, type SubjectKey } from '../lib/data';
import { dk, pd, dl } from '../lib/planner';

const DN_HDR = ['إث', 'ثل', 'أر', 'خم', 'جم', 'سب', 'أح'];

export function CalendarView() {
  const { S, upd, save } = useApp();
  const [monthOff, setMonthOff] = useState(0);
  const [sel, setSel] = useState<string>(dk(new Date()));
  const [noteText, setNoteText] = useState('');

  const base = new Date();
  base.setDate(1);
  base.setMonth(base.getMonth() + monthOff);
  const y = base.getFullYear(), m = base.getMonth();
  const firstDow = (new Date(y, m, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const monthName = base.toLocaleDateString('ar', { month: 'long', year: 'numeric' });

  const notes = S.calendarNotes || {};
  const selNote = notes[sel] || '';

  const cellEvents = (ds: string): { c: string; label: string }[] => {
    const out: { c: string; label: string }[] = [];
    S.ex.forEach((x) => { if (x.d === ds) out.push({ c: SUB[x.k].c, label: 'فرض ' + SUB[x.k].n }); });
    S.hwl.forEach((x) => { if (x.d === ds && !x.x) out.push({ c: 'var(--saffron)', label: x.t }); });
    if (notes[ds]) out.push({ c: 'var(--teal)', label: 'ملاحظة' });
    return out;
  };

  return (
    <div className="anim-in">
      <Card className="mb-3">
        <div className="flex items-center justify-between mb-3">
          <button
            className="rounded-full px-3 py-1.5 border border-app-line bg-app-surface2 text-sm"
            onClick={() => setMonthOff((v) => v - 1)}
            aria-label="الشهر السابق"
          >›</button>
          <b className="text-base">{monthName}</b>
          <button
            className="rounded-full px-3 py-1.5 border border-app-line bg-app-surface2 text-sm"
            onClick={() => setMonthOff((v) => v + 1)}
            aria-label="الشهر التالي"
          >‹</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {DN_HDR.map((d, i) => (
            <div key={i} className="text-[0.65rem] text-app-muted font-semibold py-1">{d}</div>
          ))}
          {Array.from({ length: firstDow }).map((_, i) => <div key={'e' + i} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const ds = dk(new Date(y, m, day));
            const isToday = ds === dk(new Date());
            const isSel = ds === sel;
            const evs = cellEvents(ds);
            return (
              <button
                key={ds}
                onClick={() => setSel(ds)}
                className="rounded-lg py-1 min-h-[44px] text-xs relative transition-all active:scale-95"
                style={{
                  background: isSel ? 'var(--teal)' : isToday ? 'var(--teal-soft)' : 'var(--surface2)',
                  color: isSel ? '#fff' : 'var(--ink)',
                  border: '1px solid ' + (isSel ? 'var(--teal)' : 'var(--line)'),
                  fontWeight: isToday || isSel ? 700 : 400,
                }}
              >
                {day}
                <div className="flex justify-center gap-0.5 mt-0.5">
                  {evs.slice(0, 3).map((e, j) => (
                    <span key={j} className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: e.c }} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="mb-3">
        <SectionTitle extra={<Badge>{sel}</Badge>}>مهام وملاحظات اليوم المحدد</SectionTitle>
        {(() => {
          const evs = cellEvents(sel);
          if (!evs.length) return <p className="text-xs text-app-muted m-0">لا فروض أو مهام في هذا اليوم. اختر يومًا آخر أو أضف ملاحظة أدناه.</p>;
          return evs.map((e, i) => (
            <div key={i} className="flex items-center gap-2 py-1.5 border-b border-app-line last:border-0">
              <span className="w-2.5 h-2.5 rounded-full flex-none" style={{ background: e.c }} />
              <span className="text-sm">{e.label}</span>
            </div>
          ));
        })()}
        <div className="flex gap-2 mt-3">
          <input
            className={inputCls + ' flex-1 !mt-0'}
            placeholder="أضف ملاحظة لهذا اليوم"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
          />
          <Btn
            onClick={() => {
              if (!noteText.trim()) return;
              upd((s) => {
                s.calendarNotes = s.calendarNotes || {};
                s.calendarNotes[sel] = noteText.trim();
              });
              setNoteText('');
              save();
            }}
          >أضف</Btn>
        </div>
        {selNote && (
          <div className="flex items-center gap-2 mt-2 py-1.5">
            <span className="flex-1 text-sm">📌 {selNote}</span>
            <button
              className="text-app-red text-sm px-1" aria-label="حذف الملاحظة"
              onClick={() => { upd((s) => { delete s.calendarNotes![sel]; }); save(); }}
            >×</button>
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>القادم من الفروض والامتحانات</SectionTitle>
        {S.ex.map((x, i) => ({ x, i, n: dl(x) })).filter((a) => a.n >= 0).sort((a, b) => a.n - b.n).slice(0, 5).map((a) => (
          <div key={a.i} className="flex items-center gap-2 py-1.5 border-b border-app-line last:border-0">
            <span className="w-2.5 h-2.5 rounded-full flex-none" style={{ background: SUB[a.x.k as SubjectKey].c }} />
            <span className="flex-1 text-sm">فرض {SUB[a.x.k].n}</span>
            <Badge color={a.n === 0 ? 'var(--red)' : undefined}>
              {a.n === 0 ? 'اليوم' : a.n === 1 ? 'غدًا' : 'بعد ' + a.n + ' يومًا'}
            </Badge>
          </div>
        ))}
        {!S.ex.filter((x) => dl(x) >= 0).length && (
          <p className="text-xs text-app-muted m-0">لا فروض قادمة مسجّلة.</p>
        )}
      </Card>
    </div>
  );
}
