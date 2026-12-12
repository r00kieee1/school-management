import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import db from '../db';
import { saveTermResult } from './results';
import { getClassStudents, getClassMembers, countActiveStudents } from './students';

const p1 = { section: 'Primary', class: 'Primary 1' };

beforeEach(async () => {
  await db.students.clear();
  await db.results.clear();
});

describe('getClassStudents', () => {
  it('gives the students of the class and no other', async () => {
    await db.students.bulkAdd([
      { fullName: 'Amina Bello', ...p1 },
      { fullName: 'Bola Adewale', ...p1 },
      { fullName: 'Other Class', section: 'Primary', class: 'Primary 2' },
    ]);

    expect((await getClassStudents(p1)).map(s => s.fullName)).toEqual(['Amina Bello', 'Bola Adewale']);
  });

  it('leaves out students who graduated or left', async () => {
    await db.students.bulkAdd([
      { fullName: 'Amina Bello', ...p1 },
      { fullName: 'Still Here', ...p1, status: 'active' },
      { fullName: 'Left School', ...p1, status: 'left', leftSession: '2026/2027', leftTerm: 1 },
      { fullName: 'Graduated', ...p1, status: 'graduated', leftSession: '2025/2026', leftTerm: 3 },
    ]);

    expect((await getClassStudents(p1)).map(s => s.fullName)).toEqual(['Amina Bello', 'Still Here']);
  });
});

describe('countActiveStudents', () => {
  it('counts active students in all and by section', async () => {
    await db.students.bulkAdd([
      { fullName: 'A', ...p1 },
      { fullName: 'B', section: 'Primary', class: 'Primary 2' },
      { fullName: 'C', section: 'Secondary', class: 'SS-3' },
      { fullName: 'D', section: 'Secondary', class: 'SS-3', status: 'graduated', leftSession: '2025/2026', leftTerm: 3 },
      { fullName: 'E', ...p1, status: 'left', leftSession: '2026/2027', leftTerm: 1 },
    ]);

    expect(await countActiveStudents()).toEqual({ total: 3, bySection: { Primary: 2, Secondary: 1 } });
  });

  it('is all zero for an empty school', async () => {
    expect(await countActiveStudents()).toEqual({ total: 0, bySection: {} });
  });
});

describe('getClassMembers', () => {
  const first = { session: '2026/2027', term: 1 };
  const second = { session: '2026/2027', term: 2 };
  const score = [{ subject: 'Mathematics', testMark: 30, examMark: 40, total: 70, grade: 'A' }];
  const names = async period => (await getClassMembers(p1, period)).map(s => s.fullName).sort();

  it('is the active students of the class when nobody has moved or left', async () => {
    const amina = await db.students.add({ fullName: 'Amina Bello', ...p1 });
    await db.students.add({ fullName: 'Bola Adewale', ...p1 });
    await saveTermResult({ id: amina, ...p1 }, first, score);

    expect(await names(first)).toEqual(['Amina Bello', 'Bola Adewale']);
  });

  it('keeps a leaver in the terms they have results in, and nowhere else', async () => {
    const amina = await db.students.add({ fullName: 'Amina Bello', ...p1 });
    const gone = await db.students.add({ fullName: 'Left School', ...p1 });
    await saveTermResult({ id: amina, ...p1 }, first, score);
    await saveTermResult({ id: gone, ...p1 }, first, score);
    await db.students.update(gone, { status: 'left', leftSession: '2026/2027', leftTerm: 2 });

    expect(await names(first)).toEqual(['Amina Bello', 'Left School']);
    expect(await names(second)).toEqual(['Amina Bello']);
  });

  it('keeps a student who has moved to another class where their results were earned', async () => {
    const moved = await db.students.add({ fullName: 'Moved Up', ...p1 });
    await db.students.add({ fullName: 'New Intake', ...p1 });
    await saveTermResult({ id: moved, ...p1 }, first, score);
    await db.students.update(moved, { class: 'Primary 2' });

    expect(await names(first)).toEqual(['Moved Up', 'New Intake']);
    expect(await names(second)).toEqual(['New Intake']);
  });

  it('lists nobody twice', async () => {
    const amina = await db.students.add({ fullName: 'Amina Bello', ...p1 });
    await saveTermResult({ id: amina, ...p1 }, first, score);

    expect(await names(first)).toEqual(['Amina Bello']);
  });
});
