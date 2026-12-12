<template>
  <div class="page">
    <div class="settings-header">
      <h1 class="page-title">School Branding & Settings</h1>
      <p class="settings-subtitle">Customize the school name and logo displayed on student report cards and exports.</p>
    </div>

    <div class="settings-card">
      <form @submit.prevent="saveSettings">
        <div class="form-group">
          <label for="school-name">School Name</label>
          <input
            id="school-name"
            type="text"
            v-model="form.name"
            placeholder="e.g. Greenwood Academy International"
            class="settings-input"
            required
          />
          <span class="field-hint">This name appears at the top of printed report cards and transcripts.</span>
        </div>

        <div class="form-group">
          <label for="logo-file">School Logo</label>

          <!-- Logo Preview -->
          <div class="logo-preview-box" v-if="form.logoUrl">
            <div class="preview-img-wrap">
              <img :src="form.logoUrl" alt="Logo preview" @error="imageLoadError = true" @load="imageLoadError = false" />
            </div>
            <div class="preview-details">
              <span class="preview-label">{{ logoIsUploaded ? 'Uploaded logo' : 'Logo from a web address' }}</span>
              <span v-if="imageLoadError" class="preview-error">⚠️ Unable to load this image. Please check the link or upload the logo instead.</span>
              <button type="button" class="btn-remove-logo" @click="removeLogo">Remove logo</button>
            </div>
          </div>

          <input
            id="logo-file"
            type="file"
            accept="image/*"
            class="settings-input"
            @change="handleLogoUpload"
          />
          <span class="field-hint">Upload the school emblem or crest (image under 5MB). It is kept in the app, so it also shows without the internet.</span>
          <span v-if="logoError" class="preview-error">{{ logoError }}</span>
        </div>

        <div class="form-group">
          <label for="logo-url">Or use a web address</label>
          <input
            id="logo-url"
            type="url"
            v-model="logoAddress"
            placeholder="https://example.com/logo.png"
            class="settings-input"
          />
          <span class="field-hint">A logo from a web address needs the internet each time it is shown.</span>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn-primary" :disabled="saving">
            {{ saving ? 'Saving...' : '💾 Save Settings' }}
          </button>
        </div>
      </form>
    </div>

    <div class="settings-card limits-card">
      <form @submit.prevent="saveLimits" novalidate>
        <h2 class="card-title">Subject Limits</h2>
        <p class="card-subtitle">The most subjects a student can have. One limit covers every class in a section.</p>

        <div class="limits-grid">
          <div class="form-group" v-for="section in SECTIONS" :key="section.name">
            <label :for="`limit-${section.name}`">{{ section.name }}</label>
            <input
              :id="`limit-${section.name}`"
              type="number"
              :min="MIN_SUBJECT_LIMIT"
              :max="MAX_SUBJECT_LIMIT"
              step="1"
              v-model="limitForm.sections[section.name]"
              class="settings-input"
            />
          </div>
        </div>

        <h3 class="limits-subheading">Senior secondary classes</h3>
        <p class="card-subtitle">Each can have its own limit. Leave one blank to use the Secondary limit.</p>

        <div class="limits-grid">
          <div class="form-group" v-for="name in CLASSES_WITH_OWN_LIMIT" :key="name">
            <label :for="`limit-${name}`">{{ name }}</label>
            <input
              :id="`limit-${name}`"
              type="number"
              :min="MIN_SUBJECT_LIMIT"
              :max="MAX_SUBJECT_LIMIT"
              step="1"
              v-model="limitForm.classes[name]"
              :placeholder="`Secondary (${secondaryLimitShown})`"
              class="settings-input"
            />
          </div>
        </div>

        <span v-if="limitsError" class="preview-error limits-error">{{ limitsError }}</span>
        <span class="field-hint">Lowering a limit never removes subjects a student already has; it only stops more being added.</span>

        <div class="form-actions">
          <button type="submit" class="btn-primary" :disabled="savingLimits">
            {{ savingLimits ? 'Saving...' : '💾 Save Limits' }}
          </button>
        </div>
      </form>
    </div>

    <BackupCard @imported="reloadAfterImport" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import db from '../db';
