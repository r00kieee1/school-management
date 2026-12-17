import { describe, it, expect } from 'vitest';
import { clampMark, gradeFor, totalFor, rankStudents, isAbsent, markLabel, MAX_TEST_MARK, MAX_EXAM_MARK, remarkFor } from './grading';

describe('clampMark', () => {
  it('returns the mark unchanged when below the max', () => {
    expect(clampMark(0, MAX_TEST_MARK)).toBe(0);
    expect(clampMark(25, MAX_TEST_MARK)).toBe(25);
    expect(clampMark(MAX_TEST_MARK, MAX_TEST_MARK)).toBe(MAX_TEST_MARK);
  });

  it('clamps marks above the max', () => {
    expect(clampMark(41, MAX_TEST_MARK)).toBe(MAX_TEST_MARK);
    expect(clampMark(999, MAX_EXAM_MARK)).toBe(MAX_EXAM_MARK);
  });

  it('clamps negative marks to 0', () => {
    expect(clampMark(-1, MAX_TEST_MARK)).toBe(0);
    expect(clampMark(-100, MAX_EXAM_MARK)).toBe(0);
    expect(clampMark(-0.5, MAX_TEST_MARK)).toBe(0);
  });

  it('turns a blank mark into null, never 0', () => {
    expect(clampMark(null, MAX_TEST_MARK)).toBeNull();
    expect(clampMark(undefined, MAX_TEST_MARK)).toBeNull();
    expect(clampMark(NaN, MAX_TEST_MARK)).toBeNull();
    expect(clampMark('', MAX_TEST_MARK)).toBeNull();
  });
});

describe('isAbsent and markLabel', () => {
  it('reads a blank mark as absent', () => {
    expect([null, undefined, '', NaN].map(isAbsent)).toEqual([true, true, true, true]);
    expect([null, undefined, ''].map(markLabel)).toEqual(['Absent', 'Absent', 'Absent']);
  });

  it('keeps a mark of 0 as a mark', () => {
    expect(isAbsent(0)).toBe(false);
    expect(markLabel(0)).toBe('0');
    expect(markLabel(36)).toBe('36');
  });
});

describe('totalFor', () => {
  it('sums test and exam marks', () => {
    expect(totalFor(30, 50)).toBe(80);
  });

  it('totals what was sat when a mark is absent', () => {
    expect(totalFor(null, 50)).toBe(50);
    expect(totalFor(36, null)).toBe(36);
    expect(gradeFor(totalFor(36, null)).grade).toBe('F');
    expect(totalFor(null, null)).toBe(0);
    expect(totalFor(undefined, undefined)).toBe(0);
    expect(totalFor('', '')).toBe(0);
  });
});

describe('gradeFor', () => {
  // Boundaries from the original cascade:
  // < 40 F, < 45 E, < 50 D, < 60 C, < 70 B, < 95 A, else A+
  const cases = [
    [0,   'F',  'red'],
    [39,  'F',  'red'],
    [40,  'E',  'orange'],
    [44,  'E',  'orange'],
    [45,  'D',  'brown'],
    [49,  'D',  'brown'],
    [50,  'C',  'yellow'],
    [59,  'C',  'yellow'],
    [60,  'B',  'lightgreen'],
    [69,  'B',  'lightgreen'],
    [70,  'A',  'green'],
    [94,  'A',  'green'],
    [95,  'A+', 'purple'],
    [100, 'A+', 'purple'],
  ];

  it.each(cases)('total %i → grade %s (%s)', (total, grade, gradeColor) => {
    expect(gradeFor(total)).toEqual({ grade, gradeColor });
  });
});

describe('rankStudents', () => {
  it('sorts descending by total score and assigns 1-based positions', () => {
    const students = [
      { id: 1, subjects: [{ total: 50 }, { total: 50 }] }, // 100
      { id: 2, subjects: [{ total: 30 }, { total: 40 }] }, // 70
      { id: 3, subjects: [{ total: 80 }, { total: 10 }] }, // 90
    ];
    expect(rankStudents(students)).toEqual([
      { id: 1, totalScore: 100, position: 1 },
      { id: 3, totalScore: 90,  position: 2 },
      { id: 2, totalScore: 70,  position: 3 },
    ]);
  });

  it('treats missing or non-array subjects as a zero total', () => {
    const students = [
      { id: 1, subjects: [{ total: 10 }] },
      { id: 2 },
      { id: 3, subjects: null },
    ];
    const ranked = rankStudents(students);
    expect(ranked[0]).toEqual({ id: 1, totalScore: 10, position: 1 });
    expect(ranked.find(s => s.id === 2).totalScore).toBe(0);
    expect(ranked.find(s => s.id === 3).totalScore).toBe(0);
  });

  it('gives students with the same total the same position and skips the next', () => {
    const students = [
      { id: 1, subjects: [{ total: 90 }] },
      { id: 2, subjects: [{ total: 70 }] },
      { id: 3, subjects: [{ total: 50 }, { total: 40 }] },
    ];
    const positions = Object.fromEntries(rankStudents(students).map(s => [s.id, s.position]));
    expect(positions).toEqual({ 1: 1, 3: 1, 2: 3 });
  });

  it('shares a position among more than two, and lower down the class', () => {
    const totals = [80, 60, 60, 60, 40, 40, 10];
    const students = totals.map((total, i) => ({ id: i + 1, subjects: [{ total }] }));
    expect(rankStudents(students).map(s => s.position)).toEqual([1, 2, 2, 2, 5, 5, 7]);
  });

  it('puts everyone first when all totals are equal', () => {
    const students = [{ id: 1, subjects: [{ total: 0 }] }, { id: 2 }, { id: 3, subjects: [] }];
    expect(rankStudents(students).map(s => s.position)).toEqual([1, 1, 1]);
  });

  it('counts a subject the student was absent for as 0, not left out', () => {
    const students = [
      { id: 1, subjects: [{ total: 60 }, { testMark: null, examMark: null, total: 0 }] },
      { id: 2, subjects: [{ total: 40 }, { total: 30 }] },
    ];
    expect(rankStudents(students).map(s => [s.id, s.totalScore, s.position])).toEqual([
      [2, 70, 1],
      [1, 60, 2],
    ]);
  });

  it('returns an empty array for no students', () => {
    expect(rankStudents([])).toEqual([]);
  });

  it('does not mutate the input', () => {
    const students = [{ id: 1, subjects: [{ total: 10 }] }];
    const snapshot = JSON.parse(JSON.stringify(students));
    rankStudents(students);
    expect(students).toEqual(snapshot);
  });
});

describe('remarkFor', () => {
  it('names each grade', () => {
    expect(['A+', 'A', 'B', 'C', 'D', 'E', 'F'].map(remarkFor)).toEqual(['Perfect', 'Excellent', 'Good', 'Credit', 'Pass', 'Poor', 'Fail']);
  });

  it('has a remark for every grade that gradeFor gives', () => {
    for (let total = 0; total <= 100; total++) expect(remarkFor(gradeFor(total).grade)).not.toBe('');
  });

  it('is empty for no grade or one it does not know', () => {
    expect([remarkFor(''), remarkFor(undefined), remarkFor(null), remarkFor('Z')]).toEqual(['', '', '', '']);
  });
});
