<template>
  <div v-if="student" class="page">
    <StudentProfileCard :student="student" />

    <div class="scores-card">
      <div class="scores-header">
        <h2 class="scores-title">Academic Scores & Grades</h2>
        <span class="scores-count">{{ results.length }} Subjects Recorded</span>
      </div>

      <table>
        <thead>
          <tr>
            <th>Subject</th>
            <th>Test Mark (Max 40)</th>
            <th>Exam Mark (Max 60)</th>
            <th>Total</th>
            <th>Grade</th>
            <th style="width: 60px; text-align: center;">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(result, index) in results" :key="index">
            <td>
              <select v-model="result.subject">
                <option disabled value="">Select a subject</option>
                <option
                  v-for="subject in subjects"
                  :key="subject"
                  :value="subject"
                  :disabled="isSubjectSelected(subject, index)"
                >
                  {{ subject }}{{ isSubjectSelected(subject, index) ? ' (Selected)' : '' }}
                </option>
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
            <td style="text-align: center;">
              <button
                type="button"
                class="btn-remove-row"
                @click="removeRow(index)"
                title="Remove subject row"
                aria-label="Remove subject row"
              >
                ✕
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="actions-row">
        <button @click="addRow" :disabled="results.length >= 10" class="btn-secondary">+ Add Subject</button>
        <button @click="saveScores" class="btn-primary">💾 Save Scores</button>
        <button @click="showReportModal = true" class="btn-secondary">🖨 Print Report Card</button>
        <button @click="handleExportCSV" class="btn-secondary">📥 Export CSV</button>
      </div>
    </div>

    <!-- Printable Report Card Modal -->
    <ReportCard
      v-if="showReportModal"
      :student="student"
      :results="results"
      @close="showReportModal = false"
    />
  </div>
  <div v-else class="page empty-state">
    <p>Student not found.</p>
  </div>
</template>

<script>
import db from '../db';
import { validationMixin } from '../mixins/validationMixin';
import { rankStudents } from '../utils/grading';
import { showToast } from '../utils/toast';
import { getSubjectsForSection } from '../utils/subjects';
import { exportStudentCSV } from '../utils/export';
import GradeBadge from './ui/GradeBadge.vue';
import StudentProfileCard from './ui/StudentProfileCard.vue';
import ReportCard from './ui/ReportCard.vue';

export default {
  name: 'StudentPage',
  components: {
    GradeBadge,
    StudentProfileCard,
    ReportCard
  },
  mixins: [validationMixin],
  data() {
    return {
      student: null,
      results: [],
      showReportModal: false
    };
  },
  computed: {
    sectionName() { return this.$route.params.sectionName; },
    className() { return this.$route.params.className; },
    studentId() { return Number(this.$route.params.studentId); },
    subjects() {
      return getSubjectsForSection(this.sectionName);
    }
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
    removeRow(index) {
      if (this.results.length <= 1) {
        this.results = [{ subject: '', testMark: null, examMark: null, total: 0, grade: '', gradeColor: '' }];
      } else {
        this.results.splice(index, 1);
      }
    },
    isSubjectSelected(subject, currentIndex) {
      return this.results.some((res, idx) => idx !== currentIndex && res.subject === subject);
    },
    async saveScores() {
      // Validate inputs
      const invalidEntry = this.results.some(result => !result.subject || result.testMark === null || result.examMark === null);
      if (invalidEntry) {
        showToast('Please enter correct data for all fields before saving.', 'error');
        return;
      }

      if (this.student) {
        try {
          await db.students.update(this.studentId, { subjects: this.results });
          await this.calculatePositions();
          await this.getStudentDetails();
          showToast('Academic scores saved successfully!', 'success');
        } catch (err) {
          console.error('Failed to save scores:', err);
          showToast('Failed to save scores. Please try again.', 'error');
        }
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
    },
    handleExportCSV() {
      if (!this.student) return;
      try {
        exportStudentCSV(this.student, this.results);
        showToast('Academic report exported to CSV successfully!', 'success');
      } catch (err) {
        console.error('Failed to export CSV:', err);
        showToast('Failed to export CSV.', 'error');
      }
    }
  }
};
</script>

<style scoped>
.scores-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-6);
  box-shadow: var(--shadow-sm);
}

.scores-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-4);
}

.scores-title {
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.scores-count {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  background: var(--color-bg);
  padding: 3px 10px;
  border-radius: var(--radius-full);
  border: 1px solid var(--color-border);
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: var(--space-3);
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--color-border);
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

.actions-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-5);
}

.btn-primary {
  padding: var(--space-2) var(--space-5);
  background-color: var(--color-primary);
  color: var(--color-text-on-primary);
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
}
.btn-primary:hover {
  background-color: var(--color-primary-hover);
}

.btn-secondary {
  padding: var(--space-2) var(--space-5);
  background-color: var(--color-surface-alt);
  color: var(--color-text);
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast), border-color var(--transition-fast);
}
.btn-secondary:hover {
  background-color: var(--color-border);
}

button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-remove-row {
  background: transparent;
  color: var(--color-text-muted);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: 4px 8px;
  cursor: pointer;
  font-size: var(--font-size-xs);
  transition: all var(--transition-fast);
}
.btn-remove-row:hover {
  background: #FEE2E2;
  color: var(--color-danger);
  border-color: #FECACA;
}

.empty-state {
  text-align: center;
  padding: var(--space-10);
  color: var(--color-text-muted);
}
</style>
