import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AppState } from './lib/types';
import { defaultState, migrate, migrate2, migrate3, migrate4 } from './lib/migrate';
import * as Store from './lib/store';
import type { StoreStatus } from './lib/store';

type Ctx = {
  S: AppState;
  upd: (fn: (s: AppState) => void) => void;
  save: () => void;
  undo: () => void;
  theme: 'auto' | 'light' | 'dark';
  setTheme: (t: 'auto' | 'light' | 'dark') => void;
  svStatus: StoreStatus;
  bootDone: boolean;
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const v = useContext(AppCtx);
  if (!v) throw new Error('no-app-ctx');
  return v;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [S, setS] = useState<AppState | null>(null);
  const [theme, setThemeState] = useState<'auto' | 'light' | 'dark'>('auto');
  const [svStatus, setSvStatus] = useState<StoreStatus>({ ...Store.status });
  const [bootDone, setBootDone] = useState(false);
  const undoStack = useRef<string[]>([]);
  const lastJson = useRef<string>('');

  useEffect(() => {
    Store.onStatus(setSvStatus);
    (async () => {
      const loaded = await Store.boot();
      let st: AppState = loaded ? (loaded as unknown as AppState) : defaultState();
      try {
        if (st && (st as unknown as Record<string, unknown>).pr && (st as unknown as Record<string, unknown>).done) {
          st = { ...defaultState(), ...st } as AppState;
        } else {
          st = defaultState();
        }
      } catch {
        st = defaultState();
      }
      migrate(st);
      migrate2(st);
      migrate3(st);
      migrate4(st);
      st.day = (new Date().getDay() + 6) % 7;
      st.vd = '';
      lastJson.current = JSON.stringify(st);
      setS(st);
      setThemeState(st.th || 'auto');
      setBootDone(true);
      Store.requestPersistentStorage();
      Store.persist(st);
    })();
  }, []);

  useEffect(() => {
    const r = document.documentElement;
    if (theme === 'auto') {
      r.removeAttribute('data-theme');
      r.classList.toggle('dark', window.matchMedia('(prefers-color-scheme: dark)').matches);
    } else {
      r.setAttribute('data-theme', theme);
      r.classList.toggle('dark', theme === 'dark');
    }
  }, [theme]);

  const upd = useCallback((fn: (s: AppState) => void) => {
    setS((prev) => {
      if (!prev) return prev;
      const next = JSON.parse(JSON.stringify(prev)) as AppState;
      fn(next);
      return next;
    });
  }, []);

  const save = useCallback(() => {
    setS((prev) => {
      if (!prev) return prev;
      const j = JSON.stringify(prev);
      if (j !== lastJson.current) {
        undoStack.current.push(lastJson.current);
        if (undoStack.current.length > 20) undoStack.current.shift();
        lastJson.current = j;
      }
      Store.persist(prev);
      return prev;
    });
  }, []);

  const undo = useCallback(() => {
    setS((prev) => {
      if (!undoStack.current.length) return prev;
      const p = JSON.parse(undoStack.current.pop()!) as AppState;
      p.vd = '';
      p.day = (new Date().getDay() + 6) % 7;
      lastJson.current = JSON.stringify(p);
      Store.persist(p);
      return p;
    });
  }, []);

  const setTheme = useCallback((t: 'auto' | 'light' | 'dark') => {
    setThemeState(t);
    upd((s) => { s.th = t; });
    Store.persist(S ? { ...S, th: t } : S);
  }, [S, upd]);

  const value = useMemo<Ctx>(() => ({
    S: S as AppState,
    upd,
    save,
    undo,
    theme,
    setTheme,
    svStatus,
    bootDone,
  }), [S, upd, save, undo, theme, setTheme, svStatus, bootDone]);

  if (!bootDone || !S) {
    return React.createElement('div', {
      style: {
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg)', color: 'var(--muted)', fontFamily: 'inherit',
      },
    }, 'جارٍ التحميل…');
  }

  return React.createElement(AppCtx.Provider, { value }, children);
}
