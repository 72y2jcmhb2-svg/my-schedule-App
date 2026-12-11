import { useEffect, useRef, useState } from 'react';
import { useApp } from '../AppContext';
import { dk } from '../lib/planner';

export function usePomodoro() {
  const { S, upd, save } = useApp();
  const [mode, setMode] = useState<'f' | 'b'>('f');
  const [running, setRunning] = useState(false);
  const [remain, setRemain] = useState(25 * 60);
  const [endAt, setEndAt] = useState(0);
  const intervalRef = useRef<number | null>(null);
  const acRef = useRef<AudioContext | null>(null);
  const sessionMinutes = useRef(0);

  function beep(n: number) {
    try {
      if (!acRef.current) acRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const ac = acRef.current;
      if (ac.state === 'suspended') ac.resume();
      for (let q = 0; q < n; q++) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = q % 2 ? 660 : 880;
        g.gain.value = 0.25;
        o.connect(g); g.connect(ac.destination);
        o.start(ac.currentTime + q * 0.35);
        o.stop(ac.currentTime + q * 0.35 + 0.25);
      }
    } catch { /* ignore */ }
  }

  useEffect(() => {
    if (!running) return;
    intervalRef.current = window.setInterval(() => {
      const r = Math.round((endAt - Date.now()) / 1000);
      if (r <= 0) {
        try { navigator.vibrate?.([300, 150, 300]); } catch { /* ignore */ }
        beep(mode === 'f' ? 3 : 2);
        if (mode === 'f') {
          // حصة تركيز مكتملة: 25 دقيقة
          logSession(25);
        }
        const nm = mode === 'f' ? 'b' : 'f';
        setMode(nm);
        const nr = nm === 'f' ? 1500 : 300;
        setEndAt(Date.now() + nr * 1000);
        setRemain(nr);
      } else {
        setRemain(r);
      }
    }, 500);
    return () => { if (intervalRef.current) window.clearInterval(intervalRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, endAt, mode]);

  function logSession(min: number) {
    sessionMinutes.current += min;
    const today = dk(new Date());
    upd((s) => {
      s.sessions = s.sessions || [];
      s.sessions.push({ d: today, min, subject: '', kind: 'focus' });
      if (s.sessions.length > 500) s.sessions = s.sessions.slice(-500);
      // نقاط XP صغيرة بكل جلسة
      s.xp += 2;
    });
  }

  function toggle() {
    if (running) {
      setRunning(false);
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      // حفظ الجزء المنجز (دقيقة فأكثر)
      const done = Math.floor((25 * 60 - remain) / 60);
      if (mode === 'f' && done >= 1) logSession(done);
      return;
    }
    try {
      if (!acRef.current) acRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      acRef.current.resume();
    } catch { /* ignore */ }
    setEndAt(Date.now() + (mode === 'f' ? 1500 : 300) * 1000);
    setRemain(mode === 'f' ? 1500 : 300);
    setRunning(true);
  }

  function reset() {
    setRunning(false);
    if (intervalRef.current) window.clearInterval(intervalRef.current);
    setMode('f');
    setRemain(1500);
  }

  const mm = Math.floor(remain / 60), ss = remain % 60;
  const display = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
  const total = mode === 'f' ? 1500 : 300;
  const pct = ((total - remain) / total) * 100;

  return { display, mode, running, toggle, reset, pct, todayMinutes: todayTotal(S), save };
}

export function todayTotal(S: { sessions?: { d: string; min: number }[] }): number {
  const t = dk(new Date());
  return (S.sessions || []).filter((x) => x.d === t).reduce((a, b) => a + b.min, 0);
}
