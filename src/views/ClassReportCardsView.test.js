// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils';
import db from '../db';
import { saveTermResult } from '../data/results';
import { usePeriod } from '../composables/usePeriod';
import ClassReportCardsView from './ClassReportCardsView.vue';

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

const score = (subject, testMark, examMark, grade = '') => ({
  subject,
  testMark,
  examMark,
  total: (testMark ?? 0) + (examMark ?? 0),
  grade,
});

async function addStudent(fullName, subjects, when = period.value) {
  const id = await db.students.add({ fullName, ...cls });
  if (subjects) await saveTermResult({ id, ...cls }, when, subjects);
  return id;
}

async function mountPage(check) {
  const wrapper = mount(ClassReportCardsView, {
    attachTo: document.body,
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
  await settle(() => check(wrapper));
  return wrapper;
}

const sheets = wrapper => wrapper.findAll('.report-sheet');
const cells = sheet => sheet.findAll('.report-table')[0].findAll('tbody tr').map(tr => tr.findAll('td').slice(1).map(td => td.text()));

let wrapper;

beforeEach(async () => {
  await db.students.clear();
  await db.results.clear();
  await db.schoolSettings.clear();
});

afterEach(() => {
  wrapper?.unmount();
  vi.restoreAllMocks();
});

describe('the report cards of a class', () => {
  it('shows one report card per student with scores, in name order', async () => {
    await addStudent('Chidi Okafor', [score('Mathematics', 30, 40, 'A')]);
    await addStudent('Amina Bello', [score('Mathematics', 36, 50, 'A')]);

    wrapper = await mountPage(w => expect(sheets(w)).toHaveLength(2));

    expect(wrapper.find('h1').text()).toBe('Primary 1 Report Cards');
    expect(wrapper.find('.report-cards-subtitle').text()).toContain('2 report cards');
    expect(sheets(wrapper).map(s => s.find('.student-meta-grid').text())).toEqual([
      expect.stringContaining('Amina Bello'),
      expect.stringContaining('Chidi Okafor'),
    ]);
    expect(sheets(wrapper)[0].find('.rank-highlight').text()).toBe('#1');
    expect(sheets(wrapper)[1].find('.rank-highlight').text()).toBe('#2');
  });

  it("puts each student's own marks on their card, with Absent for a blank mark", async () => {
    await addStudent('Amina Bello', [score('Mathematics', 36, null, 'F'), score('English Language', 30, 50, 'A')]);
    await addStudent('Bola Adewale', [score('Mathematics', 0, 40, 'E')]);

    wrapper = await mountPage(w => expect(sheets(w)).toHaveLength(2));

    expect(cells(sheets(wrapper)[0])).toEqual([
      ['Mathematics', '36', 'Absent', '36', 'F', 'Fail'],
      ['English Language', '30', '50', '80', 'A', 'Excellent'],
    ]);
    expect(cells(sheets(wrapper)[1])).toEqual([['Mathematics', '0', '40', '40', 'E', 'Poor']]);
  });

  it('names the students left out for having no scores this term', async () => {
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    await addStudent('Bola Adewale');

    wrapper = await mountPage(w => expect(sheets(w)).toHaveLength(1));

    expect(wrapper.find('.report-cards-subtitle').text()).toContain('1 report card');
    expect(wrapper.find('.report-cards-note').text()).toBe('Left out, with no scores saved for this term: Bola Adewale.');
  });

  it("prints the school's name on every card", async () => {
    await db.schoolSettings.add({ name: 'Greenwood Academy', logoUrl: '' });
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    await addStudent('Bola Adewale', [score('Mathematics', 30, 50)]);

    wrapper = await mountPage(w => expect(sheets(w)).toHaveLength(2));

    expect(wrapper.findAll('.school-name').map(el => el.text())).toEqual(['Greenwood Academy', 'Greenwood Academy']);
  });

  it('follows the term in use', async () => {
    const start = { ...period.value };
    const other = { session: start.session, term: start.term === 3 ? 2 : 3 };
    const id = await addStudent('Amina Bello', [score('Mathematics', 36, 50, 'A')]);
    await saveTermResult({ id, ...cls }, other, [score('Mathematics', 10, 10, 'F')]);
    wrapper = await mountPage(w => expect(cells(sheets(w)[0])[0][3]).toBe('86'));

    await setPeriod(other);
    await settle(() => expect(cells(sheets(wrapper)[0])[0][3]).toBe('20'));

    await setPeriod(start);
  });

  it('says so when no scores are saved for the term, with nothing to print', async () => {
    await addStudent('Amina Bello');

    wrapper = await mountPage(w => expect(w.find('.report-cards-empty').exists()).toBe(true));

    expect(wrapper.find('.report-cards-empty').text()).toContain('No scores have been saved for Primary 1');
    expect(wrapper.find('.report-cards-header button').exists()).toBe(false);
    expect(sheets(wrapper)).toHaveLength(0);
  });

  it('says so when the class has no students', async () => {
    wrapper = await mountPage(w => expect(w.find('.report-cards-empty').exists()).toBe(true));

    expect(wrapper.find('.report-cards-empty').text()).toContain('Primary 1 has no students yet.');
  });

  it('prints from the Print all button', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    await addStudent('Amina Bello', [score('Mathematics', 36, 50)]);
    wrapper = await mountPage(w => expect(sheets(w)).toHaveLength(1));

    await wrapper.find('.report-cards-header button').trigger('click');

    expect(print).toHaveBeenCalledTimes(1);
  });
});
