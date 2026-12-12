// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import db from '../../db';
import { toastState, hideToast } from '../../utils/toast';
import { downloadFile } from '../../utils/export';
import { buildBackup, parseBackup } from '../../utils/backup';
import BackupCard from './BackupCard.vue';

vi.mock('../../utils/export', () => ({ downloadFile: vi.fn() }));

const cls = { section: 'Primary', class: 'Primary 1' };
const session = '2026/2027';

async function settle(check) {
  await vi.waitFor(async () => {
    await flushPromises();
    check();
  });
}

async function seed() {
  const amina = await db.students.add({ fullName: 'Amina Bello', passport: 'data:image/jpeg;base64,AAAA', ...cls });
  const bola = await db.students.add({ fullName: 'Bola Ade', passport: '', ...cls });
  await db.results.add({ studentId: amina, ...cls, session, term: 1, position: 1,
    subjects: [{ subject: 'Mathematics', testMark: 36, examMark: null, total: 36, grade: 'F' }] });
  await db.schoolSettings.add({ name: 'Greenwood Academy', logoUrl: '', currentSession: session, currentTerm: 2,
    subjectLimits: { sections: { Primary: 9 }, classes: {} } });
  return { amina, bola };
}

const everything = async () => ({
  students: await db.students.toArray(),
  results: await db.results.toArray(),
  schoolSettings: await db.schoolSettings.toArray(),
});

const button = (wrapper, label) => wrapper.findAll('.backup-btn').find(b => b.text().includes(label));
const dialog = wrapper => wrapper.find('.confirm-modal');

async function choose(wrapper, text, name = 'school-backup.json') {
  const input = wrapper.find('#backup-file');
  const file = new File([text], name, { type: 'application/json' });
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true });
  await input.trigger('change');
  // The file is read on real timers: wait for the question or the refusal.
  await settle(() => expect(dialog(wrapper).exists() || wrapper.find('.backup-error').exists()).toBe(true));
}

let wrapper;

beforeEach(async () => {
  await Promise.all([db.students.clear(), db.results.clear(), db.schoolSettings.clear()]);
  hideToast();
  downloadFile.mockClear();
});

afterEach(() => {
  wrapper?.unmount();
});

