import type { SubjectKey } from './data';

export type MemCard = { t: string; k: SubjectKey; d: string; r: string[]; u?: string };
export type ExItem = { k: SubjectKey; d: string };
export type HwItem = { k: SubjectKey; t: string; d: string; x: number };
export type CurLesson = { t: string; d: number; u?: string; dd?: string };

export type SpState = {
  on: boolean;
  ty: string;
  oth: string;
  days: number[];
  t: number;
  dur: number;
  warm: number;
  cool: number;
  skip: Record<string, number>;
};

export type PetState = {
  name: string;
  xp: number;
  fed: string;      // آخر مرة أُطعم (تاريخ)
  played: string;   // آخر مرة لعب
  slept: string;    // آخر مرة نوم جيد (نم مبكرًا)
  egg: boolean;     // لم يفقس بعد
};

export type SessionLog = {
  d: string;      // تاريخ
  min: number;    // الدقائق
  subject: SubjectKey | '';
  kind: 'focus' | 'review' | 'hw';
};

export type RepeatTask = {
  id: string;
  t: string;
  k: SubjectKey | '';
  freq: 'daily' | 'weekly' | 'custom';
  days: number[];  // لأسبوعي/مخصص: أيام 0..6
  lastDone: string;
};

export type MatrixItem = {
  id: string;
  t: string;
  q: 1 | 2 | 3 | 4; // ربع أيزنهاور
  done: number;
};

export type AppState = {
  mode: 'hol' | 'sch';
  g: 'G1' | 'G2';
  n: number;
  day: number;
  done: Record<string, string>;
  pr: Record<SubjectKey, number>;
  mem: MemCard[];
  ex: ExItem[];
  vd: string;
  gr: Partial<Record<SubjectKey, number>>;
  sp: SpState;
  en: Record<string, number>;
  cfg: { slp: number; wake: number; leis: number; rec: number; tgt?: number };
  nt: Record<string, string>;
  hw: Record<string, number>;
  hwl: HwItem[];
  th: 'auto' | 'light' | 'dark';
  lw: Record<string, number>;
  sc: Record<string, string>;
  xp: number;
  tk: number;
  cl: Record<string, { ids: string[]; all: number }>;
  cm: Record<string, number>;
  cur: Record<string, CurLesson[]>;
  cv?: number; cv3?: number; cv4?: number;
  ts?: number;
  lt?: number;
  lastSv?: string;
  lastEx?: string;
  pet?: PetState;
  sessions?: SessionLog[];
  repeat?: RepeatTask[];
  matrix?: MatrixItem[];
  calendarNotes?: Record<string, string>;
  name?: string;
};

export type LayoutItem = {
  s: number;
  e: number;
  t: string;
  l: string;
  x?: string;
  k?: SubjectKey | null;
  a?: string;
  m?: MemCard;
};

export type DayLayout = {
  it: LayoutItem[];
  wake: number;
  slp: number;
  warn: string;
  opts?: { id: string; l: string; n: number; lz: number }[];
  fx?: SubjectKey | null;
};

export type PlanResult = {
  L: DayLayout[];
  cnt: Record<string, number>;
};
