// Takes everything out of the database as one export, and puts an export
// back in place of what is there.

import db from '../db';
import { buildBackup, type Backup } from '../utils/backup';

const TABLES = ['students', 'results', 'schoolSettings'] as const;
const table = (name: typeof TABLES[number]) => (db as any)[name];

export interface DataCounts {
  students: number;
  results: number;
}

export async function countData(): Promise<DataCounts> {
  return { students: await table('students').count(), results: await table('results').count() };
}

// When the last export was made, or null when there has been none.
export async function getLastExportedAt(): Promise<string | null> {
  const [settings] = await table('schoolSettings').toArray();
  return typeof settings?.lastExportedAt === 'string' ? settings.lastExportedAt : null;
}

async function setLastExportedAt(exportedAt: string): Promise<void> {
  const [settings] = await table('schoolSettings').toArray();
  if (settings) {
    await table('schoolSettings').update(settings.id, { lastExportedAt: exportedAt });
  } else {
    await table('schoolSettings').add({ name: '', logoUrl: '', lastExportedAt: exportedAt });
  }
}

// Everything in the app as one export, and a note of when it was taken.
export async function exportAll(now: Date = new Date()): Promise<Backup> {
  const backup = buildBackup({
    students: await table('students').toArray(),
    results: await table('results').toArray(),
    schoolSettings: await table('schoolSettings').toArray(),
  }, now);
  await setLastExportedAt(backup.exportedAt);
  return backup;
}

// Replaces everything in the app with what the export holds. It is all or
// nothing: if any part fails, the app keeps what it had.
export async function importAll(backup: Backup): Promise<void> {
  await (db as any).transaction('rw', TABLES.map(table), async () => {
    for (const name of TABLES) await table(name).clear();
    await table('students').bulkAdd(backup.data.students);
    await table('results').bulkAdd(backup.data.results);
    await table('schoolSettings').bulkAdd(backup.data.schoolSettings);
    // What is in the app now is what was exported then.
    await setLastExportedAt(backup.exportedAt);
  });
}
