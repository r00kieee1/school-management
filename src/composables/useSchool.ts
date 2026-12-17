// The school's name and logo, as saved in Settings. They follow the database:
// saving the settings, or importing a backup, shows straight away wherever
// they are used.

import { ref, readonly } from 'vue';
import { liveQuery, type Subscription } from 'dexie';
import db from '../db';

export interface School {
  // Empty until the school has saved one.
  name: string;
  logoUrl: string;
}

const school = ref<School>({ name: '', logoUrl: '' });
let watching: Subscription | null = null;

function watchSettings(): void {
  if (watching) return;
  watching = liveQuery(() => db.schoolSettings.toArray()).subscribe({
    next: ([settings]) => {
      school.value = { name: settings?.name?.trim() ?? '', logoUrl: settings?.logoUrl?.trim() ?? '' };
    },
    error: err => console.error('Failed to load the school name and logo:', err),
  });
}

export function useSchool() {
  watchSettings();
  return { school: readonly(school) };
}
