import { clampMark, gradeFor, totalFor, MAX_TEST_MARK, MAX_EXAM_MARK } from '../utils/grading';

export interface SubjectResult {
  subject: string;
  testMark: number | null;
  examMark: number | null;
  total: number;
  grade: string;
  gradeColor?: string;
}

export function useGrading() {
  function validateTestMark(results: SubjectResult[], index: number): void {
    if (!results[index]) return;
    results[index].testMark = clampMark(results[index].testMark, MAX_TEST_MARK);
    calculateTotalAndGrade(results, index);
  }

  function validateExamMark(results: SubjectResult[], index: number): void {
    if (!results[index]) return;
    results[index].examMark = clampMark(results[index].examMark, MAX_EXAM_MARK);
    calculateTotalAndGrade(results, index);
  }

  function calculateTotalAndGrade(results: SubjectResult[], index: number): void {
    const result = results[index];
    if (!result) return;
    result.total = totalFor(result.testMark, result.examMark);
    const { grade, gradeColor } = gradeFor(result.total);
    result.grade = grade;
    result.gradeColor = gradeColor;
  }

  return {
    validateTestMark,
    validateExamMark,
    calculateTotalAndGrade,
    MAX_TEST_MARK,
    MAX_EXAM_MARK
  };
}
