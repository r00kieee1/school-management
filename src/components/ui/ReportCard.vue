<template>
  <div class="report-card-modal-overlay" @click.self="emit('close')">
    <div
      ref="dialog"
      class="report-card-modal"
      role="dialog"
      aria-modal="true"
      :aria-label="`Report card${student?.fullName ? ' for ' + student.fullName : ''}`"
      tabindex="-1"
      @keydown="onKeydown"
    >
      <div class="modal-actions-bar no-print">
        <button class="btn btn-primary btn-print" data-autofocus @click="printReport">🖨 Print Report Card</button>
        <button class="btn btn-ghost-danger btn-icon btn-close" aria-label="Close" @click="emit('close')"><span aria-hidden="true">&times;</span></button>
      </div>

      <!-- Printable Report Sheet -->
      <div class="report-sheet">
        <!-- School Header -->
        <div class="school-header">
          <div class="school-logo-wrap" v-if="schoolSettings.logoUrl">
            <img :src="schoolSettings.logoUrl" :alt="schoolSettings.name || 'School Logo'" class="school-logo-img" />
          </div>
          <div class="school-text">
            <h1 class="school-name">{{ schoolSettings.name || 'School Management System' }}</h1>
            <p class="report-subtitle">Official Student Academic Progress Report</p>
          </div>
        </div>

        <div class="divider-line"></div>

        <!-- Student Info Header -->
        <div class="student-meta-grid" v-if="student">
          <div class="meta-col">
            <p><strong>Student Name:</strong> {{ student.fullName }}</p>
            <p><strong>Section:</strong> {{ student.section }}</p>
            <p><strong>Class:</strong> {{ student.class }}</p>
            <p v-if="period"><strong>Session:</strong> {{ period.session }}</p>
          </div>
          <div class="meta-col">
            <p><strong>Class Position:</strong> <span class="rank-highlight">{{ student.position ? '#' + student.position : 'N/A' }}</span></p>
            <p><strong>Gender:</strong> {{ student.gender || 'N/A' }}</p>
            <p><strong>Date of Birth:</strong> {{ student.dob || 'N/A' }}</p>
            <p v-if="period"><strong>Term:</strong> {{ termLabel(period.term) }}</p>
          </div>
        </div>

        <!-- Scores Table -->
        <table class="report-table">
          <thead>
            <tr>
              <th style="width: 40px; text-align: center;">#</th>
              <th>Subject</th>
              <th style="width: 100px; text-align: center;">Test (40)</th>
              <th style="width: 100px; text-align: center;">Exam (60)</th>
              <th style="width: 100px; text-align: center;">Total (100)</th>
              <th style="width: 80px; text-align: center;">Grade</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, idx) in validResults" :key="idx">
              <td style="text-align: center;">{{ idx + 1 }}</td>
              <td class="font-medium">{{ row.subject }}</td>
              <td style="text-align: center;">{{ markLabel(row.testMark) }}</td>
              <td style="text-align: center;">{{ markLabel(row.examMark) }}</td>
              <td style="text-align: center; font-weight: 700;">{{ row.total }}</td>
              <td style="text-align: center; font-weight: 700;">{{ row.grade }}</td>
            </tr>
          </tbody>
        </table>

        <!-- Summary Totals -->
        <div class="summary-box">
          <div class="summary-item">
            <span class="summary-label">Total Subjects</span>
            <span class="summary-val">{{ validResults.length }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Term Total</span>
            <span class="summary-val">{{ grandTotal }}</span>
          </div>
          <div class="summary-item">
            <span class="summary-label">Average Score</span>
            <span class="summary-val">{{ averageScore }}%</span>
          </div>
        </div>

        <!-- Session so far: shown once more than one term has scores -->
        <div class="session-box" v-if="session && session.terms.length > 1">
          <h2 class="session-title">Session Summary{{ period ? ' · ' + period.session : '' }}</h2>
          <table class="report-table session-table">
            <thead>
              <tr>
                <th>Term</th>
                <th style="width: 100px; text-align: center;">Subjects</th>
                <th style="width: 100px; text-align: center;">Total</th>
                <th style="width: 100px; text-align: center;">Average</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in session.terms" :key="row.term">
                <td class="font-medium">{{ termLabel(row.term) }}</td>
                <td style="text-align: center;">{{ row.subjects }}</td>
                <td style="text-align: center;">{{ row.total }}</td>
                <td style="text-align: center; font-weight: 700;">{{ row.average.toFixed(2) }}%</td>
              </tr>
              <tr class="session-average-row">
                <td colspan="3" class="font-medium">Session Average</td>
                <td style="text-align: center; font-weight: 700;">{{ (session.average ?? 0).toFixed(2) }}%</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Signatures Footer -->
        <div class="signatures-row">
          <div class="sig-block">
            <div class="sig-line"></div>
            <span>Class Teacher's Signature</span>
          </div>
          <div class="sig-block">
            <div class="sig-line"></div>
            <span>Principal's Signature & Stamp</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import db from '../../db';
import { termLabel, type Period, type SessionSummary } from '../../utils/terms';
import { markLabel } from '../../utils/grading';
import { useDialog } from '../../composables/useDialog';

export interface ReportStudent {
  fullName?: string;
  section?: string;
  class?: string;
  position?: number | string;
  gender?: string;
  dob?: string;
  [key: string]: any;
}

export interface ReportResult {
  subject?: string;
  testMark?: number | null;
  examMark?: number | null;
  total?: number | null;
  grade?: string;
  [key: string]: any;
}

const props = withDefaults(defineProps<{
  student: ReportStudent | null;
  results: ReportResult[];
  period?: Period | null;
  session?: SessionSummary | null;
}>(), {
  student: null,
  results: () => [],
  period: null,
  session: null
});

const emit = defineEmits<{
  (e: 'close'): void;
}>();

// The report card shows for as long as it is mounted.
const dialog = ref<HTMLElement | null>(null);
const { onKeydown } = useDialog(dialog, { close: () => emit('close') });

const schoolSettings = ref<{ name: string; logoUrl: string }>({
  name: '',
  logoUrl: ''
});

const validResults = computed<ReportResult[]>(() => {
  return props.results.filter(r => Boolean(r.subject));
});

const grandTotal = computed<number>(() => {
  return validResults.value.reduce((sum, r) => sum + (r.total || 0), 0);
});

const averageScore = computed<string>(() => {
  if (validResults.value.length === 0) return '0.00';
  return (grandTotal.value / validResults.value.length).toFixed(2);
});

onMounted(async () => {
  try {
    const settings = await db.schoolSettings.toArray();
    if (settings.length > 0) {
      schoolSettings.value = settings[0];
    }
  } catch (err) {
    console.error('Failed to load school settings for report card:', err);
  }
});

function printReport(): void {
  window.print();
}
</script>

<style scoped>
.report-card-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(4px);
  z-index: 2000;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: var(--space-6);
  overflow-y: auto;
}

