<template>
  <div v-if="visible" class="confirm-overlay" @click.self="cancel">
    <div class="confirm-modal" role="dialog" aria-modal="true" :aria-labelledby="titleId">
      <div class="confirm-icon-wrapper" :class="`icon-${type}`">
        <span v-if="type === 'danger'" aria-hidden="true">⚠️</span>
        <span v-else aria-hidden="true">❓</span>
      </div>

      <h3 :id="titleId" class="confirm-title">{{ title }}</h3>
      <p class="confirm-message">{{ message }}</p>

      <div class="confirm-buttons">
        <button type="button" class="btn-cancel" @click="cancel">{{ cancelText }}</button>
        <button v-if="altText" type="button" class="btn-alt" @click="emit('alt')">{{ altText }}</button>
        <button
          type="button"
          :class="type === 'danger' ? 'btn-danger' : 'btn-confirm'"
          @click="confirm"
        >
          {{ confirmText }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const titleId = 'confirm-dialog-title';

withDefaults(defineProps<{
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

.btn-cancel {
  flex: 1;
  padding: var(--space-2) var(--space-4);
  background: var(--color-surface-alt);
  color: var(--color-text);
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
}
.btn-cancel:hover {
  background: var(--color-border);
}

.btn-alt {
  flex: 1;
  padding: var(--space-2) var(--space-4);
  background: var(--color-surface);
  color: var(--color-danger);
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
}
.btn-alt:hover {
  background: var(--color-danger-bg);
}

.btn-danger {
  flex: 1;
  padding: var(--space-2) var(--space-4);
  background: var(--color-danger);
  color: #FFFFFF;
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: opacity var(--transition-fast);
}
.btn-danger:hover {
  opacity: 0.9;
}

.btn-confirm {
  flex: 1;
  padding: var(--space-2) var(--space-4);
  background: var(--color-primary);
  color: #FFFFFF;
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
}
</style>
