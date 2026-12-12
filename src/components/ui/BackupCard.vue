<template>
  <div class="backup-card">
    <h2 class="backup-title">Backup</h2>
    <p class="backup-text">
      Everything is kept in this browser only. An export is one file with all the students, their photos,
      every result and the school settings. Keep it somewhere safe.
    </p>

    <p class="backup-last" :class="{ 'backup-last-none': !lastExportedAt }">{{ lastExportLabel }}</p>

    <div class="backup-actions">
      <button type="button" class="backup-btn backup-btn-primary" :disabled="busy" @click="exportData">
        📤 Export all data
      </button>
      <button type="button" class="backup-btn" :disabled="busy" @click="fileInput?.click()">
        📥 Import from a file
      </button>
      <input
        ref="fileInput"
        id="backup-file"
        type="file"
        accept=".json,application/json"
        class="backup-file"
        aria-label="Export file to import"
        @change="chooseFile"
      />
    </div>

    <p v-if="importError" class="backup-error">{{ importError }}</p>
    <p class="backup-hint">Importing replaces everything in the app with what is in the file.</p>

    <ConfirmDialog
      :visible="pending !== null"
      title="Replace all data?"
      :message="confirmMessage"
      confirm-text="Replace"
      cancel-text="Cancel"
      type="danger"
      @confirm="confirmImport"
      @cancel="pending = null"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, onMounted } from 'vue';
import ConfirmDialog from './ConfirmDialog.vue';
import { showToast } from '../../utils/toast';
import { downloadFile } from '../../utils/export';
import { parseBackup, backupFileName, formatBackupDate, daysSince, agoLabel, type Backup } from '../../utils/backup';
import { exportAll, importAll, countData, getLastExportedAt, type DataCounts } from '../../data/backup';

const emit = defineEmits<{
  // The data in the app has just been replaced.
  (e: 'imported'): void;
}>();

const fileInput = ref<HTMLInputElement | null>(null);
const lastExportedAt = ref<string | null>(null);
const busy = ref(false);
const importError = ref('');
// Held as it was read, not made reactive: the database can only store plain
// objects, and a file with hundreds of photos should not be wrapped.
const pending = shallowRef<Backup | null>(null);
const current = ref<DataCounts>({ students: 0, results: 0 });

const lastExportLabel = computed<string>(() => {
  if (!lastExportedAt.value) return 'No export has been made yet.';
  const ago = agoLabel(daysSince(lastExportedAt.value, new Date()));
  return `Last export: ${formatBackupDate(lastExportedAt.value)} (${ago})`;
});

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

const confirmMessage = computed<string>(() => {
  if (!pending.value) return '';
  const { students, results } = pending.value.data;
  return `The ${plural(current.value.students, 'student')} and ${plural(current.value.results, 'result')} in the app now `
    + `will be replaced by the ${plural(students.length, 'student')} and ${plural(results.length, 'result')} `
    + `from the export of ${formatBackupDate(pending.value.exportedAt)}. This cannot be undone.`;
});

onMounted(async () => {
  try {
    lastExportedAt.value = await getLastExportedAt();
  } catch (err) {
    console.error('Failed to read the last export date:', err);
  }
});

async function exportData(): Promise<void> {
  busy.value = true;
  try {
    const now = new Date();
    const backup = await exportAll(now);
    downloadFile(backupFileName(now), JSON.stringify(backup), 'application/json');
    lastExportedAt.value = backup.exportedAt;
    showToast(`Exported ${plural(backup.data.students.length, 'student')} and ${plural(backup.data.results.length, 'result')}.`, 'success');
  } catch (err) {
    console.error('Failed to export the data:', err);
    showToast('Failed to export the data.', 'error');
  } finally {
    busy.value = false;
  }
}

function readText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

// Reads the chosen file and, if it is a good export, asks before replacing.
async function chooseFile(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = '';
  if (!file) return;
  importError.value = '';
  try {
    const parsed = parseBackup(await readText(file));
    if ('error' in parsed) {
      importError.value = `${parsed.error} Nothing was changed.`;
      return;
    }
    current.value = await countData();
    pending.value = parsed.backup;
  } catch (err) {
    console.error('Failed to read the file:', err);
    importError.value = 'The file could not be read. Nothing was changed.';
  }
}

async function confirmImport(): Promise<void> {
  const backup = pending.value;
  pending.value = null;
  if (!backup) return;
  busy.value = true;
  try {
    await importAll(backup);
    lastExportedAt.value = await getLastExportedAt();
    showToast(`Imported ${plural(backup.data.students.length, 'student')} and ${plural(backup.data.results.length, 'result')}.`, 'success');
    emit('imported');
  } catch (err) {
    console.error('Failed to import the data:', err);
    importError.value = 'The import failed. Nothing was changed.';
    showToast('Failed to import the data.', 'error');
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.backup-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-8);
  max-width: 600px;
  box-shadow: var(--shadow-sm);
  margin-top: var(--space-6);
}

.backup-title {
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--color-text);
}

.backup-text {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-bottom: var(--space-4);
}

.backup-last {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text);
  background: var(--color-surface-alt);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  margin-bottom: var(--space-4);
}

.backup-last-none {
  color: #92400E;
  background: var(--color-warning-bg);
  border-color: transparent;
}

.backup-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.backup-btn {
  padding: var(--space-3) var(--space-5);
  background: var(--color-surface-alt);
  color: var(--color-text);
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
}

.backup-btn:hover {
  background: var(--color-border);
}

.backup-btn-primary {
  background: var(--color-primary);
  color: #FFFFFF;
  border-color: transparent;
}

.backup-btn-primary:hover {
  background: var(--color-primary-hover);
}

.backup-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.backup-file {
  display: none;
}

.backup-error {
  font-size: var(--font-size-sm);
  color: var(--color-danger);
  margin-top: var(--space-3);
}

.backup-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-top: var(--space-3);
}
</style>
