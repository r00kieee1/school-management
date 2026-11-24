<template>
  <Transition name="toast-slide">
    <div
      v-if="state.visible"
      class="toast-notification"
      :class="`toast-${state.type}`"
      role="status"
      aria-live="polite"
    >
      <div class="toast-icon">
        <span v-if="state.type === 'success'" aria-hidden="true">✓</span>
        <span v-else-if="state.type === 'error'" aria-hidden="true">✕</span>
        <span v-else aria-hidden="true">ℹ</span>
      </div>
      <div class="toast-message">{{ state.message }}</div>
      <button class="toast-close" @click="dismiss" aria-label="Close notification">&times;</button>
    </div>
  </Transition>
</template>

<script>
import { toastState, hideToast } from '../../utils/toast';

export default {
  name: 'ToastNotification',
  computed: {
    state() {
      return toastState;
    }
  },
  methods: {
    dismiss() {
      hideToast();
    }
  }
}
</script>

<style scoped>
.toast-notification {
  position: fixed;
  bottom: var(--space-6);
  right: var(--space-6);
  z-index: 2000;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 500;
  min-width: 280px;
  max-width: 420px;
}

.toast-success {
  background: #14532D;
  color: #FFFFFF;
  border: 1px solid #166534;
}

.toast-error {
  background: #991B1B;
  color: #FFFFFF;
  border: 1px solid #B91C1C;
}

.toast-info {
  background: #1E3A5F;
  color: #FFFFFF;
  border: 1px solid #2563EB;
}

.toast-icon {
  width: 24px;
  height: 24px;
  border-radius: var(--radius-full);
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  flex-shrink: 0;
}

.toast-message {
  flex: 1;
  line-height: 1.4;
}

.toast-close {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 1.2rem;
  cursor: pointer;
  padding: 0 var(--space-1);
  line-height: 1;
}
.toast-close:hover {
  color: #FFFFFF;
}

/* Slide Transition */
.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all var(--transition-normal);
}

.toast-slide-enter-from,
.toast-slide-leave-to {
  transform: translateY(20px);
  opacity: 0;
}
</style>
