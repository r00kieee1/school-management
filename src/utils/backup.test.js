import { describe, it, expect } from 'vitest';
import {
  BACKUP_FORMAT, BACKUP_VERSION,
  buildBackup, parseBackup, backupFileName, formatBackupDate, daysSince, agoLabel,
} from './backup';

const data = () => ({
  students: [{ id: 1, fullName: 'Amina Bello', section: 'Primary', class: 'Primary 1', passport: 'data:image/jpeg;base64,AAAA' }],
  results: [{ id: 1, studentId: 1, section: 'Primary', class: 'Primary 1', session: '2026/2027', term: 1, position: 1,
    subjects: [{ subject: 'Mathematics', testMark: 36, examMark: null, total: 36, grade: 'F' }] }],
  schoolSettings: [{ id: 1, name: 'Greenwood Academy', logoUrl: '', currentSession: '2026/2027', currentTerm: 2 }],
});
const when = new Date(2026, 11, 12, 14, 30);
const file = (change = b => b) => JSON.stringify(change(buildBackup(data(), when)));

describe('buildBackup', () => {
  it('holds everything, with its format, version and the time it was made', () => {
    const backup = buildBackup(data(), when);
    expect(backup).toEqual({ format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: when.toISOString(), data: data() });
  });

  it('names the file by the date', () => {
    expect(backupFileName(when)).toBe('school-backup-2026-12-12.json');
    expect(backupFileName(new Date(2027, 0, 5))).toBe('school-backup-2027-01-05.json');
  });
});

describe('parseBackup', () => {
  it('reads back what was exported, blank marks and photos included', () => {
    const parsed = parseBackup(file());
    expect(parsed.ok).toBe(true);
    expect(parsed.backup.data).toEqual(data());
    expect(parsed.backup.exportedAt).toBe(when.toISOString());
  });

  it('accepts an export with nothing in it', () => {
    const parsed = parseBackup(JSON.stringify(buildBackup({ students: [], results: [], schoolSettings: [] }, when)));
    expect(parsed.ok).toBe(true);
  });

  it.each([
    ['text that is not JSON', 'Student Name,Section'],
    ['an empty file', ''],
    ['JSON that is not an export', '{"students":[]}'],
    ['a list', '[1,2,3]'],
    ['another app\'s format', JSON.stringify({ format: 'something-else', version: 1 })],
    ['a version that is not a number', file(b => ({ ...b, version: '1' }))],
  ])('refuses %s', (_, text) => {
    expect(parseBackup(text)).toEqual({ ok: false, error: 'This file is not an export from this app.' });
  });

  it('refuses an export from a newer version of the app', () => {
    const parsed = parseBackup(file(b => ({ ...b, version: BACKUP_VERSION + 1 })));
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('newer version');
  });

  it.each([
    ['no date', b => ({ ...b, exportedAt: 'soon' }), 'when it was made'],
    ['no data', b => ({ ...b, data: undefined }), 'part of the data is missing'],
    ['no results table', b => ({ ...b, data: { ...b.data, results: undefined } }), 'part of the data is missing'],
    ['a student with no name', b => ({ ...b, data: { ...b.data, students: [{ id: 1, section: 'Primary', class: 'Primary 1' }] } }), 'a student record'],
    ['a student with no id', b => ({ ...b, data: { ...b.data, students: [{ fullName: 'A', section: 'Primary', class: 'Primary 1' }] } }), 'a student record'],
    ['a result with no subjects', b => ({ ...b, data: { ...b.data, results: [{ studentId: 1, session: '2026/2027', term: 1 }] } }), 'a result record'],
    ['settings that are not records', b => ({ ...b, data: { ...b.data, schoolSettings: ['x'] } }), 'the school settings'],
  ])('refuses a damaged export with %s', (_, change, message) => {
    const parsed = parseBackup(file(change));
    expect(parsed.ok).toBe(false);
    expect(parsed.error).toContain('damaged');
    expect(parsed.error).toContain(message);
  });
});

describe('the last export date', () => {
  it('reads as a plain date', () => {
    expect(formatBackupDate(when.toISOString())).toBe('12 Dec 2026');
  });

  it('counts whole days by the calendar', () => {
    const made = new Date(2026, 11, 12, 23, 50).toISOString();
    expect(daysSince(made, new Date(2026, 11, 12, 23, 59))).toBe(0);
    expect(daysSince(made, new Date(2026, 11, 13, 0, 5))).toBe(1);
    expect(daysSince(made, new Date(2027, 0, 11, 9, 0))).toBe(30);
    expect(daysSince(made, new Date(2026, 11, 1))).toBe(0);
  });

  it('says how long ago in words', () => {
    expect([0, 1, 2, 45].map(agoLabel)).toEqual(['today', 'yesterday', '2 days ago', '45 days ago']);
  });
});
