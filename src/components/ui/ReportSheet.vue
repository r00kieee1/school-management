<!-- One student's report card for a term, as it prints. It has no window of
     its own: ReportCard shows one in a dialog. -->
<template>
  <div class="report-sheet">
    <!-- School Header -->
    <div class="school-header">
      <div class="school-logo-wrap" v-if="school.logoUrl">
        <img :src="school.logoUrl" :alt="school.name || 'School Logo'" class="school-logo-img" />
      </div>
      <div class="school-text">
        <h1 class="school-name">{{ school.name || 'School Management System' }}</h1>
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
        <p v-if="period"><strong>Term:</strong> {{ termLabel(period.term) }}</p>
      </div>
    </div>

    <!-- Scores Table -->
    <table class="report-table">
      <thead>
        <tr>
          <th class="col-index" style="width: 40px; text-align: center;">#</th>
          <th>Subject</th>
          <th style="width: 100px; text-align: center;">Test (40)</th>
          <th style="width: 100px; text-align: center;">Exam (60)</th>
          <th style="width: 100px; text-align: center;">Total (100)</th>
          <th style="width: 70px; text-align: center;">Grade</th>
          <th style="width: 100px;">Remarks</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, idx) in validResults" :key="idx">
          <td class="col-index" style="text-align: center;">{{ idx + 1 }}</td>
          <td class="font-medium">{{ row.subject }}</td>
          <td style="text-align: center;">{{ markLabel(row.testMark) }}</td>
          <td style="text-align: center;">{{ markLabel(row.examMark) }}</td>
          <td style="text-align: center; font-weight: 700;">{{ row.total }}</td>
          <td style="text-align: center; font-weight: 700;">{{ row.grade }}</td>
          <td>{{ remarkOf(row) }}</td>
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
        <span class="summary-val">{{ grandTotal }} <span class="summary-out-of">out of {{ maxTotal }}</span></span>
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
            <th style="width: 120px; text-align: center;">Total</th>
            <th style="width: 100px; text-align: center;">Average</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in session.terms" :key="row.term">
            <td class="font-medium">{{ termLabel(row.term) }}</td>
            <td style="text-align: center;">{{ row.subjects }}</td>
            <td style="text-align: center;">{{ row.total }} / {{ row.subjects * MAX_SUBJECT_TOTAL }}</td>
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
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { termLabel, type Period, type SessionSummary } from '../../utils/terms';
import { markLabel, remarkFor, isAbsent, ABSENT_LABEL, MAX_SUBJECT_TOTAL } from '../../utils/grading';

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

// What the sheet needs of the school's settings.
export interface ReportSchool {
  name: string;
  logoUrl: string;
}

const props = withDefaults(defineProps<{
  student: ReportStudent | null;
  results: ReportResult[];
  period?: Period | null;
  session?: SessionSummary | null;
  school?: ReportSchool;
}>(), {
  student: null,
  results: () => [],
  period: null,
  session: null,
  school: () => ({ name: '', logoUrl: '' })
});

const validResults = computed<ReportResult[]>(() => {
  return props.results.filter(r => Boolean(r.subject));
});

const grandTotal = computed<number>(() => {
  return validResults.value.reduce((sum, r) => sum + (r.total || 0), 0);
});

// What the term total is out of: every subject is marked out of 100.
const maxTotal = computed<number>(() => validResults.value.length * MAX_SUBJECT_TOTAL);

// A subject the student sat neither part of is "Absent", not a fail.
function remarkOf(row: ReportResult): string {
  if (isAbsent(row.testMark) && isAbsent(row.examMark)) return ABSENT_LABEL;
  return remarkFor(row.grade);
}

const averageScore = computed<string>(() => {
  if (validResults.value.length === 0) return '0.00';
  return (grandTotal.value / validResults.value.length).toFixed(2);
});
</script>

<style scoped>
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
  /* A border, not a background: printers leave backgrounds out. */
  border-top: 3px solid #2563EB;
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

.summary-out-of {
  font-size: 0.8rem;
  font-weight: 600;
  color: #6B7280;
  white-space: nowrap;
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
  border-top: 1px solid #94A3B8;
  margin-bottom: 8px;
}

/* On a phone screen the sheet narrows to fit: less padding, columns as wide
   as what is in them, and the student's details in one column. Screen only,
   so printing from a phone still gives the A4 sheet. */
@media screen and (max-width: 640px) {
  .report-sheet {
    padding: var(--space-4);
  }

  .school-name {
    font-size: 1.25rem;
  }

  .report-subtitle {
    font-size: 0.75rem;
  }

  .student-meta-grid {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .report-table {
    font-size: 0.8rem;
  }

  .report-table th,
  .report-table td {
    padding: 6px 4px;
    /* The headings carry fixed desktop widths. */
    width: auto !important;
  }

  .report-table th {
    font-size: 0.65rem;
    letter-spacing: 0;
  }

  /* With Remarks there are seven columns: the row numbers make way, and a
     long subject name wraps. */
  .col-index {
    display: none;
  }

  .report-table td {
    overflow-wrap: anywhere;
  }

  .summary-box {
    padding: var(--space-3) var(--space-2);
    gap: var(--space-2);
    text-align: center;
  }

  .summary-label {
    font-size: 0.65rem;
  }

  .summary-val {
    font-size: 1.1rem;
  }

  .signatures-row {
    padding: 0;
    gap: var(--space-4);
  }

  .sig-block {
    width: auto;
    flex: 1;
    text-align: center;
  }
}

/* On paper the sheet is drawn tighter, so a student's report card fits one
   A4 page even with every subject and a full session summary. */
@media print {
  .report-sheet {
    padding: 0 !important;
    page: report-card;
  }

  .school-header {
    margin-bottom: 8px;
  }

  .school-logo-wrap {
    width: 52px;
    height: 52px;
  }

  .school-name {
    font-size: 1.35rem;
  }

  .report-subtitle {
    font-size: 0.75rem;
  }

  .divider-line {
    margin-bottom: 12px;
  }

  .student-meta-grid {
    padding: 8px 14px;
    margin-bottom: 12px;
    font-size: 0.8rem;
  }

  .student-meta-grid p {
    margin: 2px 0;
  }

  .report-table {
    margin-bottom: 12px;
    font-size: 0.8rem;
  }

  .report-table th,
  .report-table td {
    padding: 4px 8px;
  }

  .report-table th {
    font-size: 0.7rem;
  }

  .report-table tr,
  .summary-box,
  .session-box,
  .signatures-row {
    break-inside: avoid;
  }

  .summary-box {
    padding: 8px;
    margin-bottom: 12px;
  }

  .summary-val {
    font-size: 1.1rem;
    margin-top: 2px;
  }

  .session-box {
    margin-top: 12px;
  }

  /* Room to sign above the line. */
  .signatures-row {
    margin-top: 44px;
  }
}
</style>

<!-- Not scoped: a page size cannot be. -->
<style>
@page report-card {
  size: A4 portrait;
  margin: 10mm;
}
</style>