import { showToast } from '../utils/toast';
import { compressImage } from '../utils/imageUtils';
import { SECTIONS } from '../data/sections';
import { usePeriod } from '../composables/usePeriod';
import BackupCard from '../components/ui/BackupCard.vue';
import { getSubjectLimits, saveSubjectLimits } from '../data/settings';
import {
  CLASSES_WITH_OWN_LIMIT, MIN_SUBJECT_LIMIT, MAX_SUBJECT_LIMIT,
  isValidLimit, sectionLimit, type SubjectLimits,
} from '../utils/subjectLimits';

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const LOGO_SIZE = 256;

const settingsId = ref<number | null>(null);
const form = reactive({
  name: '',
  logoUrl: ''
});
const saving = ref(false);
const imageLoadError = ref(false);
const logoError = ref('');

// The logo is kept in `logoUrl` either as the image itself (an upload) or as
// a web address.
const logoIsUploaded = computed<boolean>(() => form.logoUrl.startsWith('data:'));

// The address field stays empty for an uploaded logo instead of showing the
// image's data.
const logoAddress = computed<string>({
  get: () => (logoIsUploaded.value ? '' : form.logoUrl),
  set: value => {
    form.logoUrl = value.trim();
    imageLoadError.value = false;
    logoError.value = '';
  },
});

async function handleLogoUpload(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/') || file.size > MAX_LOGO_BYTES) {
    logoError.value = 'The logo must be an image under 5MB.';
    target.value = '';
    return;
  }
  try {
    // PNG, so a crest with a transparent background stays transparent.
    form.logoUrl = await compressImage(file, LOGO_SIZE, LOGO_SIZE, 0.9, 'image/png');
    logoError.value = '';
    imageLoadError.value = false;
  } catch (err) {
    console.error('Failed to process the logo:', err);
    logoError.value = 'Failed to process the image. Please try another file.';
  }
  target.value = '';
}

function removeLogo(): void {
  form.logoUrl = '';
  logoError.value = '';
  imageLoadError.value = false;
}

// Subject limits, as typed: a number input gives text, and blank for a class
// means it has no limit of its own.
const limitForm = reactive<{ sections: Record<string, string | number>; classes: Record<string, string | number> }>({
  sections: Object.fromEntries(SECTIONS.map(section => [section.name, sectionLimit(null, section.name)])),
  classes: Object.fromEntries(CLASSES_WITH_OWN_LIMIT.map(name => [name, ''])),
});
const limitsError = ref('');
const savingLimits = ref(false);

const typedNumber = (value: string | number): number => (value === '' ? NaN : Number(value));

// What a blank class field falls back to, as the Secondary field reads now.
const secondaryLimitShown = computed<number>(() => {
  const typed = typedNumber(limitForm.sections.Secondary);
  return isValidLimit(typed) ? typed : sectionLimit(null, 'Secondary');
});

async function loadLimits(): Promise<void> {
  try {
    const limits = await getSubjectLimits();
    for (const section of SECTIONS) limitForm.sections[section.name] = sectionLimit(limits, section.name);
    for (const name of CLASSES_WITH_OWN_LIMIT) limitForm.classes[name] = limits.classes[name] ?? '';
  } catch (err) {
    console.error('Failed to load the subject limits:', err);
  }
}

