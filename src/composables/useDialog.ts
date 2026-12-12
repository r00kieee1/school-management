// What every modal dialog does for the keyboard, in one place: it takes focus
// when it opens, keeps Tab inside itself, closes on Escape and gives focus
// back to whatever opened it.
//
// The component puts `ref="dialog"` and `@keydown="onKeydown"` on the element
// with role="dialog", and `tabindex="-1"` so it can hold focus itself.

import { watch, nextTick, onBeforeUnmount, type Ref } from 'vue';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

// The elements Tab can reach inside `root`, in order. Hidden ones are left
// out (a file input kept off screen, for example).
export function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    el => !el.hidden && el.getAttribute('aria-hidden') !== 'true' && el.style.display !== 'none'
  );
}

export interface DialogOptions {
  // Whether the dialog is showing. Leave out for a dialog that shows for as
  // long as its component is mounted.
  open?: Ref<boolean> | (() => boolean);
  // Called when Escape is pressed.
  close: () => void;
}

export function useDialog(dialog: Ref<HTMLElement | null>, options: DialogOptions) {
  let opener: HTMLElement | null = null;

  async function opened(): Promise<void> {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    await nextTick();
    const root = dialog.value;
    if (!root) return;
    // The element marked for it, else the first control, else the dialog.
    const first = root.querySelector<HTMLElement>('[data-autofocus]') ?? focusableIn(root)[0] ?? root;
    first.focus();
  }

  function closed(): void {
    const target = opener;
    opener = null;
    if (target && document.contains(target)) target.focus();
  }

  const isOpen = (): boolean => {
    const { open } = options;
    if (open === undefined) return true;
    return typeof open === 'function' ? open() : open.value;
  };

  watch(isOpen, (now, before) => {
    if (now) opened();
    else if (before) closed();
  }, { immediate: true });

  onBeforeUnmount(() => {
    if (isOpen()) closed();
  });

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      // Only the dialog on top closes.
      event.stopPropagation();
      event.preventDefault();
      options.close();
      return;
    }
    if (event.key !== 'Tab' || !dialog.value) return;
    const items = focusableIn(dialog.value);
    if (items.length === 0) {
      event.preventDefault();
      dialog.value.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const outside = !dialog.value.contains(active) || active === dialog.value;
    if (event.shiftKey && (active === first || outside)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || outside)) {
      event.preventDefault();
      first.focus();
    }
  }

  return { onKeydown };
}
