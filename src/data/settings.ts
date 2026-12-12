// Reads and writes the parts of the school settings that pages other than
// the settings page need.

import db from '../db';
import { cleanLimits, type SubjectLimits } from '../utils/subjectLimits';

const settings = () => (db as any).schoolSettings;

// The subject limits the school has set; empty until it sets any.
export async function getSubjectLimits(): Promise<Required<SubjectLimits>> {
  const [record] = await settings().toArray();
  return cleanLimits(record?.subjectLimits);
}

// Saves the subject limits with the school settings and returns the id of
// the settings record.
export async function saveSubjectLimits(limits: SubjectLimits): Promise<number> {
  const subjectLimits = cleanLimits(limits);
  const [record] = await settings().toArray();
  if (record) {
    await settings().update(record.id, { subjectLimits });
    return record.id;
  }
  return settings().add({ name: '', logoUrl: '', subjectLimits });
}