async function saveLimits(): Promise<void> {
  const range = `a whole number from ${MIN_SUBJECT_LIMIT} to ${MAX_SUBJECT_LIMIT}`;
  const limits: Required<SubjectLimits> = { sections: {}, classes: {} };
  for (const section of SECTIONS) {
    const value = typedNumber(limitForm.sections[section.name]);
    if (!isValidLimit(value)) {
      limitsError.value = `The ${section.name} limit must be ${range}.`;
      return;
    }
    limits.sections[section.name] = value;
  }
  for (const name of CLASSES_WITH_OWN_LIMIT) {
    if (limitForm.classes[name] === '') continue;
    const value = typedNumber(limitForm.classes[name]);
    if (!isValidLimit(value)) {
      limitsError.value = `The ${name} limit must be ${range}, or blank.`;
      return;
    }
    limits.classes[name] = value;
  }
  limitsError.value = '';
  savingLimits.value = true;
  try {
    settingsId.value = await saveSubjectLimits(limits);
    showToast('Subject limits saved successfully!', 'success');
  } catch (err) {
    console.error('Failed to save the subject limits:', err);
    showToast('Failed to save the subject limits.', 'error');
  } finally {
    savingLimits.value = false;
  }
}

onMounted(async () => {
  await loadSettings();
  await loadLimits();
});

// An import replaced the settings too: show them, and work in their term.
const { reloadPeriod } = usePeriod();

async function reloadAfterImport(): Promise<void> {
  await loadSettings();
  await loadLimits();
  await reloadPeriod();
}

async function loadSettings(): Promise<void> {
  try {
    const list = await (db as any).schoolSettings.toArray();
    const setting = list[0];
    settingsId.value = setting?.id ?? null;
    form.name = setting?.name || '';
    form.logoUrl = setting?.logoUrl || '';
  } catch (err) {
    console.error('Failed to load settings:', err);
  }
}

async function saveSettings(): Promise<void> {
  saving.value = true;
  try {
    if (settingsId.value) {
      await (db as any).schoolSettings.update(settingsId.value, {
        name: form.name,
        logoUrl: form.logoUrl
      });
    } else {
      const newId = await (db as any).schoolSettings.add({
        name: form.name,
        logoUrl: form.logoUrl
      });
      settingsId.value = newId;
    }
    showToast('School settings saved successfully!', 'success');
  } catch (err) {
    console.error('Failed to save settings:', err);
    showToast('Failed to save settings.', 'error');
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.settings-header {
  margin-bottom: var(--space-6);
}

.settings-subtitle {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  margin-top: calc(-1 * var(--space-2));
}

.settings-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-8);
  max-width: 600px;
  box-shadow: var(--shadow-sm);
}

.limits-card {
  margin-top: var(--space-6);
}

.card-title {
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--color-text);
}

.card-subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-bottom: var(--space-4);
}

.limits-subheading {
  font-size: var(--font-size-sm);
  font-weight: 700;
  color: var(--color-text);
  margin-top: var(--space-2);
}

.limits-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-4);
}

.limits-grid .settings-input {
  width: 100%;
}

.limits-error {
  display: block;
  margin-bottom: var(--space-2);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin-bottom: var(--space-5);
}

.form-group label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text);
}

.settings-input {
  padding: var(--space-3) var(--space-4);
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text);
  outline: none;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.settings-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-light);
  background: var(--color-surface);
}

.field-hint {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.logo-preview-box {
  background: var(--color-surface-alt);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  margin-bottom: var(--space-2);
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.preview-details {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}

.btn-remove-logo {
  padding: var(--space-1) var(--space-3);
  background: var(--color-surface);
  color: var(--color-danger);
  font-family: var(--font-body);
  font-size: var(--font-size-xs);
  font-weight: 600;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.btn-remove-logo:hover {
  background: var(--color-danger-bg);
}

.preview-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  text-transform: uppercase;
}

.preview-img-wrap {
  flex-shrink: 0;
  width: 80px;
  height: 80px;
  background: #FFFFFF;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-img-wrap img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.preview-error {
  font-size: var(--font-size-xs);
  color: var(--color-danger);
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--space-6);
}

.btn-primary {
  padding: var(--space-3) var(--space-6);
  background: var(--color-primary);
  color: #FFFFFF;
  font-family: var(--font-body);
  font-size: var(--font-size-sm);
  font-weight: 600;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
}

.btn-primary:hover {
  background: var(--color-primary-hover);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
