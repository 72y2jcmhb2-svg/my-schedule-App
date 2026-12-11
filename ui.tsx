import React from 'react';

export function Card({ children, className = '', style }: {
  children: React.ReactNode; className?: string; style?: React.CSSProperties;
}) {
  return (
    <div
      className={`bg-app-surface border border-app-line rounded-2xl p-4 shadow-card ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

export function Stat({ v, l, accent }: { v: React.ReactNode; l: string; accent?: string }) {
  return (
    <div
      className="bg-app-surface2 border border-app-line rounded-xl px-1 py-2 text-center"
      style={{ borderInlineStartWidth: 4, borderInlineStartColor: accent || 'var(--teal)' }}
    >
      <b className="block text-lg leading-tight" style={{ color: accent || 'var(--teal)' }}>{v}</b>
      <span className="text-[0.68rem] text-app-muted">{l}</span>
    </div>
  );
}

export function Btn({ children, onClick, variant = 'primary', className = '', disabled, style }: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'muted' | 'danger' | 'ghost';
  className?: string;
  disabled?: boolean;
  style?: React.CSSProperties;
}) {
  const styles: Record<string, React.CSSProperties> = {
    primary: { background: 'var(--teal)', color: '#fff' },
    muted: { background: 'var(--surface2)', color: 'var(--ink)', border: '1px solid var(--line)' },
    danger: { background: 'var(--red)', color: '#fff' },
    ghost: { background: 'transparent', color: 'var(--muted)' },
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl px-4 min-h-[42px] font-semibold text-sm transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:active:scale-100 ${className}`}
      style={{ ...styles[variant], ...style }}
    >
      {children}
    </button>
  );
}

export function Seg({ items, cur, onPick }: {
  items: [string, string][];
  cur: string | number;
  onPick: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5 mb-3">
      {items.map(([v, l]) => (
        <button
          key={v}
          aria-pressed={cur === v}
          onClick={() => onPick(v)}
          className="rounded-full px-3 py-2 text-[0.82rem] font-semibold min-h-[38px] transition-all duration-200 active:scale-95 border"
          style={
            cur === v
              ? { background: 'var(--teal)', borderColor: 'var(--teal)', color: '#fff' }
              : { background: 'var(--surface2)', borderColor: 'var(--line)', color: 'var(--muted)' }
          }
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function Bar({ pct, color }: { pct: number; color?: string }) {
  return (
    <div className="h-2 rounded-full overflow-hidden mt-1" style={{ background: 'var(--line)' }}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: Math.min(100, pct) + '%', background: color || 'var(--teal)' }}
      />
    </div>
  );
}

export function Empty({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="text-center py-8 text-app-muted">
      <div className="text-4xl mb-2">{icon}</div>
      <p className="text-sm">{text}</p>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs text-app-muted">
      {label}
      {children}
    </label>
  );
}

export const inputCls =
  'w-full rounded-xl border border-app-line bg-app-surface2 text-app-ink px-3 py-2 mt-1 min-h-[42px] font-[inherit]';

export function SectionTitle({ children, extra }: { children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 mb-3">
      <h2 className="text-base font-bold m-0">{children}</h2>
      {extra}
    </div>
  );
}

export function Badge({ children, color }: { children: React.ReactNode; color?: string }) {
  return (
    <span
      className="inline-block rounded-full px-3 py-1 text-[0.78rem] font-semibold whitespace-nowrap"
      style={{ background: (color || 'var(--teal)') + '22', color: color || 'var(--teal)' }}
    >
      {children}
    </span>
  );
}
