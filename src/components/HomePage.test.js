// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils';
import db from '../db';
import { usePeriod } from '../composables/usePeriod';
import HomePage from './HomePage.vue';

const { setPeriod } = usePeriod();

// Dexie runs on real timers, so wait for the page to finish counting.
async function mountPage() {
  const wrapper = mount(HomePage, { global: { stubs: { RouterLink: RouterLinkStub } } });
  await vi.waitFor(async () => {
    await flushPromises();
    expect(wrapper.find('.home-lede').exists()).toBe(true);
  });
  return wrapper;
}

const text = el => el.text().replace(/\s+/g, ' ');
const lede = wrapper => text(wrapper.find('.home-lede'));
const panels = wrapper => wrapper.findAll('.section-panel');
const links = (wrapper, selector) => wrapper.findAll(selector).map(el => el.findComponent(RouterLinkStub).props('to'));
const add = (fullName, section, cls, extra = {}) => db.students.add({ fullName, section, class: cls, ...extra });

let wrapper;

beforeEach(async () => {
  await db.students.clear();
  await setPeriod({ session: '2026/2027', term: 1 });
});

afterEach(() => {
  wrapper?.unmount();
});

describe('the headline', () => {
  it('is the term in use, under its session', async () => {
    wrapper = await mountPage();

    expect(wrapper.find('.home-eyebrow').text()).toBe('2026/2027 session');
    expect(wrapper.find('.home-title').text()).toBe('First Term');
  });

  it('follows the term when it changes', async () => {
    wrapper = await mountPage();
    await setPeriod({ session: '2027/2028', term: 3 });
    await flushPromises();

    expect(wrapper.find('.home-eyebrow').text()).toBe('2027/2028 session');
    expect(wrapper.find('.home-title').text()).toBe('Third Term');
  });
});

describe('an empty school', () => {
  it('says there are no students yet and offers to add the first', async () => {
    wrapper = await mountPage();

    expect(lede(wrapper)).toBe('The school has 14 classes in 3 sections and no students yet. Open a class to add the first one.');
    expect(wrapper.find('.home-cta').text()).toBe('Add the first student');
    expect(links(wrapper, '.home-cta')).toEqual(['/class/Nursery/Pre-Nursery']);
  });

  it('shows a count of 0 in every section', async () => {
    wrapper = await mountPage();

    expect(wrapper.findAll('.section-count').map(text)).toEqual([
      '0 students in 3 classes',
      '0 students in 5 classes',
      '0 students in 6 classes',
    ]);
  });
});

describe('a school with students', () => {
  it('counts them in one sentence and drops the offer to add the first', async () => {
    await add('A', 'Nursery', 'Nursery 1');
    await add('B', 'Primary', 'Primary 1');
    await add('C', 'Primary', 'Primary 4');
    wrapper = await mountPage();

    expect(lede(wrapper)).toBe('3 students in 14 classes across 3 sections.');
    expect(wrapper.find('.home-cta').exists()).toBe(false);
    expect(wrapper.findAll('.section-count').map(text)).toEqual([
      '1 student in 3 classes',
      '2 students in 5 classes',
      '0 students in 6 classes',
    ]);
  });

  it('says "1 student" for one', async () => {
    await add('A', 'Secondary', 'SS-1');
    wrapper = await mountPage();

    expect(lede(wrapper)).toBe('1 student in 14 classes across 3 sections.');
  });

  it('leaves out students who graduated or left', async () => {
    await add('A', 'Primary', 'Primary 1');
    await add('Left', 'Primary', 'Primary 1', { status: 'left', leftSession: '2026/2027', leftTerm: 1 });
    await add('Graduate', 'Secondary', 'SS-3', { status: 'graduated', leftSession: '2025/2026', leftTerm: 3 });
    wrapper = await mountPage();

    expect(lede(wrapper)).toBe('1 student in 14 classes across 3 sections.');
    expect(wrapper.findAll('.section-count').map(text)[2]).toBe('0 students in 6 classes');
  });

  it('counts a school of only leavers as having no students yet', async () => {
    await add('Left', 'Primary', 'Primary 1', { status: 'left', leftSession: '2026/2027', leftTerm: 1 });
    wrapper = await mountPage();

    expect(wrapper.find('.home-cta').exists()).toBe(true);
  });
});

describe('the section panels', () => {
  it('has one for each section, in order', async () => {
    wrapper = await mountPage();

    expect(wrapper.findAll('.section-name').map(h => h.text())).toEqual(['Nursery', 'Primary', 'Secondary']);
  });

  it('lists every class as a link straight to its page', async () => {
    wrapper = await mountPage();
    const [nursery, , secondary] = panels(wrapper);

    expect(nursery.findAll('.class-name').map(a => a.text())).toEqual(['Pre-Nursery', 'Nursery 1', 'Nursery 2']);
    expect(links(nursery, '.class-link')).toEqual([
      '/class/Nursery/Pre-Nursery',
      '/class/Nursery/Nursery 1',
      '/class/Nursery/Nursery 2',
    ]);
    expect(links(secondary, '.class-link')).toHaveLength(6);
    expect(links(secondary, '.class-link')[5]).toBe('/class/Secondary/SS-3');
    expect(wrapper.findAll('.class-link')).toHaveLength(14);
  });

  it('gives each panel a blue of its own, lightest to deepest', async () => {
    wrapper = await mountPage();

    expect(panels(wrapper).map(p => p.classes().find(c => c.startsWith('band-')))).toEqual(['band-light', 'band-dark', 'band-deep']);
  });

  it('says what each section is', async () => {
    wrapper = await mountPage();

    expect(wrapper.findAll('.section-description').map(p => p.text())).toEqual([
      'Early years',
      'Primary school',
      'Junior and senior secondary',
    ]);
  });

  it('shows how many active students are in each class', async () => {
    await add('A', 'Primary', 'Primary 1');
    await add('B', 'Primary', 'Primary 1');
    await add('C', 'Primary', 'Primary 4');
    await add('Left', 'Primary', 'Primary 4', { status: 'left', leftSession: '2026/2027', leftTerm: 1 });
    wrapper = await mountPage();
    const primary = panels(wrapper)[1];

    expect(primary.findAll('.class-count').map(text)).toEqual(['2 students', '0 students', '0 students', '1 student', '0 students']);
    expect(primary.findAll('.class-count.is-empty')).toHaveLength(3);
    expect(panels(wrapper)[0].findAll('.class-count').map(text)).toEqual(['0 students', '0 students', '0 students']);
  });

  it('opens the section page from its button', async () => {
    wrapper = await mountPage();

    expect(wrapper.findAll('.section-open').map(a => a.text())).toEqual(['Open Nursery', 'Open Primary', 'Open Secondary']);
    expect(links(wrapper, '.section-open')).toEqual(['/section/Nursery', '/section/Primary', '/section/Secondary']);
  });

  it('draws its icons as decoration, hidden from screen readers', async () => {
    wrapper = await mountPage();

    expect(wrapper.findAll('svg').every(svg => svg.attributes('aria-hidden') === 'true')).toBe(true);
    expect(wrapper.html()).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });
});
