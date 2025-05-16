<template>
  <div v-if="student">
    <h1>{{ student.fullName }}</h1>
    <table>
      <thead>
        <tr>
          <th>Subject</th>
          <th>Test Mark (Max 40)</th>
          <th>Exam Mark (Max 60)</th>
          <th>Total</th>
          <th>Grade</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(result, index) in results" :key="index">
          <td>
            <select v-model="result.subject">
              <option disabled value="">Select a subject</option>
              <option v-for="subject in subjects" :key="subject">{{ subject }}</option>
            </select>
          </td>
          <td>
            <input 
              type="number" 
              v-model.number="result.testMark" 
              @input="validateTestMark(index)" 
              placeholder="Test Mark" 
              :disabled="!result.subject" 
            />
          </td>
          <td>
            <input 
              type="number" 
              v-model.number="result.examMark" 
              @input="validateExamMark(index)" 
              placeholder="Exam Mark" 
              :disabled="!result.subject" 
            />
          </td>
          <td>{{ result.total }}</td>
          <td :style="{ color: result.gradeColor }">{{ result.grade }}</td>
        </tr>
      </tbody>
    </table>
    <button @click="addRow" :disabled="results.length >= 10">Add Subject</button>
    <button @click="saveScores">Save Scores</button>
  </div>
  <div v-else>
    <p>Student not found.</p>
  </div>
</template>

<script>
import db from '../db';

export default {
  data() {
    return {
      sectionName: this.$route.params.sectionName,
      className: this.$route.params.className,
      studentId: this.$route.params.studentId,
      student: null,
      results: [],
      subjects: [
        'Pre-Maths', 'Letter Readiness', 'Science', 'Social Studies',
        'Physical Education', 'Art', 'Number Readiness', 'Picture Talk',
        'Colouring', 'Hand Writing'
      ]
    };
  },
  async created() {
    await this.getStudentDetails();
  },
  methods: {
    async getStudentDetails() {
      this.student = await db.students.get(Number(this.studentId));
      if (this.student) {
        const savedSubjects = Array.isArray(this.student.subjects) ? this.student.subjects : [];

        this.results = savedSubjects.length
        ? savedSubjects
        : [{ subject: '', testMark: null, examMark: null, total: 0, grade: '', gradeColor: '' }];
      }
    },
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
    },
    addRow() {
      if (this.results.length < 10) {
        this.results.push({ subject: '', testMark: null, examMark: null, total: 0, grade: '', gradeColor: '' });
      }
    },
    async saveScores() {
      // Validate inputs
      const invalidEntry = this.results.some(result => !result.subject || result.testMark === null || result.examMark === null);
      if (invalidEntry) {
        alert('Please enter correct data for all fields before saving.');
        return;
      }

      if (this.student) {
        await db.students.update(this.studentId, { subjects: this.results });
        await this.calculatePositions();
      }
    },
    async calculatePositions() {
      const students = await db.students
        .where({ section: this.sectionName, class: this.className })
        .toArray();
      
      students.forEach(student => {
        student.totalScore = student.subjects.reduce((sum, subj) => sum + subj.total, 0);
      });
      
      students.sort((a, b) => b.totalScore - a.totalScore);
      
      students.forEach((student, index) => {
        student.position = index + 1;
      });
      
      await Promise.all(students.map(student => 
        db.students.update(student.id, { position: student.position })
      ));
    }
  }
};
</script>

<style>
table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
}

th, td {
  border: 1px solid #ccc;
  padding: 10px;
  text-align: left;
}

select, input {
  width: 100%;
  padding: 5px;
  box-sizing: border-box;
}

button {
  margin-top: 20px;
  padding: 10px 20px;
  background-color: #42b983;
  color: white;
  border: none;
  cursor: pointer;
}

button:hover {
  background-color: #35966d;
}
</style>
