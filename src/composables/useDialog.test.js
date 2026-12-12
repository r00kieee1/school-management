// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, ref, nextTick } from 'vue';
import { useDialog, focusableIn } from './useDialog';

// A page with an opener button and a dialog that useDialog looks after.
function makeHost(body, close = vi.fn()) {
  const Host = defineComponent({
    setup() {
      const open = ref(false);
      const dialog = ref(null);
      const { onKeydown } = useDialog(dialog, {
        open,
        close: () => {
          close();
          open.value = false;
        },
      });
      return { open, dialog, onKeydown };
    },
    template: `
      <div>
        <button id="opener" @click="open = true">Open</button>
        <div v-if="open" ref="dialog" id="dialog" role="dialog" tabindex="-1" @keydown="onKeydown">${body}</div>
      </div>`,
  });
  const wrapper = mount(Host, { attachTo: document.body });
  return { wrapper, close };
}

async function openFromButton(wrapper) {
  const opener = wrapper.find('#opener');
  opener.element.focus();
  await opener.trigger('click');
  await nextTick();
  await nextTick();
}

const press = (wrapper, key, options = {}) => wrapper.find('#dialog').trigger('keydown', { key, ...options });

let mounted;
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
});

describe('useDialog', () => {
  it('moves focus to the first control when the dialog opens', async () => {
    const { wrapper } = makeHost('<button id="a">A</button><button id="b">B</button>');
    mounted = wrapper;
    await openFromButton(wrapper);
    expect(document.activeElement.id).toBe('a');
  });

  it('prefers the element marked data-autofocus', async () => {
    const { wrapper } = makeHost('<button id="a">A</button><button id="b" data-autofocus>B</button>');
    mounted = wrapper;
    await openFromButton(wrapper);
    expect(document.activeElement.id).toBe('b');
  });

  it('focuses the dialog itself when it has no controls', async () => {
    const { wrapper } = makeHost('<p>Nothing to press</p>');
    mounted = wrapper;
    await openFromButton(wrapper);
    expect(document.activeElement.id).toBe('dialog');
  });

  it('closes on Escape and gives focus back to what opened it', async () => {
    const { wrapper, close } = makeHost('<button id="a">A</button>');
    mounted = wrapper;
    await openFromButton(wrapper);
    await press(wrapper, 'Escape');
    await nextTick();
    expect(close).toHaveBeenCalledTimes(1);
    expect(wrapper.find('#dialog').exists()).toBe(false);
    expect(document.activeElement.id).toBe('opener');
  });

  it('wraps Tab from the last control to the first', async () => {
    const { wrapper } = makeHost('<button id="a">A</button><button id="b">B</button>');
    mounted = wrapper;
    await openFromButton(wrapper);
    wrapper.find('#b').element.focus();
    await press(wrapper, 'Tab');
    expect(document.activeElement.id).toBe('a');
  });

  it('wraps Shift+Tab from the first control to the last', async () => {
    const { wrapper } = makeHost('<button id="a">A</button><button id="b">B</button>');
    mounted = wrapper;
    await openFromButton(wrapper);
    await press(wrapper, 'Tab', { shiftKey: true });
    expect(document.activeElement.id).toBe('b');
  });

  it('leaves Tab alone in the middle of the dialog', async () => {
    const { wrapper } = makeHost('<button id="a">A</button><button id="b">B</button><button id="c">C</button>');
    mounted = wrapper;
    await openFromButton(wrapper);
    wrapper.find('#b').element.focus();
    await press(wrapper, 'Tab');
    // The browser moves focus itself; the dialog does not interfere.
    expect(document.activeElement.id).toBe('b');
  });

  it('does not close on other keys', async () => {
    const { wrapper, close } = makeHost('<button id="a">A</button>');
    mounted = wrapper;
    await openFromButton(wrapper);
    await press(wrapper, 'Enter');
    expect(close).not.toHaveBeenCalled();
  });

  it('gives focus back when a dialog without an open flag is unmounted', async () => {
    const Inner = defineComponent({
      setup() {
        const dialog = ref(null);
        const { onKeydown } = useDialog(dialog, { close: () => {} });
        return { dialog, onKeydown };
      },
      template: '<div ref="dialog" id="dialog" role="dialog" tabindex="-1" @keydown="onKeydown"><button id="a">A</button></div>',
    });
    const Host = defineComponent({
      components: { Inner },
      setup: () => ({ open: ref(false) }),
      template: '<div><button id="opener" @click="open = true">Open</button><Inner v-if="open" /></div>',
    });
    const wrapper = mount(Host, { attachTo: document.body });
    mounted = wrapper;
    await openFromButton(wrapper);
    expect(document.activeElement.id).toBe('a');
    wrapper.vm.open = false;
    await nextTick();
    expect(document.activeElement.id).toBe('opener');
  });
});

describe('focusableIn', () => {
  it('lists the controls Tab can reach, in order, and skips the rest', () => {
    const root = document.createElement('div');
    root.innerHTML = `
      <a href="/x" id="link">Link</a>
      <a id="no-href">Not a link</a>
      <button id="on">On</button>
      <button id="off" disabled>Off</button>
      <input id="text" />
      <input id="secret" type="hidden" />
      <input id="unseen" style="display: none" />
      <span id="tab" tabindex="0">Tab stop</span>
      <span id="skip" tabindex="-1">Skipped</span>`;
    expect(focusableIn(root).map(el => el.id)).toEqual(['link', 'on', 'text', 'tab']);
  });
});
