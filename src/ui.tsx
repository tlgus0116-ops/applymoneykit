import { Button } from '@toss/tds-mobile';
import type { ReactNode } from 'react';
import { deadlineLabel } from './date';
import { isClosed, matches, type Result, type State } from './match';
import { regionName } from './region';
import { openLink } from './storage';
import type { Profile, Program } from './types';

export const STATE_LABEL: Record<State, string> = { pass: '대상 예상', unknown: '확인 필요', fail: '대상 아님' };

export function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={open ? 'fold open' : 'fold'}>
      <div>
        <div className="fold-body">{children}</div>
      </div>
    </div>
  );
}

function PickButton({ name, picked, onToggle }: { name: string; picked: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="pick" aria-pressed={picked} aria-label={picked ? `${name} 빼기` : `${name} 담기`} onClick={onToggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="11" />
        <path d="M7 12.5l3.5 3.5L17 9" />
      </svg>
    </button>
  );
}

export function timingLabel(p: Program): string {
  return p.deadline && p.phase === 'now' ? `${p.timing} · ${deadlineLabel(p.deadline)}` : p.timing;
}

export function ProgramItem(props: {
  program: Program;
  result: Result | null;
  profile: Profile;
  open: boolean;
  picked: boolean;
  onOpen: () => void;
  onPick: () => void;
}) {
  const { program, result, profile, open } = props;
  const failed = result?.checks.find((c) => c.state === 'fail');

  return (
    <article className="item">
      <div className="pickable">
        <PickButton name={program.name} picked={props.picked} onToggle={props.onPick} />
        <button type="button" className="result" aria-expanded={open} onClick={props.onOpen}>
          <span className="row">
            <strong>{program.name}</strong>
            {isClosed(program) ? <span className="badge closed">마감</span> : result && <span className={`badge ${result.state}`}>{STATE_LABEL[result.state]}</span>}
          </span>
          <span className="row">
            <span className="pay">
              <b>{result?.amount ?? program.amount}</b>
              <small>
                {program.region && `${regionName(program.region)} · `}
                {program.loan && '갚아야 해요 · '}
                {failed ? failed.detail : timingLabel(program)}
              </small>
            </span>
            <svg className="arrow" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </button>
      </div>
      <Fold open={open}>
        <p className="summary">{program.about}</p>
        {program.tiers && (
          <div className="tiers">
            <div className="row">
              <strong>{program.tiersTitle}</strong>
              <span className="summary">{program.tiersUnit}</span>
            </div>
            {program.tiers.map((t) => {
              const mine = result !== null && matches(profile, t.when);
              return (
                <div key={t.name} className={mine ? 'tier mine' : 'tier'}>
                  <strong>{t.name}</strong>
                  {t.label && <span>{t.label}</span>}
                  {mine && <em>예상</em>}
                  <b>{t.amount}</b>
                </div>
              );
            })}
          </div>
        )}
        {result && (
          <ul>
            {result.checks.map((c) => (
              <li key={c.label}>
                <span className={`dot ${c.state}`} role="img" aria-label={STATE_LABEL[c.state]} />
                <strong>{c.label}</strong>
                <span>{c.detail}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="note">{program.more}</p>
        <Button display="block" variant="weak" size="medium" onClick={() => void openLink(program.source)}>
          {program.sourceLabel}
        </Button>
      </Fold>
    </article>
  );
}

export const CATEGORY_ICONS: Record<string, string> = {
  금융: 'M4 8h16v11H4zM4 8l11-4v4M16 13.500h1',
  주거: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  일자리: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  건강: 'M12 20C5 15.5 3.5 12 3.5 9a4.3 4.3 0 018.5-1.500A4.3 4.3 0 0120.5 9c0 3-1.5 6.5-8.5 11z',
  생활: 'M5 9h14l-1 11H6zM9 9V7a3 3 0 016 0v2',
  '결혼·육아': 'M9 10a3 3 0 100-6 3 3 0 000 6zM3.5 20c0-4 2.3-6 5.5-6s5.5 2 5.5 6M17 13a2 2 0 100-4 2 2 0 000 4zM17 16c2.2 0 3.5 1.3 3.5 4',
  세금: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
};

export function CategoryGrid(props: { counts: Record<string, number>; value: string; onChange: (value: string) => void }) {
  return (
    <div className="cats">
      {Object.entries({ 전체: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', ...CATEGORY_ICONS }).map(([name, icon]) => (
        <button key={name} type="button" aria-pressed={props.value === name} onClick={() => props.onChange(name)}>
          <span className="tile">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
          </span>
          {name}
          <small>{props.counts[name] ?? 0}</small>
        </button>
      ))}
    </div>
  );
}
