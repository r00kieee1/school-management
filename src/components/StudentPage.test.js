// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { reactive } from 'vue';
import db from '../db';
import * as resultsData from '../data/results';
import { saveTermResult } from '../data/results';
import { saveSubjectLimits } from '../data/settings';
import { usePeriod } from '../composables/usePeriod';
import { PRIMARY_SUBJECTS } from '../utils/subjects';
import { toastState, hideToast } from '../utils/toast';
import StudentPage from './StudentPage.vue';

// Reactive, as the router's is, so the page sees the address change.
const route = reactive({ params: {} });
const replace = vi.fn();
// The guards the page registers with the router, to call as the router would.
const guards = {};

vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ replace }),
  onBeforeRouteLeave: fn => { guards.leave = fn; },
  onBeforeRouteUpdate: fn => { guards.update = fn; },
}));

const cls = { section: 'Primary', class: 'Primary 1' };
const { period, setPeriod } = usePeriod();
const firstTerm = { session: period.value.session, term: 1 };

// Dexie runs on real timers, so wait for the page to finish what it started.
async function settle(check) {
  await vi.waitFor(async () => {
    await flushPromises();
    check();
  });
}

async function addStudent(fullName) {
  return db.students.add({ fullName, gender: 'Female', bloodGroup: 'O+', dob: '2018-03-04', ...cls });
}

async function mountPage(studentId) {
  route.params = { sectionName: cls.section, className: cls.class, studentId: String(studentId) };
  const wrapper = mount(StudentPage, { attachTo: document.body });
  await settle(() => expect(wrapper.find('tbody tr').exists()).toBe(true));
  return wrapper;
}

const row = (wrapper, index) => wrapper.findAll('tbody tr')[index];
const cells = (wrapper, index) => row(wrapper, index).findAll('td').map(td => td.text());
const button = (wrapper, label) => wrapper.findAll('.actions-row button').find(b => b.text().includes(label));

async function enter(wrapper, index, subject, testMark, examMark) {
  await row(wrapper, index).find('select').setValue(subject);
  const [test, exam] = row(wrapper, index).findAll('input');
  await test.setValue(testMark);
  await exam.setValue(examMark);
}

let wrapper;
let amina;

beforeEach(async () => {
  await db.students.clear();
  await db.results.clear();
  await setPeriod(firstTerm);
  await saveSubjectLimits({});
  hideToast();
  replace.mockClear();
  amina = await addStudent('Amina Bello');
});

afterEach(() => {
  wrapper?.unmount();
});

describe('opening a student', () => {
  it('says so when the student does not exist', async () => {
    route.params = { sectionName: cls.section, className: cls.class, studentId: '9999' };
    wrapper = mount(StudentPage);
    await flushPromises();

    expect(wrapper.text()).toBe('Student not found.');
  });

  it('sends a student opened under the wrong class to their own class', async () => {
    route.params = { sectionName: 'Secondary', className: 'SS-1', studentId: String(amina) };
    wrapper = mount(StudentPage);

    await settle(() => expect(replace).toHaveBeenCalledWith(`/student/Primary/Primary 1/${amina}`));
    expect(wrapper.find('tbody tr').exists()).toBe(false);
    expect(await db.results.count()).toBe(0);
  });

  it('stays put when the address matches the student\'s class', async () => {
    wrapper = await mountPage(amina);

    expect(replace).not.toHaveBeenCalled();
  });

  it('starts with one empty row offering the section\'s subjects', async () => {
    wrapper = await mountPage(amina);

    expect(wrapper.findAll('tbody tr')).toHaveLength(1);
    expect(wrapper.find('.scores-count').text()).toBe('1 Subjects Recorded');
    const offered = row(wrapper, 0).findAll('option').slice(1).map(o => o.text());
    expect(offered).toEqual(PRIMARY_SUBJECTS);
  });

  it('shows the scores saved for the term in use', async () => {
    await saveTermResult({ id: amina, ...cls }, firstTerm, [
      { subject: 'Mathematics', testMark: 30, examMark: 45, total: 75, grade: 'A' },
    ]);
    wrapper = await mountPage(amina);

    expect(row(wrapper, 0).find('select').element.value).toBe('Mathematics');
    expect(row(wrapper, 0).findAll('input').map(i => i.element.value)).toEqual(['30', '45']);
    expect(cells(wrapper, 0).slice(3, 5)).toEqual(['75', 'A']);
    expect(wrapper.find('.scores-period').text()).toBe(`${firstTerm.session} · First Term`);
  });
});

