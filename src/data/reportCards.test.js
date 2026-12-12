import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import db from '../db';
import { saveTermResult } from './results';
import { getClassReportCards } from './reportCards';

const cls = { section: 'Primary', class: 'Primary 1' };
const first = { session: '2026/2027', term: 1 };
const second = { session: '2026/2027', term: 2 };

const score = (subject, testMark, examMark) => ({
  subject,
  testMark,
  examMark,
  total: (testMark ?? 0) + (examMark ?? 0),
  grade: '',
});

async function addStudent(fullName, subjects, where = cls, when = first) {
  const id = await db.students.add({ fullName, ...where });
  if (subjects) await saveTermResult({ id, ...where }, when, subjects);
  return id;
}

beforeEach(async () => {
  await db.students.clear();
  await db.results.clear();
  await db.schoolSettings.clear();
});

describe('getClassReportCards', () => {
  it('gives one card per student with scores, in name order, with their position', async () => {
    await addStudent('Chidi Okafor', [score('Mathematics', 30, 50)]);
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);

    const { cards } = await getClassReportCards(cls, first);

    expect(cards.map(c => [c.student.fullName, c.student.position])).toEqual([['Amina Bello', 1], ['Chidi Okafor', 2]]);
    expect(cards[0].results).toEqual([score('Mathematics', 36, 50)]);
  });

  it('names the students with nothing saved for the term instead of giving them a card', async () => {
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    await addStudent('Bola Adewale');
    await addStudent('Dayo Musa', [score('Mathematics', 20, 20)], cls, second);

    const { cards, withoutScores } = await getClassReportCards(cls, first);

    expect(cards.map(c => c.student.fullName)).toEqual(['Amina Bello']);
    expect(withoutScores).toEqual(['Bola Adewale', 'Dayo Musa']);
  });

  it('keeps a blank mark blank', async () => {
    await addStudent('Amina Bello', [score('Mathematics', 36, null), score('English Language', null, null)]);

    const { cards } = await getClassReportCards(cls, first);

    expect(cards[0].results.map(r => [r.testMark, r.examMark, r.total])).toEqual([[36, null, 36], [null, null, 0]]);
  });

  it('sums up the session from every term the student has scores in', async () => {
    const id = await addStudent('Amina Bello', [score('Mathematics', 30, 50), score('English Language', 20, 40)]);
    await saveTermResult({ id, ...cls }, second, [score('Mathematics', 40, 50)]);

    const { cards } = await getClassReportCards(cls, first);

    expect(cards[0].session.terms.map(t => [t.term, t.total, t.average])).toEqual([[1, 140, 70], [2, 90, 90]]);
    expect(cards[0].session.average).toBe(80);
  });

  it('leaves out other classes', async () => {
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    await addStudent('Other Class', [score('Mathematics', 40, 60)], { section: 'Primary', class: 'Primary 2' });

    const { cards, withoutScores } = await getClassReportCards(cls, first);

    expect(cards.map(c => c.student.fullName)).toEqual(['Amina Bello']);
    expect(withoutScores).toEqual([]);
  });

  it('gives a card to a student who has since left or moved, under this class', async () => {
    const moved = await addStudent('Moved Up', [score('Mathematics', 36, 50)]);
    const gone = await addStudent('Left School', [score('Mathematics', 30, 50)]);
    await db.students.update(moved, { class: 'Primary 2' });
    await db.students.update(gone, { status: 'left', leftSession: '2026/2027', leftTerm: 2 });

    const { cards, withoutScores } = await getClassReportCards(cls, first);

    expect(cards.map(c => [c.student.fullName, c.student.class])).toEqual([['Left School', 'Primary 1'], ['Moved Up', 'Primary 1']]);
    expect(withoutScores).toEqual([]);
  });

  it("carries the school's name and logo, and blanks when none are set", async () => {
    expect((await getClassReportCards(cls, first)).school).toEqual({ name: '', logoUrl: '' });

    await db.schoolSettings.add({ name: 'Greenwood Academy', logoUrl: 'data:image/png;base64,AAAA' });

    expect((await getClassReportCards(cls, first)).school).toEqual({ name: 'Greenwood Academy', logoUrl: 'data:image/png;base64,AAAA' });
  });
});
