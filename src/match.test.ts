import assert from 'node:assert/strict';
import { test } from 'node:test';
import data from '../data/programs.json';
import { BANDS, EMPTY_PROFILE, byDeadline, evaluate, forBand, forRegion, isClosed, isComplete } from './match';
import { REGIONS, inRegion } from './region';
import type { Profile, Program } from './types';

const programs = data as Program[];
const base: Profile = { ...EMPTY_PROFILE, age: '27', region: 'seoul', job: 'sme', home: 'rent', income: 'u35', household: 'le100' };
const run = (id: string, patch: Partial<Profile> = {}) => evaluate(programs.find((p) => p.id === id)!, { ...base, ...patch });

test('입력 완료 확인', () => {
  assert.equal(isComplete(base), true);
  assert.equal(isComplete({ ...base, age: '스물' }), false);
  assert.equal(isComplete({ ...base, military: '-3' }), false);
});

test('나이와 군 복무 경계', () => {
  assert.equal(run('future-savings', { age: '34' }).state, 'pass');
  assert.equal(run('future-savings', { age: '35' }).state, 'fail');
  assert.equal(run('future-savings', { age: '35', military: '12' }).state, 'pass');
  assert.equal(run('future-savings', { age: '35', military: '6' }).state, 'unknown');
  assert.equal(run('future-savings', { age: '18' }).state, 'fail');
  assert.equal(run('tomorrow-savings', { age: '39', household: 'le50' }).state, 'pass');
  assert.equal(run('culture', { age: '35', military: '24' }).state, 'fail');
});

test('지역과 직장에 따른 금액', () => {
  assert.match(run('future-savings').amount, /270만/);
  assert.match(run('future-savings', { region: 'busan' }).amount, /450만/);
  assert.match(run('future-savings', { job: 'student' }).amount, /108만/);
  assert.match(run('job-leap', { region: 'jeju' }).amount, /1,800만/);
  assert.match(run('culture').amount, /10만/);
  assert.match(run('transit', { age: '36' }).amount, /20%/);
  assert.match(run('tax-rent', { income: 'u80' }).amount, /150만/);
});

test('집과 소득 조건', () => {
  assert.equal(run('rent').state, 'pass');
  assert.equal(run('rent', { home: 'parents' }).state, 'fail');
  assert.equal(run('rent', { household: 'unknown' }).state, 'unknown');
  assert.equal(run('eitc').state, 'fail');
  assert.equal(run('eitc', { income: 'u22' }).state, 'unknown');
  assert.equal(run('guarantee', { home: 'jeonse' }).state, 'unknown');
  assert.equal(run('guarantee', { home: 'jeonse', extras: ['guarantee'] }).state, 'pass');
  assert.equal(run('chance-fund', { job: 'student' }).state, 'fail');
});

