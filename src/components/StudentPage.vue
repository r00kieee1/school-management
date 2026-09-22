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
import { validationMixin } from '../mixins/validationMixin';
import { rankStudents } from '../utils/grading';

export default {
  mixins: [validationMixin],
  data() {
    return {
      student: null,
      results: [],
      subjects: [
        'Pre-Maths', 'Letter Readiness', 'Science', 'Social Studies',
        'Physical Education', 'Art', 'Number Readiness', 'Picture Talk',
        'Colouring', 'Hand Writing'
      ]
    };
  },
  computed: {
    sectionName() { return this.$route.params.sectionName; },
    className() { return this.$route.params.className; },
    studentId() { return Number(this.$route.params.studentId); },
  },
  async created() {
    await this.getStudentDetails();
  },
  watch: {
    studentId: {
      handler() { this.getStudentDetails(); },
    },
  },
  methods: {
    async getStudentDetails() {
      this.student = null;
      this.results = [];
      this.student = await db.students.get(this.studentId);
      if (this.student) {
        const savedSubjects = Array.isArray(this.student.subjects) ? this.student.subjects : [];

        this.results = savedSubjects.length
        ? savedSubjects
        : [{ subject: '', testMark: null, examMark: null, total: 0, grade: '', gradeColor: '' }];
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

      const ranked = rankStudents(students);

      await Promise.all(ranked.map(s =>
        db.students.update(s.id, { position: s.position })
      ));
    }
  }
};
</script>

<style scoped>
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
