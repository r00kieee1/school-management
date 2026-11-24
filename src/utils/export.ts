import { termLabel, type Period } from './terms';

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
    const test = row.testMark !== null && row.testMark !== undefined ? row.testMark : 0;
    const exam = row.examMark !== null && row.examMark !== undefined ? row.examMark : 0;
    const total = row.total !== null && row.total !== undefined ? row.total : (test + exam);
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

export function exportStudentCSV(student?: ExportStudent | null, results: ExportResult[] = [], period?: Period): void {
  const csvContent = generateStudentCSVString(student, results, period);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const sanitizedName = (student?.fullName || 'student').replace(/[^a-z0-9]/gi, '_').toLowerCase();
  link.setAttribute('href', url);
  const suffix = period ? `_${period.session.replace('/', '-')}_term_${period.term}` : '';
  link.setAttribute('download', `${sanitizedName}${suffix}_report_card.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
