<template>
  <div class="term-picker" role="group" aria-label="Session and term in use">
    <select
      class="term-picker-select"
      aria-label="Academic session"
      :value="period.session"
      @change="onSession"
    >
      <option v-for="session in sessions" :key="session" :value="session">{{ session }}</option>
    </select>
    <select
      class="term-picker-select"
      aria-label="Term"
      :value="period.term"
      @change="onTerm"
    >
      <option v-for="term in TERMS" :key="term" :value="term">{{ termLabel(term) }}</option>
    </select>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { usePeriod } from '../../composables/usePeriod';
import { showToast } from '../../utils/toast';
import { TERMS, termLabel, periodLabel, sessionFor, sessionOptions, type Period, type Term } from '../../utils/terms';

const { period, setPeriod } = usePeriod();

// Offer the sessions around today, plus the one in use if it is further away.
const sessions = computed<string[]>(() => {
  const options = sessionOptions(sessionFor(new Date()));
  if (!options.includes(period.value.session)) options.push(period.value.session);
  return options.sort();
});

async function change(next: Period): Promise<void> {
  try {
    if (!(await setPeriod(next))) return;
    showToast(`Now working in ${periodLabel(next)}`, 'info');
  } catch (err) {
    console.error('Failed to change the term:', err);
    showToast('Failed to change the term.', 'error');
  }
}

// The select goes back to the period in use straight away; it moves to the
// new one only once the change has gone through, which a page with unsaved
// work may refuse.
function onSession(event: Event): void {
  const select = event.target as HTMLSelectElement;
  const session = select.value;
  select.value = period.value.session;
  change({ session, term: period.value.term });
}

function onTerm(event: Event): void {
  const select = event.target as HTMLSelectElement;
  const term = Number(select.value) as Term;
  select.value = String(period.value.term);
  change({ session: period.value.session, term });
}
</script>

<style scoped>
.term-picker {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.term-picker-select {
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: #fff;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: var(--radius-sm);
  padding: var(--space-1) var(--space-2);
  cursor: pointer;
}

.term-picker-select:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 1px;
}

.term-picker-select option {
  color: var(--color-text);
  background: var(--color-surface);
}

/* On its own row (see App.vue): the two share the width and are tall enough
   for a finger. */
@media (max-width: 1024px) {
  .term-picker-select {
    flex: 1;
    min-width: 0;
    /* On a tablet they do not stretch across the whole row. */
    max-width: 14rem;
    min-height: 2.25rem;
  }
}
</style>