describe('entering marks', () => {
  it('keeps the mark fields locked until a subject is picked', async () => {
    wrapper = await mountPage(amina);
    const inputs = () => row(wrapper, 0).findAll('input').map(i => i.element.disabled);

    expect(inputs()).toEqual([true, true]);
    await row(wrapper, 0).find('select').setValue('Mathematics');
    expect(inputs()).toEqual([false, false]);
  });

  it('adds the test and exam marks and grades the total', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);

    expect(cells(wrapper, 0).slice(3, 5)).toEqual(['85', 'A']);
  });

  it('raises negative marks to zero', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', -5, -1);

    expect(row(wrapper, 0).findAll('input').map(i => i.element.value)).toEqual(['0', '0']);
    expect(cells(wrapper, 0).slice(3, 5)).toEqual(['0', 'F']);
  });

  it('reads a blank mark as absent once a subject is picked', async () => {
    wrapper = await mountPage(amina);
    const placeholders = () => row(wrapper, 0).findAll('input').map(i => i.element.placeholder);

    expect(placeholders()).toEqual(['Test Mark', 'Exam Mark']);
    await row(wrapper, 0).find('select').setValue('Mathematics');
    expect(placeholders()).toEqual(['Absent', 'Absent']);
    expect(cells(wrapper, 0).slice(3, 5)).toEqual(['0', 'F']);
  });

  it('makes a cleared mark blank again instead of 0', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 36, 50);
    await row(wrapper, 0).findAll('input')[1].setValue('');

    expect(row(wrapper, 0).findAll('input').map(i => i.element.value)).toEqual(['36', '']);
    expect(cells(wrapper, 0).slice(3, 5)).toEqual(['36', 'F']);
  });

  it('keeps a typed 0 as 0', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 0, 50);

    expect(row(wrapper, 0).findAll('input').map(i => i.element.value)).toEqual(['0', '50']);
    expect(cells(wrapper, 0).slice(3, 5)).toEqual(['50', 'C']);
  });

  it('caps the test mark at 40 and the exam mark at 60', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 55, 99);

    expect(row(wrapper, 0).findAll('input').map(i => i.element.value)).toEqual(['40', '60']);
    expect(cells(wrapper, 0).slice(3, 5)).toEqual(['100', 'A+']);
  });
});

