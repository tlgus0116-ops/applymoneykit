import { Button, TextField } from '@toss/tds-mobile';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import logo from '../store/logo.svg';
import { BANDS, isWhole, validAge } from './match';
import { REGIONS, regionName } from './region';
import { toggle, type SetSaved } from './storage';
import type { Extra, Profile } from './types';

type StepId = 'band' | 'age' | 'military' | 'region' | 'job' | 'home' | 'income' | 'household' | 'extras';
type Options = [string, string, string?][];

interface Step {
  id: StepId;
  label: string;
  title: string;
  hint?: string;
  layout?: 'ages' | 'regions' | 'jobs';
  options: (p: Profile) => Options;
}

const STEPS: Step[] = [
  { id: 'band', label: '연령대', title: '연령대를 골라주세요', options: () => BANDS.map((b) => [b.id, b.name]) },
  {
    id: 'age',
    label: '만 나이',
    title: '만 나이는 몇 살인가요?',
    hint: '한 살 차이로 대상이 달라져요.',
    layout: 'ages',
    options: (p) => {
      const band = BANDS.find((b) => b.id === p.band);
      return band ? Array.from({ length: band.to - band.from + 1 }, (_, i) => [`${band.from + i}`, band.from + i === 75 ? '75+' : `${band.from + i}`]) : [];
    },
  },
  {
    id: 'military',
    label: '군 복무',
    title: '군 복무를 했나요?',
    hint: '복무한 기간만큼 나이 제한이 늘어나는 지원이 있어요.',
    options: () => [
      ['', '해당 없어요'],
      ['army', '육군'],
      ['navy', '해군'],
      ['air', '공군'],
      ['marine', '해병대'],
      ['other', '그 외', '사회복무요원 · 장교 · 부사관 등'],
    ],
  },
  {
    id: 'region',
    label: '사는 곳',
    title: '어디에 살고 있나요?',
    hint: '우리 지역에서만 주는 지원도 찾아드려요.',
    layout: 'regions',
    options: () => REGIONS.map((r) => [r.id, r.name]),
  },
  {
    id: 'job',
    label: '하는 일',
    title: '지금 무엇을 하고 있나요?',
    hint: '가장 가까운 것 하나를 골라주세요.',
    layout: 'jobs',
    options: (p) => [
      ['#', '일하고 있어요'],
      ['sme', '중소기업'],
      ['mid', '중견기업'],
      ['large', '대기업'],
      ['public', '공무원·공공기관'],
      ['part', '알바·계약직·일용직'],
      ['free', '프리랜서'],
      ['self', '자영업·사업'],
      ['farm', '농업·어업'],
      ...(Number(p.band) < 40 ? ([['soldier', '군 복무 중']] as Options) : []),
      ['leave', '육아휴직 중'],
      ['#', '지금은 일하지 않아요'],
      ['seeker', '취업 준비'],
      ['fired', '퇴직 후 구직 중'],
      ['student', '학생'],
      ['home', '전업주부'],
      ['retired', '은퇴했거나 쉬는 중'],
    ],
  },
  {
    id: 'home',
    label: '사는 집',
    title: '어떤 집에 살고 있나요?',
    options: () => [
      ['parents', '부모님이나 가족 집'],
      ['rent', '월세'],
      ['jeonse', '전세'],
      ['own', '내 집'],
    ],
  },
  {
    id: 'income',
    label: '내 소득',
    title: '2026년에 얼마 벌었나요?',
    hint: '세금 떼기 전 금액이에요. 알바비도 넣어주세요.',
    options: () => [
      ['none', '없어요'],
      ['u22', '2,200만 원 미만'],
      ['u35', '3,500만 원 이하'],
      ['u50', '5,000만 원 이하'],
      ['u55', '5,500만 원 이하'],
      ['u80', '8,000만 원 이하'],
      ['over80', '8,000만 원 초과'],
    ],
  },
  {
    id: 'household',
    label: '가구 소득',
    title: '가구 소득은 어느 정도인가요?',
    hint: '같이 사는 가족의 소득도 합쳐요.',
    options: () => [
      ['le50', '중위소득 50% 이하', '혼자 살면 월 137만 원까지'],
      ['le100', '중위소득 100% 이하', '혼자 살면 월 274만 원까지'],
      ['over100', '중위소득 100% 초과'],
      ['unknown', '잘 몰라요'],
    ],
  },
  {
    id: 'extras',
    label: '추가 정보',
    title: '해당되는 걸 모두 골라주세요',
    hint: '없으면 그대로 넘어가도 돼요.',
    options: (p) => [
      ...(Number(p.band) < 50 ? ([['savings', '청년미래적금에 가입했어요']] as Options) : []),
      ['guarantee', '전세 반환보증에 가입했어요'],
      ['marriage', '2027년에 혼인신고해요'],
      ...(Number(p.band) < 60
        ? ([
            ['birth', '2027년에 아이가 태어나요'],
            ['baby', '0~1세 아이가 있어요'],
          ] as Options)
        : []),
      ['kid', '10세 미만 아이가 있어요'],
    ],
  },
];

