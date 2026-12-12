// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import db from '../db';
import { toastState, hideToast } from '../utils/toast';
import { compressImage } from '../utils/imageUtils';
import SettingsView from './SettingsView.vue';

const UPLOADED = 'data:image/png;base64,AAAA';

vi.mock('../utils/imageUtils', () => ({
  compressImage: vi.fn(async () => 'data:image/png;base64,AAAA'),
}));

async function settle(check) {
  await vi.waitFor(async () => {
    await flushPromises();
    check();
  });
}

async function mountPage() {
  const wrapper = mount(SettingsView);
  await flushPromises();
  return wrapper;
}

async function choose(wrapper, file) {
  const input = wrapper.find('#logo-file');
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
  await input.trigger('change');
  await flushPromises();
}

async function save(wrapper) {
  await wrapper.find('form').trigger('submit');
  await settle(() => expect(toastState).toMatchObject({ visible: true, type: 'success' }));
  return (await db.schoolSettings.toArray())[0];
}

const png = () => new File(['x'], 'crest.png', { type: 'image/png' });

let wrapper;

beforeEach(async () => {
  await db.schoolSettings.clear();
  hideToast();
  compressImage.mockClear();
});

afterEach(() => {
  wrapper?.unmount();
});

describe('the school logo', () => {
  it('keeps an uploaded logo in the settings as the image itself', async () => {
    wrapper = await mountPage();
    await wrapper.find('#school-name').setValue('Greenwood Academy');
    await choose(wrapper, png());

    expect(compressImage).toHaveBeenCalledWith(expect.any(File), 256, 256, 0.9, 'image/png');
    expect(wrapper.find('.preview-img-wrap img').attributes('src')).toBe(UPLOADED);
    expect(wrapper.find('.preview-label').text()).toBe('Uploaded logo');
    expect(wrapper.find('#logo-url').element.value).toBe('');

    expect(await save(wrapper)).toMatchObject({ name: 'Greenwood Academy', logoUrl: UPLOADED });
  });

  it('keeps showing a logo that was set by web address', async () => {
    await db.schoolSettings.add({ name: 'Greenwood Academy', logoUrl: 'https://example.com/logo.png' });
    wrapper = await mountPage();
    await settle(() => expect(wrapper.find('#logo-url').element.value).toBe('https://example.com/logo.png'));

    expect(wrapper.find('.preview-img-wrap img').attributes('src')).toBe('https://example.com/logo.png');
    expect(wrapper.find('.preview-label').text()).toBe('Logo from a web address');
    expect(await save(wrapper)).toMatchObject({ logoUrl: 'https://example.com/logo.png' });
  });

  it('replaces a web address with an upload, and an upload with a web address', async () => {
    await db.schoolSettings.add({ name: 'Greenwood Academy', logoUrl: 'https://example.com/logo.png' });
    wrapper = await mountPage();
    await settle(() => expect(wrapper.find('.preview-img-wrap').exists()).toBe(true));

    await choose(wrapper, png());
    expect(wrapper.find('#logo-url').element.value).toBe('');
    expect((await save(wrapper)).logoUrl).toBe(UPLOADED);

    hideToast();
    await wrapper.find('#logo-url').setValue('https://example.com/new.png');
    expect((await save(wrapper)).logoUrl).toBe('https://example.com/new.png');
  });

  it('removes the logo', async () => {
    await db.schoolSettings.add({ name: 'Greenwood Academy', logoUrl: UPLOADED });
    wrapper = await mountPage();
    await settle(() => expect(wrapper.find('.btn-remove-logo').exists()).toBe(true));

    await wrapper.find('.btn-remove-logo').trigger('click');
    expect(wrapper.find('.preview-img-wrap').exists()).toBe(false);
    expect((await save(wrapper)).logoUrl).toBe('');
  });

  it('refuses a file that is not an image, or is over 5MB', async () => {
    wrapper = await mountPage();

    await choose(wrapper, new File(['x'], 'notes.pdf', { type: 'application/pdf' }));
    expect(wrapper.find('.preview-error').text()).toBe('The logo must be an image under 5MB.');

    const big = png();
    Object.defineProperty(big, 'size', { value: 5 * 1024 * 1024 + 1 });
    await choose(wrapper, big);
    expect(wrapper.find('.preview-error').text()).toBe('The logo must be an image under 5MB.');

    expect(compressImage).not.toHaveBeenCalled();
    expect(wrapper.find('.preview-img-wrap').exists()).toBe(false);
  });

  it('says so when the image cannot be read', async () => {
    compressImage.mockRejectedValueOnce(new Error('bad image'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    wrapper = await mountPage();
    await choose(wrapper, png());

    expect(wrapper.find('.preview-error').text()).toBe('Failed to process the image. Please try another file.');
    expect(wrapper.find('.preview-img-wrap').exists()).toBe(false);
  });

  it('leaves the session and term in use alone when saving', async () => {
    await db.schoolSettings.add({ name: 'Old', logoUrl: '', currentSession: '2025/2026', currentTerm: 3 });
    wrapper = await mountPage();
    await settle(() => expect(wrapper.find('#school-name').element.value).toBe('Old'));
    await wrapper.find('#school-name').setValue('New');

    expect(await save(wrapper)).toMatchObject({ name: 'New', currentSession: '2025/2026', currentTerm: 3 });
  });
});