describe('subject rows', () => {
  it('does not offer a subject already picked in another row', async () => {
    wrapper = await mountPage(amina);
    await row(wrapper, 0).find('select').setValue('Mathematics');
    await button(wrapper, 'Add Subject').trigger('click');

    const maths = sel => sel.findAll('option').find(o => o.element.value === 'Mathematics');
    const second = maths(row(wrapper, 1).find('select'));
    expect(second.element.disabled).toBe(true);
    expect(second.text()).toBe('Mathematics (Selected)');
    expect(maths(row(wrapper, 0).find('select')).element.disabled).toBe(false);
  });

  it('starts a new row on the next subject in the section\'s order', async () => {
    wrapper = await mountPage(amina);
    const subjectOf = index => row(wrapper, index).find('select').element.value;
    await row(wrapper, 0).find('select').setValue('Mathematics');

    await button(wrapper, 'Add Subject').trigger('click');
    await button(wrapper, 'Add Subject').trigger('click');

    expect([subjectOf(1), subjectOf(2)]).toEqual([PRIMARY_SUBJECTS[1], PRIMARY_SUBJECTS[2]]);
    expect(row(wrapper, 1).find('input').element.value).toBe('');
  });

  it('carries on from the last row, skipping subjects already taken and going round', async () => {
    wrapper = await mountPage(amina);
    const subjectOf = index => row(wrapper, index).find('select').element.value;
    await row(wrapper, 0).find('select').setValue('English Language');
    await button(wrapper, 'Add Subject').trigger('click');
    await row(wrapper, 1).find('select').setValue(PRIMARY_SUBJECTS[9]);

    await button(wrapper, 'Add Subject').trigger('click');
    await button(wrapper, 'Add Subject').trigger('click');

    // After the last subject in the list it goes back to the first, then
    // skips English Language, which the first row has.
    expect([subjectOf(2), subjectOf(3)]).toEqual(['Mathematics', 'Basic Science']);
  });

  it('gives every subject once when rows are added to the limit', async () => {
    wrapper = await mountPage(amina);
    const add = button(wrapper, 'Add Subject');
    for (let i = 0; i < 9; i++) await add.trigger('click');

    const picked = wrapper.findAll('tbody tr').map(tr => tr.find('select').element.value);
    expect(picked[0]).toBe('');
    expect(new Set(picked.slice(1)).size).toBe(9);
    expect(picked.slice(1)).toEqual(PRIMARY_SUBJECTS.slice(0, 9));
  });

  it('stops at ten rows', async () => {
    wrapper = await mountPage(amina);
    const add = button(wrapper, 'Add Subject');
    for (let i = 0; i < 9; i++) await add.trigger('click');

    expect(wrapper.findAll('tbody tr')).toHaveLength(10);
    expect(add.element.disabled).toBe(true);
  });

  it('removes the chosen row, and clears the row when it is the only one', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);
    await button(wrapper, 'Add Subject').trigger('click');
    await enter(wrapper, 1, 'English Language', 20, 30);

    await row(wrapper, 0).find('.btn-remove-row').trigger('click');
    expect(wrapper.findAll('tbody tr')).toHaveLength(1);
    expect(row(wrapper, 0).find('select').element.value).toBe('English Language');

    await row(wrapper, 0).find('.btn-remove-row').trigger('click');
    expect(wrapper.findAll('tbody tr')).toHaveLength(1);
    expect(row(wrapper, 0).find('select').element.value).toBe('');
    expect(cells(wrapper, 0)[3]).toBe('0');
  });
});

