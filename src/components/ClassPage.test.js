// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import db from '../db';
import { saveTermResult } from '../data/results';
import { usePeriod } from '../composables/usePeriod';
import { toastState, hideToast } from '../utils/toast';
import ClassPage from './ClassPage.vue';

const push = vi.fn();

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sectionName: 'Primary', className: 'Primary 1' } }),
  useRouter: () => ({ push }),
}));

const cls = { section: 'Primary', class: 'Primary 1' };
const { period } = usePeriod();

// Dexie runs on real timers, so wait for the page to finish what it started.
async function settle(check) {
  await vi.waitFor(async () => {
    await flushPromises();
    check();
  });
}

async function addStudent(fullName, extra = {}) {
  return db.students.add({ fullName, gender: 'Female', bloodGroup: 'O+', dob: '2018-03-04', ...cls, ...extra });
}

async function giveScore(id, total) {
  await saveTermResult({ id, ...cls }, period.value, [{ subject: 'Mathematics', total }]);
}

async function mountPage(expectedStudents = 0) {
  const wrapper = mount(ClassPage, { attachTo: document.body });
  await settle(() => expect(wrapper.findAll('.student-list-item')).toHaveLength(expectedStudents));
  return wrapper;
}

const names = wrapper => wrapper.findAll('.student-name').map(n => n.text());

let wrapper;

beforeEach(async () => {
  await db.students.clear();
  await db.results.clear();
  push.mockClear();
  hideToast();
});

afterEach(() => {
  wrapper?.unmount();
});

describe('adding a student', () => {
  it('names every required field left empty and saves nothing', async () => {
    wrapper = await mountPage();
    await wrapper.find('.empty-state-card button').trigger('click');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.findAll('.field-error').map(e => e.text())).toEqual([
      'Full name is required.',
      'Date of birth is required.',
      'Please select a gender.',
      'Please select a blood group.',
    ]);
    expect(wrapper.find('.form-container').exists()).toBe(true);
    expect(await db.students.count()).toBe(0);
  });

  it('treats a name of only spaces as empty', async () => {
    wrapper = await mountPage();
    await wrapper.find('.empty-state-card button').trigger('click');
    await wrapper.find('#fullName').setValue('   ');
    await wrapper.find('#dob').setValue('2018-03-04');
    await wrapper.find('input[value="Female"]').setValue();
    await wrapper.find('input[value="O+"]').setValue();
    await wrapper.find('form').trigger('submit');

    expect(wrapper.findAll('.field-error').map(e => e.text())).toEqual(['Full name is required.']);
    expect(await db.students.count()).toBe(0);
  });

  it('saves a complete form into this class and lists the student', async () => {
    wrapper = await mountPage();
    await wrapper.find('.empty-state-card button').trigger('click');
    await wrapper.find('#fullName').setValue('Amina Bello');
    await wrapper.find('#dob').setValue('2018-03-04');
    await wrapper.find('input[value="Female"]').setValue();
    await wrapper.find('input[value="O+"]').setValue();
    await wrapper.find('#gName').setValue('Mrs Bello');
    await wrapper.find('form').trigger('submit');

    await settle(() => expect(names(wrapper)).toEqual(['Amina Bello']));
    expect(wrapper.find('.form-container').exists()).toBe(false);
    expect(wrapper.find('.class-subtitle').text()).toContain('1 Enrolled Students');
    expect(toastState.message).toBe('Student added successfully!');

    const [saved] = await db.students.toArray();
    expect(saved).toMatchObject({
      fullName: 'Amina Bello',
      dob: '2018-03-04',
      gender: 'Female',
      bloodGroup: 'O+',
      gName: 'Mrs Bello',
      section: 'Primary',
      class: 'Primary 1',
    });
  });

  it('leaves out students of other classes', async () => {
    await addStudent('Amina Bello');
    await addStudent('Chidi Okafor', { class: 'Primary 2' });
    wrapper = await mountPage(1);

    expect(names(wrapper)).toEqual(['Amina Bello']);
  });
});

