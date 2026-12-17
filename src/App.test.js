// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import db from './db';
import router from './router';
import App from './App.vue';

let wrapper;

async function mountApp(path = '/') {
  router.push(path);
  await router.isReady();
  wrapper = mount(App, { global: { plugins: [router] }, attachTo: document.body });
  await flushPromises();
  return wrapper;
}

// The header follows the database, which answers on real timers.
async function settle(check) {
  await vi.waitFor(async () => {
    await flushPromises();
    check();
  });
}

const title = () => wrapper.find('.brand-title').text();

beforeEach(async () => {
  await db.schoolSettings.clear();
  await db.students.clear();
});

afterEach(() => {
  wrapper?.unmount();
});

describe('the school in the header', () => {
  it('names the app and points to Settings until a school name is saved', async () => {
    await mountApp();

    await settle(() => expect(title()).toBe('School Management System'));
    expect(wrapper.find('.brand-tag').text()).toBe("Add your school's name and logo in Settings");
    expect(wrapper.find('.brand-logo').exists()).toBe(false);
    expect(wrapper.find('.brand-crest svg').exists()).toBe(true);
  });

  it('leads with the saved name and logo, and drops the hint', async () => {
    await db.schoolSettings.add({ name: '  Crescent Heights School ', logoUrl: 'data:image/png;base64,AAAA' });
    await mountApp();

    await settle(() => expect(title()).toBe('Crescent Heights School'));
    expect(wrapper.find('.brand-tag').text()).toBe('School Management System');
    expect(wrapper.find('.brand-logo').attributes('src')).toBe('data:image/png;base64,AAAA');
    expect(wrapper.find('.header-brand').attributes('aria-label')).toBe('Crescent Heights School, home');
  });

  it('follows the settings as they are saved, without a reload', async () => {
    await mountApp();
    await settle(() => expect(title()).toBe('School Management System'));

    const id = await db.schoolSettings.add({ name: 'Greenfield Academy', logoUrl: '' });
    await settle(() => expect(title()).toBe('Greenfield Academy'));

    await db.schoolSettings.update(id, { name: '' });
    await settle(() => expect(title()).toBe('School Management System'));
    expect(wrapper.find('.brand-tag').text()).toBe("Add your school's name and logo in Settings");
  });

  it('shows the crest when the logo does not load', async () => {
    await db.schoolSettings.add({ name: 'Crescent Heights School', logoUrl: 'https://example.invalid/logo.png' });
    await mountApp();
    await settle(() => expect(wrapper.find('.brand-logo').exists()).toBe(true));

    await wrapper.find('.brand-logo').trigger('error');

    expect(wrapper.find('.brand-logo').exists()).toBe(false);
    expect(wrapper.find('.brand-crest svg').exists()).toBe(true);
    expect(title()).toBe('Crescent Heights School');
  });

  it('links to the home page', async () => {
    await mountApp('/settings');

    expect(wrapper.find('.header-brand').attributes('href')).toBe('/');
  });
});

describe('the rest of the header', () => {
  it('has no breadcrumb on the home page, where it would only say Home', async () => {
    await mountApp('/');

    expect(wrapper.find('.breadcrumb-nav').exists()).toBe(false);
  });

  it('has the breadcrumb on every other page', async () => {
    await mountApp('/class/Primary/Primary 1');

    await settle(() => expect(wrapper.find('.breadcrumb-list').text().replace(/\s+/g, ' ')).toBe('Home › Primary › Primary 1'));
  });

  it('keeps the term picker and a labelled link to Settings', async () => {
    await mountApp();

    expect(wrapper.findAll('.term-picker-select')).toHaveLength(2);
    expect(wrapper.find('.settings-link').attributes()).toMatchObject({ href: '/settings', 'aria-label': 'School settings' });
  });
});
