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
          <label for="logo-url">School Logo URL / Path</label>
          <input
            id="logo-url"
            type="url"
            v-model="form.logoUrl"
            placeholder="https://example.com/logo.png"
            class="settings-input"
          />
          <span class="field-hint">Provide a web URL or image asset path for your school emblem/crest.</span>
        </div>

        <!-- Logo Preview -->
        <div class="logo-preview-box" v-if="form.logoUrl">
          <span class="preview-label">Logo Preview:</span>
          <div class="preview-img-wrap">
            <img :src="form.logoUrl" alt="Logo preview" @error="imageLoadError = true" @load="imageLoadError = false" />
          </div>
          <span v-if="imageLoadError" class="preview-error">⚠️ Unable to load image from this URL. Please verify the link.</span>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn-primary" :disabled="saving">
            {{ saving ? 'Saving...' : '💾 Save Settings' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import db from '../db';
import { showToast } from '../utils/toast';

export default {
  name: 'SettingsView',
  data() {
    return {
      settingsId: null,
      form: {
        name: '',
        logoUrl: ''
      },
      saving: false,
      imageLoadError: false
    };
  },
  async created() {
    await this.loadSettings();
  },
  methods: {
    async loadSettings() {
      try {
        const list = await db.schoolSettings.toArray();
        if (list.length > 0) {
          const setting = list[0];
          this.settingsId = setting.id;
          this.form.name = setting.name || '';
          this.form.logoUrl = setting.logoUrl || '';
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      }
    },
    async saveSettings() {
      this.saving = true;
      try {
        if (this.settingsId) {
          await db.schoolSettings.update(this.settingsId, {
            name: this.form.name,
            logoUrl: this.form.logoUrl
          });
        } else {
          const newId = await db.schoolSettings.add({
            name: this.form.name,
            logoUrl: this.form.logoUrl
          });
          this.settingsId = newId;
        }
        showToast('School settings saved successfully!', 'success');
      } catch (err) {
        console.error('Failed to save settings:', err);
        showToast('Failed to save settings.', 'error');
      } finally {
        this.saving = false;
      }
    }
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
  margin-bottom: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.preview-label {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  text-transform: uppercase;
}

.preview-img-wrap {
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