describe('the student form', () => {
  const openAdd = async () => {
    wrapper = await mountPage();
    await wrapper.find('.empty-state-card button').trigger('click');
  };

  it('says which class the student is being enrolled into', async () => {
    await openAdd();

    expect(wrapper.find('.form-container h2').text()).toBe('Add Student');
    expect(wrapper.find('.form-subtitle').text()).toBe('Enroll a new student into Primary 1');
    expect(wrapper.find('.form-container button[type="submit"]').text()).toBe('Save Student');
  });

  it('groups its fields under three headings', async () => {
    await openAdd();

    expect(wrapper.findAll('.form-section legend').map(l => l.text())).toEqual([
      'Student information',
      'Health & medical',
      'Guardian & family details',
    ]);
  });

  it('offers gender and blood group as named groups of choices', async () => {
    await openAdd();
    const groups = wrapper.findAll('[role="radiogroup"]');

    expect(groups.map(g => wrapper.find(`#${g.attributes('aria-labelledby')}`).text())).toEqual(['Gender', 'Blood Group']);
    expect(groups[0].findAll('input[type="radio"][name="gender"]').map(i => i.element.value)).toEqual(['Male', 'Female', 'Other']);
    expect(groups[1].findAll('input[type="radio"][name="bloodGroup"]').map(i => i.element.value)).toEqual(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
  });

  it('saves the choices made', async () => {
    await openAdd();
    await wrapper.find('#fullName').setValue('Amina Bello');
    await wrapper.find('#dob').setValue('2018-03-04');
    await wrapper.find('input[name="gender"][value="Female"]').setValue(true);
    await wrapper.find('input[name="bloodGroup"][value="AB-"]').setValue(true);
    await wrapper.find('form').trigger('submit');

    await settle(() => expect(names(wrapper)).toEqual(['Amina Bello']));
    expect(await db.students.toArray()).toMatchObject([{ fullName: 'Amina Bello', gender: 'Female', bloodGroup: 'AB-', ...cls }]);
  });

  it('invites a photo until one is chosen, and has a label for the file field', async () => {
    await openAdd();

    expect(wrapper.find('.photo-picker').text()).toContain('Upload Photo');
    expect(wrapper.find('.photo-picker img').exists()).toBe(false);
    expect(wrapper.find('#passport').attributes('aria-label')).toBe('Passport photo');
  });

  it('shows the saved photo and names the student\'s class when editing', async () => {
    await addStudent('Amina Bello', { passport: 'data:image/jpeg;base64,AAAA' });
    wrapper = await mountPage(1);
    await wrapper.find('.btn-edit-student').trigger('click');

    expect(wrapper.find('.form-subtitle').text()).toBe('Update the details of a student in Primary 1');
    expect(wrapper.find('.photo-picker img').attributes('src')).toBe('data:image/jpeg;base64,AAAA');
    expect(wrapper.find('.form-container button[type="submit"]').text()).toBe('Update Student');
    expect(wrapper.find('input[name="gender"]:checked').element.value).toBe('Female');
  });
});

describe('editing a student', () => {
  it('opens the form with the saved details and updates the same record', async () => {
    const id = await addStudent('Amina Bello');
    wrapper = await mountPage(1);
    await wrapper.find('.btn-edit-student').trigger('click');

    expect(wrapper.find('.form-container h2').text()).toBe('Edit Student');
    expect(wrapper.find('#fullName').element.value).toBe('Amina Bello');

    await wrapper.find('#fullName').setValue('Amina Bello-Yusuf');
    await wrapper.find('form').trigger('submit');

    await settle(() => expect(names(wrapper)).toEqual(['Amina Bello-Yusuf']));
    expect(toastState.message).toBe('Student updated successfully!');
    expect(await db.students.count()).toBe(1);
    expect((await db.students.get(id)).fullName).toBe('Amina Bello-Yusuf');
  });
});

describe('moving a student to another class', () => {
  const classField = wrapper => wrapper.find('#studentClass');
  const pick = (wrapper, name) => classField(wrapper).findAll('option').find(o => o.text() === name).setSelected();

  it('is not offered when adding a student', async () => {
    wrapper = await mountPage();
    await wrapper.find('.empty-state-card button').trigger('click');

    expect(classField(wrapper).exists()).toBe(false);
  });

  it('offers every class by section, starting on the one the student is in', async () => {
    await addStudent('Amina Bello');
    wrapper = await mountPage(1);
    await wrapper.find('.btn-edit-student').trigger('click');

    expect(classField(wrapper).findAll('optgroup').map(g => g.attributes('label'))).toEqual(['Nursery', 'Primary', 'Secondary']);
    expect(classField(wrapper).findAll('option')).toHaveLength(14);
    expect(classField(wrapper).element.selectedOptions[0].text).toBe('Primary 1');
    expect(wrapper.find('.field-note').exists()).toBe(false);
  });

  it('moves the student, in the same section or another, with the results of the term in use', async () => {
    const amina = await addStudent('Amina Bello');
    const bola = await addStudent('Bola Adewale');
    const chidi = await addStudent('Chidi Okafor');
    await giveScore(amina, 95);
    await giveScore(bola, 90);
    await giveScore(chidi, 60);
    // Another term's result, which is not the one in use.
    const otherTerm = { session: period.value.session, term: period.value.term === 3 ? 2 : period.value.term + 1 };
    await saveTermResult({ id: amina, ...cls }, otherTerm, [{ subject: 'Mathematics', total: 70 }]);
    wrapper = await mountPage(3);

    await wrapper.findAll('.btn-edit-student')[0].trigger('click');
    await pick(wrapper, 'JSS-1');
    expect(wrapper.find('.field-note').text()).toBe(
      `Moves to JSS-1, with the results of ${period.value.session} · First Term. Results from other terms stay with Primary 1.`
    );
    await wrapper.find('form').trigger('submit');

    await settle(() => expect(names(wrapper)).toEqual(['Bola Adewale', 'Chidi Okafor']));
    expect(toastState.message).toBe('Amina Bello moved to JSS-1');
    expect(await db.students.get(amina)).toMatchObject({ fullName: 'Amina Bello', section: 'Secondary', class: 'JSS-1' });

    const rows = await db.results.where('studentId').equals(amina).toArray();
    const inUse = rows.find(r => r.term === period.value.term);
    expect(inUse).toMatchObject({ section: 'Secondary', class: 'JSS-1', position: 1 });
    expect(rows.find(r => r.term === otherTerm.term)).toMatchObject({ ...cls, position: 1 });

    // Primary 1 is ranked again without her, on the page as well.
    const left = await db.results.where('[section+class+session+term]').equals([cls.section, cls.class, period.value.session, period.value.term]).toArray();
    expect(Object.fromEntries(left.map(r => [r.studentId, r.position]))).toEqual({ [bola]: 1, [chidi]: 2 });
    expect(wrapper.findAll('.student-list-item').map(li => li.text()).every(t => !t.includes('#3'))).toBe(true);
    expect(wrapper.find('.class-subtitle').text()).toContain('2 Enrolled Students');
  });

  it('saves other changes without moving when the class is left alone', async () => {
    const id = await addStudent('Amina Bello');
    wrapper = await mountPage(1);
    await wrapper.find('.btn-edit-student').trigger('click');
    await pick(wrapper, 'Primary 3');
    await pick(wrapper, 'Primary 1');
    await wrapper.find('#gName').setValue('Mrs Bello');
    await wrapper.find('form').trigger('submit');

    await settle(() => expect(toastState.message).toBe('Student updated successfully!'));
    expect(await db.students.get(id)).toMatchObject({ ...cls, gName: 'Mrs Bello' });
    expect(names(wrapper)).toEqual(['Amina Bello']);
  });

  it('forgets a class picked in a form that was cancelled', async () => {
    const id = await addStudent('Amina Bello');
    wrapper = await mountPage(1);
    await wrapper.find('.btn-edit-student').trigger('click');
    await pick(wrapper, 'Primary 3');
    await wrapper.find('.close-x').trigger('click');

    await wrapper.find('.btn-edit-student').trigger('click');
    expect(classField(wrapper).element.selectedOptions[0].text).toBe('Primary 1');
    await wrapper.find('form').trigger('submit');

    await settle(() => expect(toastState.message).toBe('Student updated successfully!'));
    expect(await db.students.get(id)).toMatchObject(cls);
  });
});

describe('the student list', () => {
  beforeEach(async () => {
    const amina = await addStudent('Amina Bello');
    const chidi = await addStudent('Chidi Okafor', { gender: 'Male', bloodGroup: 'A+' });
    const bola = await addStudent('Bola Ade');
    await giveScore(amina, 60);
    await giveScore(chidi, 90);
    await giveScore(bola, 75);
  });

  it('shows each student\'s position for the term in use', async () => {
    wrapper = await mountPage(3);

    const rows = wrapper.findAll('.student-list-item').map(row => [
      row.find('.student-name').text(),
      row.find('.rank-mini').text(),
    ]);
    expect(rows).toEqual([
      ['Amina Bello', '#3'],
      ['Bola Ade', '#2'],
      ['Chidi Okafor', '#1'],
    ]);
  });

  it('sorts by name by default and by class rank when asked', async () => {
    wrapper = await mountPage(3);
    expect(names(wrapper)).toEqual(['Amina Bello', 'Bola Ade', 'Chidi Okafor']);

    await wrapper.find('#sort-select').setValue('rank-asc');
    expect(names(wrapper)).toEqual(['Chidi Okafor', 'Bola Ade', 'Amina Bello']);

    await wrapper.find('#sort-select').setValue('name-desc');
    expect(names(wrapper)).toEqual(['Chidi Okafor', 'Bola Ade', 'Amina Bello']);
  });

  it('searches by name, gender or blood group', async () => {
    wrapper = await mountPage(3);
    const search = wrapper.find('.search-input');

    await search.setValue('bola');
    expect(names(wrapper)).toEqual(['Bola Ade']);

    await search.setValue('a+');
    expect(names(wrapper)).toEqual(['Chidi Okafor']);

    await search.setValue('zainab');
    expect(wrapper.find('.no-results-card').text()).toContain('No students match "zainab"');

    await wrapper.find('.no-results-card button').trigger('click');
    expect(names(wrapper)).toHaveLength(3);
  });

  it('opens a student\'s page when their row is clicked', async () => {
    const amina = await db.students.where({ fullName: 'Amina Bello' }).first();
    wrapper = await mountPage(3);
    await wrapper.find('.student-item-main').trigger('click');

    expect(push).toHaveBeenCalledWith(`/student/Primary/Primary 1/${amina.id}`);
  });
});

describe('deleting a student', () => {
  let amina, chidi, bola;

  beforeEach(async () => {
    amina = await addStudent('Amina Bello');
    chidi = await addStudent('Chidi Okafor');
    bola = await addStudent('Bola Ade');
    await giveScore(amina, 60);
    await giveScore(chidi, 90);
    await giveScore(bola, 75);
  });

  it('asks first and keeps the student when cancelled', async () => {
    wrapper = await mountPage(3);
    await wrapper.findAll('.btn-delete-student')[2].trigger('click');

    expect(wrapper.find('.confirm-message').text())
      .toBe('Are you sure you want to delete Chidi Okafor? This action cannot be undone.');

    await wrapper.find('.btn-cancel').trigger('click');
    expect(wrapper.find('.confirm-modal').exists()).toBe(false);
    expect(await db.students.count()).toBe(3);
    expect(await db.results.count()).toBe(3);
  });

  it('removes the student and their scores and moves the rest of the class up', async () => {
    wrapper = await mountPage(3);
    await wrapper.findAll('.btn-delete-student')[2].trigger('click');
    await wrapper.find('.btn-danger').trigger('click');

    await settle(() => expect(names(wrapper)).toEqual(['Amina Bello', 'Bola Ade']));
    expect(wrapper.findAll('.rank-mini').map(r => r.text())).toEqual(['#2', '#1']);
    expect(toastState.message).toBe('Student deleted successfully');

    expect(await db.students.get(chidi)).toBeUndefined();
    const left = await db.results.toArray();
    expect(left.map(r => [r.studentId, r.position]).sort()).toEqual([[amina, 2], [bola, 1]]);
  });
});

describe('the broadsheet and report cards buttons', () => {
  it('open the broadsheet and the report cards of the class', async () => {
    await addStudent('Amina Bello');
    wrapper = await mountPage(1);

    await wrapper.find('.btn-broadsheet').trigger('click');
    await wrapper.find('.btn-report-cards').trigger('click');

    expect(push.mock.calls).toEqual([['/class/Primary/Primary 1/broadsheet'], ['/class/Primary/Primary 1/report-cards']]);
  });

  it('are offered for a class with no students too, whose past terms can still be opened', async () => {
    await addStudent('Graduated', { status: 'graduated', leftSession: '2025/2026', leftTerm: 3 });
    wrapper = await mountPage();

    expect(wrapper.find('.empty-state-card').exists()).toBe(true);
    await wrapper.find('.btn-broadsheet').trigger('click');
    await wrapper.find('.btn-report-cards').trigger('click');

    expect(push.mock.calls).toEqual([['/class/Primary/Primary 1/broadsheet'], ['/class/Primary/Primary 1/report-cards']]);
    expect(wrapper.find('.btn-promote').exists()).toBe(false);
  });
});

describe('promoting the class', () => {
  it('has no Promote button for an empty class', async () => {
    wrapper = await mountPage();
    expect(wrapper.find('.btn-promote').exists()).toBe(false);
  });

  it('moves the ticked students to the next class and keeps the unticked one', async () => {
    const amina = await addStudent('Amina Bello');
    const bola = await addStudent('Bola Adewale');
    const chidi = await addStudent('Chidi Okafor');
    await giveScore(amina, 60);
    wrapper = await mountPage(3);

    await wrapper.find('.btn-promote').trigger('click');
    expect(wrapper.find('.promote-title').text()).toBe('Promote Primary 1');
    await wrapper.findAll('.promote-list input')[1].setValue(false);
    await wrapper.find('.promote-modal .btn-confirm').trigger('click');

    await settle(() => expect(names(wrapper)).toEqual(['Bola Adewale']));
    expect(wrapper.find('.promote-modal').exists()).toBe(false);
    expect(toastState.message).toBe('2 students promoted to Primary 2');
    expect(await db.students.get(amina)).toMatchObject({ section: 'Primary', class: 'Primary 2' });
    expect(await db.students.get(chidi)).toMatchObject({ section: 'Primary', class: 'Primary 2' });
    expect(await db.students.get(bola)).toMatchObject(cls);
    expect((await db.results.where('studentId').equals(amina).first())).toMatchObject({ ...cls, position: 1 });
  });

  it('changes nothing when cancelled', async () => {
    const amina = await addStudent('Amina Bello');
    wrapper = await mountPage(1);

    await wrapper.find('.btn-promote').trigger('click');
    await wrapper.find('.promote-modal .btn-cancel').trigger('click');

    expect(wrapper.find('.promote-modal').exists()).toBe(false);
    expect(names(wrapper)).toEqual(['Amina Bello']);
    expect(await db.students.get(amina)).toMatchObject(cls);
  });
});

describe('students who have left', () => {
  it('are not in the class list or its count', async () => {
    await addStudent('Amina Bello');
    await addStudent('Left School', { status: 'left', leftSession: '2026/2027', leftTerm: 1 });
    await addStudent('Graduated', { status: 'graduated', leftSession: '2025/2026', leftTerm: 3 });

    wrapper = await mountPage(1);

    expect(names(wrapper)).toEqual(['Amina Bello']);
    expect(wrapper.find('.class-subtitle').text()).toContain('1 Enrolled Students');
  });
});
