<template>
  <div id="app">
    <header class="app-header">
      <div class="header-inner">
        <router-link to="/" class="header-brand" :aria-label="`${school.name || APP_NAME}, home`">
          <img v-if="showLogo" class="brand-crest brand-logo" :src="school.logoUrl" alt="" @error="brokenLogo = school.logoUrl" />
          <span v-else class="brand-crest"><LineIcon name="book" /></span>
          <span class="brand-text">
            <span class="brand-title">{{ school.name || APP_NAME }}</span>
            <span class="brand-tag">{{ school.name ? APP_NAME : "Add your school's name and logo in Settings" }}</span>
          </span>
        </router-link>
        <div class="header-right">
          <Breadcrumb v-if="breadcrumbs.length > 1" :crumbs="breadcrumbs" />
          <TermPicker />
          <router-link to="/settings" class="settings-link" title="School settings" aria-label="School settings">
            <LineIcon name="sliders" />
          </router-link>
        </div>
      </div>
    </header>

    <main class="app-main">
      <router-view></router-view>
    </main>

    <ToastNotification />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import Breadcrumb from './components/ui/Breadcrumb.vue';
import ToastNotification from './components/ui/ToastNotification.vue';
import TermPicker from './components/ui/TermPicker.vue';
import LineIcon from './components/ui/LineIcon.vue';
import { useSchool } from './composables/useSchool';

const APP_NAME = 'School Management System';

// The school's own name and logo lead the header once they are saved.
const { school } = useSchool();
// A logo address that did not load; the crest stands in for it.
const brokenLogo = ref<string>('');
const showLogo = computed<boolean>(() => school.value.logoUrl !== '' && school.value.logoUrl !== brokenLogo.value);

interface BreadcrumbItem {
  label: string;
  to?: string | null;
}

const route = useRoute();

const breadcrumbs = computed<BreadcrumbItem[]>(() => {
  const crumbs: BreadcrumbItem[] = [{ label: 'Home', to: '/' }];
  const { path, params } = route;

  if (path === '/') {
    return crumbs;
  }

  if (path === '/settings') {
    crumbs.push({ label: 'Settings' });
    return crumbs;
  }

  const sectionName = params.sectionName as string | undefined;
  const className = params.className as string | undefined;
  const studentId = params.studentId as string | undefined;
  // A page under a class, such as its broadsheet.
  const classCrumb = route.meta.crumb as string | undefined;

  if (sectionName) {
    const secTo = className || studentId ? `/section/${sectionName}` : null;
    crumbs.push({
      label: sectionName,
      to: secTo
    });
  }

  if (className) {
    const classTo = studentId || classCrumb ? `/class/${sectionName}/${className}` : null;
    crumbs.push({
      label: className,
      to: classTo
    });
  }

  if (studentId) {
    crumbs.push({
      label: 'Student Details'
    });
  }

  if (classCrumb) {
    crumbs.push({ label: classCrumb });
  }

  if (crumbs.length === 1 && path !== '/') {
    crumbs.push({ label: 'Page' });
  }

  return crumbs;
});
</script>

<style scoped>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: var(--color-bg);
  border-bottom: 1px solid var(--color-hairline);
  position: sticky;
  top: 0;
  z-index: 100;
}

.header-inner {
  max-width: 1100px;
  margin: 0 auto;
  padding: var(--space-4) var(--space-4);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

/* ── The school: its logo, or the crest, and its name ────────── */
.header-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  color: var(--color-ink);
  text-decoration: none;
  border-radius: var(--radius-sm);
}
.header-brand:hover { text-decoration: none; }

.brand-crest {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.875rem;
  height: 2.875rem;
  border-radius: var(--radius-full);
  font-size: 1.5rem;
  color: #FFFFFF;
  background: var(--color-royal);
}

.brand-logo {
  object-fit: contain;
  background: #FFFFFF;
  border: 1px solid var(--color-hairline);
}

.brand-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-title {
  font-size: 1.1875rem;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.brand-tag {
  font-size: var(--font-size-xs);
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #5B6275;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-right {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: var(--space-3);
}

.settings-link {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 2.375rem;
  height: 2.375rem;
  font-size: 1.125rem;
  color: var(--color-ink);
  background: #FFFFFF;
  border: 1px solid var(--color-control-border);
  border-radius: var(--radius-full);
  text-decoration: none;
  transition: border-color var(--transition-fast), color var(--transition-fast);
}
.settings-link:hover,
.settings-link.router-link-active {
  color: var(--color-royal);
  border-color: var(--color-royal);
  text-decoration: none;
}

.app-main {
  flex: 1;
}

/* Too narrow for one row: the school and Settings stay on the first row, and
   the term picker and the breadcrumb each take a row of their own below. */
@media (max-width: 1024px) {
  .app-header {
    /* Three rows are too much to keep on screen while scrolling. */
    position: static;
  }

  .header-inner {
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-3);
    padding: var(--space-3) var(--space-4);
  }

  /* Its children join the header's own rows, so they can be put in order. */
  .header-right {
    display: contents;
  }

  .header-brand {
    order: 1;
    flex: 1;
  }

  .settings-link {
    order: 2;
  }

  .term-picker {
    order: 3;
    flex-basis: 100%;
  }

  .breadcrumb-nav {
    order: 4;
    flex-basis: 100%;
    padding: 0;
  }
}

@media (max-width: 640px) {
  .brand-crest {
    width: 2.5rem;
    height: 2.5rem;
    font-size: 1.3rem;
  }
  .brand-title {
    font-size: var(--font-size-md);
  }
  /* The hint wraps instead of being cut short. */
  .brand-tag {
    font-size: 0.6875rem;
    letter-spacing: 0.06em;
    white-space: normal;
  }
  /* Big enough for a finger. */
  .settings-link {
    width: 2.75rem;
    height: 2.75rem;
  }
}
</style>
