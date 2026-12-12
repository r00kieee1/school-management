<template>
  <div v-if="student" class="page">
    <StudentProfileCard :student="student" />

    <div class="scores-card">
      <div class="scores-header">
        <div>
          <h2 class="scores-title">Academic Scores & Grades</h2>
          <p class="scores-period">{{ periodLabel(period) }}</p>
        </div>
        <div class="scores-status">
          <span v-if="hasUnsaved" class="unsaved-badge">Unsaved changes</span>
          <span class="scores-count">{{ results.length }} Subjects Recorded</span>
        </div>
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
              <select v-model="result.subject" @change="handleSubjectChange(index)">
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
                @input="handleTestInput(index)" 
                :placeholder="result.subject ? ABSENT_LABEL : 'Test Mark'" 
                :disabled="!result.subject" 
              />
            </td>
            <td>
              <input 
                type="number" 
                v-model.number="result.examMark" 
                @input="handleExamInput(index)" 
                :placeholder="result.subject ? ABSENT_LABEL : 'Exam Mark'" 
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
        <button @click="addRow" :disabled="results.length >= maxRows" class="btn-secondary">+ Add Subject</button>
        <button @click="saveScores" class="btn-primary">💾 Save Scores</button>
        <button @click="openReport" class="btn-secondary">🖨 Print Report Card</button>
        <button @click="handleExportCSV" class="btn-secondary">📥 Export CSV</button>
      </div>
      <p v-if="results.length >= maxRows" class="limit-note">{{ limitNote }}</p>
    </div>

    <!-- Printable Report Card Modal -->
    <ReportCard
      v-if="showReportModal"
      :student="student"
      :results="results"
      :period="period"
      :session="sessionSummary"
      @close="showReportModal = false"
    />

    <!-- Asked before unsaved marks would be lost -->
    <ConfirmDialog
      :visible="showUnsavedDialog"
      title="Unsaved marks"
      :message="`The marks for ${student.fullName || 'this student'} have changes that are not saved.`"
      confirm-text="Save"
      alt-text="Discard"
      cancel-text="Stay"
      type="info"
      @confirm="answerUnsaved('save')"
      @alt="answerUnsaved('discard')"
      @cancel="answerUnsaved('stay')"
    />
  </div>
  <div v-else class="page empty-state">
    <p>Student not found.</p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute, useRouter, onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router';
import db from '../db';
import { getTermResult, getSessionResults, saveTermResult } from '../data/results';
import { getSubjectLimits } from '../data/settings';
import { subjectLimitFor, DEFAULT_SECTION_LIMITS, FALLBACK_SUBJECT_LIMIT } from '../utils/subjectLimits';
import { usePeriod } from '../composables/usePeriod';
import { periodLabel, summarizeSession, type SessionSummary } from '../utils/terms';
import { showToast } from '../utils/toast';
import { getSubjectsForSection } from '../utils/subjects';
import { exportStudentCSV } from '../utils/export';
import { ABSENT_LABEL, isAbsent } from '../utils/grading';
import { useGrading, type SubjectResult } from '../composables/useGrading';
import GradeBadge from './ui/GradeBadge.vue';
import StudentProfileCard, { type StudentProfile } from './ui/StudentProfileCard.vue';
import ReportCard from './ui/ReportCard.vue';
import ConfirmDialog from './ui/ConfirmDialog.vue';

const route = useRoute();
const router = useRouter();
const { validateTestMark, validateExamMark, calculateTotalAndGrade } = useGrading();
const { period, ready, guardPeriodChange } = usePeriod();

const sectionName = computed<string>(() => (route.params.sectionName as string) || '');
const className = computed<string>(() => (route.params.className as string) || '');
const studentId = computed<number>(() => Number(route.params.studentId));

const student = ref<StudentProfile | null>(null);
const results = ref<SubjectResult[]>([]);
const showReportModal = ref<boolean>(false);
const sessionSummary = ref<SessionSummary | null>(null);

const subjects = computed<string[]>(() => {
  return getSubjectsForSection(sectionName.value);
});

// The most subjects this student can have: the limit the school set for the
// class or its section.
const subjectLimit = ref<number>(DEFAULT_SECTION_LIMITS[sectionName.value] ?? FALLBACK_SUBJECT_LIMIT);

// A subject cannot be picked twice, so there is also never room for more
// rows than the section has subjects.
const maxRows = computed<number>(() => Math.min(subjectLimit.value, subjects.value.length));

const limitNote = computed<string>(() => {
  if (results.value.length > subjectLimit.value) {
    return `${className.value} now takes up to ${subjectLimit.value} subjects. The subjects already here are kept.`;
  }
  if (subjects.value.length < subjectLimit.value) {
    return `Every ${sectionName.value} subject is already listed.`;
  }
  return `${className.value} takes up to ${subjectLimit.value} subjects. The limit can be changed in Settings.`;
});

// What would be saved, as text: the rows that name a subject, with their
// marks. A row with no subject yet holds nothing to lose.
function snapshot(rows: SubjectResult[]): string {
  return JSON.stringify(
    rows
      .filter(r => Boolean(r.subject))
      .map(r => [r.subject, isAbsent(r.testMark) ? null : r.testMark, isAbsent(r.examMark) ? null : r.examMark])
  );
}

const savedSnapshot = ref<string>(snapshot([]));
const hasUnsaved = computed<boolean>(() => student.value !== null && snapshot(results.value) !== savedSnapshot.value);

type UnsavedChoice = 'save' | 'discard' | 'stay';
const showUnsavedDialog = ref<boolean>(false);
let resolveUnsaved: ((choice: UnsavedChoice) => void) | null = null;

