<template>
  <div class="page broadsheet-page">
    <div class="broadsheet-header">
      <div>
        <h1 class="page-title">{{ className }} Broadsheet</h1>
        <p class="broadsheet-subtitle">{{ sectionName }} Section &bull; {{ periodLabel(period) }}</p>
      </div>
      <div v-if="hasScores" class="broadsheet-actions no-print">
        <button type="button" class="btn btn-secondary" @click="exportCsv">📥 Export CSV</button>
        <button type="button" class="btn btn-primary" @click="printSheet">🖨 Print</button>
      </div>
    </div>

    <div v-if="loadError" class="card broadsheet-empty" role="alert">
      <p>The broadsheet could not be loaded. Please reload the page.</p>
    </div>

    <template v-else-if="loaded">
      <div v-if="sheet.rows.length === 0" class="card broadsheet-empty">
        <p>{{ className }} has no students yet.</p>
        <router-link :to="classPath" class="btn btn-secondary">Back to {{ className }}</router-link>
      </div>

      <div v-else-if="!hasScores" class="card broadsheet-empty">
        <p>No scores have been saved for {{ className }} in {{ periodLabel(period) }}.</p>
        <router-link :to="classPath" class="btn btn-secondary">Back to {{ className }}</router-link>
      </div>

      <!-- A wide class scrolls sideways; tabindex lets the keyboard scroll it. -->
      <div
        v-else
        class="broadsheet-scroll"
        role="region"
        :aria-label="`${className} broadsheet, ${periodLabel(period)}`"
        tabindex="0"
      >
        <table class="broadsheet-table">
          <thead>
            <tr>
              <th scope="col" class="col-number">#</th>
              <th scope="col" class="col-name">Student</th>
              <th v-for="subject in sheet.subjects" :key="subject" scope="col" class="col-subject">{{ subject }}</th>
              <th scope="col" class="col-summary">Total</th>
              <th scope="col" class="col-summary">Average</th>
              <th scope="col" class="col-summary">Position</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in sheet.rows" :key="row.studentId">
              <td class="col-number">{{ index + 1 }}</td>
              <th scope="row" class="col-name">
                <router-link :to="`/student/${sectionName}/${className}/${row.studentId}`">{{ row.fullName }}</router-link>
              </th>
              <td
                v-for="(cell, column) in row.cells"
                :key="sheet.subjects[column]"
                :class="{ 'cell-absent': cell?.absent, 'cell-none': !cell }"
              >{{ cellLabel(cell) }}</td>
              <td class="col-summary">{{ rowSummaryLabels(row).total }}</td>
              <td class="col-summary">{{ rowSummaryLabels(row).average }}</td>
              <td class="col-summary col-position">{{ rowSummaryLabels(row).position }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-if="hasScores" class="broadsheet-note">
        Each subject is out of 100. "{{ ABSENT_LABEL }}" means neither the test nor the exam was sat; it counts as 0.
        "{{ NOT_TAKEN_LABEL }}" means the student does not take the subject.
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getClassMembers } from '../data/students';
import { getClassResults } from '../data/results';
import { usePeriod } from '../composables/usePeriod';
import { periodLabel } from '../utils/terms';
import { ABSENT_LABEL } from '../utils/grading';
import { getSubjectsForSection } from '../utils/subjects';
import { exportBroadsheetCSV } from '../utils/export';
import { showToast } from '../utils/toast';
import { buildBroadsheet, cellLabel, rowSummaryLabels, NOT_TAKEN_LABEL, type Broadsheet } from '../utils/broadsheet';

const route = useRoute();
const { period, ready } = usePeriod();

const sectionName = computed<string>(() => (route.params.sectionName as string) || '');
const className = computed<string>(() => (route.params.className as string) || '');
const classPath = computed<string>(() => `/class/${sectionName.value}/${className.value}`);

const sheet = ref<Broadsheet>({ subjects: [], rows: [] });
const loaded = ref<boolean>(false);
const loadError = ref<boolean>(false);

const hasScores = computed<boolean>(() => sheet.value.subjects.length > 0);

async function load(): Promise<void> {
  try {
    await ready;
    const cls = { section: sectionName.value, class: className.value };
    const [students, results] = await Promise.all([
      getClassMembers(cls, period.value),
      getClassResults(cls, period.value),
    ]);
    sheet.value = buildBroadsheet(students, results, getSubjectsForSection(cls.section));
    loadError.value = false;
  } catch (err) {
    console.error('Failed to load the broadsheet:', err);
    loadError.value = true;
  } finally {
    loaded.value = true;
  }
}

