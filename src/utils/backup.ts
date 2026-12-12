// The export file: everything the school has in the app, in one JSON file,
// and the checks a file has to pass before it may replace what is there.
// Pure helpers, no Vue or Dexie, so they can be unit-tested directly.

export const BACKUP_FORMAT = 'school-management-backup';

// Raise this when the shape of the file changes, and teach `parseBackup` to
// read the older versions.
export const BACKUP_VERSION = 1;

type Row = Record<string, any>;

export interface BackupData {
  students: Row[];
  results: Row[];
  schoolSettings: Row[];
}

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string; // ISO date and time
  data: BackupData;
}

export type ParsedBackup =
  | { ok: true; backup: Backup }
  | { ok: false; error: string };

export function buildBackup(data: BackupData, exportedAt: Date): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    data: {
      students: data.students,
      results: data.results,
      schoolSettings: data.schoolSettings,
    },
  };
}

// school-backup-2026-12-12.json, by the local date.
export function backupFileName(exportedAt: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${exportedAt.getFullYear()}-${pad(exportedAt.getMonth() + 1)}-${pad(exportedAt.getDate())}`;
  return `school-backup-${day}.json`;
}

const isRow = (value: unknown): value is Row =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isId = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value);

function isStudent(row: unknown): boolean {
  return isRow(row)
    && isId(row.id)
    && typeof row.fullName === 'string'
    && typeof row.section === 'string'
    && typeof row.class === 'string';
}

function isResult(row: unknown): boolean {
  return isRow(row)
    && isId(row.studentId)
    && typeof row.session === 'string'
    && isId(row.term)
    && Array.isArray(row.subjects);
}

const NOT_A_BACKUP = 'This file is not an export from this app.';

// Reads the text of a file and says whether it is an export this app can
// restore. Nothing is changed by calling this.
export function parseBackup(text: string): ParsedBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: NOT_A_BACKUP };
  }
  if (!isRow(parsed) || parsed.format !== BACKUP_FORMAT) {
    return { ok: false, error: NOT_A_BACKUP };
  }
  if (!isId(parsed.version) || parsed.version < 1) {
    return { ok: false, error: NOT_A_BACKUP };
  }
  if (parsed.version > BACKUP_VERSION) {
    return { ok: false, error: 'This export was made by a newer version of the app. Update the app, then import it.' };
  }
  const { data, exportedAt } = parsed;
  if (typeof exportedAt !== 'string' || Number.isNaN(Date.parse(exportedAt))) {
    return { ok: false, error: 'This export is damaged: it does not say when it was made.' };
  }
  if (!isRow(data)
    || !Array.isArray(data.students)
    || !Array.isArray(data.results)
    || !Array.isArray(data.schoolSettings)) {
    return { ok: false, error: 'This export is damaged: part of the data is missing.' };
  }
  if (!data.students.every(isStudent)) {
    return { ok: false, error: 'This export is damaged: a student record is not readable.' };
  }
  if (!data.results.every(isResult)) {
    return { ok: false, error: 'This export is damaged: a result record is not readable.' };
  }
  if (!data.schoolSettings.every(isRow)) {
    return { ok: false, error: 'This export is damaged: the school settings are not readable.' };
  }
  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      version: parsed.version,
      exportedAt,
      data: { students: data.students, results: data.results, schoolSettings: data.schoolSettings },
    },
  };
}

// "12 Dec 2026"
export function formatBackupDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// How long ago an export was made, in whole days by the calendar.
export function daysSince(iso: string, now: Date): number {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.max(0, Math.round((startOfDay(now) - startOfDay(new Date(iso))) / 86_400_000));
}

export function agoLabel(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}