.report-card-modal {
  background: #FFFFFF;
  border-radius: var(--radius-xl);
  max-width: 800px;
  width: 100%;
  box-shadow: var(--shadow-xl);
  overflow: hidden;
  margin: auto 0;
}

.modal-actions-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-3) var(--space-6);
  background: var(--color-surface-alt);
  border-bottom: 1px solid var(--color-border);
}

/* The close mark is a large ×. */
.btn-close {
  font-size: 1.5rem;
}

/* Report Sheet */
.report-sheet {
  padding: 40px;
  color: #1F2937;
  font-family: var(--font-body);
  background: #FFFFFF;
}

.school-header {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.school-logo-wrap {
  width: 64px;
  height: 64px;
  flex-shrink: 0;
}

.school-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.school-name {
  font-size: 1.6rem;
  font-weight: 800;
  color: #0F172A;
  margin: 0;
}

.report-subtitle {
  color: #64748B;
  font-size: 0.9rem;
  margin: 4px 0 0 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 600;
}

.divider-line {
  height: 3px;
  background: #2563EB;
  margin-bottom: 24px;
}

.student-meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  background: #F8FAFC;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 24px;
  font-size: 0.9rem;
}

.student-meta-grid p {
  margin: 4px 0;
}

.rank-highlight {
  font-weight: 800;
  color: #92400E;
  background: #FEF3C7;
  padding: 2px 8px;
  border-radius: 4px;
}

.report-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 24px;
  font-size: 0.9rem;
}

.report-table th, .report-table td {
  border: 1px solid #CBD5E1;
  padding: 10px 12px;
}

.report-table th {
  background: #F1F5F9;
  font-weight: 700;
  text-transform: uppercase;
  font-size: 0.8rem;
  color: #475569;
}

.font-medium {
  font-weight: 500;
}

.session-box {
  margin-top: var(--space-5);
}

.session-title {
  font-size: var(--font-size-sm);
  font-weight: 700;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin: 0 0 var(--space-2);
}

.session-average-row td {
  background: var(--color-surface-alt);
}

.summary-box {
  display: flex;
  justify-content: space-around;
  background: #F8FAFC;
  border: 1px solid #CBD5E1;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 40px;
}

.summary-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.summary-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  color: #64748B;
  font-weight: 600;
}

.summary-val {
  font-size: 1.3rem;
  font-weight: 800;
  color: #0F172A;
  margin-top: 4px;
}

.signatures-row {
  display: flex;
  justify-content: space-between;
  margin-top: 50px;
  padding: 0 20px;
}

.sig-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 200px;
  font-size: 0.8rem;
  color: #475569;
}

.sig-line {
  width: 100%;
  height: 1px;
  background: #94A3B8;
  margin-bottom: 8px;
}

/* Print Styles */
@media print {
  .no-print {
    display: none !important;
  }

  .report-card-modal-overlay {
    position: static !important;
    background: transparent !important;
    padding: 0 !important;
  }

  .report-card-modal {
    max-width: 100% !important;
    box-shadow: none !important;
    border-radius: 0 !important;
  }

  .report-sheet {
    padding: 0 !important;
  }
}
</style>

<!-- Not scoped: while the report card is open, printing shows the report card
     alone, without the page it was opened from. -->
<style>
@media print {
  body:has(.report-card-modal-overlay) * {
    visibility: hidden !important;
  }

  body:has(.report-card-modal-overlay) .report-card-modal,
  body:has(.report-card-modal-overlay) .report-card-modal * {
    visibility: visible !important;
  }

  body:has(.report-card-modal-overlay) .report-card-modal-overlay {
    position: absolute !important;
    inset: 0 auto auto 0 !important;
    width: 100% !important;
    display: block !important;
  }

  body:has(.report-card-modal-overlay) .report-card-modal {
    max-height: none !important;
    overflow: visible !important;
  }
}
</style>
