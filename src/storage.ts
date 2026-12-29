import { Device, Storage } from '@apps-in-toss/web-framework';
import { EMPTY_PROFILE } from './match';
import type { Profile } from './types';

export interface Saved {
  profile: Profile;
  picked: string[];
  done: string[];
  found: string[];
}

export type SetSaved = (next: (s: Saved) => Saved) => void;

const KEY = 'jiwon-kick:v1';

export const EMPTY_SAVED: Saved = { profile: EMPTY_PROFILE, picked: [], done: [], found: [] };

async function read(): Promise<string | null> {
  try {
    return await Storage.getItem(KEY);
  } catch {
    return localStorage.getItem(KEY);
  }
}

export async function load(): Promise<Saved> {
  try {
    const raw = await read();
    if (!raw) return EMPTY_SAVED;
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return { ...EMPTY_SAVED, ...parsed, profile: { ...EMPTY_PROFILE, ...parsed.profile, ...((parsed.profile?.job as string) === 'company' ? { job: '' as const } : {}) } };
  } catch {
    return EMPTY_SAVED;
  }
}

export async function save(value: Saved): Promise<void> {
  const raw = JSON.stringify(value);
  try {
    await Storage.setItem(KEY, raw);
  } catch {
    try {
      localStorage.setItem(KEY, raw);
    } catch {
      return;
    }
  }
}

export async function openLink(url: string): Promise<boolean> {
  try {
    await Device.openURL(url);
    return true;
  } catch {
    if (url.startsWith('intoss://')) return false;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
    return true;
  }
}

export const toggle = (list: string[], id: string): string[] =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

export function togglePicked(s: Saved, id: string): Saved {
  const removing = s.picked.includes(id);
  return {
    ...s,
    picked: toggle(s.picked, id),
    done: removing ? s.done.filter((d) => !d.startsWith(`${id}:`)) : s.done,
  };
}
