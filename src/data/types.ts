// The shape of every record the database holds. Declared here once; pages,
// data access and the database itself all share them.

import type { Term } from '../utils/terms';
import type { SubjectLimits } from '../utils/subjectLimits';
import type { StudentStatus } from '../utils/studentStatus';

// Whether a student is still at the school. A student who graduated or left
// keeps their record and results but is in no class list.
export type { StudentStatus } from '../utils/studentStatus';

// A student. Scores and class positions are not kept here: they belong to a
// term, in `TermResultRow`.
export interface Student {
  id?: number;
  fullName: string;
  section: string;
  class: string;
  gender?: string;
  dob?: string;
  bloodGroup?: string;
  allergies?: string;
  gName?: string;
  gNumber?: string;
  mName?: string;
  fName?: string;
  // The passport photo, as the image itself (a data URL).
  passport?: string | null;
  // Not set on a student added before there were statuses: that means active.
  status?: StudentStatus;
  // For a student who graduated or left: the session and term it happened
  // in. `section` and `class` stay as the class they left from.
  leftSession?: string;
  leftTerm?: Term;
}

// A student together with their class position for the term in use, as the
// pages show them.
export type StudentWithPosition = Student & { position?: number };

// One subject's marks in a term. A blank mark (null) means absent.
export interface SubjectScore {
  subject?: string;
  testMark?: number | null;
  examMark?: number | null;
  total?: number | null;
  grade?: string;
  [key: string]: any;
}

// A student's scores and class position for one session and term.
export interface TermResultRow {
  id?: number;
  studentId: number;
  section: string;
  class: string;
  session: string;
  term: Term;
  subjects: SubjectScore[];
  position?: number;
}

// The school's settings. There is only ever one record.
export interface SchoolSettings {
  id?: number;
  name: string;
  // The logo, as the image itself (a data URL) or as a web address.
  logoUrl: string;
  currentSession?: string;
  currentTerm?: Term;
  subjectLimits?: SubjectLimits;
  // When the last export of all the data was made (ISO date and time).
  lastExportedAt?: string;
}
