import { useEffect, useState } from 'react';
import hidden from '../data/hidden.json';
import partner from '../data/partner.json';
import programs from '../data/programs.json';
import policies from '../public-data/policies.json';
import type { HiddenPlace, PolicyFile, Program } from './types';

const BASE: string = 'https://raw.githubusercontent.com/tlgus0116-ops/applymoneykit/main';

export type Status = 'loading' | 'fresh' | 'stale' | 'bundled';

export interface Partner {
  on: boolean;
  url: string;
  title: string;
  text: string;
  button: string;
}

const isPartner = (value: unknown) => {
  const p = value as Partial<Partner> | null;
  return typeof p?.on === 'boolean' && [p.url, p.title, p.text, p.button].every((text) => typeof text === 'string');
};
const isFilled = (value: unknown) => Array.isArray(value) && value.length > 0;
const isPolicyFile = (value: unknown) => Array.isArray((value as PolicyFile | null)?.items);

function useRemote<T>(path: string, fallback: T, valid: (value: unknown) => boolean): [T, Status] {
  const [data, setData] = useState<T>(() => {
    if (!BASE) return fallback;
    try {
      const cached: unknown = JSON.parse(localStorage.getItem(`jiwon-kick:${path}`) ?? 'null');
      return valid(cached) ? (cached as T) : fallback;
    } catch {
      return fallback;
    }
  });
  const [status, setStatus] = useState<Status>(BASE ? 'loading' : 'bundled');

  useEffect(() => {
    if (!BASE) return;
    let alive = true;
    fetch(`${BASE}/${path}`, { cache: 'no-cache', signal: AbortSignal.timeout(10_000) })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`${response.status}`))))
      .then((value: unknown) => {
        if (!valid(value)) throw new Error('invalid');
        if (!alive) return;
        setData(value as T);
        setStatus('fresh');
        try {
          localStorage.setItem(`jiwon-kick:${path}`, JSON.stringify(value));
        } catch {
          return;
        }
      })
      .catch(() => alive && setStatus('stale'));
    return () => {
      alive = false;
    };
  }, [path]);

  return [data, status];
}

export const usePrograms = () => useRemote<Program[]>('data/programs.json', programs as Program[], isFilled);
export const useHidden = () => useRemote<HiddenPlace[]>('data/hidden.json', hidden, isFilled);
export const usePolicies = () => useRemote<PolicyFile>('public-data/policies.json', policies as PolicyFile, isPolicyFile);
export const usePartner = () => useRemote<Partner>('data/partner.json', partner, isPartner);