describe('saving scores', () => {
  it('refuses a row with no subject and saves nothing', async () => {
    wrapper = await mountPage(amina);
    await button(wrapper, 'Save Scores').trigger('click');
    await flushPromises();

    expect(toastState).toMatchObject({
      visible: true,
      type: 'error',
      message: 'Please pick a subject for every row before saving.',
    });
    expect(await db.results.count()).toBe(0);
  });

  it('saves a blank mark as absent and totals what was sat', async () => {
    wrapper = await mountPage(amina);
    await row(wrapper, 0).find('select').setValue('Mathematics');
    await row(wrapper, 0).findAll('input')[0].setValue(36);
    await button(wrapper, 'Save Scores').trigger('click');

    await settle(() => expect(toastState).toMatchObject({ visible: true, message: 'Academic scores saved successfully!' }));
    const [saved] = await db.results.toArray();
    expect(saved.subjects[0]).toMatchObject({ subject: 'Mathematics', testMark: 36, examMark: null, total: 36, grade: 'F' });
    expect(row(wrapper, 0).findAll('input').map(i => i.element.value)).toEqual(['36', '']);
  });

  it('counts a subject absent for both as 0 in the class position', async () => {
    const bola = await addStudent('Bola Ade');
    await saveTermResult({ id: bola, ...cls }, firstTerm, [{ subject: 'Mathematics', total: 10 }]);

    wrapper = await mountPage(amina);
    await row(wrapper, 0).find('select').setValue('Mathematics');
    await button(wrapper, 'Save Scores').trigger('click');

    await settle(() => expect(wrapper.find('.position-badge').text()).toContain('Rank #2'));
    const saved = await db.results.where('studentId').equals(amina).first();
    expect(saved.subjects[0]).toMatchObject({ testMark: null, examMark: null, total: 0, grade: 'F' });
  });

  it('stores the scores against the student, class, session and term', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);
    await button(wrapper, 'Add Subject').trigger('click');
    await enter(wrapper, 1, 'English Language', 20, 30);
    await button(wrapper, 'Save Scores').trigger('click');

    await settle(() => expect(toastState).toMatchObject({ visible: true, message: 'Academic scores saved successfully!' }));
    const saved = await db.results.toArray();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      studentId: amina,
      section: 'Primary',
      class: 'Primary 1',
      session: firstTerm.session,
      term: 1,
      position: 1,
    });
    expect(saved[0].subjects.map(s => [s.subject, s.testMark, s.examMark, s.total, s.grade])).toEqual([
      ['Mathematics', 35, 50, 85, 'A'],
      ['English Language', 20, 30, 50, 'C'],
    ]);
  });

  it('replaces the term\'s earlier scores instead of adding a second set', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 10, 20);
    await button(wrapper, 'Save Scores').trigger('click');
    await settle(() => expect(toastState.visible).toBe(true));
    hideToast();

    await enter(wrapper, 0, 'Mathematics', 35, 50);
    await button(wrapper, 'Save Scores').trigger('click');
    await settle(() => expect(toastState.visible).toBe(true));

    const saved = await db.results.toArray();
    expect(saved).toHaveLength(1);
    expect(saved[0].subjects[0].total).toBe(85);
  });

  it('re-ranks the class and shows the student\'s new position', async () => {
    const bola = await addStudent('Bola Ade');
    const chidi = await addStudent('Chidi Okafor');
    await saveTermResult({ id: bola, ...cls }, firstTerm, [{ subject: 'Mathematics', total: 90 }]);
    await saveTermResult({ id: chidi, ...cls }, firstTerm, [{ subject: 'Mathematics', total: 40 }]);

    wrapper = await mountPage(amina);
    expect(wrapper.find('.position-badge').exists()).toBe(false);

    await enter(wrapper, 0, 'Mathematics', 30, 40);
    await button(wrapper, 'Save Scores').trigger('click');
    await settle(() => expect(wrapper.find('.position-badge').text()).toContain('Rank #2'));

    await enter(wrapper, 0, 'Mathematics', 40, 55);
    await button(wrapper, 'Save Scores').trigger('click');
    await settle(() => expect(wrapper.find('.position-badge').text()).toContain('Rank #1'));

    const positions = (await db.results.toArray()).map(r => [r.studentId, r.position]).sort();
    expect(positions).toEqual([[amina, 1], [bola, 2], [chidi, 3]]);
  });

  it('shares a position with a student on the same total and skips the next', async () => {
    const bola = await addStudent('Bola Ade');
    const chidi = await addStudent('Chidi Okafor');
    await saveTermResult({ id: bola, ...cls }, firstTerm, [{ subject: 'Mathematics', total: 70 }]);
    await saveTermResult({ id: chidi, ...cls }, firstTerm, [{ subject: 'Mathematics', total: 40 }]);

    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 30, 40);
    await button(wrapper, 'Save Scores').trigger('click');
    await settle(() => expect(wrapper.find('.position-badge').text()).toContain('Rank #1'));

    const positions = (await db.results.toArray()).map(r => [r.studentId, r.position]).sort();
    expect(positions).toEqual([[amina, 1], [bola, 1], [chidi, 3]]);
  });

  it('keeps each term\'s scores apart', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);
    await button(wrapper, 'Save Scores').trigger('click');
    await settle(() => expect(toastState.visible).toBe(true));

    await setPeriod({ session: firstTerm.session, term: 2 });
    await settle(() => expect(wrapper.find('.scores-period').text()).toContain('Second Term'));
    await settle(() => expect(row(wrapper, 0).find('select').element.value).toBe(''));

    await setPeriod(firstTerm);
    await settle(() => expect(row(wrapper, 0).find('select').element.value).toBe('Mathematics'));
    expect(cells(wrapper, 0)[3]).toBe('85');
  });
});

