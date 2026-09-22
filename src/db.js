import Dexie from 'dexie';

const db = new Dexie('SchoolDatabase');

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

export default db;