describe('exporting', () => {
  it('says so when no export has been made yet', async () => {
    wrapper = mount(BackupCard);
    await flushPromises();

    expect(wrapper.find('.backup-last').text()).toBe('No export has been made yet.');
  });

  it('downloads one file holding every student, result and setting', async () => {
    await seed();
    wrapper = mount(BackupCard);
    await button(wrapper, 'Export').trigger('click');
    await settle(() => expect(downloadFile).toHaveBeenCalledTimes(1));

    const [name, content, type] = downloadFile.mock.calls[0];
    expect(name).toMatch(/^school-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(type).toBe('application/json');
    const parsed = parseBackup(content);
    expect(parsed.ok).toBe(true);
    expect(parsed.backup.data.students.map(s => s.fullName)).toEqual(['Amina Bello', 'Bola Ade']);
    expect(parsed.backup.data.students[0].passport).toBe('data:image/jpeg;base64,AAAA');
    expect(parsed.backup.data.results[0].subjects[0]).toMatchObject({ testMark: 36, examMark: null });
    expect(parsed.backup.data.schoolSettings[0]).toMatchObject({ name: 'Greenwood Academy', currentTerm: 2 });
    expect(toastState.message).toBe('Exported 2 students and 1 result.');
  });

  it('shows the date of the export afterwards, and again when the page is reopened', async () => {
    await seed();
    wrapper = mount(BackupCard);
    await button(wrapper, 'Export').trigger('click');
    await settle(() => expect(wrapper.find('.backup-last').text()).toMatch(/^Last export: \d{1,2} \w{3} \d{4} \(today\)$/));

    wrapper.unmount();
    wrapper = mount(BackupCard);
    await settle(() => expect(wrapper.find('.backup-last').text()).toContain('(today)'));
    expect(await db.schoolSettings.count()).toBe(1);
  });

  it('exports an app with nothing in it', async () => {
    wrapper = mount(BackupCard);
    await button(wrapper, 'Export').trigger('click');
    await settle(() => expect(downloadFile).toHaveBeenCalledTimes(1));

    expect(parseBackup(downloadFile.mock.calls[0][1]).ok).toBe(true);
    expect(toastState.message).toBe('Exported 0 students and 0 results.');
  });
});

describe('importing', () => {
  const older = () => JSON.stringify(buildBackup({
    students: [{ id: 7, fullName: 'Chidi Okafor', passport: '', section: 'Secondary', class: 'SS-1' }],
    results: [
      { id: 3, studentId: 7, section: 'Secondary', class: 'SS-1', session: '2025/2026', term: 3, position: 1, subjects: [{ subject: 'Physics', testMark: 30, examMark: 40, total: 70, grade: 'A' }] },
      { id: 4, studentId: 7, section: 'Secondary', class: 'SS-1', session: '2025/2026', term: 2, position: 1, subjects: [] },
    ],
    schoolSettings: [{ id: 1, name: 'Hilltop College', logoUrl: '', currentSession: '2025/2026', currentTerm: 3 }],
  }, new Date(2026, 5, 30, 9, 0)));

  it('asks first, saying what will be replaced by what', async () => {
    await seed();
    const before = await everything();
    wrapper = mount(BackupCard);
    await choose(wrapper, older());

    expect(dialog(wrapper).text()).toContain('The 2 students and 1 result in the app now will be replaced by the 1 student and 2 results from the export of 30 Jun 2026.');
    expect(await everything()).toEqual(before);
  });

  it('changes nothing when cancelled', async () => {
    await seed();
    const before = await everything();
    wrapper = mount(BackupCard);
    await choose(wrapper, older());
    await dialog(wrapper).find('.btn-cancel').trigger('click');

    expect(dialog(wrapper).exists()).toBe(false);
    expect(await everything()).toEqual(before);
    expect(wrapper.emitted('imported')).toBeUndefined();
  });

  it('replaces everything with the file, keeping its ids, and says the page should reload', async () => {
    await seed();
    wrapper = mount(BackupCard);
    await choose(wrapper, older());
    await dialog(wrapper).find('.btn-danger').trigger('click');
    await settle(() => expect(wrapper.emitted('imported')).toHaveLength(1));

    const now = await everything();
    expect(now.students).toEqual([{ id: 7, fullName: 'Chidi Okafor', passport: '', section: 'Secondary', class: 'SS-1' }]);
    expect(now.results.map(r => [r.id, r.studentId, r.session, r.term])).toEqual([[3, 7, '2025/2026', 3], [4, 7, '2025/2026', 2]]);
    expect(now.schoolSettings).toHaveLength(1);
    expect(now.schoolSettings[0]).toMatchObject({ name: 'Hilltop College', currentSession: '2025/2026', currentTerm: 3 });
    expect(now.schoolSettings[0].subjectLimits).toBeUndefined();
    expect(toastState.message).toBe('Imported 1 student and 2 results.');
    expect(wrapper.find('.backup-last').text()).toContain('Last export: 30 Jun 2026');
  });

  it('gives the next student added a new id after an import', async () => {
    wrapper = mount(BackupCard);
    await choose(wrapper, older());
    await dialog(wrapper).find('.btn-danger').trigger('click');
    await settle(() => expect(wrapper.emitted('imported')).toHaveLength(1));

    expect(await db.students.add({ fullName: 'New Student', ...cls })).toBeGreaterThan(7);
  });

  it('brings back exactly what an export took out', async () => {
    await seed();
    wrapper = mount(BackupCard);
    await button(wrapper, 'Export').trigger('click');
    await settle(() => expect(downloadFile).toHaveBeenCalledTimes(1));
    const exported = downloadFile.mock.calls[0][1];
    const before = await everything();

    await Promise.all([db.students.clear(), db.results.clear(), db.schoolSettings.clear()]);
    await db.students.add({ fullName: 'Someone Else', ...cls });
    await choose(wrapper, exported);
    await dialog(wrapper).find('.btn-danger').trigger('click');
    await settle(() => expect(wrapper.emitted('imported')).toHaveLength(1));

    expect(await everything()).toEqual(before);
  });

  it.each([
    ['a file that is not an export', 'Student Name,Section', 'This file is not an export from this app. Nothing was changed.'],
    ['a damaged export', JSON.stringify({ ...JSON.parse(older()), data: { students: [] } }), 'This export is damaged: part of the data is missing. Nothing was changed.'],
  ])('refuses %s and changes nothing', async (_, text, message) => {
    await seed();
    const before = await everything();
    wrapper = mount(BackupCard);
    await choose(wrapper, text);

    expect(wrapper.find('.backup-error').text()).toBe(message);
    expect(dialog(wrapper).exists()).toBe(false);
    expect(await everything()).toEqual(before);
  });

  it('keeps what the app had when the import fails part way', async () => {
    await seed();
    const before = await everything();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const clash = JSON.parse(older());
    clash.data.results.push({ ...clash.data.results[0] });
    wrapper = mount(BackupCard);
    await choose(wrapper, JSON.stringify(clash));
    await dialog(wrapper).find('.btn-danger').trigger('click');
    await settle(() => expect(wrapper.find('.backup-error').exists()).toBe(true));

    expect(wrapper.find('.backup-error').text()).toBe('The import failed. Nothing was changed.');
    expect(await everything()).toEqual(before);
    expect(wrapper.emitted('imported')).toBeUndefined();
  });
});
