// Reads students for the pages. A class list and the counts hold only active
// students: one who graduated or left keeps their record but is in neither.

import db from '../db';
import { isActive } from '../utils/studentStatus';
import type { Student } from './types';

interface ClassRef {
  section: string;
  class: string;
}

// The active students of a class.
export async function getClassStudents(cls: ClassRef): Promise<Student[]> {
  const students = await db.students.where({ section: cls.section, class: cls.class }).toArray();
  return students.filter(isActive);
}

export interface StudentCounts {
  total: number;
  // Keyed by section name; a section with no students is not listed.
  bySection: Record<string, number>;
}

// How many active students the school has, in all and in each section.
export async function countActiveStudents(): Promise<StudentCounts> {
  const counts: StudentCounts = { total: 0, bySection: {} };
  await db.students.each(student => {
    if (!isActive(student)) return;
    counts.total++;
    counts.bySection[student.section] = (counts.bySection[student.section] ?? 0) + 1;
  });
  return counts;
}
