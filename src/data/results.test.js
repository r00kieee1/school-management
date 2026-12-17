import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import db from '../db';
import { saveTermResult, rankClass, classPositions, getClassResults, moveTermResult } from './results';

const cls = { section: 'Primary', class: 'Primary 1' };
const first = { session: '2026/2027', term: 1 };
const second = { session: '2026/2027', term: 2 };

const score = total => [{ subject: 'Mathematics', testMark: 0, examMark: 0, total, grade: '' }];

async function addStudent(fullName, extra = {}) {
  return db.students.add({ fullName, ...cls, ...extra });
}

const positionsOf = async period => Object.fromEntries(await classPositions(cls, period));

beforeEach(async () => {
  await db.students.clear();
  await db.results.clear();
});

describe('ranking a class', () => {
  it('ranks the students of the class for the term', async () => {
    const a = await addStudent('A');
    const b = await addStudent('B');
    await saveTermResult({ id: a, ...cls }, first, score(60));
    await saveTermResult({ id: b, ...cls }, first, score(90));

    expect(await positionsOf(first)).toEqual({ [a]: 2, [b]: 1 });
  });

  it('leaves a student who has left out of the ranking, and takes their position away', async () => {
    const a = await addStudent('A');
    const b = await addStudent('B');
    const c = await addStudent('C');
    await saveTermResult({ id: a, ...cls }, first, score(60));
    await saveTermResult({ id: b, ...cls }, first, score(90));
    await saveTermResult({ id: c, ...cls }, first, score(75));
    expect(await positionsOf(first)).toEqual({ [a]: 3, [b]: 1, [c]: 2 });

    await db.students.update(b, { status: 'left', leftSession: '2026/2027', leftTerm: 1 });
    await rankClass(cls, first);

    expect(await positionsOf(first)).toEqual({ [a]: 2, [c]: 1 });
    const rows = await getClassResults(cls, first);
    expect(rows.find(row => row.studentId === b)).not.toHaveProperty('position');
    expect(rows.find(row => row.studentId === b).subjects).toEqual(score(90));
  });

  it('keeps a leaver ranked in the terms before they left', async () => {
    const a = await addStudent('A');
    const b = await addStudent('B');
    for (const period of [first, second]) {
      await saveTermResult({ id: a, ...cls }, period, score(60));
      await saveTermResult({ id: b, ...cls }, period, score(90));
    }

    await db.students.update(b, { status: 'left', leftSession: '2026/2027', leftTerm: 2 });
    await rankClass(cls, first);
    await rankClass(cls, second);

    expect(await positionsOf(first)).toEqual({ [a]: 2, [b]: 1 });
    expect(await positionsOf(second)).toEqual({ [a]: 1 });
  });

  it('ranks a graduate in the term they graduated in, and not in a later one', async () => {
    const a = await addStudent('A');
    const b = await addStudent('B', { status: 'graduated', leftSession: '2026/2027', leftTerm: 1 });
    for (const period of [first, second]) {
      await db.results.add({ studentId: b, ...cls, ...period, subjects: score(90) });
      await saveTermResult({ id: a, ...cls }, period, score(60));
    }

    expect(await positionsOf(first)).toEqual({ [a]: 2, [b]: 1 });
    expect(await positionsOf(second)).toEqual({ [a]: 1 });
  });

  it('ranks them again once they are active again', async () => {
    const a = await addStudent('A');
    const b = await addStudent('B', { status: 'left', leftSession: '2026/2027', leftTerm: 1 });
    await saveTermResult({ id: a, ...cls }, first, score(60));
    await db.results.add({ studentId: b, ...cls, ...first, subjects: score(90) });

    await db.students.update(b, { status: 'active', leftSession: undefined, leftTerm: undefined });
    await rankClass(cls, first);

    expect(await positionsOf(first)).toEqual({ [a]: 2, [b]: 1 });
    expect(await db.students.get(b)).not.toHaveProperty('leftSession');
  });
});

describe('saving scores for a student who has moved class', () => {
  const p2 = { section: 'Primary', class: 'Primary 2' };

  it('keeps a result in the class it was earned in, and re-ranks that class', async () => {
    const a = await addStudent('A');
    const b = await addStudent('B');
    await saveTermResult({ id: a, ...cls }, first, score(60));
    await saveTermResult({ id: b, ...cls }, first, score(90));
    await db.students.update(b, p2);

    await saveTermResult({ id: b, ...p2 }, first, score(50));

    expect(await positionsOf(first)).toEqual({ [a]: 1, [b]: 2 });
    expect(await getClassResults(p2, first)).toEqual([]);
  });

  it('saves a term with no result yet in the new class', async () => {
    const a = await addStudent('A');
    await saveTermResult({ id: a, ...cls }, first, score(60));
    await db.students.update(a, p2);

    await saveTermResult({ id: a, ...p2 }, second, score(70));

    expect((await getClassResults(p2, second)).map(row => [row.studentId, row.position])).toEqual([[a, 1]]);
    expect(await positionsOf(first)).toEqual({ [a]: 1 });
    expect(await getClassResults(cls, second)).toEqual([]);
  });
});

describe('moving a term\'s result to another class', () => {
  const p2 = { section: 'Primary', class: 'Primary 2' };
  const positionsIn = async (c, period) => Object.fromEntries(await classPositions(c, period));

  it('takes the result to the new class and re-ranks both classes', async () => {
    const a = await addStudent('A');
    const b = await addStudent('B');
    const c = await addStudent('C', p2);
    await saveTermResult({ id: a, ...cls }, first, score(60));
    await saveTermResult({ id: b, ...cls }, first, score(90));
    await saveTermResult({ id: c, ...p2 }, first, score(75));

    await moveTermResult(b, first, p2);

    expect(await positionsIn(cls, first)).toEqual({ [a]: 1 });
    expect(await positionsIn(p2, first)).toEqual({ [b]: 1, [c]: 2 });
    expect((await getClassResults(p2, first)).find(row => row.studentId === b).subjects).toEqual(score(90));
  });

  it('leaves the student\'s other terms where they were', async () => {
    const a = await addStudent('A');
    const b = await addStudent('B');
    for (const period of [first, second]) {
      await saveTermResult({ id: a, ...cls }, period, score(60));
      await saveTermResult({ id: b, ...cls }, period, score(90));
    }

    await moveTermResult(b, second, p2);

    expect(await positionsIn(cls, first)).toEqual({ [a]: 2, [b]: 1 });
    expect(await positionsIn(cls, second)).toEqual({ [a]: 1 });
    expect(await positionsIn(p2, second)).toEqual({ [b]: 1 });
  });

  it('does nothing for a student with no result that term, or already in that class', async () => {
    const a = await addStudent('A');
    await saveTermResult({ id: a, ...cls }, first, score(60));

    await moveTermResult(a, second, p2);
    await moveTermResult(a, first, cls);

    expect(await positionsIn(cls, first)).toEqual({ [a]: 1 });
    expect(await getClassResults(p2, first)).toEqual([]);
    expect(await getClassResults(p2, second)).toEqual([]);
  });
});
