// Takes everything out of the database as one export, and puts an export
// back in place of what is there.

import db from '../db';
import { buildBackup, type Backup } from '../utils/backup';
import type { Student, TermResultRow, SchoolSettings } from './types';


export interface DataCounts {
  students: number;
  results: number;
}

export async function countData(): Promise<DataCounts> {
  return { students: await db.students.count(), results: await db.results.count() };
}

// When the last export was made, or null when there has been none.
export async function getLastExportedAt(): Promise<string | null> {
  const [settings] = await db.schoolSettings.toArray();
  return typeof settings?.lastExportedAt === 'string' ? settings.lastExportedAt : null;
}

async function setLastExportedAt(exportedAt: string): Promise<void> {
  const [settings] = await db.schoolSettings.toArray();
  if (settings) {
    await db.schoolSettings.update(settings.id, { lastExportedAt: exportedAt });
  } else {
    await db.schoolSettings.add({ name: '', logoUrl: '', lastExportedAt: exportedAt });
  }
}

// Everything in the app as one export, and a note of when it was taken.
export async function exportAll(now: Date = new Date()): Promise<Backup> {
  const backup = buildBackup({
    students: await db.students.toArray(),
    results: await db.results.toArray(),
    schoolSettings: await db.schoolSettings.toArray(),
  }, now);
  await setLastExportedAt(backup.exportedAt);
  return backup;
}

// Replaces everything in the app with what the export holds. It is all or
// nothing: if any part fails, the app keeps what it had.
export async function importAll(backup: Backup): Promise<void> {
  await db.transaction('rw', [db.students, db.results, db.schoolSettings], async () => {
    await Promise.all([db.students.clear(), db.results.clear(), db.schoolSettings.clear()]);
    await db.students.bulkAdd(backup.data.students as Student[]);
    await db.results.bulkAdd(backup.data.results as TermResultRow[]);
    await db.schoolSettings.bulkAdd(backup.data.schoolSettings as SchoolSettings[]);
    // What is in the app now is what was exported then.
    await setLastExportedAt(backup.exportedAt);
  });
}
