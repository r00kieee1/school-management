// The session and term the school is working in. Every page reads and saves
// scores for this period; it is kept with the school settings.

import { ref, readonly } from 'vue';
import db from '../db';
import { sessionFor, isValidSession, isValidTerm, type Period } from '../utils/terms';

const period = ref<Period>({ session: sessionFor(new Date()), term: 1 });
let loaded: Promise<void> | null = null;

async function load(): Promise<void> {
  try {
    const [settings] = await (db as any).schoolSettings.toArray();
    if (settings && isValidSession(settings.currentSession) && isValidTerm(settings.currentTerm)) {
      period.value = { session: settings.currentSession, term: settings.currentTerm };
    }
  } catch (err) {
    console.error('Failed to load the current term:', err);
  }
}

// Reads the period again from the settings, for when they were replaced as a
// whole (an import). With no period saved, it is the session of today.
async function reloadPeriod(): Promise<void> {
  period.value = { session: sessionFor(new Date()), term: 1 };
  await load();
}

// A page holding unsaved work can ask to be consulted before the period
// changes. Returning false keeps the period as it is.
export type PeriodGuard = (next: Period) => boolean | Promise<boolean>;
let guard: PeriodGuard | null = null;

// Registers the guard and returns the function that removes it.
function guardPeriodChange(fn: PeriodGuard): () => void {
  guard = fn;
  return () => {
    if (guard === fn) guard = null;
  };
}

// Changes the period in use. Resolves to false when a guard refused it.
async function setPeriod(next: Period): Promise<boolean> {
  if (guard && !(await guard(next))) return false;
  period.value = { ...next };
  const table = (db as any).schoolSettings;
  const [settings] = await table.toArray();
  const fields = { currentSession: next.session, currentTerm: next.term };
  if (settings) {
    await table.update(settings.id, fields);
  } else {
    await table.add({ name: '', logoUrl: '', ...fields });
  }
  return true;
}

export function usePeriod() {
  if (!loaded) loaded = load();
  return { period: readonly(period), ready: loaded, setPeriod, guardPeriodChange, reloadPeriod };
}
