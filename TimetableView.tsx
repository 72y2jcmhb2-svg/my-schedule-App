import { useApp } from '../AppContext';
import { Card, Seg, Stat, Btn, Field, inputCls } from './ui';
import { SUB, DN, type SubjectKey } from '../lib/data';
import { ent, hrs, hm, tmv } from '../lib/planner';

export function TimetableView() {
  const { S, upd, save, undo } = useApp();

  const H = [8, 9, 10, 11, 'L' as const, 14, 15, 16, 17];
  let free = 0;
  for (let d = 0; d < 6; d++) {
    let h = 8;
    const cl = ent(d, S.g);
    while (h < 18) {
      if (h === 12) { h = 14; continue; }
      const c = cl.filter((x) => x.s === h)[0];
      if (c) h = c.e; else { free++; h++; }
    }
  }
  let tot = 0;
  for (let d = 0; d < 7; d++) ent(d, S.g).forEach((c) => { tot += c.e - c.s; });

  return (
    <div className="anim-in">
      <Card className="mb-3">
        <Seg
          items={[['G1', 'المجموعة G1'], ['G2', 'المجموعة G2']]}
          cur={S.g}
          onPick={(v) => { upd((s) => { s.g = v as 'G1' | 'G2'; }); save(); }}
        />
        <div className="overflow-x-auto">
          <table className="border-collapse min-w-[540px] w-full text-xs text-center">
            <thead>
              <tr>
                <th className="p-1 border border-app-line bg-app-surface2 text-app-muted font-semibold"></th>
                {H.map((h, i) => (
                  <th key={i} className="p-1 border border-app-line bg-app-surface2 text-app-muted font-semibold">
                    {h === 'L' ? '12–14' : hm((h as number) * 60)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DN.slice(0, 6).map((dn, d) => {
                const cl = ent(d, S.g);
                const cells: React.ReactNode[] = [];
                let h = 8;
                while (h < 18) {
                  if (h === 12) {
                    cells.push(
                      <td key={'l' + d} className="p-1 border border-app-line bg-app-surface2 text-app-muted">غداء</td>
                    );
                    h = 14;
                    continue;
                  }
                  const c = cl.filter((x) => x.s === h)[0];
                  if (c) {
                    cells.push(
                      <td
                        key={d + '-' + h}
                        colSpan={c.e - c.s}
                        className="p-1 border border-app-line text-white font-semibold rounded"
                        style={{ background: SUB[c.k].c }}
                      >
                        <span className="block">{SUB[c.k].n}</span>
                        <small className="block font-normal opacity-90">{c.r}</small>
                      </td>
                    );
                    h = c.e;
                  } else {
                    cells.push(
                      <td
                        key={d + '-' + h}
                        className="p-1 border border-app-line"
                        style={{ background: 'repeating-linear-gradient(45deg, transparent 0 4px, var(--line) 4px 5px)' }}
                      />
                    );
                    h++;
                  }
                }
                return (
                  <tr key={d}>
                    <th className="p-1 border border-app-line bg-app-surface2 text-app-muted font-semibold">{dn}</th>
                    {cells}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-app-muted mt-2">
          المربعات المخططة هي ساعات الفراغ. استراحة الغداء من 12:00 إلى 14:00.
        </p>
        <div className="grid grid-cols-4 gap-1.5 mt-3">
          <Stat v={tot + ' س'} l="حصص أسبوعية" />
          <Stat v={free} l="ساعات فراغ" />
          <Stat v={ent(1, S.g).length ? '6' : ''} l="أيام الدراسة" />
          <Stat v={S.g} l="مجموعتي" />
        </div>
      </Card>

      <Card className="mb-3">
        <b className="block mb-2 text-sm">إعدادات النظام (كل تعديل يعيد حساب الخطة)</b>
        <div className="grid grid-cols-2 gap-2">
          <Field label="وقت النوم">
            <input
              type="time" className={inputCls} value={hm(S.cfg.slp)}
              onChange={(e) => {
                upd((s) => {
                  s.cfg.slp = tmv(e.target.value);
                  if (s.cfg.slp < 600) s.cfg.slp += 1440;
                });
                save();
              }}
            />
          </Field>
          <Field label="وقت الاستيقاظ في العطلة">
            <input
              type="time" className={inputCls} value={hm(S.cfg.wake)}
              onChange={(e) => { upd((s) => { s.cfg.wake = tmv(e.target.value); }); save(); }}
            />
          </Field>
          <Field label="الوقت الشخصي اليومي (د)">
            <input
              type="number" className={inputCls} value={S.cfg.leis}
              onChange={(e) => { upd((s) => { s.cfg.leis = Math.max(0, Math.min(300, +e.target.value || 0)); }); save(); }}
            />
          </Field>
          <Field label="التعافي بعد العودة (د)">
            <input
              type="number" className={inputCls} value={S.cfg.rec}
              onChange={(e) => { upd((s) => { s.cfg.rec = Math.max(0, Math.min(180, +e.target.value || 0)); }); save(); }}
            />
          </Field>
          <Field label="النقطة المستهدفة (/20)">
            <input
              type="number" className={inputCls} value={S.cfg.tgt || 14}
              onChange={(e) => { upd((s) => { s.cfg.tgt = Math.max(8, Math.min(20, +e.target.value || 14)); }); save(); }}
            />
          </Field>
        </div>
        <p className="text-xs text-app-muted mt-2 mb-0">
          النوم يحدّد وقت التهدئة، والترفيه يحدّد حصة الوقت الشخصي، والتعافي هو المدة بعد العودة من الثانوية قبل أي رياضة.
        </p>
      </Card>

      <Card>
        <b className="block mb-2 text-sm">نسخة احتياطية</b>
        <div className="flex flex-wrap gap-2 mb-2">
          <Btn variant="muted" onClick={undo}>↶ تراجع</Btn>
          <Btn variant="muted" onClick={() => {
            const t = document.getElementById('bk') as HTMLTextAreaElement | null;
            if (t) {
              t.value = JSON.stringify(S);
              t.focus();
              t.setSelectionRange(0, t.value.length);
              try { navigator.clipboard.writeText(t.value); } catch { /* ignore */ }
            }
          }}>تصدير</Btn>
        </div>
        <textarea id="bk" className={inputCls} rows={3} placeholder="الصق نسخة JSON هنا للاستيراد" />
        <Btn
          variant="muted"
          className="mt-2"
          onClick={() => {
            const t = document.getElementById('bk') as HTMLTextAreaElement | null;
            if (!t) return;
            try {
              const o = JSON.parse(t.value);
              if (!o.pr || !o.done) throw new Error('bad');
              upd((s) => { Object.assign(s, o); });
              save();
            } catch {
              alert('نسخة غير صالحة');
            }
          }}
        >
          استيراد
        </Btn>
      </Card>
    </div>
  );
}
