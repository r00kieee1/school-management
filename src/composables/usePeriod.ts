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

async function setPeriod(next: Period): Promise<void> {
  period.value = { ...next };
  const table = (db as any).schoolSettings;
  const [settings] = await table.toArray();
  const fields = { currentSession: next.session, currentTerm: next.term };
  if (settings) {
    await table.update(settings.id, fields);
  } else {
    await table.add({ name: '', logoUrl: '', ...fields });
  }
}

export function usePeriod() {
  if (!loaded) loaded = load();
  return { period: readonly(period), ready: loaded, setPeriod };
}
