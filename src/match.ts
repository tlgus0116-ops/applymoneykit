import { areaOf } from './region';
import type { Key, Profile, Program, Rule, When } from './types';

export const EMPTY_PROFILE: Profile = {
  band: '',
  age: '',
  branch: '',
  military: '',
  region: '',
  job: '',
  home: '',
  income: '',
  household: '',
  extras: [],
};

export type State = 'pass' | 'unknown' | 'fail';

export interface Check {
  label: string;
  state: State;
  detail: string;
}

export interface Result {
  state: State;
  checks: Check[];
  amount: string;
}

export const isWhole = (value: string, min: number, max: number): boolean =>
  /^\d+$/.test(value.trim()) && Number(value) >= min && Number(value) <= max;

export const validAge = (p: Profile): boolean => isWhole(p.age, 15, 99);
export const validMilitary = (p: Profile): boolean => p.military.trim() === '' || isWhole(p.military, 0, 120);

export function answers(p: Profile): boolean[] {
  return [
    validAge(p) && validMilitary(p) && (p.branch === '' || p.military.trim() !== ''),
    p.region !== '',
    p.job !== '',
    p.home !== '',
    p.income !== '',
    p.household !== '',
  ];
}

export const isComplete = (p: Profile): boolean => answers(p).every(Boolean);

function valueOf(p: Profile, key: Key): string {
  if (key === 'area') return areaOf(p.region);
  if (key === 'youth') return Number(p.age) >= 19 && Number(p.age) <= 34 ? 'yes' : 'no';
  return p[key];
}

export const matches = (p: Profile, when: When): boolean =>
  Object.entries(when).every(([key, values]) => values!.includes(valueOf(p, key as Key)));

function checkAge(rule: Extract<Rule, { type: 'age' }>, p: Profile): Check {
  const age = Number(p.age);
  const months = Math.min(Number(p.military) || 0, rule.mil);
  const range = rule.max >= 100 ? `${rule.min}세 이상` : rule.min === rule.max ? `${rule.min}세` : `${rule.min}~${rule.max}세`;
  if (age < rule.min) return { label: '나이', state: 'fail', detail: `${range}가 대상이에요`.replace('이상가', '이상이') };
  if (age <= rule.max) return { label: '나이', state: 'pass', detail: `${range}에 들어가요` };
  const reduced = age - months / 12;
  if (months > 0 && reduced <= rule.max) return { label: '나이', state: 'pass', detail: `군 복무 기간을 빼면 ${range}에 들어가요` };
  if (months > 0 && reduced < rule.max + 1)
    return { label: '나이', state: 'unknown', detail: '생일에 따라 달라져요. 군 복무 기간을 뺀 나이를 확인해 주세요' };
  const soft = rule.soft && age <= (rule.limit ?? rule.max);
  return { label: '나이', state: soft ? 'unknown' : 'fail', detail: soft ? (rule.over ?? '나이 기준이 지역마다 달라요') : `${range}가 대상이에요` };
}

export function check(rule: Rule, p: Profile): Check {
  if (rule.type === 'age') return checkAge(rule, p);
  if (rule.type === 'extra') {
    const has = p.extras.includes(rule.id);
    return { label: rule.label, state: has ? 'pass' : rule.otherwise, detail: has ? rule.ok : rule.no };
  }
  const value = valueOf(p, rule.key);
  if (rule.pass.includes(value)) return { label: rule.label, state: 'pass', detail: rule.ok ?? '조건에 맞아요' };
  if (rule.unknown?.includes(value)) return { label: rule.label, state: 'unknown', detail: rule.askBy?.[value] ?? rule.ask ?? '확인이 필요해요' };
  return { label: rule.label, state: 'fail', detail: rule.no ?? '대상이 아니에요' };
}

export function evaluate(program: Program, p: Profile): Result {
  const checks = program.rules.map((rule) => check(rule, p));
  const has = (state: State) => checks.some((c) => c.state === state);
  return {
    state: has('fail') ? 'fail' : has('unknown') ? 'unknown' : 'pass',
    checks,
    amount: program.amounts?.find((a) => matches(p, a.when))?.text ?? program.amount,
  };
}

export const BANDS: { id: string; name: string; from: number; to: number }[] = [
  { id: '20', name: '20대', from: 19, to: 29 },
  { id: '30', name: '30대', from: 30, to: 39 },
  { id: '40', name: '40대', from: 40, to: 49 },
  { id: '50', name: '50대', from: 50, to: 59 },
  { id: '60', name: '60대 이상', from: 60, to: 75 },
];

export function forBand(program: Program, band: string): boolean {
  const range = BANDS.find((b) => b.id === band);
  return !range || program.rules.every((r) => r.type !== 'age' || (r.min <= range.to && (r.limit ?? r.max) >= range.from));
}

export const isAgeBased = (program: Program): boolean => program.rules.some((r) => r.type === 'age' && (r.max < 70 || r.min >= 50));

export const forRegion = (program: Program, region: string): boolean => !program.region || program.region === region;

export const isClosed = (p: Program, now: number = Date.now()): boolean =>
  p.closed === true || (p.deadline !== undefined && now > Date.parse(p.deadline));

const turn = (p: Program, now: number): number => (isClosed(p, now) ? 2 : p.phase === 'now' ? 0 : 1);
const endOf = (p: Program): number => Date.parse((p.phase === 'now' && p.deadline) || '2099-12-31');

export const byDeadline = (a: Program, b: Program, now: number = Date.now()): number =>
  turn(a, now) - turn(b, now) || endOf(a) - endOf(b);
