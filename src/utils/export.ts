import { termLabel, type Period } from './terms';
import { markLabel, totalFor } from './grading';
import { cellLabel, rowSummaryLabels, type Broadsheet } from './broadsheet';

export interface ExportStudent {
  fullName?: string;
  section?: string;
  class?: string;
  position?: number | string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  [key: string]: any;
}

export interface ExportResult {
  subject?: string;
  testMark?: number | null;
  examMark?: number | null;
  total?: number | null;
  grade?: string;
  [key: string]: any;
}

export function generateStudentCSVString(
  student?: ExportStudent | null,
  results: ExportResult[] = [],
  period?: Period
): string {
  const lines: string[] = [];

  // Header info
  lines.push(`"School Management System - Student Academic Report"`);
  lines.push(`"Student Name","${(student?.fullName || '').replace(/"/g, '""')}"`);
  lines.push(`"Section","${(student?.section || '').replace(/"/g, '""')}"`);
  lines.push(`"Class","${(student?.class || '').replace(/"/g, '""')}"`);
  if (period) {
    lines.push(`"Session","${period.session}"`);
    lines.push(`"Term","${termLabel(period.term)}"`);
  }
  lines.push(`"Class Position","${student?.position ? '#' + student.position : 'N/A'}"`);
  lines.push(`"Date of Birth","${(student?.dob || '').replace(/"/g, '""')}"`);
  lines.push(`"Gender","${(student?.gender || '').replace(/"/g, '""')}"`);
  lines.push(`"Blood Group","${(student?.bloodGroup || '').replace(/"/g, '""')}"`);
  lines.push('');

  // Table headers
  lines.push(`"Subject","Test Mark (40)","Exam Mark (60)","Total Score (100)","Grade"`);

  let grandTotal = 0;
  let subjectCount = 0;

  for (const row of results) {
    if (!row.subject) continue;
    const test = markLabel(row.testMark);
    const exam = markLabel(row.examMark);
    const total = row.total !== null && row.total !== undefined ? row.total : totalFor(row.testMark, row.examMark);
    const grade = row.grade || '—';

    lines.push(`"${row.subject.replace(/"/g, '""')}","${test}","${exam}","${total}","${grade}"`);
    grandTotal += total;
    subjectCount++;
  }

  lines.push('');
  lines.push(`"Summary"`);
  lines.push(`"Total Subjects","${subjectCount}"`);
  lines.push(`"Cumulative Total","${grandTotal}"`);
  const avg = subjectCount > 0 ? (grandTotal / subjectCount).toFixed(2) : '0.00';
  lines.push(`"Average Score","${avg}"`);

  return lines.join('\n');
}

// One line of a CSV file: every value quoted, with quotes inside doubled.
function csvRow(values: Array<string | number>): string {
  return values.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',');
}

export interface BroadsheetClass {
  section: string;
  class: string;
}

// A class broadsheet as CSV: a short heading, then one line per student.
export function generateBroadsheetCSVString(sheet: Broadsheet, cls: BroadsheetClass, period: Period): string {
  const lines: string[] = [
    csvRow(['School Management System - Class Broadsheet']),
    csvRow(['Section', cls.section]),
    csvRow(['Class', cls.class]),
    csvRow(['Session', period.session]),
    csvRow(['Term', termLabel(period.term)]),
    '',
    csvRow(['Student Name', ...sheet.subjects, 'Total', 'Average', 'Position']),
  ];
  for (const row of sheet.rows) {
    const summary = rowSummaryLabels(row);
    lines.push(csvRow([row.fullName, ...row.cells.map(cellLabel), summary.total, summary.average, summary.position]));
  }
  return lines.join('\n');
}

// Hands the browser a file to save, made from text.
export function downloadFile(fileName: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportStudentCSV(student?: ExportStudent | null, results: ExportResult[] = [], period?: Period): void {
  const csvContent = generateStudentCSVString(student, results, period);
  const sanitizedName = (student?.fullName || 'student').replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const suffix = period ? periodSuffix(period) : '';
  downloadFile(`${sanitizedName}${suffix}_report_card.csv`, csvContent, 'text/csv;charset=utf-8;');
}

// "2026/2027", term 1 -> "_2026-2027_term_1", for a file name.
function periodSuffix(period: Period): string {
  return `_${period.session.replace('/', '-')}_term_${period.term}`;
}

export function exportBroadsheetCSV(sheet: Broadsheet, cls: BroadsheetClass, period: Period): void {
  const name = cls.class.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  downloadFile(`${name}${periodSuffix(period)}_broadsheet.csv`, generateBroadsheetCSVString(sheet, cls, period), 'text/csv;charset=utf-8;');
}
