// What a student's status means. Pure functions, so they can be unit-tested
// directly; the pages and the data layer ask these instead of reading the
// fields themselves.

import type { Period, Term } from './terms';

export type StudentStatus = 'active' | 'graduated' | 'left';

export interface HasStatus {
  status?: StudentStatus;
  leftSession?: string;
  leftTerm?: Term;
}

export const STATUS_LABELS: Record<StudentStatus, string> = {
  active: 'Active',
  graduated: 'Graduated',
  left: 'Left',
};

// A student with no status was added before there were statuses, and is active.
export function statusOf(student: HasStatus): StudentStatus {
  return student.status ?? 'active';
}

export function isActive(student: HasStatus): boolean {
  return statusOf(student) === 'active';
}

// Whether a comes before (negative), with (0) or after (positive) b. Sessions
// are written "2026/2027", so they sort as text.
export function comparePeriods(a: Period, b: Period): number {
  if (a.session !== b.session) return a.session < b.session ? -1 : 1;
  return a.term - b.term;
}

// Whether the student had already gone in `period`. One who left is gone from
// the term they left in. One who graduated finished the term they graduated
// in, and is gone from the term after. In the terms before, they were still a
// member of their class, and their results and positions from then stand.
export function hadLeftBy(student: HasStatus, period: Period): boolean {
  if (isActive(student)) return false;
  // Nothing says when: treat them as gone throughout.
  if (!student.leftSession) return true;
  const order = comparePeriods({ session: student.leftSession, term: student.leftTerm ?? 1 }, period);
  return statusOf(student) === 'graduated' ? order < 0 : order <= 0;
}

// What to set on a student who graduates or leaves in `period`.
export function leavingFields(status: 'graduated' | 'left', period: Period): Required<HasStatus> {
  return { status, leftSession: period.session, leftTerm: period.term };
}

// What to set on a leaver who is made active again.
export function activeFields(): { status: StudentStatus; leftSession: undefined; leftTerm: undefined } {
  return { status: 'active', leftSession: undefined, leftTerm: undefined };
}
