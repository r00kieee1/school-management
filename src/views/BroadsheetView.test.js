// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils';
import db from '../db';
import { saveTermResult } from '../data/results';
import { usePeriod } from '../composables/usePeriod';
import { hideToast, toastState } from '../utils/toast';
import * as exporter from '../utils/export';
import BroadsheetView from './BroadsheetView.vue';

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sectionName: 'Primary', className: 'Primary 1' } }),
}));

const cls = { section: 'Primary', class: 'Primary 1' };
const { period, setPeriod } = usePeriod();

// Dexie runs on real timers, so wait for the page to finish what it started.
async function settle(check) {
  await vi.waitFor(async () => {
    await flushPromises();
    check();
  });
}

const score = (subject, testMark, examMark) => ({
  subject,
  testMark,
  examMark,
  total: (testMark ?? 0) + (examMark ?? 0),
  grade: '',
});

async function addStudent(fullName, subjects, where = cls, when = period.value) {
  const id = await db.students.add({ fullName, ...where });
  if (subjects) await saveTermResult({ id, ...where }, when, subjects);
  return id;
}

async function mountPage(check) {
  const wrapper = mount(BroadsheetView, {
    attachTo: document.body,
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
  await settle(() => check(wrapper));
  return wrapper;
}

const texts = (wrapper, selector) => wrapper.findAll(selector).map(el => el.text());
const rowTexts = (wrapper, index) => wrapper.findAll('tbody tr')[index].findAll('th, td').map(el => el.text());

let wrapper;

beforeEach(async () => {
  await db.students.clear();
  await db.results.clear();
  hideToast();
});

afterEach(() => {
  wrapper?.unmount();
  vi.restoreAllMocks();
});

describe('the class broadsheet', () => {
  it('shows students down and subjects across, with total, average and position', async () => {
    await addStudent('Chidi Okafor', [score('Mathematics', 30, 50), score('English Language', 20, 40)]);
    await addStudent('Amina Bello', [score('English Language', 30, 44), score('Mathematics', 36, 50)]);

    wrapper = await mountPage(w => expect(w.findAll('tbody tr')).toHaveLength(2));

    expect(wrapper.find('h1').text()).toBe('Primary 1 Broadsheet');
    expect(texts(wrapper, 'thead th')).toEqual(['#', 'Student', 'Mathematics', 'English Language', 'Total', 'Average', 'Position']);
    expect(rowTexts(wrapper, 0)).toEqual(['1', 'Amina Bello', '86', '74', '160', '80.00', '1']);
    expect(rowTexts(wrapper, 1)).toEqual(['2', 'Chidi Okafor', '80', '60', '140', '70.00', '2']);
  });

  it('reads Absent for a subject that was not sat and a dash for one not taken', async () => {
    await addStudent('Amina Bello', [score('Mathematics', null, null), score('English Language', 0, 0)]);
    await addStudent('Bola Adewale', [score('English Language', 36, null)]);

    wrapper = await mountPage(w => expect(w.findAll('tbody tr')).toHaveLength(2));

    expect(rowTexts(wrapper, 0)).toEqual(['1', 'Amina Bello', 'Absent', '0', '0', '0.00', '2']);
    expect(rowTexts(wrapper, 1)).toEqual(['2', 'Bola Adewale', '—', '36', '36', '36.00', '1']);
    expect(wrapper.find('.cell-absent').text()).toBe('Absent');
  });

  it('keeps a row for a student with nothing saved this term', async () => {
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    await addStudent('Bola Adewale');

    wrapper = await mountPage(w => expect(w.findAll('tbody tr')).toHaveLength(2));

    expect(rowTexts(wrapper, 1)).toEqual(['2', 'Bola Adewale', '—', '—', '—', '—']);
  });

  it('links each student to their own page', async () => {
    const id = await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);

    wrapper = await mountPage(w => expect(w.findAll('tbody tr')).toHaveLength(1));

    expect(wrapper.findComponent(RouterLinkStub).props('to')).toBe(`/student/Primary/Primary 1/${id}`);
  });

  it('leaves out other classes and other terms', async () => {
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    await addStudent('Other Class', [score('Home Economics', 40, 60)], { section: 'Primary', class: 'Primary 2' });
    const other = { session: period.value.session, term: period.value.term === 3 ? 2 : 3 };
    await addStudent('Other Term', [score('Basic Science', 40, 60)], cls, other);

    wrapper = await mountPage(w => expect(w.findAll('tbody tr')).toHaveLength(2));

    expect(texts(wrapper, 'thead th')).toEqual(['#', 'Student', 'Mathematics', 'Total', 'Average', 'Position']);
    expect(texts(wrapper, 'tbody th')).toEqual(['Amina Bello', 'Other Term']);
  });

  it('keeps a student who has left on the sheet of a term they have results in', async () => {
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    const gone = await addStudent('Left School', [score('Mathematics', 30, 50)]);
    await db.students.update(gone, { status: 'left', leftSession: period.value.session, leftTerm: period.value.term });

    wrapper = await mountPage(w => expect(w.findAll('tbody tr')).toHaveLength(2));

    expect(texts(wrapper, 'tbody th')).toEqual(['Amina Bello', 'Left School']);
  });

  it('follows the term in use', async () => {
    const start = { ...period.value };
    const other = { session: start.session, term: start.term === 3 ? 2 : 3 };
    const id = await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    await saveTermResult({ id, ...cls }, other, [score('Mathematics', 10, 10)]);
    wrapper = await mountPage(w => expect(rowTexts(w, 0)[2]).toBe('86'));

    await setPeriod(other);
    await settle(() => expect(rowTexts(wrapper, 0)[2]).toBe('20'));

    await setPeriod(start);
  });

  it('says so when the class has no students', async () => {
    wrapper = await mountPage(w => expect(w.find('.broadsheet-empty').exists()).toBe(true));

    expect(wrapper.find('.broadsheet-empty').text()).toContain('Primary 1 has no students yet.');
    expect(wrapper.find('table').exists()).toBe(false);
    expect(wrapper.find('.broadsheet-actions').exists()).toBe(false);
  });

  it('says so when no scores are saved for the term, and offers nothing to export', async () => {
    await addStudent('Amina Bello');

    wrapper = await mountPage(w => expect(w.find('.broadsheet-empty').exists()).toBe(true));

    expect(wrapper.find('.broadsheet-empty').text()).toContain('No scores have been saved for Primary 1');
    expect(wrapper.find('.broadsheet-actions').exists()).toBe(false);
  });

  it('exports the sheet on screen as CSV', async () => {
    const exportCsv = vi.spyOn(exporter, 'exportBroadsheetCSV').mockImplementation(() => {});
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    wrapper = await mountPage(w => expect(w.findAll('tbody tr')).toHaveLength(1));

    await wrapper.findAll('.broadsheet-actions button')[0].trigger('click');

    expect(exportCsv).toHaveBeenCalledTimes(1);
    const [sheet, forClass, forPeriod] = exportCsv.mock.calls[0];
    expect(sheet.rows[0]).toMatchObject({ fullName: 'Amina Bello', total: 86 });
    expect(forClass).toEqual(cls);
    expect(forPeriod).toEqual(period.value);
    expect(toastState).toMatchObject({ visible: true, message: 'Broadsheet exported as CSV.' });
  });

  it('prints from the Print button', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    wrapper = await mountPage(w => expect(w.findAll('tbody tr')).toHaveLength(1));

    await wrapper.findAll('.broadsheet-actions button')[1].trigger('click');

    expect(print).toHaveBeenCalledTimes(1);
  });
});
