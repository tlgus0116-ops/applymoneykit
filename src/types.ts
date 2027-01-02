export type Job = '' | 'sme' | 'mid' | 'large' | 'public' | 'part' | 'free' | 'self' | 'farm' | 'soldier' | 'leave' | 'seeker' | 'fired' | 'student' | 'home' | 'retired';
export type Home = '' | 'parents' | 'rent' | 'jeonse' | 'own';
export type Income = '' | 'none' | 'u22' | 'u35' | 'u50' | 'u55' | 'u80' | 'over80';
export type Household = '' | 'le50' | 'le100' | 'over100' | 'unknown';
export type Extra = 'savings' | 'guarantee' | 'marriage' | 'birth' | 'baby' | 'kid';

export interface Profile {
  band: string;
  age: string;
  branch: string;
  military: string;
  region: string;
  job: Job;
  home: Home;
  income: Income;
  household: Household;
  extras: Extra[];
}

export type Key = 'job' | 'home' | 'income' | 'household' | 'area' | 'youth';
export type When = Partial<Record<Key, string[]>>;

export type Rule =
  | { type: 'age'; min: number; max: number; mil: number; soft?: boolean; limit?: number; over?: string }
  | { type: 'choice'; key: Key; label: string; pass: string[]; unknown?: string[]; ok?: string; ask?: string; askBy?: Record<string, string>; no?: string }
  | { type: 'extra'; id: Extra; label: string; ok: string; no: string; otherwise: 'unknown' | 'fail' };

export interface Tier {
  name: string;
  label: string;
  amount: string;
  when: When;
}

export interface Program {
  id: string;
  name: string;
  category: string;
  region?: string;
  hidden?: boolean;
  loan?: boolean;
  amount: string;
  amounts?: { when: When; text: string }[];
  tiersTitle?: string;
  tiersUnit?: string;
  tiers?: Tier[];
  timing: string;
  phase: 'now' | 'soon';
  deadline?: string;
  closed?: boolean;
  about: string;
  rules: Rule[];
  more: string;
  steps: string[];
  source: string;
  sourceLabel: string;
}

export interface HiddenPlace {
  id: string;
  name: string;
  what: string;
  about: string;
  url: string;
}

export interface Policy {
  id: string;
  name: string;
  category: string;
  summary: string;
  min: number;
  max: number;
  regions: string[];
  end: string;
  url: string;
}

export interface PolicyFile {
  updated: string;
  items: Policy[];
}
