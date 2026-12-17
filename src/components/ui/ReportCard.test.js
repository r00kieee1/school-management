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
    expect(cells).toEqual([['Mathematics', '36', 'Absent', '36', 'F', 'Fail']]);
  });

  it('prints 0 and F for the total of a subject absent for both, and counts it', () => {
    const { cells, summary } = rows([
      { subject: 'Mathematics', testMark: 30, examMark: 50, total: 80, grade: 'A' },
      { subject: 'English Language', testMark: null, examMark: null, total: 0, grade: 'F' },
    ]);
    expect(cells[1]).toEqual(['English Language', 'Absent', 'Absent', '0', 'F', 'Absent']);
    expect(summary).toEqual(['2', '80 out of 200', '40.00%']);
  });

  it('prints a mark of 0 as 0', () => {
    const { cells } = rows([
      { subject: 'Mathematics', testMark: 0, examMark: 50, total: 50, grade: 'C' },
    ]);
    expect(cells).toEqual([['Mathematics', '0', '50', '50', 'C', 'Credit']]);
  });
});

describe('remarks on the report card', () => {
  it('has a Remarks column straight after Grade', () => {
    const wrapper = mount(ReportCard, { props: { student, results: [] } });
    const headings = wrapper.findAll('.report-table')[0].findAll('th').map(th => th.text());
    wrapper.unmount();

    expect(headings.slice(-2)).toEqual(['Grade', 'Remarks']);
  });

  it('gives each grade its remark', () => {
    const graded = [['A+', 97], ['A', 80], ['B', 65], ['C', 55], ['D', 47], ['E', 42], ['F', 20]];
    const { cells } = rows(graded.map(([grade, total], i) => ({ subject: `Subject ${i}`, testMark: 10, examMark: total - 10, total, grade })));

    expect(cells.map(c => c.slice(-2))).toEqual([
      ['A+', 'Perfect'],
      ['A', 'Excellent'],
      ['B', 'Good'],
      ['C', 'Credit'],
      ['D', 'Pass'],
      ['E', 'Poor'],
      ['F', 'Fail'],
    ]);
  });
});

describe('the top of the report card', () => {
  it('does not show the date of birth', () => {
    const wrapper = mount(ReportCard, { props: { student: { ...student, dob: '2018-03-04', gender: 'Female' }, results: [] } });
    const text = wrapper.find('.student-meta-grid').text();
    wrapper.unmount();

    expect(text).not.toContain('Date of Birth');
    expect(text).not.toContain('2018-03-04');
    expect(text).toContain('Gender: Female');
  });
});

describe('the term total', () => {
  it('says what it is out of: 100 for every subject', () => {
    const results = Array.from({ length: 13 }, (_, i) => ({ subject: `Subject ${i}`, testMark: 33, examMark: 50, total: 83, grade: 'A' }));
    const { summary } = rows(results);

    expect(summary).toEqual(['13', '1079 out of 1300', '83.00%']);
  });

  it('is 0 out of 0 with no subjects', () => {
    expect(rows([]).summary).toEqual(['0', '0 out of 0', '0.00%']);
  });
});
