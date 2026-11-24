import { reactive } from 'vue';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastState {
  visible: boolean;
  message: string;
  type: ToastType;
  timeoutId: ReturnType<typeof setTimeout> | null;
}

export const toastState = reactive<ToastState>({
  visible: false,
  message: '',
  type: 'success',
  timeoutId: null
});

export function showToast(message: string, type: ToastType = 'success', duration = 3500): void {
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

export function hideToast(): void {
  if (toastState.timeoutId) {
    clearTimeout(toastState.timeoutId);
    toastState.timeoutId = null;
  }
  toastState.visible = false;
}
