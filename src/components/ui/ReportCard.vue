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

      <ReportSheet :student="student" :results="results" :period="period" :session="session" :school="schoolSettings" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import db from '../../db';
import type { Period, SessionSummary } from '../../utils/terms';
import ReportSheet, { type ReportStudent, type ReportResult, type ReportSchool } from './ReportSheet.vue';
import { useDialog } from '../../composables/useDialog';

export type { ReportStudent, ReportResult } from './ReportSheet.vue';

withDefaults(defineProps<{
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

const schoolSettings = ref<ReportSchool>({
  name: '',
  logoUrl: ''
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

/* On a phone the window uses nearly the whole screen. */
@media screen and (max-width: 640px) {
  .report-card-modal-overlay {
    padding: var(--space-2);
  }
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
}
</style>

<!-- Not scoped: while the report card is open, printing shows the report card
     alone, without the page it was opened from. -->
<style>
@media print {
  /* Everything that is not the report card and does not hold it is taken off
     the paper altogether. Hiding it would still leave its height behind, and
     with it a blank second page. */
  body:has(.report-card-modal-overlay) *:not(:has(.report-card-modal-overlay)):not(.report-card-modal-overlay):not(.report-card-modal-overlay *) {
    display: none !important;
  }

  /* What holds the report card adds no space of its own around it. */
  body:has(.report-card-modal-overlay) :has(.report-card-modal-overlay) {
    max-width: none !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  body:has(.report-card-modal-overlay) .report-card-modal-overlay {
    display: block !important;
    width: 100% !important;
    overflow: visible !important;
  }

  body:has(.report-card-modal-overlay) .report-card-modal {
    max-height: none !important;
    overflow: visible !important;
  }
}
</style>