const stepsFor = (p: Profile) => STEPS.filter((s) => s.id !== 'military' || Number(p.band) < 50);

function answered(p: Profile, id: StepId): boolean {
  if (id === 'extras') return false;
  if (id === 'age') return validAge(p);
  return p[id] !== '';
}

function answerText(p: Profile, step: Step): string {
  if (step.id === 'extras') return p.extras.length > 0 ? `${p.extras.length}개 선택` : '없음';
  if (step.id === 'age') return p.age === '75' ? '75세 이상' : `${p.age}세`;
  if (step.id === 'region') return regionName(p.region);
  if (step.id === 'military') {
    if (Number(p.military) === 0) return '해당 없음';
    const branch = p.branch && step.options(p).find(([id]) => id === p.branch)?.[1];
    return `${branch ? `${branch} ` : ''}${p.military}개월`;
  }
  const value = p[step.id];
  return step.options(p).find(([id]) => id === value)?.[1] ?? '-';
}

export function Wizard(props: { profile: Profile; setSaved: SetSaved; start?: StepId; onDone: () => void; onBrowse?: () => void; onClose?: () => void }) {
  const { profile, setSaved, start, onDone, onBrowse, onClose } = props;
  const [id, setId] = useState<StepId>(() => start ?? stepsFor(profile).find((s) => !answered(profile, s.id))?.id ?? 'extras');
  const [back, setBack] = useState(false);
  const [custom, setCustom] = useState(Number(profile.military) > 0 ? profile.military : '');
  const months = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const steps = stepsFor(profile);
  const index = Math.max(0, steps.findIndex((s) => s.id === id));
  const step = steps[index];
  const options = step.options(profile);
  const customValid = isWhole(custom, 1, 120);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);
  useEffect(() => {
    if (id === 'military' && profile.branch !== '') months.current?.scrollIntoView({ block: 'nearest' });
  }, [id, profile.branch]);

  const patch = (value: Partial<Profile>) => setSaved((s) => ({ ...s, profile: { ...s.profile, ...value } }));

  const forward = (next: Profile) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      const list = stepsFor(next);
      const at = list.findIndex((s) => s.id === id);
      const target = start && id !== 'band' ? undefined : list[at + 1];
      setBack(false);
      if (target) setId(target.id);
      else onDone();
    }, 220);
  };

  const choose = (value: string) => {
    if (timer.current !== undefined) return;
    if (step.id === 'extras') {
      patch({ extras: toggle(profile.extras, value) as Extra[] });
      return;
    }
    if (step.id === 'military') {
      const change = value === '' ? { branch: '', military: '0' } : { branch: value, military: '' };
      patch(change);
      if (value === '') forward({ ...profile, ...change });
      return;
    }
    const change = (step.id === 'band' && value !== profile.band ? { band: value, age: '', extras: [], ...(Number(value) >= 40 && profile.job === 'soldier' ? { job: '' } : {}), ...(Number(value) >= 50 ? { branch: '', military: '' } : {}) } : { [step.id]: value }) as Partial<Profile>;
    patch(change);
    forward({ ...profile, ...change });
  };

  const submitMonths = () => {
    if (timer.current !== undefined || !customValid) return;
    const change = { military: String(Number(custom)) };
    patch(change);
    forward({ ...profile, ...change });
  };

  const goBack = () => {
    if (timer.current !== undefined) return;
    if (start && (index === 0 || id === start)) onClose?.();
    else {
      setBack(true);
      setId(steps[index - 1].id);
    }
  };

  const showBack = index > 0 || start !== undefined;

  return (
    <div className="wizard">
      <div className="wizard-top">
        {showBack && (
          <button type="button" className="back" aria-label="이전으로" onClick={goBack}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
        )}
        <div className="bar" role="progressbar" aria-label="진행 정도" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={index + 1}>
          <i style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </div>
        <span>
          {index + 1}/{steps.length}
        </span>
      </div>
      <div key={step.id} className={back ? 'step from-left' : 'step'}>
        {step.id === 'band' && !start && (
          <span className="intro">
            <img src={logo} alt="" />
            지원금킥
          </span>
        )}
        <h1>{step.title}</h1>
        {step.hint && <p className="summary">{step.hint}</p>}
        <div className={step.layout ? `choices ${step.layout}` : 'options'}>
          {options.map(([value, label, sub]) => {
            if (value === '#')
              return (
                <h2 key={label} className="split">
                  {label}
                </h2>
              );
            const on =
              step.id === 'extras'
                ? profile.extras.includes(value as Extra)
                : step.id === 'military'
                  ? (value === '' ? profile.military === '0' : profile.branch === value)
                  : profile[step.id] === value;
            return (
              <button key={value} type="button" className={step.layout ? 'chip' : 'option'} aria-pressed={on} onClick={() => choose(value)}>
                <span>
                  {label}
                  {sub && <small>{sub}</small>}
                </span>
                {!step.layout && (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 12.5l4 4L18 8" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
        {step.id === 'military' && profile.branch !== '' && (
          <div className="custom" ref={months}>
            <TextField
              variant="box"
              label="몇 개월 복무했나요?"
              labelOption="sustain"
              placeholder="예: 21"
              inputMode="numeric"
              value={custom}
              hasError={custom !== '' && !customValid}
              help={custom !== '' && !customValid ? '1에서 120 사이 숫자로 적어주세요' : undefined}
              onChange={(e) => setCustom(e.target.value)}
            />
            <Button display="block" disabled={!customValid} onClick={submitMonths}>
              다음
            </Button>
          </div>
        )}
        {step.id === 'band' && onBrowse && (
          <button type="button" className="browse" onClick={onBrowse}>
            입력하지 않고 둘러보기
          </button>
        )}
      </div>
      {step.id === 'extras' && (
        <div className="wizard-bottom">
          <Button display="block" onClick={() => forward(profile)}>
            {profile.extras.length > 0 ? '맞춤 공고 보기' : '해당 없어요'}
          </Button>
        </div>
      )}
    </div>
  );
}

const MESSAGES = ['나이와 지역을 맞춰보고 있어요', '소득과 집 조건을 확인하고 있어요', '받을 수 있는 공고를 모으고 있어요'];

export function Matching({ onDone }: { onDone: () => void }) {
  const [at, setAt] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => (at < MESSAGES.length - 1 ? setAt(at + 1) : onDone()), 700);
    return () => window.clearTimeout(timer);
  }, [at, onDone]);

  return (
    <div className="matching" role="status">
      <div className="ring" aria-hidden="true">
        <svg viewBox="0 0 80 80">
          <circle cx="40" cy="40" r="34" />
          <circle className="run" cx="40" cy="40" r="34" />
        </svg>
        <b>₩</b>
      </div>
      <h1>내 조건을 적용하고 있어요</h1>
      <p key={at}>{MESSAGES[at]}</p>
    </div>
  );
}

export function ProfileSummary(props: { profile: Profile; onEdit: (id: StepId) => void; onRestart: () => void; children?: ReactNode }) {
  return (
    <section>
      <div className="card list">
        {stepsFor(props.profile).map((s) => (
          <button key={s.id} type="button" className="answer" onClick={() => props.onEdit(s.id)}>
            <span>{s.label}</span>
            <strong>{answerText(props.profile, s)}</strong>
            <em>수정</em>
          </button>
        ))}
      </div>
      <Button display="block" variant="weak" onClick={props.onRestart}>
        처음부터 다시 입력하기
      </Button>
    </section>
  );
}

export type { StepId };
