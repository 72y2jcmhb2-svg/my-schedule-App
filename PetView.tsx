import { useState } from 'react';
import { useApp } from '../AppContext';
import { Card, Btn, Badge, Bar, inputCls, SectionTitle } from './ui';
import { PET_STAGES } from '../lib/data';
import { dk } from '../lib/planner';

export function PetView() {
  const { S, upd, save } = useApp();
  const [nameInput, setNameInput] = useState('');
  const pet = S.pet || { name: 'رفيق', xp: 0, fed: '', played: '', slept: '', egg: true };
  const today = dk(new Date());

  // مرحلة الحيوان حسب النقاط الكلية
  const stageIdx = PET_STAGES.reduce((acc, st, i) => (S.xp >= st.min ? i : acc), 0);
  const stage = PET_STAGES[stageIdx];
  const nextStage = PET_STAGES[stageIdx + 1];
  const stagePct = nextStage
    ? ((S.xp - stage.min) / (nextStage.min - stage.min)) * 100
    : 100;

  const fedToday = pet.fed === today;
  const playedToday = pet.played === today;
  const sleptGood = pet.slept === today;

  function feed() {
    if (fedToday) return;
    upd((s) => {
      s.pet = s.pet || { name: 'رفيق', xp: 0, fed: '', played: '', slept: '', egg: true };
      s.pet.fed = today;
      s.pet.egg = false;
      s.xp += 5;
    });
    save();
  }
  function play() {
    if (playedToday) return;
    upd((s) => {
      s.pet = s.pet || { name: 'رفيق', xp: 0, fed: '', played: '', slept: '', egg: true };
      s.pet.played = today;
      s.pet.egg = false;
      s.xp += 5;
    });
    save();
  }
  function markSleep() {
    upd((s) => {
      s.pet = s.pet || { name: 'رفيق', xp: 0, fed: '', played: '', slept: '', egg: true };
      s.pet.slept = today;
    });
    save();
  }

  return (
    <div className="anim-in">
      <Card className="mb-3 text-center" style={{ background: 'linear-gradient(160deg, var(--teal-soft), var(--surface))' }}>
        <div className="text-7xl my-4 anim-float" role="img" aria-label={stage.name}>{stage.emoji}</div>
        <b className="text-lg block">{pet.name}</b>
        <Badge>{stage.name}</Badge>
        <p className="text-xs text-app-muted mt-2">
          {pet.egg ? 'لم يفقس بعد: أطعمه أو العب معه اليوم ليخرج من البيضة!'
            : nextStage ? `ينمو إلى ${nextStage.name} عند ${nextStage.min} نقطة`
            : 'وصل إلى أعلى مرحلة! واصل الإنجاز ليظل سعيدًا.'}
        </p>
        <div className="mt-3 max-w-[280px] mx-auto">
          <Bar pct={stagePct} color="var(--saffron)" />
          <small className="text-xs text-app-muted">{S.xp} نقطة إجمالية</small>
        </div>
      </Card>

      <Card className="mb-3">
        <SectionTitle>عناية اليوم</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          <CareBtn emoji="🍽️" label={fedToday ? 'أُطعم ✓' : 'أطعمه'} done={fedToday} onClick={feed} />
          <CareBtn emoji="🎮" label={playedToday ? 'لعب ✓' : 'العب معه'} done={playedToday} onClick={play} />
          <CareBtn emoji="🌙" label={sleptGood ? 'نوم جيد ✓' : 'نمت مبكرًا؟'} done={sleptGood} onClick={markSleep} />
        </div>
        <p className="text-xs text-app-muted mt-3 mb-0">
          ينمو رفيقك مع إنجازك: كل حصة مراجعة، تحدٍّ، أو مهمة تنجزها تمنحه نقاطًا. الإطعام واللعب مرة واحدة يوميًا.
        </p>
      </Card>

      <Card>
        <SectionTitle>اسم رفيقك</SectionTitle>
        <div className="flex gap-2">
          <input
            className={inputCls + ' flex-1 !mt-0'}
            placeholder={pet.name}
            value={nameInput}
            maxLength={20}
            onChange={(e) => setNameInput(e.target.value)}
          />
          <Btn
            variant="muted"
            onClick={() => {
              const v = nameInput.trim();
              if (!v) return;
              upd((s) => {
                s.pet = s.pet || { name: 'رفيق', xp: 0, fed: '', played: '', slept: '', egg: true };
                s.pet.name = v;
              });
              save();
            }}
          >تغيير</Btn>
        </div>
      </Card>
    </div>
  );
}

function CareBtn({ emoji, label, done, onClick }: {
  emoji: string; label: string; done: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={done}
      className="rounded-2xl p-3 border transition-all active:scale-95 disabled:opacity-60"
      style={{
        background: done ? 'var(--green-soft)' : 'var(--surface2)',
        borderColor: 'var(--line)',
      }}
    >
      <div className="text-2xl">{emoji}</div>
      <span className="text-xs font-semibold">{label}</span>
    </button>
  );
}