// The broadsheet follows the class in the address and the term in use.
watch([sectionName, className, period], load, { immediate: true });

function exportCsv(): void {
  exportBroadsheetCSV(sheet.value, { section: sectionName.value, class: className.value }, period.value);
  showToast('Broadsheet exported as CSV.', 'success');
}

function printSheet(): void {
  window.print();
}
</script>

<style scoped>
/* Wider than the other pages, so a class's subjects and its totals fit side
   by side on a laptop screen. */
.broadsheet-page {
  max-width: 1400px;
}

.broadsheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  flex-wrap: wrap;
  margin-bottom: var(--space-6);
}

.broadsheet-header .page-title {
  margin-bottom: var(--space-1);
}

.broadsheet-subtitle {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  margin: 0;
}

.broadsheet-actions {
  display: flex;
  gap: var(--space-3);
}

.broadsheet-empty {
  text-align: center;
  padding: var(--space-10) var(--space-6);
  color: var(--color-text-muted);
}

.broadsheet-empty p {
  margin: 0 0 var(--space-4);
}

.broadsheet-scroll {
  overflow-x: auto;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

.broadsheet-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.broadsheet-table th,
.broadsheet-table td {
  padding: var(--space-2);
  border-bottom: 1px solid var(--color-border);
  text-align: center;
  white-space: nowrap;
}

.broadsheet-table tbody tr:last-child th,
.broadsheet-table tbody tr:last-child td {
  border-bottom: none;
}

.broadsheet-table thead th {
  background: var(--color-surface-alt);
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-weight: 600;
  vertical-align: bottom;
}

/* Subject names can be long: let them wrap so the columns stay narrow. */
.broadsheet-table .col-subject {
  white-space: normal;
  max-width: 6.5rem;
}

/* The student's name stays in view while the subjects scroll. */
.broadsheet-table .col-name {
  position: sticky;
  left: 0;
  z-index: 1;
  text-align: left;
  font-weight: 600;
  padding-left: var(--space-3);
  padding-right: var(--space-3);
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
}

.broadsheet-table thead .col-name {
  background: var(--color-surface-alt);
}

.broadsheet-table .col-number {
  color: var(--color-text-muted);
  width: 2.5rem;
}

.broadsheet-table td.col-summary {
  font-weight: 600;
  background: var(--color-surface-alt);
}

.broadsheet-table .col-position {
  color: var(--color-primary);
}

.cell-absent {
  color: var(--color-danger);
  font-weight: 600;
}

.cell-none {
  color: var(--color-text-muted);
}

.broadsheet-note {
  margin-top: var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}

/* On a phone the pinned name column is kept narrow, with long names on two
   lines, so most of the screen is left for the marks. */
@media screen and (max-width: 640px) {
  .broadsheet-table .col-name {
    min-width: 7rem;
    max-width: 8rem;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .broadsheet-table .col-number {
    width: auto;
    padding-left: var(--space-1);
    padding-right: var(--space-1);
  }

  .broadsheet-actions {
    width: 100%;
  }

  .broadsheet-actions .btn {
    flex: 1;
  }
}

@media print {
  .no-print {
    display: none !important;
  }

  .broadsheet-page {
    /* A broadsheet is wide: it prints on its side. */
    page: broadsheet;
    max-width: none;
    padding: 0;
  }

  .broadsheet-scroll {
    overflow: visible;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }

  .broadsheet-table {
    font-size: 9pt;
    border-collapse: collapse;
  }

  .broadsheet-table th,
  .broadsheet-table td,
  .broadsheet-table tbody tr:last-child th,
  .broadsheet-table tbody tr:last-child td {
    padding: 3pt 4pt;
    border: 0.5pt solid #000;
    color: #000 !important;
    background: none !important;
  }

  .broadsheet-table .col-name {
    position: static;
  }

  .broadsheet-table a {
    color: #000;
    text-decoration: none;
  }

  .broadsheet-note {
    color: #000;
  }

  /* A student's row is never split across two pages. */
  .broadsheet-table tr {
    break-inside: avoid;
  }

  .broadsheet-table thead {
    display: table-header-group;
  }
}
</style>

<!-- Not scoped: the page size, and hiding the app's header, are outside this
     component. -->
<style>
@page broadsheet {
  size: A4 landscape;
  margin: 12mm;
}

@media print {
  body:has(.broadsheet-page) .app-header {
    display: none !important;
  }

  body:has(.broadsheet-page) .app-main {
    padding: 0 !important;
  }
}
</style>
