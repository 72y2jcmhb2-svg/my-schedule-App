import { useEffect, useState } from 'react';
import { useApp } from '../AppContext';
import { Card, Stat, Btn, Bar, Badge } from './ui';
import { DN, QUOTES, SUB, type SubjectKey } from '../lib/data';
import { plan, iso, wo, dk, nx, dl } from '../lib/planner';
import { usePomodoro } from '../hooks/usePomodoro';

function greeting(h: number): string {
  if (h < 5) return 'ليلة هادئة';
  if (h < 12) return 'صباح الخير';
  if (h < 15) return 'نهارك سعيد';
  if (h < 18) return 'مساء الخير';
  return 'سهرة موفقة';
}

export function Dashboard({ onGo }: { onGo: (i: number) => void }) {
  const { S, upd, save } = useApp();
  const [now, setNow] = useState(new Date());
  const [wiggle, setWiggle] = useState(false);
  const p = usePomodoro();

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const P = plan(S);
  const X = P.L[S.day];
  const td = (new Date().getDay() + 6) % 7;
  const woV = wo(S);
  const dayKey = iso(S.day, woV);
  const studyItems = X.it.filter((i) => i.t === 'study' || i.t === 'eng');
  const doneItems = studyItems.filter((i) => S.done[dayKey + '|' + i.s]);
  const pctDone = studyItems.length ? (doneItems.length / studyItems.length) * 100 : 0;

  const dueMem = S.mem.filter((m) => {
    const n = nx(m);
    return n && dk(n) <= dk(new Date());
  }).length;

  const hwOpen = S.hwl.filter((x) => !x.x && dl(x) <= 3).length;
  const nextEx = S.ex
    .map((x) => ({ x, n: dl(x) }))
    .filter((a) => a.n >= 0)
    .sort((a, b) => a.n - b.n)[0];

  // سلسلة الأيام المتتالية
  let streak = 0;
  for (let j = 0; j < 90; j++) {
    const dd = new Date();
    dd.setDate(dd.getDate() - j);
    const pre = dk(dd) + '|';
    const has = Object.keys(S.done).some((k) => k.indexOf(pre) === 0);
    if (has) streak++;
    else if (j > 0) break;
  }

  const focusMin = S.sessions?.filter((x) => x.d === dk(new Date())).reduce((a, b) => a + b.min, 0) || 0;
  const focusH = Math.round((focusMin / 60) * 10) / 10;
  const quote = QUOTES[dayOfYear(new Date()) % QUOTES.length];

  const hh = now.getHours();
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const clock = `${hh}:${mm}`;

  const topSubject = (Object.keys(S.pr) as SubjectKey[])
    .map((k) => ({ k, w: (S.pr[k] || 0) + (S.gr[k] !== undefined ? (20 - (S.gr[k] as number)) : 0) }))
    .sort((a, b) => b.w - a.w)[0];

  function pet() {
    const pet = S.pet || { name: 'رفيق', xp: 0, fed: '', played: '', slept: '', egg: true };
    const today = dk(new Date());
    const fedToday = pet.fed === today;
    const playedToday = pet.played === today;
    const stage = fedToday && playedToday ? 1 : fedToday ? 0.6 : 0;
    setWiggle(true);
    window.setTimeout(() => setWiggle(false), 600);
    upd((s) => {
      s.pet = s.pet || { name: 'رفيق', xp: 0, fed: '', played: '', slept: '', egg: true };
      s.pet.xp += Math.round(5 * (1 + stage));
      if (!fedToday) s.pet.fed = today;
    });
    save();
  }

  const h = hh;
  const greet = greeting(h);

  return (
    <div className="anim-in">
      {/* الترحيب والساعة */}
      <Card className="mb-3" style={{ background: 'linear-gradient(135deg, var(--teal), var(--teal-strong))', color: '#fff', border: 'none' }}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm opacity-80 m-0">{greet}{S.name ? '، ' + S.name : ''} 👋</p>
            <p className="text-4xl font-extrabold m-0 mt-1 tabular-nums" dir="ltr">{clock}<span className="text-lg opacity-70">:{ss}</span></p>
            <p className="text-xs opacity-80 m-0">{DN[td]} · {now.getDate()}/{now.getMonth() + 1}/{now.getFullYear()}</p>
          </div>
          <div className="text-center">
            <div className={`text-5xl ${wiggle ? 'anim-wiggle' : 'anim-float'}`} onClick={pet} style={{ cursor: 'pointer' }} role="button" aria-label="الحيوان الأليف">
              {S.pet && S.pet.egg ? '🥚' : S.pet && S.pet.xp > 200 ? '🦅' : S.pet && S.pet.xp > 100 ? '🐦' : '🐣'}
            </div>
            <p className="text-[0.65rem] opacity-80 m-0">{S.pet?.name || 'رفيق'}</p>
          </div>
        </div>
        <div className="mt-3 rounded-xl p-3" style={{ background: 'rgba(255,255,255,.15)' }}>
          <p className="text-xs m-0 opacity-90">💡 {quote}</p>
        </div>
      </Card>

      {/* الإحصائيات */}
      <div className="grid grid-cols-4 gap-1.5 mb-3">
        <Stat v={streak} l="أيام متتالية 🔥" />
        <Stat v={focusH + 'س'} l="تركيز اليوم" />
        <Stat v={doneItems.length + '/' + studyItems.length} l="حصص اليوم" />
        <Stat v={S.xp} l="النقاط" />
      </div>

      {/* التقدم في خطة اليوم */}
      <Card className="mb-3">
        <div className="flex justify-between items-center mb-1">
          <b className="text-sm">تقدّم خطة اليوم</b>
          <Badge>{Math.round(pctDone)}%</Badge>
        </div>
        <Bar pct={pctDone} />
        <div className="flex gap-2 mt-3 text-xs text-app-muted">
          {dueMem > 0 && <span>🧠 {dueMem} مراجعة مستحقة</span>}
          {hwOpen > 0 && <span>📝 {hwOpen} فرض قريب</span>}
          {nextEx && <span>🎯 فرض {SUB[nextEx.x.k].n} {nextEx.n === 0 ? 'اليوم' : nextEx.n === 1 ? 'غدًا' : 'بعد ' + nextEx.n + ' أيام'}</span>}
        </div>
      </Card>

      {/* المؤقت + جلسة سريعة */}
      <Card className="mb-3">
        <div className="flex items-center gap-3 flex-wrap">
          <b className="text-3xl tabular-nums" dir="ltr">{p.display}</b>
          <span className="text-app-muted text-sm flex-1">{p.mode === 'f' ? 'تركيز · 25 دقيقة' : 'استراحة · 5 دقائق'}</span>
          <Btn onClick={p.toggle} variant={p.running ? 'muted' : 'primary'}>{p.running ? 'إيقاف' : 'ابدأ'}</Btn>
          <Btn onClick={p.reset} variant="muted">إعادة</Btn>
        </div>
        <Bar pct={p.pct} color={p.mode === 'f' ? 'var(--teal)' : 'var(--saffron)'} />
        <p className="text-xs text-app-muted mt-2 mb-0">
          حصة = 25 د تركيز + 5 د استراحة. اكتب بعد كل حصة ما فهمته من ذاكرتك قبل فتح الدفتر.
        </p>
      </Card>

      {/* أزرار سريعة */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <QuickBtn icon="🎯" label="أولوية اليوم" sub={topSubject ? SUB[topSubject.k].n : ''} onClick={() => onGo(2)} />
        <QuickBtn icon="🗓️" label="جدول اليوم" sub={DN[S.day] + ' · ' + X.it.length + ' نشاط'} onClick={() => onGo(1)} />
        <QuickBtn icon="🧠" label="الذاكرة" sub={dueMem ? dueMem + ' مستحقة الآن' : 'لا مستحقات'} onClick={() => onGo(3)} />
        <QuickBtn icon="📈" label="تقدّمي" sub={'مستوى ' + (Math.floor(S.xp / 100) + 1)} onClick={() => onGo(4)} />
      </div>

      <p className="text-xs text-app-muted mt-4 text-center">
        استعمال الزمن 2026-2027 · 32 ساعة في الأسبوع
      </p>
    </div>
  );
}

function QuickBtn({ icon, label, sub, onClick }: { icon: string; label: string; sub: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="bg-app-surface border border-app-line rounded-2xl p-3 text-start shadow-card active:scale-95 transition-transform"
    >
      <div className="text-xl">{icon}</div>
      <b className="block text-sm mt-1">{label}</b>
      <span className="text-xs text-app-muted">{sub}</span>
    </button>
  );
}

function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 864e5);
}
