<template>
  <div class="page report-cards-page">
    <div class="report-cards-header no-print">
      <div>
        <h1 class="page-title">{{ className }} Report Cards</h1>
        <p class="report-cards-subtitle">
          {{ sectionName }} Section &bull; {{ periodLabel(period) }}<template v-if="loaded && !loadError"> &bull; {{ countLabel }}</template>
        </p>
      </div>
      <button v-if="cards.length > 0" type="button" class="btn btn-primary" @click="printAll">🖨 Print all</button>
    </div>

    <div v-if="loadError" class="card report-cards-empty" role="alert">
      <p>The report cards could not be loaded. Please reload the page.</p>
    </div>

    <template v-else-if="loaded">
      <div v-if="cards.length === 0" class="card report-cards-empty no-print">
        <p>{{ emptyMessage }}</p>
        <router-link :to="classPath" class="btn btn-secondary">Back to {{ className }}</router-link>
      </div>

      <p v-else-if="withoutScores.length > 0" class="report-cards-note no-print">
        Left out, with no scores saved for this term: {{ withoutScores.join(', ') }}.
      </p>

      <!-- One sheet per student; each starts a new page when printed. -->
      <section
        v-for="card in cards"
        :key="card.student.id"
        class="report-page"
        :aria-label="`Report card for ${card.student.fullName}`"
      >
        <ReportSheet
          :student="card.student"
          :results="card.results"
          :period="period"
          :session="card.session"
          :school="school"
        />
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import ReportSheet, { type ReportSchool } from '../components/ui/ReportSheet.vue';
import { getClassReportCards, type ClassReportCard } from '../data/reportCards';
import { usePeriod } from '../composables/usePeriod';
import { periodLabel } from '../utils/terms';

const route = useRoute();
const { period, ready } = usePeriod();

const sectionName = computed<string>(() => (route.params.sectionName as string) || '');
const className = computed<string>(() => (route.params.className as string) || '');
const classPath = computed<string>(() => `/class/${sectionName.value}/${className.value}`);

const cards = ref<ClassReportCard[]>([]);
const withoutScores = ref<string[]>([]);
const school = ref<ReportSchool>({ name: '', logoUrl: '' });
const loaded = ref<boolean>(false);
const loadError = ref<boolean>(false);

const countLabel = computed<string>(() => {
  const count = cards.value.length;
  return `${count} report ${count === 1 ? 'card' : 'cards'}`;
});

const emptyMessage = computed<string>(() => {
  return withoutScores.value.length === 0
    ? `${className.value} has no students yet.`
    : `No scores have been saved for ${className.value} in ${periodLabel(period.value)}.`;
});

async function load(): Promise<void> {
  try {
    await ready;
    const found = await getClassReportCards({ section: sectionName.value, class: className.value }, period.value);
    cards.value = found.cards;
    withoutScores.value = found.withoutScores;
    school.value = found.school;
    loadError.value = false;
  } catch (err) {
    console.error('Failed to load the report cards:', err);
    loadError.value = true;
  } finally {
    loaded.value = true;
  }
}

// The report cards follow the class in the address and the term in use.
watch([sectionName, className, period], load, { immediate: true });

function printAll(): void {
  window.print();
}
</script>

<style scoped>
.report-cards-page {
  max-width: 860px;
}

.report-cards-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  flex-wrap: wrap;
  margin-bottom: var(--space-6);
}

.report-cards-header .page-title {
  margin-bottom: var(--space-1);
}

.report-cards-subtitle {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  margin: 0;
}

.report-cards-empty {
  text-align: center;
  padding: var(--space-10) var(--space-6);
  color: var(--color-text-muted);
}

.report-cards-empty p {
  margin: 0 0 var(--space-4);
}

.report-cards-note {
  margin: 0 0 var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: var(--color-surface-alt);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

/* On screen each sheet is a sheet of paper on the page. */
.report-page {
  background: #FFFFFF;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  margin-bottom: var(--space-6);
}

@media print {
  .no-print {
    display: none !important;
  }

  .report-cards-page {
    max-width: none;
    padding: 0;
  }

  .report-page {
    border: none;
    border-radius: 0;
    box-shadow: none;
    margin: 0;
    overflow: visible;
    /* One student per page. */
    break-after: page;
  }

  .report-page:last-child {
    break-after: auto;
  }
}
</style>

<!-- Not scoped: the app's header is outside this component. -->
<style>
@media print {
  body:has(.report-cards-page) .app-header {
    display: none !important;
  }

  body:has(.report-cards-page) .app-main {
    padding: 0 !important;
  }
}
</style>
