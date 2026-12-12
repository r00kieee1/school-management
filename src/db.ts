import Dexie, { type Table } from 'dexie';
import { sessionFor } from './utils/terms';
import { legacyResultFor, type LegacyStudent } from './data/legacy';
import { rankStudents } from './utils/grading';
import type { Student, TermResultRow, SchoolSettings } from './data/types';

// The database with its tables typed. Every table's key is a number that the
// database gives out.
type SchoolDatabase = Dexie & {
  students: Table<Student, number>;
  results: Table<TermResultRow, number>;
  schoolSettings: Table<SchoolSettings, number>;
};

const db = new Dexie('SchoolDatabase') as SchoolDatabase;

// Version 1 (legacy — do not modify, only add new versions below)
db.version(1).stores({
  students: '++id, name, section, class, subjects, [section+class]',
  scores: '++id, studentId, subject, score, grade'
});

// Version 2: corrected field names, dropped unused scores table, added
//            position index and schoolSettings table for report cards.
db.version(2).stores({
  students: '++id, fullName, section, class, position, [section+class]',
  scores: null, // drop the unused table
  schoolSettings: '++id, name, logoUrl'
});

// Version 3: scores and class positions move off the student record into
//            one result per student per session and term. Scores saved before
//            terms existed become the first term of the session in progress.
db.version(3).stores({
  students: '++id, fullName, section, class, [section+class]',
  results: '++id, studentId, [studentId+session+term], [section+class+session+term]'
}).upgrade(async tx => {
  const session = sessionFor(new Date());
  const rows: TermResultRow[] = [];
  await tx.table<LegacyStudent>('students').toCollection().modify(student => {
    const row = legacyResultFor(student, session);
    if (row) rows.push(row);
    delete student.subjects;
    delete student.position;
  });
  if (rows.length > 0) await tx.table('results').bulkAdd(rows);
});

// Version 4: students with the same total now share a class position, so the
//            positions saved before are worked out again.
db.version(4).stores({}).upgrade(async tx => {
  const rows = await tx.table<TermResultRow>('results').toArray();
  const classes = new Map<string, TermResultRow[]>();
  for (const row of rows) {
    const key = JSON.stringify([row.section, row.class, row.session, row.term]);
    const classRows = classes.get(key) ?? [];
    classRows.push(row);
    classes.set(key, classRows);
  }
  for (const classRows of classes.values()) {
    for (const ranked of rankStudents(classRows)) {
      await tx.table('results').update(ranked.id, { position: ranked.position });
    }
  }
});

export default db;
