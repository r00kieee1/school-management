import { reactive } from 'vue';

export const toastState = reactive({
  visible: false,
  message: '',
  type: 'success',
  timeoutId: null
});

export function showToast(message, type = 'success', duration = 3500) {
  if (toastState.timeoutId) {
    clearTimeout(toastState.timeoutId);
  }
  toastState.message = message;
  toastState.type = type;
  toastState.visible = true;

  toastState.timeoutId = setTimeout(() => {
    toastState.visible = false;
    toastState.timeoutId = null;
  }, duration);
}

export function hideToast() {
  if (toastState.timeoutId) {
    clearTimeout(toastState.timeoutId);
    toastState.timeoutId = null;
  }
  toastState.visible = false;
}