function askUnsaved(): Promise<UnsavedChoice> {
  // Asked again while the dialog is already open: the earlier question stands.
  if (resolveUnsaved) return Promise.resolve('stay');
  showUnsavedDialog.value = true;
  return new Promise(resolve => {
    resolveUnsaved = resolve;
  });
}

function answerUnsaved(choice: UnsavedChoice): void {
  showUnsavedDialog.value = false;
  const resolve = resolveUnsaved;
  resolveUnsaved = null;
  resolve?.(choice);
}

// Whether it is fine to move away from the marks on screen: at once when
// nothing is unsaved, otherwise after asking. Saving that fails means staying.
async function canLeave(): Promise<boolean> {
  if (!hasUnsaved.value) return true;
  const choice = await askUnsaved();
  if (choice === 'stay') return false;
  if (choice === 'save') return saveScores();
  savedSnapshot.value = snapshot(results.value);
  return true;
}

function warnBeforeUnload(event: BeforeUnloadEvent): void {
  if (!hasUnsaved.value) return;
  event.preventDefault();
  event.returnValue = '';
}

onBeforeRouteLeave(canLeave);
onBeforeRouteUpdate(canLeave);
const stopGuardingPeriod = guardPeriodChange(canLeave);
window.addEventListener('beforeunload', warnBeforeUnload);

onUnmounted(() => {
  stopGuardingPeriod();
  window.removeEventListener('beforeunload', warnBeforeUnload);
  answerUnsaved('stay');
});

onMounted(async () => {
  await getStudentDetails();
});

watch([studentId, sectionName, className, period], async () => {
  await getStudentDetails();
});

async function getStudentDetails(): Promise<void> {
  student.value = null;
  results.value = [];
  if (!studentId.value) return;

  const found = await (db as any).students.get(studentId.value);
  if (found) {
    // Opened under a class the student is not in: go to the student's own
    // address, so scores are never read or saved against the wrong class.
    if (found.section !== sectionName.value || found.class !== className.value) {
      await router.replace(`/student/${found.section}/${found.class}/${found.id}`);
      return;
    }
    await ready;
    subjectLimit.value = subjectLimitFor(await getSubjectLimits(), sectionName.value, className.value);
    const saved = await getTermResult(studentId.value, period.value);
    student.value = { ...found, position: saved?.position };
    const savedSubjects = (saved?.subjects || []).map(s => ({ ...s })) as SubjectResult[];

    results.value = savedSubjects.length > 0
      ? savedSubjects
      : [{ subject: '', testMark: null, examMark: null, total: 0, grade: '', gradeColor: '' }];
    savedSnapshot.value = snapshot(results.value);
  }
}

function handleTestInput(index: number): void {
  validateTestMark(results.value, index);
}

function handleExamInput(index: number): void {
  validateExamMark(results.value, index);
}

// A subject with nothing typed yet is absent for both, so it grades at once.
function handleSubjectChange(index: number): void {
  calculateTotalAndGrade(results.value, index);
}

function addRow(): void {
  if (results.value.length < maxRows.value) {
    results.value.push({ subject: '', testMark: null, examMark: null, total: 0, grade: '', gradeColor: '' });
  }
}

function removeRow(index: number): void {
  if (results.value.length <= 1) {
    results.value = [{ subject: '', testMark: null, examMark: null, total: 0, grade: '', gradeColor: '' }];
  } else {
    results.value.splice(index, 1);
  }
}

function isSubjectSelected(subject: string, currentIndex: number): boolean {
  return results.value.some((res, idx) => idx !== currentIndex && res.subject === subject);
}

// Resolves to whether the scores were saved.
async function saveScores(): Promise<boolean> {
  // A blank mark is allowed: it records that the student was absent.
  if (results.value.some(r => !r.subject)) {
    showToast('Please pick a subject for every row before saving.', 'error');
    return false;
  }
  results.value.forEach((_, index) => {
    validateTestMark(results.value, index);
    validateExamMark(results.value, index);
  });

  if (student.value && studentId.value) {
    try {
      await saveTermResult(
        { id: studentId.value, section: sectionName.value, class: className.value },
        period.value,
        results.value
      );
      await getStudentDetails();
      showToast('Academic scores saved successfully!', 'success');
      return true;
    } catch (err) {
      console.error('Failed to save scores:', err);
      showToast('Failed to save scores. Please try again.', 'error');
    }
  }
  return false;
}

// The report card sums up the session from the saved terms, with the scores
// on screen standing in for the term in use.
async function openReport(): Promise<void> {
  try {
    const saved = await getSessionResults(studentId.value, period.value.session);
    const otherTerms = saved.filter(row => row.term !== period.value.term);
    sessionSummary.value = summarizeSession([
      ...otherTerms,
      { term: period.value.term, subjects: results.value },
    ]);
  } catch (err) {
    console.error('Failed to load the session summary:', err);
    sessionSummary.value = null;
  }
  showReportModal.value = true;
}

function handleExportCSV(): void {
  if (!student.value) return;
  try {
    exportStudentCSV(student.value, results.value, period.value);
    showToast('Academic report exported to CSV successfully!', 'success');
  } catch (err) {
    console.error('Failed to export CSV:', err);
    showToast('Failed to export CSV.', 'error');
  }
}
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

.scores-period {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: var(--space-1) 0 0;
}

.scores-status {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.unsaved-badge {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: #92400E;
  background: var(--color-warning-bg);
  padding: 3px 10px;
  border-radius: var(--radius-full);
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
  flex-wrap: wrap;
}

.limit-note {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin: var(--space-3) 0 0;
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
