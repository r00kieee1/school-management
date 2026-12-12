<template>
  <div id="app">
    <header class="app-header">
      <div class="header-inner">
        <div class="header-brand">
          <router-link to="/" class="brand-link" aria-label="Go to Home">
            <svg class="brand-icon" width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M12 3L2 12h3v8h6v-5h2v5h6v-8h3L12 3z" fill="currentColor"/>
            </svg>
          </router-link>
          <h1 class="brand-title">School Management System</h1>
        </div>
        <div class="header-right">
          <Breadcrumb :crumbs="breadcrumbs" />
          <TermPicker />
          <router-link to="/settings" class="settings-link" title="School Settings & Branding" aria-label="School Settings">
            ⚙️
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
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import Breadcrumb from './components/ui/Breadcrumb.vue';
import ToastNotification from './components/ui/ToastNotification.vue';
import TermPicker from './components/ui/TermPicker.vue';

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
  background: linear-gradient(135deg, var(--color-secondary) 0%, #1E3A5F 100%);
  box-shadow: var(--shadow-md);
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
}

.header-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.brand-link {
  color: rgba(255,255,255,0.75);
  display: flex;
  align-items: center;
  transition: color var(--transition-fast);
  text-decoration: none;
}
.brand-link:hover { color: #FFFFFF; text-decoration: none; }

.brand-icon {
  flex-shrink: 0;
}

.brand-title {
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: #FFFFFF;
  letter-spacing: -0.02em;
}

.header-right {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.settings-link {
  font-size: 1.2rem;
  color: rgba(255, 255, 255, 0.75);
  text-decoration: none;
  padding: 4px;
  border-radius: var(--radius-sm);
  transition: transform var(--transition-fast), color var(--transition-fast);
  display: flex;
  align-items: center;
  justify-content: center;
}
.settings-link:hover {
  color: #FFFFFF;
  transform: rotate(30deg);
}

.app-main {
  flex: 1;
}

/* Too narrow for one row: the title and Settings stay on the first row, and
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
    min-width: 0;
  }

  .brand-title {
    font-size: var(--font-size-lg);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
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
</style>
