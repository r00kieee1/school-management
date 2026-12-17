import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import db from '../db';
import { saveTermResult } from './results';
import { getClassStudents, getClassMembers, countActiveStudents, moveStudents, graduateStudents } from './students';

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

    expect(await countActiveStudents()).toEqual({
      total: 3,
      bySection: { Primary: 2, Secondary: 1 },
      byClass: { Primary: { 'Primary 1': 1, 'Primary 2': 1 }, Secondary: { 'SS-3': 1 } },
    });
  });

  it('is all zero for an empty school', async () => {
    expect(await countActiveStudents()).toEqual({ total: 0, bySection: {}, byClass: {} });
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

describe('moveStudents', () => {
  const first = { session: '2026/2027', term: 1 };
  const jss1 = { section: 'Secondary', class: 'JSS-1' };

  it('moves the students named and leaves the rest', async () => {
    const a = await db.students.add({ fullName: 'A', gName: 'Mrs A', ...p1 });
    const b = await db.students.add({ fullName: 'B', ...p1 });
    const c = await db.students.add({ fullName: 'C', ...p1 });

    await moveStudents([a, c], jss1);

    expect((await getClassStudents(jss1)).map(s => s.fullName)).toEqual(['A', 'C']);
    expect((await getClassStudents(p1)).map(s => s.fullName)).toEqual(['B']);
    expect(await db.students.get(a)).toMatchObject({ fullName: 'A', gName: 'Mrs A' });
    expect(await db.students.get(b)).toMatchObject(p1);
  });

  it('leaves saved results, and their positions, with the old class', async () => {
    const a = await db.students.add({ fullName: 'A', ...p1 });
    await saveTermResult({ id: a, ...p1 }, first, [{ subject: 'Mathematics', testMark: 30, examMark: 40, total: 70, grade: 'A' }]);

    await moveStudents([a], jss1);

    const rows = await db.results.where('studentId').equals(a).toArray();
    expect(rows.map(r => [r.section, r.class, r.position])).toEqual([['Primary', 'Primary 1', 1]]);
  });

  it('does nothing when nobody is named', async () => {
    const a = await db.students.add({ fullName: 'A', ...p1 });
    await moveStudents([], jss1);
    expect(await db.students.get(a)).toMatchObject(p1);
  });
});

describe('graduateStudents', () => {
  const ss3 = { section: 'Secondary', class: 'SS-3' };
  const third = { session: '2026/2027', term: 3 };
  const score = total => [{ subject: 'Mathematics', testMark: 30, examMark: total - 30, total, grade: 'A' }];

  it('marks the students named as graduated in that session and term, in the class they left from', async () => {
    const a = await db.students.add({ fullName: 'A', ...ss3 });
    const b = await db.students.add({ fullName: 'B', ...ss3 });

    await graduateStudents([a], third);

    expect(await db.students.get(a)).toMatchObject({ ...ss3, status: 'graduated', leftSession: '2026/2027', leftTerm: 3 });
    expect(await db.students.get(b)).not.toHaveProperty('status');
    expect((await getClassStudents(ss3)).map(s => s.fullName)).toEqual(['B']);
    expect(await countActiveStudents()).toMatchObject({ total: 1, bySection: { Secondary: 1 }, byClass: { Secondary: { 'SS-3': 1 } } });
  });

  it('keeps their results and their positions in the term they graduated in', async () => {
    const a = await db.students.add({ fullName: 'A', ...ss3 });
    const b = await db.students.add({ fullName: 'B', ...ss3 });
    await saveTermResult({ id: a, ...ss3 }, third, score(90));
    await saveTermResult({ id: b, ...ss3 }, third, score(70));

    await graduateStudents([a, b], third);
    // Marks corrected after the class has graduated still rank the class.
    await saveTermResult({ id: b, ...ss3 }, third, score(95));

    const rows = await db.results.where('[section+class+session+term]').equals(['Secondary', 'SS-3', '2026/2027', 3]).toArray();
    expect(Object.fromEntries(rows.map(r => [r.studentId, r.position]))).toEqual({ [a]: 2, [b]: 1 });
    expect((await getClassMembers(ss3, third)).map(s => s.fullName).sort()).toEqual(['A', 'B']);
  });
});
