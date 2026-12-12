<template>
  <div v-if="visible" class="confirm-overlay" @click.self="cancel">
    <div
      ref="dialog"
      class="confirm-modal"
      role="alertdialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      :aria-describedby="messageId"
      tabindex="-1"
      @keydown="onKeydown"
    >
      <div class="confirm-icon-wrapper" :class="`icon-${type}`">
        <span v-if="type === 'danger'" aria-hidden="true">⚠️</span>
        <span v-else aria-hidden="true">❓</span>
      </div>

      <h3 :id="titleId" class="confirm-title">{{ title }}</h3>
      <p :id="messageId" class="confirm-message">{{ message }}</p>

      <div class="confirm-buttons">
        <button type="button" class="btn btn-secondary btn-block btn-cancel" data-autofocus @click="cancel">{{ cancelText }}</button>
        <button v-if="altText" type="button" class="btn btn-danger-quiet btn-block btn-alt" @click="emit('alt')">{{ altText }}</button>
        <button
          type="button"
          class="btn btn-block"
          :class="type === 'danger' ? 'btn-danger' : 'btn-primary btn-confirm'"
          @click="confirm"
        >
          {{ confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue';
import { useDialog } from '../../composables/useDialog';

// Unique per dialog, so two on one page do not share an id.
const id = useId();
const titleId = `confirm-title-${id}`;
const messageId = `confirm-message-${id}`;

const props = withDefaults(defineProps<{
  visible?: boolean;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  // A third choice, shown between cancel and confirm when given.
  altText?: string;
  type?: 'danger' | 'info';
}>(), {
  visible: false,
  title: 'Confirm Action',
  message: 'Are you sure you want to proceed?',
  confirmText: 'Confirm',
  cancelText: 'Cancel',
  altText: '',
  type: 'danger'
});

const emit = defineEmits<{
  (e: 'confirm'): void;
  (e: 'cancel'): void;
  (e: 'alt'): void;
}>();

// Focus starts on the safe choice, and Escape takes it.
const dialog = ref<HTMLElement | null>(null);
const { onKeydown } = useDialog(dialog, { open: () => props.visible, close: () => cancel() });

function confirm(): void {
  emit('confirm');
}

function cancel(): void {
  emit('cancel');
}
</script>

<style scoped>
.confirm-overlay {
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

.confirm-modal {
  background: var(--color-surface);
  border-radius: var(--radius-xl);
  padding: var(--space-6);
  max-width: 440px;
  width: 100%;
  box-shadow: var(--shadow-xl);
  text-align: center;
  border: 1px solid var(--color-border);
  animation: modal-pop 0.2s ease-out;
}

@keyframes modal-pop {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

.confirm-icon-wrapper {
  width: 52px;
  height: 52px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
  margin: 0 auto var(--space-4);
}

.icon-danger {
  background: #FEE2E2;
}

.icon-info {
  background: var(--color-primary-light);
}

.confirm-title {
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 var(--space-2) 0;
}

.confirm-message {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.5;
  margin: 0 0 var(--space-6) 0;
}

.confirm-buttons {
  display: flex;
  gap: var(--space-3);
  justify-content: flex-end;
}

</style>
