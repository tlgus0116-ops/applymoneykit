import { Button, Checkbox, TextField } from '@toss/tds-mobile';
import { useCallback, useEffect, useState } from 'react';
import { deadlineLabel } from './date';
import { BANDS, EMPTY_PROFILE, evaluate, forBand, forRegion, isAgeBased, isComplete, type Result, type State } from './match';
import { REGIONS, inRegion, regionName } from './region';
import { useHidden, usePolicies, usePrograms } from './remote';
import { EMPTY_SAVED, load, openLink, save, toggle, togglePicked, type Saved, type SetSaved } from './storage';
import type { Program } from './types';
import { CategoryGrid, ProgramItem, timingLabel } from './ui';
import { Matching, ProfileSummary, Wizard, type StepId } from './wizard';

type Tab = 'profile' | 'result' | 'all' | 'hidden' | 'plan';

const TABS: { id: Tab; label: string; title: string; icon: string }[] = [
  { id: 'profile', label: '내 정보', title: '내 정보', icon: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z' },
  { id: 'result', label: '결과', title: '', icon: 'M5 6h14M5 12h14M5 18h9' },
  { id: 'all', label: '분야별', title: '분야별로 골라보기', icon: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z' },
  { id: 'hidden', label: '숨은 돈', title: '잠자고 있는\n내 돈 찾기', icon: 'M12 4a8 8 0 100 16 8 8 0 000-16zM8 9l2 6 2-5 2 5 2-6M7 12h10' },
  { id: 'plan', label: '챙기기', title: '신청할 것 챙기기', icon: 'M6 3h8l4 4v14H6zM9 13l2 2 4-4' },
];

const SCHOLARSHIP_APP = 'intoss://janghakkit';
const YOUTH_CENTER = 'https://www.youthcenter.go.kr';

interface Evaluated {
  program: Program;
  result: Result;
}

export default function App() {
  const [saved, setSaved] = useState<Saved>(EMPTY_SAVED);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('profile');
  const [programs, status] = usePrograms();
  const [flow, setFlow] = useState<'none' | 'ask' | 'matching'>('none');
  const [editing, setEditing] = useState<StepId | undefined>(undefined);
  const [arrived, setArrived] = useState(false);

  const finish = useCallback(() => {
    setFlow('none');
    setArrived(true);
    setTab('result');
  }, []);

  useEffect(() => {
    void load().then((value) => {
      setSaved(value);
      if (isComplete(value.profile)) setTab('result');
      else setFlow('ask');
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (ready) void save(saved);
  }, [ready, saved]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, flow]);

  if (!ready) return <p className="loading">불러오는 중이에요</p>;

  const ask = (step?: StepId) => {
    setEditing(step);
    setFlow('ask');
  };

  const open = (next: Tab) => {
    setArrived(false);
    if (!isComplete(saved.profile) && (next === 'profile' || next === 'result')) ask();
    else setTab(next);
  };

  if (flow === 'matching') return <Matching onDone={finish} />;

  if (flow === 'ask')
    return (
      <main className="asking">
        <Wizard
          profile={saved.profile}
          setSaved={setSaved}
          start={editing}
          onDone={() => setFlow('matching')}
          onBrowse={
            editing || isComplete(saved.profile)
              ? undefined
              : () => {
                  setFlow('none');
                  setTab('all');
                }
          }
          onClose={() => setFlow('none')}
        />
      </main>
    );

  return (
    <main>
      <header>
        <span className="brand">지원금킥</span>
        {tab !== 'result' && <h1>{TABS.find((t) => t.id === tab)?.title}</h1>}
      </header>
      {status === 'stale' && <p className="note stale">최신 정보를 불러오지 못해 저장된 정보를 보여드려요.</p>}
      {tab === 'profile' && (
        <ProfileSummary
          profile={saved.profile}
          onEdit={ask}
          onRestart={() => {
            setSaved((s) => ({ ...s, profile: EMPTY_PROFILE }));
            ask();
          }}
        />
      )}
      {tab === 'result' && <Results programs={programs} saved={saved} setSaved={setSaved} go={open} arrived={arrived} />}
      {tab === 'all' && <All programs={programs} saved={saved} setSaved={setSaved} />}
      {tab === 'hidden' && <Hidden saved={saved} setSaved={setSaved} />}
      {tab === 'plan' && <Plan programs={programs} saved={saved} setSaved={setSaved} go={open} />}
      {tab === 'result' && saved.picked.length > 0 && (
        <div className="picked-bar">
          <button type="button" onClick={() => setTab('plan')}>
            <span>{saved.picked.length}개 담았어요</span>
            <b>준비하러 가기 ›</b>
          </button>
        </div>
      )}
      <footer>
        2026년 12월 29일에 확인한 내용으로 만든 참고용 결과예요. 2027년 제도는 공고에 따라 바뀔 수 있고, 실제 대상은 담당
        기관이 심사해요. 입력한 정보는 이 기기에만 저장돼요.
      </footer>
      <nav>
        {TABS.map((t) => (
          <button key={t.id} type="button" aria-current={tab === t.id} onClick={() => open(t.id)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={t.icon} />
            </svg>
            {t.label}
          </button>
        ))}
      </nav>
    </main>
  );
}

const GROUPS: { id: string; title: string; has: (x: Evaluated) => boolean }[] = [
  { id: 'now', title: '지금 신청할 수 있는 공고', has: (x) => x.result.state !== 'fail' && x.program.phase === 'now' },
  { id: 'soon', title: '곧 열리는 공고', has: (x) => x.result.state !== 'fail' && x.program.phase === 'soon' },
  { id: 'fail', title: '지금은 대상이 아니에요', has: (x) => x.result.state === 'fail' },
];

const ORDER: Record<State, number> = { pass: 0, unknown: 1, fail: 2 };

const byChance = (a: Evaluated, b: Evaluated) =>
  ORDER[a.result.state] - ORDER[b.result.state] ||
  Date.parse(a.program.deadline ?? '2099-12-31') - Date.parse(b.program.deadline ?? '2099-12-31');

const isOver = (p: Program) => p.deadline !== undefined && Date.now() > Date.parse(p.deadline);

interface ListProps {
  programs: Program[];
  saved: Saved;
  setSaved: SetSaved;
}

function Results({ programs, saved, setSaved, go, arrived }: ListProps & { go: (tab: Tab) => void; arrived: boolean }) {
  const [showFailed, setShowFailed] = useState(false);
  const [notOpened, setNotOpened] = useState(false);
  const [openId, setOpenId] = useState('');
  const [category, setCategory] = useState('전체');
  const { profile } = saved;

  if (!isComplete(profile)) {
    return (
      <section>
        <h1>아직 결과가 없어요</h1>
        <p className="summary">내 정보를 모두 입력하면 결과를 볼 수 있어요.</p>
        <Button display="block" onClick={() => go('profile')}>
          입력하러 가기
        </Button>
      </section>
    );
  }

  const list: Evaluated[] = programs
    .filter((p) => !isOver(p) && forRegion(p, profile.region))
    .map((program) => ({ program, result: evaluate(program, profile) }));
  const found = list.filter((x) => x.result.state !== 'fail').length;
  const now = list.filter(GROUPS[0].has).length;
  const urgent = list
    .filter((x) => x.result.state !== 'fail' && x.program.deadline)
    .sort((a, b) => Date.parse(a.program.deadline!) - Date.parse(b.program.deadline!))[0];

  const shown = list.filter((x) => x.result.state !== 'fail').map((x) => x.program);

  return (
    <section>
      <div className="hero">
        <button type="button" onClick={() => go('profile')}>
          {profile.age}세{profile.age === '75' && ' 이상'} · {regionName(profile.region)} ›
        </button>
        <h1>{`나에게 맞는 공고\n${found}개를 찾았어요`}</h1>
        <p>{now > 0 ? `${now}개는 지금 바로 신청하거나 확인할 수 있어요` : '곧 열리는 공고를 미리 준비해 보세요'}</p>
        {urgent && (
          <div className="next">
            <span>가장 빠른 마감</span>
            <strong>{urgent.program.name}</strong>
            <b>{deadlineLabel(urgent.program.deadline!)}</b>
          </div>
        )}
      </div>
      <CategoryGrid counts={countBy(shown)} value={category} onChange={setCategory} />
      {GROUPS.map((group) => {
        const items = list.filter((x) => group.has(x) && inCategory(x.program, category)).sort(byChance);
        if (items.length === 0) return null;
        return (
          <div key={group.id} className={arrived ? 'group arrive' : 'group'}>
            {group.id === 'fail' ? (
              <button type="button" className="toggle" aria-expanded={showFailed} onClick={() => setShowFailed(!showFailed)}>
                <h2>
                  {group.title}
                  <span>{items.length}개</span>
                </h2>
                <span>{showFailed ? '접기' : '보기'}</span>
              </button>
            ) : (
              <h2>
                {group.title}
                <span>{items.length}개</span>
              </h2>
            )}
            {(group.id !== 'fail' || showFailed) && (
            <div className="card list">
              {items.map(({ program, result }) => (
                <ProgramItem
                  key={program.id}
                  program={program}
                  result={result}
                  profile={profile}
                  open={openId === program.id}
                  picked={saved.picked.includes(program.id)}
                  onOpen={() => setOpenId(openId === program.id ? '' : program.id)}
                  onPick={() => setSaved((s) => togglePicked(s, program.id))}
                />
              ))}
            </div>
            )}
          </div>
        );
      })}
      <button type="button" className="card empty-pick" onClick={() => go('hidden')}>
        <strong>잠자고 있는 내 돈도 찾아보세요</strong>
        <span className="summary">안 쓴 카드 포인트, 잊은 계좌, 못 받은 환급금을 확인해요.</span>
        <span className="more">숨은 돈 찾기</span>
      </button>
      {profile.job === 'student' && (
        <button type="button" className="card empty-pick" onClick={() => void openLink(SCHOLARSHIP_APP).then((opened) => setNotOpened(!opened))}>
          <strong>대학생이면 장학금도 챙기세요</strong>
          <span className="summary">장학킥에서 국가장학금과 대외활동을 찾아드려요.</span>
          <span className="more">장학킥 열기</span>
          {notOpened && <span className="summary" role="status">장학킥을 열지 못했어요. 토스 앱에서 다시 눌러주세요.</span>}
        </button>
      )}
    </section>
  );
}

const inCategory = (p: Program, category: string) => category === '전체' || p.category === category;

function countBy(list: Program[]): Record<string, number> {
  const counts: Record<string, number> = { 전체: list.length };
  for (const p of list) counts[p.category] = (counts[p.category] ?? 0) + 1;
  return counts;
}

function All({ programs, saved, setSaved }: ListProps) {
  const [category, setCategory] = useState('전체');
  const [band, setBand] = useState(saved.profile.band);
  const [region, setRegion] = useState(saved.profile.region);
  const [onlyHidden, setOnlyHidden] = useState(false);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState('');
  const word = query.trim().toLowerCase();
  const mine = isComplete(saved.profile) && band === saved.profile.band && region === saved.profile.region;
  const base = programs
    .filter((p) => !isOver(p) && forBand(p, band) && forRegion(p, region) && (!onlyHidden || p.hidden))
    .filter((p) => `${p.name} ${p.about} ${p.category}`.toLowerCase().includes(word));
  const items = base.filter((p) => inCategory(p, category));
  const groups = [
    { title: region ? `${regionName(region)}에서만 받아요` : '', items: items.filter((p) => p.region) },
    { title: band ? `${BANDS.find((b) => b.id === band)?.name} 나이에 맞춘 지원` : '나이 조건이 있는 지원', items: items.filter((p) => !p.region && isAgeBased(p)) },
    { title: '나이와 상관없이 받는 지원', items: items.filter((p) => !p.region && !isAgeBased(p)) },
  ].filter((g) => g.items.length > 0);

  return (
    <section>
      <div className="bands">
        {[{ id: '', name: '전체' }, ...BANDS].map((b) => (
          <button key={b.id} type="button" aria-pressed={band === b.id} onClick={() => setBand(b.id)}>
            {b.id === '60' ? '60대+' : b.name}
          </button>
        ))}
      </div>
      <div className="selects">
        <label>
          <span>지역</span>
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">전국 공통</option>
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <CategoryGrid counts={countBy(base)} value={category} onChange={setCategory} />
      <TextField variant="box" label="지원금 찾기" labelOption="sustain" placeholder="월세, 검진, 적금" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="filters">
        <button type="button" className="filter" aria-pressed={onlyHidden} onClick={() => setOnlyHidden(!onlyHidden)}>
          놓치기 쉬운 것만
        </button>
      </div>
      {items.length === 0 && <p className="empty">조건에 맞는 지원금이 없어요.</p>}
      {groups.map((group) => (
        <div key={group.title} className="group">
          <h2>
            {group.title}
            <span>{group.items.length}개</span>
          </h2>
          <div className="card list">
            {group.items.map((program) => (
              <ProgramItem
                key={program.id}
                program={program}
                result={mine ? evaluate(program, saved.profile) : null}
                profile={saved.profile}
                open={openId === program.id}
                picked={saved.picked.includes(program.id)}
                onOpen={() => setOpenId(openId === program.id ? '' : program.id)}
                onPick={() => setSaved((s) => togglePicked(s, program.id))}
              />
            ))}
          </div>
        </div>
      ))}
      <Local region={region} age={mine ? Number(saved.profile.age) : null} word={word} />
    </section>
  );
}

function Local({ region, age, word }: { region: string; age: number | null; word: string }) {
  const [file] = usePolicies();
  const [count, setCount] = useState(20);
  const place = regionName(region);
  const today = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  const items = file.items.filter(
    (p) =>
      (p.end === '' || p.end >= today) &&
      inRegion(p.regions, region) &&
      (age === null || ((p.min === 0 || age >= p.min) && (p.max === 0 || age <= p.max))) &&
      `${p.name} ${p.summary} ${p.category}`.toLowerCase().includes(word),
  );

  return (
    <div className="group">
      <h2>
        {place ? `${place} 시·군·구 지원` : '시·군·구 지원'}
        {items.length > 0 && <span>{items.length}개</span>}
      </h2>
      {file.items.length === 0 && (
        <div className="card">
          <p className="summary">시·군·구마다 이사비, 면접비, 응시료 지원이 따로 있어요. 온통청년에서 우리 지역 정책을 볼 수 있어요.</p>
          <Button display="block" variant="weak" size="medium" onClick={() => void openLink(YOUTH_CENTER)}>
            온통청년에서 찾기
          </Button>
        </div>
      )}
      {file.items.length > 0 && items.length === 0 && <p className="empty">조건에 맞는 지역 지원이 없어요.</p>}
      {items.length > 0 && (
        <div className="card list">
          {items.slice(0, count).map((p) => (
            <article key={p.id} className="item">
              <button type="button" className="result" onClick={() => void openLink(p.url)}>
                <span className="row">
                  <strong>{p.name}</strong>
                  <span className="badge dday">{p.end ? deadlineLabel(`${p.end}T23:59:59+09:00`) : '상시'}</span>
                </span>
                <span className="summary clamp">{p.summary}</span>
              </button>
            </article>
          ))}
        </div>
      )}
      {items.length > count && (
        <Button display="block" variant="weak" onClick={() => setCount(count + 20)}>
          더 보기
        </Button>
      )}
    </div>
  );
}

function Hidden({ saved, setSaved }: { saved: Saved; setSaved: SetSaved }) {
  const [places] = useHidden();
  const count = places.filter((p) => saved.found.includes(p.id)).length;

  return (
    <section>
      <div className="progress">
        <div className="bar">
          <i style={{ width: `${(count / places.length) * 100}%` }} />
        </div>
        <span>{count === places.length ? '모두 확인했어요' : `${places.length}곳 중 ${count}곳 확인했어요`}</span>
      </div>
      <div className="card list">
        {places.map((p) => (
          <div key={p.id} className="item">
            <div className="task">
              <label className="check">
                <Checkbox.Line checked={saved.found.includes(p.id)} onCheckedChange={() => setSaved((s) => ({ ...s, found: toggle(s.found, p.id) }))} />
                <span>
                  <strong>{p.what}</strong>
                  <small>{p.name}</small>
                </span>
              </label>
              <button type="button" className={saved.found.includes(p.id) ? 'go done' : 'go'} aria-label={`${p.name} 열기`} onClick={() => void openLink(p.url)}>
                찾기 ›
              </button>
            </div>
            <p className="summary">{p.about}</p>
          </div>
        ))}
      </div>
      <p className="note">모두 무료로 조회하는 공식 서비스예요. 수수료나 신분증 사진을 먼저 달라고 하면 사기일 수 있어요.</p>
    </section>
  );
}

function Plan({ programs, saved, setSaved, go }: ListProps & { go: (tab: Tab) => void }) {
  const plans = programs.filter((p) => saved.picked.includes(p.id));

  if (plans.length === 0) {
    return (
      <section>
        <button type="button" className="card empty-pick" onClick={() => go(isComplete(saved.profile) ? 'result' : 'all')}>
          <strong>아직 담은 지원금이 없어요</strong>
          <span className="summary">지원금 옆 동그라미를 누르면 준비할 것을 여기서 챙길 수 있어요.</span>
          <span className="more">지원금 고르러 가기</span>
        </button>
      </section>
    );
  }

  return (
    <section>
      {plans.map((plan) => {
        const keys = plan.steps.map((step) => `${plan.id}:${step}`);
        const count = keys.filter((k) => saved.done.includes(k)).length;
        return (
          <article key={plan.id} className="card">
            <div className="row">
              <h2>{plan.name}</h2>
              <span className={`badge ${isOver(plan) ? 'closed' : plan.phase === 'now' ? 'pass' : 'dday'}`}>
                {isOver(plan) ? '마감' : plan.phase === 'now' ? '지금 신청' : '모집 예정'}
              </span>
            </div>
            <div className="row">
              <p className="summary">
                {timingLabel(plan)} · {keys.length}개 중 {count}개 완료
              </p>
              <button type="button" className="remove" aria-label={`${plan.name} 빼기`} onClick={() => setSaved((s) => togglePicked(s, plan.id))}>
                빼기
              </button>
            </div>
            <div className="bar">
              <i style={{ width: `${(count / keys.length) * 100}%` }} />
            </div>
            {plan.steps.map((step, i) => (
              <label key={step} className="check">
                <Checkbox.Line checked={saved.done.includes(keys[i])} onCheckedChange={() => setSaved((s) => ({ ...s, done: toggle(s.done, keys[i]) }))} />
                <span>{step}</span>
              </label>
            ))}
            <Button display="block" variant="weak" size="medium" onClick={() => void openLink(plan.source)}>
              {plan.sourceLabel}
            </Button>
          </article>
        );
      })}
    </section>
  );
}