test('정책 데이터 형식', () => {
  assert.equal(new Set(programs.map((p) => p.id)).size, programs.length);
  for (const p of programs) {
    assert.ok(p.rules.length > 0 && p.steps.length > 0, p.id);
    assert.match(p.source, /^https:\/\//);
    if (p.deadline) assert.ok(!Number.isNaN(Date.parse(p.deadline)), p.id);
  }
});

test('지역 필터', () => {
  assert.equal(inRegion([], 'seoul'), true);
  assert.equal(inRegion(['11'], 'seoul'), true);
  assert.equal(inRegion(['26'], 'seoul'), false);
});

test('연령대와 지역 선택', () => {
  const find = (id: string) => programs.find((p) => p.id === id)!;
  assert.equal(forBand(find('culture'), '40'), false);
  assert.equal(forBand(find('fertility'), '40'), true);
  assert.equal(forBand(find('gg-basic'), '20'), true);
  assert.equal(forRegion(find('ic-rent'), 'incheon'), true);
  assert.equal(forRegion(find('ic-rent'), 'seoul'), false);
  for (const r of REGIONS) assert.ok(programs.some((p) => p.region === r.id), r.id);
  for (const b of BANDS) assert.ok(programs.filter((p) => forBand(p, b.id)).length >= 8, b.id);
  for (const p of programs) assert.ok(!p.region || REGIONS.some((r) => r.id === p.region), p.id);
  assert.equal(run('gg-basic', { age: '25' }).state, 'fail');
  assert.equal(run('parent-pay', { extras: ['baby'] }).state, 'pass');
});

const JOBS = ['sme', 'mid', 'large', 'public', 'part', 'free', 'self', 'farm', 'soldier', 'leave', 'seeker', 'fired', 'student', 'home', 'retired'] as const;

test('직업 값과 조건', () => {
  for (const p of programs)
    for (const r of p.rules)
      if (r.type === 'choice' && r.key === 'job') {
        const used = [...r.pass, ...(r.unknown ?? []), ...Object.keys(r.askBy ?? {})];
        for (const j of used) assert.ok((JOBS as readonly string[]).includes(j), `${p.id} ${j}`);
        assert.ok(r.no || r.pass.length + (r.unknown?.length ?? 0) === JOBS.length || p.id === 'learning-card', p.id);
      }
  assert.equal(run('unemployment', { job: 'fired' }).state, 'unknown');
  assert.equal(run('soldier-savings', { job: 'soldier', age: '21' }).state, 'unknown');
  assert.equal(run('women-intern', { job: 'home' }).state, 'unknown');
  assert.equal(run('women-intern', { job: 'large' }).state, 'fail');
});

test('50대 이상', () => {
  const find = (id: string) => programs.find((p) => p.id === id)!;
  assert.equal(run('basic-pension', { age: '64' }).state, 'fail');
  assert.equal(run('basic-pension', { age: '65' }).state, 'unknown');
  assert.equal(run('mid-career', { age: '55', job: 'fired' }).state, 'unknown');
  assert.equal(run('job-allowance', { age: '55', job: 'fired' }).state, 'unknown');
  assert.equal(run('job-allowance', { age: '72', job: 'seeker' }).state, 'fail');
  assert.equal(run('ic-dream', { age: '55', job: 'seeker' }).state, 'fail');
  assert.equal(run('vaccine', { age: '75' }).state, 'pass');
  assert.equal(forBand(find('basic-pension'), '60'), true);
  assert.equal(forBand(find('basic-pension'), '50'), false);
  for (const age of ['25', '35', '45', '55', '62', '70'])
    for (const job of JOBS) {
      const count = programs.filter((p) => !p.region && evaluate(p, { ...base, age, job }).state !== 'fail').length;
      assert.ok(count >= 5, `${age} ${job} ${count}`);
    }
});

const OFFICIAL_HOSTS = [
  'apply.jobaba.net',
  'gbwork.kr',
  'korea-pass.kr',
  'ttd.ezwel.com',
  'www.daejeonyouthportal.kr',
  'www.jobaram.com',
  'www.sbiz24.kr',
  'www.youthspace5959.com',
  'youthdidimdol.kr',
];

test('신청 링크는 공식 사이트만 쓴다', () => {
  for (const p of programs) {
    const { hostname } = new URL(p.source);
    assert.ok(/\.(go|or|gov)\.kr$/.test(hostname) || OFFICIAL_HOSTS.includes(hostname), `${p.id} ${hostname}`);
    assert.doesNotMatch(p.source, /articleView|\/article\/|\/news\/|idxno=|selecSystInfo/, p.id);
  }
});

test('마감 표시와 마감 빠른 순서', () => {
  const now = Date.parse('2027-01-02T12:00:00+09:00');
  const make = (id: string, patch: Partial<Program>) => ({ ...programs[0], deadline: undefined, closed: undefined, phase: 'now', ...patch, id }) as Program;
  const list = [
    make('closed', { phase: 'soon', closed: true }),
    make('soon', { phase: 'soon', deadline: '2027-01-03T23:59:59+09:00' }),
    make('always', {}),
    make('over', { deadline: '2027-01-01T23:59:59+09:00' }),
    make('late', { deadline: '2027-02-01T23:59:59+09:00' }),
    make('early', { deadline: '2027-01-08T23:59:59+09:00' }),
  ];
  const ids = list.sort((a, b) => byDeadline(a, b, now)).map((p) => p.id);
  assert.deepEqual(ids, ['early', 'late', 'always', 'soon', 'over', 'closed']);
  assert.equal(isClosed(make('x', { deadline: '2027-01-02T23:59:59+09:00' }), now), false);
  for (const p of programs) if (p.closed) assert.ok(p.phase === 'soon' && p.timing.includes('마감') && !p.sourceLabel.includes('신청'), p.id);
});