describe('unsaved marks', () => {
  const second = { session: firstTerm.session, term: 2 };
  const dialog = () => wrapper.find('.confirm-modal');
  const choose = async label => {
    await dialog().findAll('button').find(b => b.text() === label).trigger('click');
  };
  const unsavedBadge = () => wrapper.find('.unsaved-badge').exists();

  it('has nothing to warn about on a page just opened', async () => {
    wrapper = await mountPage(amina);

    expect(unsavedBadge()).toBe(false);
    expect(await guards.leave()).toBe(true);
    expect(dialog().exists()).toBe(false);
  });

  it('does not count the empty first row as unsaved', async () => {
    wrapper = await mountPage(amina);

    expect(unsavedBadge()).toBe(false);
    expect(await guards.leave()).toBe(true);
  });

  it('counts an added row as unsaved, since it names a subject', async () => {
    wrapper = await mountPage(amina);
    await button(wrapper, 'Add Subject').trigger('click');

    expect(row(wrapper, 1).find('select').element.value).toBe('Mathematics');
    expect(unsavedBadge()).toBe(true);
  });

  it('marks the page as unsaved once a mark is typed, and clean again after saving', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);
    expect(unsavedBadge()).toBe(true);

    await button(wrapper, 'Save Scores').trigger('click');
    await settle(() => expect(toastState).toMatchObject({ visible: true, type: 'success' }));
    expect(unsavedBadge()).toBe(false);
    expect(await guards.leave()).toBe(true);
  });

  it('is clean again when a changed mark is put back', async () => {
    await saveTermResult({ id: amina, ...cls }, firstTerm, [
      { subject: 'Mathematics', testMark: 30, examMark: 45, total: 75, grade: 'A' },
    ]);
    wrapper = await mountPage(amina);
    const exam = row(wrapper, 0).findAll('input')[1];

    await exam.setValue('');
    expect(unsavedBadge()).toBe(true);
    await exam.setValue(45);
    expect(unsavedBadge()).toBe(false);
  });

  it('asks before leaving the page, and stays when told to', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);

    const leaving = guards.leave();
    await flushPromises();
    expect(dialog().text()).toContain('Amina Bello');
    expect(dialog().findAll('button').map(b => b.text())).toEqual(['Stay', 'Discard', 'Save']);

    await choose('Stay');
    expect(await leaving).toBe(false);
    expect(dialog().exists()).toBe(false);
    expect(row(wrapper, 0).findAll('input').map(i => i.element.value)).toEqual(['35', '50']);
    expect(await db.results.count()).toBe(0);
  });

  it('leaves without saving when the marks are discarded', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);

    const leaving = guards.leave();
    await flushPromises();
    await choose('Discard');

    expect(await leaving).toBe(true);
    expect(await db.results.count()).toBe(0);
  });

  it('saves first and then leaves when asked to save', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);

    const leaving = guards.leave();
    await flushPromises();
    await choose('Save');

    expect(await leaving).toBe(true);
    const [saved] = await db.results.toArray();
    expect(saved.subjects[0]).toMatchObject({ subject: 'Mathematics', total: 85 });
  });

  it('stays when the save is refused', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);
    await button(wrapper, 'Add Subject').trigger('click');
    // A row with no subject cannot be saved.
    await row(wrapper, 1).find('select').setValue('');

    const leaving = guards.leave();
    await flushPromises();
    await choose('Save');

    expect(await leaving).toBe(false);
    expect(toastState).toMatchObject({ visible: true, type: 'error' });
    expect(await db.results.count()).toBe(0);
  });

  it('asks the same before going from one student to another', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);

    const moving = guards.update();
    await flushPromises();
    expect(dialog().exists()).toBe(true);
    await choose('Stay');
    expect(await moving).toBe(false);
  });

  it('keeps the term when told to stay', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);

    const changing = setPeriod(second);
    await settle(() => expect(dialog().exists()).toBe(true));
    await choose('Stay');

    expect(await changing).toBe(false);
    expect(period.value.term).toBe(1);
    expect(row(wrapper, 0).findAll('input').map(i => i.element.value)).toEqual(['35', '50']);
  });

  it('changes the term and drops the marks when they are discarded', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);

    const changing = setPeriod(second);
    await settle(() => expect(dialog().exists()).toBe(true));
    await choose('Discard');

    expect(await changing).toBe(true);
    await settle(() => expect(wrapper.find('.scores-period').text()).toContain('Second Term'));
    await settle(() => expect(row(wrapper, 0).find('select').element.value).toBe(''));
    expect(await db.results.count()).toBe(0);
  });

  it('saves the marks in the term they were typed in before changing term', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);

    const changing = setPeriod(second);
    await settle(() => expect(dialog().exists()).toBe(true));
    await choose('Save');

    expect(await changing).toBe(true);
    await settle(() => expect(wrapper.find('.scores-period').text()).toContain('Second Term'));
    const saved = await db.results.toArray();
    expect(saved.map(r => [r.term, r.subjects[0].total])).toEqual([[1, 85]]);
  });

  it('changes the term without asking when nothing is unsaved', async () => {
    wrapper = await mountPage(amina);

    expect(await setPeriod(second)).toBe(true);
    expect(dialog().exists()).toBe(false);
  });

  it('warns the browser before the tab closes, only while marks are unsaved', async () => {
    wrapper = await mountPage(amina);
    const closing = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(closing()).toBe(false);
    await enter(wrapper, 0, 'Mathematics', 35, 50);
    expect(closing()).toBe(true);

    wrapper.unmount();
    wrapper = null;
    expect(closing()).toBe(false);
  });

  it('stops watching term changes once the page is closed', async () => {
    wrapper = await mountPage(amina);
    await enter(wrapper, 0, 'Mathematics', 35, 50);
    wrapper.unmount();
    wrapper = null;

    expect(await setPeriod(second)).toBe(true);
  });
});

