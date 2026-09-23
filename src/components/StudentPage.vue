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
          <td><GradeBadge :grade="result.grade" /></td>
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
import GradeBadge from './ui/GradeBadge.vue';

export default {
  name: 'StudentPage',
  components: {
    GradeBadge
  },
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
  margin-top: var(--space-5);
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

th, td {
  border: 1px solid var(--color-border);
  padding: var(--space-3) var(--space-4);
  text-align: left;
  font-size: var(--font-size-sm);
}

th {
  background: var(--color-surface-alt);
  font-weight: 600;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: var(--font-size-xs);
}

select, input {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  box-sizing: border-box;
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}
select:focus, input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

button {
  margin-top: var(--space-4);
  margin-right: var(--space-3);
  padding: var(--space-2) var(--space-5);
  background-color: var(--color-primary);
  color: var(--color-text-on-primary);
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 500;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
}
button:hover {
  background-color: var(--color-primary-hover);
}
button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
