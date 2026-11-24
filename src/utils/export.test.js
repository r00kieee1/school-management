import { describe, it, expect } from 'vitest';
import { generateStudentCSVString } from './export';

describe('generateStudentCSVString', () => {
  it('generates well-formatted CSV with student info and subject scores', () => {
    const student = {
      fullName: 'John Doe',
      section: 'Primary',
      class: 'Primary 1',
      position: 1,
      dob: '2018-05-12',
      gender: 'Male',
      bloodGroup: 'O+'
    };

    const results = [
      { subject: 'Mathematics', testMark: 35, examMark: 55, total: 90, grade: 'A' },
      { subject: 'English Language', testMark: 30, examMark: 50, total: 80, grade: 'A' }
    ];

    const csv = generateStudentCSVString(student, results);
    expect(csv).toContain('"Student Name","John Doe"');
    expect(csv).toContain('"Section","Primary"');
    expect(csv).toContain('"Class","Primary 1"');
    expect(csv).toContain('"Class Position","#1"');
    expect(csv).toContain('"Mathematics","35","55","90","A"');
    expect(csv).toContain('"English Language","30","50","80","A"');
    expect(csv).toContain('"Cumulative Total","170"');
    expect(csv).toContain('"Average Score","85.00"');
  });

  it('names the session and term when given one', () => {
    const csv = generateStudentCSVString({ fullName: 'John Doe' }, [], { session: '2026/2027', term: 2 });
    expect(csv).toContain('"Session","2026/2027"');
    expect(csv).toContain('"Term","Second Term"');
  });

  it('leaves the session and term out when given none', () => {
    const csv = generateStudentCSVString({ fullName: 'John Doe' }, []);
    expect(csv).not.toContain('"Session"');
    expect(csv).not.toContain('"Term"');
  });

  it('handles empty results and missing student gracefully', () => {
    const csv = generateStudentCSVString(null, []);
    expect(csv).toContain('"Student Name",""');
    expect(csv).toContain('"Cumulative Total","0"');
  });
});