describe('the subject limit', () => {
  const add = () => button(wrapper, 'Add Subject');
  const addUntilFull = async () => {
    for (let i = 0; i < 40 && !add().element.disabled; i++) await add().trigger('click');
    return wrapper.findAll('tbody tr').length;
  };
  const note = () => wrapper.find('.limit-note');

  async function mountIn(section, className) {
    const id = await db.students.add({ fullName: 'Tunde Bakare', gender: 'Male', bloodGroup: 'A+', dob: '2010-01-01', section, class: className });
    route.params = { sectionName: section, className, studentId: String(id) };
    const mounted = mount(StudentPage, { attachTo: document.body });
    await settle(() => expect(mounted.find('tbody tr').exists()).toBe(true));
    return mounted;
  }

  it('stops Primary at its ten subjects, though the default limit is 12', async () => {
    wrapper = await mountPage(amina);
    expect(note().exists()).toBe(false);

    expect(await addUntilFull()).toBe(10);
    expect(note().text()).toBe('Every Primary subject is already listed.');
  });

  it('stops Secondary at its thirteen subjects, though the default limit is 16', async () => {
    wrapper = await mountIn('Secondary', 'JSS-1');

    expect(await addUntilFull()).toBe(13);
  });

  it('stops at the limit the school set for the section', async () => {
    await saveSubjectLimits({ sections: { Primary: 3 } });
    wrapper = await mountPage(amina);

    expect(await addUntilFull()).toBe(3);
    expect(note().text()).toBe('Primary 1 takes up to 3 subjects. The limit can be changed in Settings.');
  });

  it('uses a senior secondary class\'s own limit', async () => {
    await saveSubjectLimits({ sections: { Secondary: 4 }, classes: { 'SS-1': 2 } });
    wrapper = await mountIn('Secondary', 'SS-1');

    expect(await addUntilFull()).toBe(2);
  });

  it('uses the Secondary limit for a senior class with none of its own', async () => {
    await saveSubjectLimits({ sections: { Secondary: 4 }, classes: { 'SS-1': 2 } });
    wrapper = await mountIn('Secondary', 'SS-2');

    expect(await addUntilFull()).toBe(4);
  });

  it('uses the Secondary limit for a junior secondary class', async () => {
    await saveSubjectLimits({ sections: { Secondary: 4 }, classes: { 'SS-1': 2 } });
    wrapper = await mountIn('Secondary', 'JSS-3');

    expect(await addUntilFull()).toBe(4);
  });

  it('keeps subjects already saved when the limit is lowered below them', async () => {
    await saveTermResult({ id: amina, ...cls }, firstTerm, [
      { subject: 'Mathematics', testMark: 30, examMark: 45, total: 75, grade: 'A' },
      { subject: 'English Language', testMark: 20, examMark: 30, total: 50, grade: 'C' },
      { subject: 'Basic Science', testMark: 10, examMark: 30, total: 40, grade: 'E' },
    ]);
    await saveSubjectLimits({ sections: { Primary: 2 } });
    wrapper = await mountPage(amina);

    expect(wrapper.findAll('tbody tr')).toHaveLength(3);
    expect(add().element.disabled).toBe(true);
    expect(note().text()).toBe('Primary 1 now takes up to 2 subjects. The subjects already here are kept.');

    await row(wrapper, 0).findAll('input')[0].setValue(35);
    await button(wrapper, 'Save Scores').trigger('click');
    await settle(() => expect(toastState).toMatchObject({ visible: true, type: 'success' }));
    const [saved] = await db.results.toArray();
    expect(saved.subjects.map(s => s.subject)).toEqual(['Mathematics', 'English Language', 'Basic Science']);
    expect(saved.subjects[0].total).toBe(80);
  });
});

