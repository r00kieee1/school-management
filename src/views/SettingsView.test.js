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

describe('subject limits', () => {
  const field = name => wrapper.find(`#limit-${name}`);
  const values = names => names.map(name => field(name).element.value);
  const limitsForm = () => wrapper.findAll('form')[1];
  const error = () => wrapper.find('.limits-error');

  async function saveLimits() {
    await limitsForm().trigger('submit');
    await flushPromises();
  }

  it('starts at 10, 12 and 16, with no limit of their own for the senior classes', async () => {
    wrapper = await mountPage();
    await settle(() => expect(values(['Nursery', 'Primary', 'Secondary'])).toEqual(['10', '12', '16']));

    expect(values(['SS-1', 'SS-2', 'SS-3'])).toEqual(['', '', '']);
    expect(field('SS-1').attributes('placeholder')).toBe('Secondary (16)');
    expect(wrapper.find('#limit-JSS-1').exists()).toBe(false);
    expect(wrapper.find('#limit-Primary-1').exists()).toBe(false);
  });

  it('saves the section limits and a senior class\'s own limit', async () => {
    wrapper = await mountPage();
    await field('Primary').setValue('11');
    await field('Secondary').setValue('14');
    await field('SS-2').setValue('9');
    expect(field('SS-1').attributes('placeholder')).toBe('Secondary (14)');

    await saveLimits();
    await settle(() => expect(toastState).toMatchObject({ visible: true, message: 'Subject limits saved successfully!' }));
    const [record] = await db.schoolSettings.toArray();
    expect(record.subjectLimits).toEqual({
      sections: { Nursery: 10, Primary: 11, Secondary: 14 },
      classes: { 'SS-2': 9 },
    });
  });

  it('shows the saved limits when the page is opened again', async () => {
    await db.schoolSettings.add({ name: 'Greenwood Academy', logoUrl: '', subjectLimits: { sections: { Primary: 8 }, classes: { 'SS-3': 15 } } });
    wrapper = await mountPage();

    await settle(() => expect(values(['Nursery', 'Primary', 'Secondary', 'SS-1', 'SS-2', 'SS-3'])).toEqual(['10', '8', '16', '', '', '15']));
  });

  it('takes a class\'s own limit away when its field is cleared', async () => {
    await db.schoolSettings.add({ name: '', logoUrl: '', subjectLimits: { sections: {}, classes: { 'SS-3': 15 } } });
    wrapper = await mountPage();
    await settle(() => expect(field('SS-3').element.value).toBe('15'));

    await field('SS-3').setValue('');
    await saveLimits();
    await settle(() => expect(toastState.visible).toBe(true));
    expect((await db.schoolSettings.toArray())[0].subjectLimits.classes).toEqual({});
  });

  it.each([
    ['Primary', '0', 'The Primary limit must be a whole number from 1 to 30.'],
    ['Secondary', '31', 'The Secondary limit must be a whole number from 1 to 30.'],
    ['Nursery', '', 'The Nursery limit must be a whole number from 1 to 30.'],
    ['Nursery', '4.5', 'The Nursery limit must be a whole number from 1 to 30.'],
    ['SS-1', '40', 'The SS-1 limit must be a whole number from 1 to 30, or blank.'],
  ])('refuses %s set to "%s"', async (name, value, message) => {
    wrapper = await mountPage();
    await field(name).setValue(value);
    await saveLimits();

    expect(error().text()).toBe(message);
    expect(toastState.visible).toBe(false);
    expect(await db.schoolSettings.count()).toBe(0);
  });

  it('keeps the name, logo and term in use, and the branding save keeps the limits', async () => {
    await db.schoolSettings.add({ name: 'Greenwood Academy', logoUrl: UPLOADED, currentSession: '2025/2026', currentTerm: 3 });
    wrapper = await mountPage();
    await settle(() => expect(wrapper.find('#school-name').element.value).toBe('Greenwood Academy'));

    await field('Primary').setValue('7');
    await saveLimits();
    await settle(() => expect(toastState.visible).toBe(true));
    hideToast();
    await wrapper.find('#school-name').setValue('Greenwood College');
    const record = await save(wrapper);

    expect(await db.schoolSettings.count()).toBe(1);
    expect(record).toMatchObject({ name: 'Greenwood College', logoUrl: UPLOADED, currentSession: '2025/2026', currentTerm: 3 });
    expect(record.subjectLimits.sections.Primary).toBe(7);
  });

  it('does not make a second settings record when limits are saved first', async () => {
    wrapper = await mountPage();
    await saveLimits();
    await settle(() => expect(toastState.visible).toBe(true));
    hideToast();
    await wrapper.find('#school-name').setValue('Greenwood Academy');
    const record = await save(wrapper);

    expect(await db.schoolSettings.count()).toBe(1);
    expect(record.name).toBe('Greenwood Academy');
    expect(record.subjectLimits.sections).toEqual({ Nursery: 10, Primary: 12, Secondary: 16 });
  });
});
