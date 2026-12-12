import { describe, it, expect } from 'vitest';
import { buildBroadsheet, cellLabel, rowSummaryLabels, NOT_TAKEN_LABEL } from './broadsheet';

const ORDER = ['Mathematics', 'English Language', 'Basic Science'];

const score = (subject, testMark, examMark, grade = '') => ({
  subject,
  testMark,
  examMark,
  total: (testMark ?? 0) + (examMark ?? 0),
  grade,
});

const students = [
  { id: 1, fullName: 'Chidi Okafor' },
  { id: 2, fullName: 'Amina Bello' },
  { id: 3, fullName: 'Bola Adewale' },
];

describe('buildBroadsheet', () => {
  it('puts students down in name order and subjects across in the section order', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 1, term: 1, position: 2, subjects: [score('Basic Science', 30, 40, 'A'), score('Mathematics', 20, 30, 'C')] },
      { studentId: 2, term: 1, position: 1, subjects: [score('Mathematics', 36, 50, 'A'), score('English Language', 30, 45, 'A')] },
    ], ORDER);

    expect(sheet.subjects).toEqual(['Mathematics', 'English Language', 'Basic Science']);
    expect(sheet.rows.map(r => r.fullName)).toEqual(['Amina Bello', 'Bola Adewale', 'Chidi Okafor']);
  });

  it('gives each student a total, an average over their own subjects and their position', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 2, term: 1, position: 1, subjects: [score('Mathematics', 36, 50), score('English Language', 30, 45)] },
      { studentId: 1, term: 1, position: 2, subjects: [score('Mathematics', 20, 30), score('English Language', 10, 30), score('Basic Science', 30, 40)] },
    ], ORDER);
    const [amina, , chidi] = sheet.rows;

    expect(amina).toMatchObject({ total: 161, average: 80.5, subjectCount: 2, position: 1 });
    expect(chidi).toMatchObject({ total: 160, subjectCount: 3, position: 2 });
    expect(chidi.average).toBeCloseTo(53.33, 2);
  });

  it('leaves a cell empty for a subject the student does not take', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 2, term: 1, subjects: [score('Mathematics', 36, 50)] },
      { studentId: 1, term: 1, subjects: [score('Basic Science', 30, 40)] },
    ], ORDER);
    const amina = sheet.rows[0];

    expect(sheet.subjects).toEqual(['Mathematics', 'Basic Science']);
    expect(amina.cells[0]).toMatchObject({ total: 86 });
    expect(amina.cells[1]).toBeNull();
    expect(cellLabel(amina.cells[1])).toBe(NOT_TAKEN_LABEL);
  });

  it('reads Absent when neither the test nor the exam was sat, and counts the subject as 0', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 2, term: 1, subjects: [score('Mathematics', null, null, 'F'), score('English Language', 30, 50, 'A')] },
    ], ORDER);
    const amina = sheet.rows[0];

    expect(cellLabel(amina.cells[0])).toBe('Absent');
    expect(amina).toMatchObject({ total: 80, average: 40, subjectCount: 2 });
  });

  it('shows what was sat when only one of the test and exam is blank', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 2, term: 1, subjects: [score('Mathematics', 36, null, 'F')] },
    ], ORDER);

    expect(cellLabel(sheet.rows[0].cells[0])).toBe('36');
  });

  it('keeps a real zero as 0, not Absent', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 2, term: 1, subjects: [score('Mathematics', 0, 0, 'F')] },
    ], ORDER);

    expect(cellLabel(sheet.rows[0].cells[0])).toBe('0');
  });

  it('keeps a row for a student with nothing saved that term, without a total or position', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 2, term: 1, position: 1, subjects: [score('Mathematics', 36, 50)] },
    ], ORDER);
    const bola = sheet.rows[1];

    expect(bola.subjectCount).toBe(0);
    expect(bola.cells).toEqual([null]);
    expect(rowSummaryLabels(bola)).toEqual({ total: NOT_TAKEN_LABEL, average: NOT_TAKEN_LABEL, position: NOT_TAKEN_LABEL });
  });

  it('writes the total, the average to two places and the position', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 2, term: 1, position: 1, subjects: [score('Mathematics', 36, 50), score('English Language', 30, 44)] },
    ], ORDER);

    expect(rowSummaryLabels(sheet.rows[0])).toEqual({ total: '160', average: '80.00', position: '1' });
  });

  it('shows a subject that is not on the section list after the listed ones', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 2, term: 1, subjects: [score('Yoruba', 20, 30), score('English Language', 30, 44), score('French', 20, 30)] },
    ], ORDER);

    expect(sheet.subjects).toEqual(['English Language', 'French', 'Yoruba']);
  });

  it('ignores rows without a subject and results of students who are not in the class', () => {
    const sheet = buildBroadsheet(students, [
      { studentId: 2, term: 1, subjects: [score('', 10, 10), score('Mathematics', 36, 50)] },
      { studentId: 99, term: 1, subjects: [score('Basic Science', 30, 40)] },
    ], ORDER);

    expect(sheet.subjects).toEqual(['Mathematics']);
    expect(sheet.rows[0]).toMatchObject({ total: 86, subjectCount: 1 });
  });

  it('gives an empty sheet for a class with no students', () => {
    expect(buildBroadsheet([], [], ORDER)).toEqual({ subjects: [], rows: [] });
  });
});