describe('leaving while the page is still loading', () => {
  it('drops the load instead of asking for results without a student', async () => {
    const getTermResult = vi.spyOn(resultsData, 'getTermResult');
    const id = await addStudent('Amina Bello');
    await saveTermResult({ id, ...cls }, period.value, [{ subject: 'Mathematics', testMark: 36, examMark: 50, total: 86, grade: 'A' }]);
    route.params = { sectionName: cls.section, className: cls.class, studentId: String(id) };
    wrapper = mount(StudentPage, { attachTo: document.body });

    // Back to the class page before the student has loaded.
    route.params = { sectionName: cls.section, className: cls.class };
    await flushPromises();
    await new Promise(resolve => setTimeout(resolve, 100));
    await flushPromises();

    expect(getTermResult.mock.calls.every(([studentId]) => Number.isInteger(studentId))).toBe(true);
    expect(wrapper.find('tbody tr').exists()).toBe(false);
    getTermResult.mockRestore();
  });

  it('shows the student gone to, not the one left behind', async () => {
    const amina = await addStudent('Amina Bello');
    const bola = await addStudent('Bola Adewale');
    await saveTermResult({ id: amina, ...cls }, period.value, [{ subject: 'Mathematics', testMark: 36, examMark: 50, total: 86, grade: 'A' }]);
    await saveTermResult({ id: bola, ...cls }, period.value, [{ subject: 'English Language', testMark: 10, examMark: 20, total: 30, grade: 'F' }]);
    route.params = { sectionName: cls.section, className: cls.class, studentId: String(amina) };
    wrapper = mount(StudentPage, { attachTo: document.body });

    route.params = { sectionName: cls.section, className: cls.class, studentId: String(bola) };
    await settle(() => expect(wrapper.find('tbody tr select').element.value).toBe('English Language'));
    await new Promise(resolve => setTimeout(resolve, 100));
    await flushPromises();

    expect(wrapper.findAll('tbody tr')).toHaveLength(1);
    expect(wrapper.find('tbody tr select').element.value).toBe('English Language');
    expect(wrapper.text()).toContain('Bola Adewale');
    expect(wrapper.text()).not.toContain('Amina Bello');
  });
});
