import { useState } from 'react';
import { AppProvider, useApp } from './AppContext';
import { Dashboard } from './components/Dashboard';
import { TodayView } from './components/TodayView';
import { TimetableView } from './components/TimetableView';
import { SubjectsView } from './components/SubjectsView';
import { MemoryView } from './components/MemoryView';
import { ProgressView } from './components/ProgressView';
import { PetView } from './components/PetView';
import { CalendarView } from './components/CalendarView';
import { Btn } from './components/ui';
import { flushAfterPersist } from './lib/storeClient';
import { dk, hm } from './lib/planner';

const TABS: { icon: string; label: string }[] = [
  { icon: '🏠', label: 'الرئيسية' },
  { icon: '📅', label: 'اليوم' },
  { icon: '🗓️', label: 'الجدول' },
  { icon: '📚', label: 'المواد' },
  { icon: '🧠', label: 'الذاكرة' },
  { icon: '📈', label: 'التقدّم' },
  { icon: '🐾', label: 'رفيقي' },
  { icon: '📆', label: 'التقويم' },
];

function Shell() {
  const { S, upd, save, theme, setTheme, svStatus } = useApp();
  const [tab, setTab] = useState(S.lt ?? 0);
  const [toast, setToast] = useState('');

  function showToast(m: string) {
    setToast(m);
    window.setTimeout(() => setToast(''), 3500);
  }

  function go(i: number) {
    setTab(i);
    upd((s) => { s.lt = i; });
    save();
    window.scrollTo(0, 0);
  }

  function quickSave() {
    upd((s) => { s.lastSv = dk(new Date()); s.ts = Date.now(); });
    flushAfterPersist(S);
    showToast('تم الحفظ على هذا الجهاز');
  }

  function exportBackup() {
    upd((s) => { s.lastEx = dk(new Date()); s.ts = Date.now(); });
    const s2 = { ...S, lastEx: dk(new Date()) };
    const text = 'MUNAZZIM1:' + JSON.stringify(s2);
    const name = 'munazzim-backup-' + dk(new Date()) + '.json';
    try {
      const u = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = u; a.download = name;
      document.body.appendChild(a); a.click();
      window.setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 1500);
      showToast('تم تنزيل النسخة الاحتياطية');
    } catch {
      showToast('تعذّر التنزيل: انسخ النسخة من تبويب الجدول');
    }
  }

  function restoreBackup() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,.txt,text/plain,application/json';
    inp.onchange = () => {
      const f = inp.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const t = String(r.result);
          const a = t.indexOf('{'), b = t.lastIndexOf('}');
          const o = JSON.parse(t.slice(a, b + 1));
          if (!o.pr || !o.done) throw new Error('bad');
          upd((s) => { Object.assign(s, o); s.vd = ''; });
          save();
          showToast('تم استرجاع تقدّمك بنجاح');
        } catch {
          showToast('الملف غير صالح: تأكد أنه نسخة احتياطية من التطبيق');
        }
      };
      r.readAsText(f);
    };
    inp.click();
  }

  const statusText = svStatus.ok === false
    ? '⚠ تعذّر الحفظ: صدّر نسخة احتياطية الآن'
    : '✓ يُحفظ تلقائيًا على هذا الجهاز'
      + (svStatus.t ? ' · آخر حفظ ' + hm(new Date(svStatus.t).getHours() * 60 + new Date(svStatus.t).getMinutes()) : '')
      + (svStatus.persisted ? ' · تخزين دائم' : '')
      + (!navigator.onLine ? ' · بدون اتصال' : '');

  const themeLabel = theme === 'dark' ? '🌙 داكن' : theme === 'light' ? '☀️ فاتح' : '🌓 تلقائي';

  return (
    <div className="min-h-screen pb-28" style={{ paddingBottom: 'calc(7rem + env(safe-area-inset-bottom,0px))' }}>
      <main className="max-w-[620px] mx-auto px-3.5 pt-4" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top,0px))' }}>
        {/* الرأس */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <h1 className="text-xl font-extrabold m-0">منظّم <span className="text-app-teal">1BACSEF-4</span></h1>
          <div className="flex gap-1.5">
            <button
              className="rounded-full px-3 py-1.5 text-xs font-semibold border"
              style={{ background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--ink)' }}
              onClick={() => setTheme(theme === 'auto' ? 'light' : theme === 'light' ? 'dark' : 'auto')}
            >
              {themeLabel}
            </button>
            <button
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-white"
              style={{ background: 'var(--teal)' }}
              onClick={quickSave}
              aria-label="حفظ الآن"
            >
              💾 حفظ
            </button>
          </div>
        </div>
        <p className="text-xs text-app-muted m-0 mb-3">{statusText}</p>

        {(!S.lastEx || daysSince(S.lastEx) > 7) && (
          <div
            className="rounded-xl p-3 mb-3 text-sm flex items-center justify-between gap-2 flex-wrap"
            style={{ background: 'var(--saffron-soft)', color: 'var(--ink)' }}
          >
            <span>{S.lastEx ? 'آخر نسخة احتياطية قبل ' + daysSince(S.lastEx) + ' أيام' : 'لم تُصدّر نسخة احتياطية بعد'}</span>
            <div className="flex gap-1.5">
              <Btn variant="muted" className="!min-h-[36px] text-xs" onClick={exportBackup}>📤 نسخة</Btn>
              <Btn variant="muted" className="!min-h-[36px] text-xs" onClick={restoreBackup}>📥 استرجاع</Btn>
            </div>
          </div>
        )}

        {/* الصفحات */}
        <div key={tab} className="anim-in">
          {tab === 0 && <Dashboard onGo={go} />}
          {tab === 1 && <TodayView onGo={go} />}
          {tab === 2 && <TimetableView />}
          {tab === 3 && <SubjectsView />}
          {tab === 4 && <MemoryView />}
          {tab === 5 && <ProgressView />}
          {tab === 6 && <PetView />}
          {tab === 7 && <CalendarView />}
        </div>
      </main>

      {/* شريط التنقل */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[620px] grid gap-0.5 rounded-t-2xl border border-b-0 border-app-line bg-app-surface"
        style={{
          gridTemplateColumns: 'repeat(8, 1fr)',
          padding: '6px 6px calc(6px + env(safe-area-inset-bottom,0px))',
          boxShadow: '0 -4px 16px rgba(0,0,0,.08)',
        }}
        role="tablist"
      >
        {TABS.map((t, i) => (
          <button
            key={i}
            role="tab"
            aria-selected={tab === i}
            onClick={() => go(i)}
            className="flex flex-col items-center justify-center gap-0.5 rounded-xl font-semibold whitespace-nowrap transition-colors"
            style={{
              minWidth: 0,
              minHeight: 54,
              padding: '6px 1px',
              fontSize: '0.62rem',
              color: tab === i ? 'var(--ink)' : 'var(--muted)',
              background: tab === i ? 'var(--teal-soft)' : 'transparent',
            }}
          >
            <span className="text-xl leading-none">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {/* زر حفظ عائم */}
      <button
        onClick={quickSave}
        aria-label="حفظ تقدّمي"
        className="fixed z-30 rounded-full text-white text-2xl active:scale-95 transition-transform"
        style={{
          insetInlineStart: 14,
          bottom: 'calc(96px + env(safe-area-inset-bottom,0px))',
          width: 54, height: 54,
          background: 'var(--teal)',
          boxShadow: '0 4px 14px rgba(0,0,0,.28)',
        }}
      >💾</button>

      {toast && (
        <div
          className="fixed inset-x-3 z-50 rounded-2xl text-center text-white text-sm py-3"
          style={{ bottom: 'calc(100px + env(safe-area-inset-bottom,0px))', background: '#12202e' }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function daysSince(ds: string): number {
  return Math.floor((Date.now() - new Date(ds + 'T12:00').getTime()) / 864e5);
}

function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

export default App;
