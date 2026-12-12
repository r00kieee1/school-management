import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import db from '../db';
import { getClassStudents, countActiveStudents } from './students';

const p1 = { section: 'Primary', class: 'Primary 1' };

beforeEach(async () => {
  await db.students.clear();
});

describe('getClassStudents', () => {
  it('gives the students of the class and no other', async () => {
    await db.students.bulkAdd([
      { fullName: 'Amina Bello', ...p1 },
      { fullName: 'Bola Adewale', ...p1 },
      { fullName: 'Other Class', section: 'Primary', class: 'Primary 2' },
    ]);

    expect((await getClassStudents(p1)).map(s => s.fullName)).toEqual(['Amina Bello', 'Bola Adewale']);
  });

  it('leaves out students who graduated or left', async () => {
    await db.students.bulkAdd([
      { fullName: 'Amina Bello', ...p1 },
      { fullName: 'Still Here', ...p1, status: 'active' },
      { fullName: 'Left School', ...p1, status: 'left', leftSession: '2026/2027', leftTerm: 1 },
      { fullName: 'Graduated', ...p1, status: 'graduated', leftSession: '2025/2026', leftTerm: 3 },
    ]);

    expect((await getClassStudents(p1)).map(s => s.fullName)).toEqual(['Amina Bello', 'Still Here']);
  });
});

describe('countActiveStudents', () => {
  it('counts active students in all and by section', async () => {
    await db.students.bulkAdd([
      { fullName: 'A', ...p1 },
      { fullName: 'B', section: 'Primary', class: 'Primary 2' },
      { fullName: 'C', section: 'Secondary', class: 'SS-3' },
      { fullName: 'D', section: 'Secondary', class: 'SS-3', status: 'graduated', leftSession: '2025/2026', leftTerm: 3 },
      { fullName: 'E', ...p1, status: 'left', leftSession: '2026/2027', leftTerm: 1 },
    ]);

    expect(await countActiveStudents()).toEqual({ total: 3, bySection: { Primary: 2, Secondary: 1 } });
  });

  it('is all zero for an empty school', async () => {
    expect(await countActiveStudents()).toEqual({ total: 0, bySection: {} });
  });
});
