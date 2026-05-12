import { clampMark, gradeFor, totalFor, MAX_TEST_MARK, MAX_EXAM_MARK } from '../utils/grading';

export const validationMixin = {
  methods: {
    validateTestMark(index) {
      this.results[index].testMark = clampMark(this.results[index].testMark, MAX_TEST_MARK);
      this.calculateTotalAndGrade(index);
    },
    validateExamMark(index) {
      this.results[index].examMark = clampMark(this.results[index].examMark, MAX_EXAM_MARK);
      this.calculateTotalAndGrade(index);
    },
    calculateTotalAndGrade(index) {
      const result = this.results[index];
      result.total = totalFor(result.testMark, result.examMark);
      const { grade, gradeColor } = gradeFor(result.total);
      result.grade = grade;
      result.gradeColor = gradeColor;
    },
  },
};
