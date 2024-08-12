// src/mixins/validationMixin.js
export const validationMixin = {
    methods: {
      validateTestMark(index) {
        if (this.results[index].testMark > 40) {
          this.results[index].testMark = 40;
        }
        this.calculateTotalAndGrade(index);
      },
      validateExamMark(index) {
        if (this.results[index].examMark > 60) {
          this.results[index].examMark = 60;
        }
        this.calculateTotalAndGrade(index);
      },
      calculateTotalAndGrade(index) {
        const result = this.results[index];
        result.total = (result.testMark || 0) + (result.examMark || 0);
  
        if (result.total < 40) {
          result.grade = 'F';
          result.gradeColor = 'red';
        } else if (result.total < 45) {
          result.grade = 'E';
          result.gradeColor = 'orange';
        } else if (result.total < 50) {
          result.grade = 'D';
          result.gradeColor = 'brown';
        } else if (result.total < 60) {
          result.grade = 'C';
          result.gradeColor = 'yellow';
        } else if (result.total < 70) {
          result.grade = 'B';
          result.gradeColor = 'lightgreen';
        } else if (result.total < 95) {
          result.grade = 'A';
          result.gradeColor = 'green';
        } else {
          result.grade = 'A+';
          result.gradeColor = 'purple';
        }
      }
    }
  };
  