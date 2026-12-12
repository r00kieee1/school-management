// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ReportCard from './ReportCard.vue';

const student = { fullName: 'Amina Bello', section: 'Primary', class: 'Primary 1' };

function rows(results) {
  const wrapper = mount(ReportCard, { props: { student, results } });
  const table = wrapper.findAll('.report-table')[0];
  const cells = table.findAll('tbody tr').map(tr => tr.findAll('td').slice(1).map(td => td.text()));
  const summary = wrapper.findAll('.summary-val').map(el => el.text());
  wrapper.unmount();
  return { cells, summary };
}

describe('marks on the report card', () => {
  it('prints Absent for a blank mark and totals what was sat', () => {
    const { cells } = rows([
      { subject: 'Mathematics', testMark: 36, examMark: null, total: 36, grade: 'F' },
    ]);
    expect(cells).toEqual([['Mathematics', '36', 'Absent', '36', 'F']]);
  });

  it('prints 0 and F for the total of a subject absent for both, and counts it', () => {
    const { cells, summary } = rows([
      { subject: 'Mathematics', testMark: 30, examMark: 50, total: 80, grade: 'A' },
      { subject: 'English Language', testMark: null, examMark: null, total: 0, grade: 'F' },
    ]);
    expect(cells[1]).toEqual(['English Language', 'Absent', 'Absent', '0', 'F']);
    expect(summary).toEqual(['2', '80', '40.00%']);
  });

  it('prints a mark of 0 as 0', () => {
    const { cells } = rows([
      { subject: 'Mathematics', testMark: 0, examMark: 50, total: 50, grade: 'C' },
    ]);
    expect(cells).toEqual([['Mathematics', '0', '50', '50', 'C']]);
  });
});
