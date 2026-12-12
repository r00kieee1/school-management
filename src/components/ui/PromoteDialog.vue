<template>
  <div v-if="visible" class="promote-overlay" @click.self="emit('cancel')">
    <div
      ref="dialog"
      class="promote-modal"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      tabindex="-1"
      @keydown="onKeydown"
    >
      <h3 :id="titleId" class="promote-title">Promote {{ cls.class }}</h3>

      <!-- Where they go: a class to pick, or out of the school from the last one. -->
      <div v-if="defaultTarget" class="promote-target">
        <label :for="targetId">Going to:</label>
        <select :id="targetId" v-model="target" class="promote-select" data-autofocus>
          <optgroup v-for="section in targets" :key="section.name" :label="section.name">
            <option v-for="name in section.classes" :key="name" :value="{ section: section.name, class: name }">{{ name }}</option>
          </optgroup>
        </select>
      </div>
      <p v-else class="promote-note promote-graduating">
        {{ cls.class }} is the last class. The ticked students graduate in {{ periodLabel(period) }}.
      </p>
      <p class="promote-note">
        Untick a student who is repeating: they stay in {{ cls.class }}. Results already saved stay with {{ cls.class }}.
      </p>

      <div class="promote-list-head">
        <label class="promote-row promote-all">
          <input type="checkbox" :checked="allTicked" :indeterminate="someTicked" @change="tickAll(!allTicked)" />
          <span>All students</span>
        </label>
        <span class="promote-count" aria-live="polite">{{ ticked.length }} of {{ sorted.length }} ticked</span>
      </div>
      <ul class="promote-list">
        <li v-for="student in sorted" :key="student.id">
          <label class="promote-row">
            <input type="checkbox" :value="student.id" v-model="ticked" />
            <span>{{ student.fullName }}</span>
          </label>
        </li>
      </ul>

      <div class="promote-buttons">
        <button type="button" class="btn btn-secondary btn-block btn-cancel" @click="emit('cancel')">Cancel</button>
        <button type="button" class="btn btn-primary btn-block btn-confirm" :disabled="ticked.length === 0" @click="confirm">
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, useId } from 'vue';
import { useDialog } from '../../composables/useDialog';
import { SECTIONS, nextClass, type ClassRef, type Section } from '../../data/sections';
import { periodLabel, type Period } from '../../utils/terms';

interface PromoteStudent {
  id?: number;
  fullName: string;
}

const props = defineProps<{
  visible: boolean;
  // The class being promoted, its students and the term in use.
  cls: ClassRef;
  students: PromoteStudent[];
  period: Period;
}>();

const emit = defineEmits<{
  // The ticked students, and the class they go to: none means they graduate.
  (e: 'promote', studentIds: number[], target: ClassRef | null): void;
  (e: 'cancel'): void;
}>();

const id = useId();
const titleId = `promote-title-${id}`;
const targetId = `promote-target-${id}`;

const dialog = ref<HTMLElement | null>(null);
const { onKeydown } = useDialog(dialog, { open: () => props.visible, close: () => emit('cancel') });

const sorted = computed<PromoteStudent[]>(() =>
  [...props.students].sort((a, b) => a.fullName.localeCompare(b.fullName))
);

// The class after this one; none after the last class, whose students graduate.
const defaultTarget = computed<ClassRef | null>(() => nextClass(props.cls));

// Every class but this one, by section.
const targets = computed<Section[]>(() =>
  SECTIONS
    .map(section => ({
      ...section,
      classes: section.classes.filter(name => section.name !== props.cls.section || name !== props.cls.class),
    }))
    .filter(section => section.classes.length > 0)
);

const target = ref<ClassRef | null>(null);
const ticked = ref<number[]>([]);

// Each time it opens: everyone ticked, going to the next class.
watch(() => props.visible, visible => {
  if (!visible) return;
  target.value = defaultTarget.value;
  tickAll(true);
}, { immediate: true });

const allTicked = computed<boolean>(() => ticked.value.length === sorted.value.length);
const someTicked = computed<boolean>(() => ticked.value.length > 0 && !allTicked.value);

function tickAll(on: boolean): void {
  ticked.value = on ? sorted.value.flatMap(student => (student.id === undefined ? [] : [student.id])) : [];
}

const confirmLabel = computed<string>(() => {
  const count = ticked.value.length;
  const who = count === 1 ? '1 student' : `${count} students`;
  return defaultTarget.value ? `Promote ${who}` : `Graduate ${who}`;
});

function confirm(): void {
  emit('promote', [...ticked.value], defaultTarget.value ? target.value : null);
}
</script>

<style scoped>
.promote-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(15, 23, 42, 0.6);
  backdrop-filter: blur(3px);
  z-index: 1500;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
}

.promote-modal {
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  border-radius: var(--radius-xl);
  padding: var(--space-6);
  max-width: 480px;
  width: 100%;
  max-height: 100%;
  box-shadow: var(--shadow-xl);
  border: 1px solid var(--color-border);
  color: var(--color-text);
}

.promote-title {
  font-size: var(--font-size-xl);
  font-weight: 700;
  margin: 0 0 var(--space-4) 0;
}

.promote-target {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.promote-target label {
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.promote-select {
  flex: 1;
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.promote-select:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
}

.promote-note {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.5;
  margin: 0 0 var(--space-3) 0;
}

.promote-graduating {
  color: var(--color-text);
}

.promote-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
}

.promote-all {
  font-weight: 600;
}

.promote-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

/* The list scrolls; the heading and the buttons stay in view. */
.promote-list {
  list-style: none;
  margin: 0 0 var(--space-4) 0;
  padding: var(--space-1) 0;
  overflow-y: auto;
  min-height: 3rem;
  border-bottom: 1px solid var(--color-border);
}

.promote-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.25rem;
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.promote-row input {
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
}

.promote-buttons {
  display: flex;
  gap: var(--space-3);
}

@media (max-width: 640px) {
  .promote-overlay {
    padding: var(--space-2);
  }
  .promote-modal {
    padding: var(--space-4);
  }
}
</style>
