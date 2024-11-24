import Dexie from 'dexie';

const db = new Dexie('SchoolDatabase');
db.version(1).stores({
  students: '++id, name, section, class, subjects, [section+class]',
  scores: '++id, studentId, subject, score, grade'
});
export default db;
