// The school's name and logo, as saved in Settings. They follow the database:
// saving the settings, or importing a backup, shows straight away wherever
// they are used.

import { ref, readonly, watch } from 'vue';
import { liveQuery, type Subscription } from 'dexie';
import db from '../db';
import { logoTint } from '../utils/logoTint';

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

// The app's background takes a very light tint of the logo's colour. A logo
// with no colour, or no logo, leaves the background as the design has it.
function applyTint(tint: string | null): void {
  const root = document.documentElement.style;
  if (tint) root.setProperty('--color-bg', tint);
  else root.removeProperty('--color-bg');
}

watch(() => school.value.logoUrl, async logoUrl => {
  const tint = await logoTint(logoUrl);
  // The logo may have changed again while this one was being read.
  if (school.value.logoUrl === logoUrl) applyTint(tint);
});

export function useSchool() {
  watchSettings();
  return { school: readonly(school) };
}
