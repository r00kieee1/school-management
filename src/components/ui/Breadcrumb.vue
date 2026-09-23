<template>
  <nav class="breadcrumb-nav" aria-label="Breadcrumb" v-if="crumbs && crumbs.length > 0">
    <ol class="breadcrumb-list">
      <li
        v-for="(crumb, index) in crumbs"
        :key="index"
        class="breadcrumb-item"
        :class="{ 'is-active': index === crumbs.length - 1 }"
      >
        <router-link
          v-if="index < crumbs.length - 1 && crumb.to"
          :to="crumb.to"
          class="breadcrumb-link"
        >
          {{ crumb.label }}
        </router-link>
        <span v-else class="breadcrumb-current" aria-current="page">
          {{ crumb.label }}
        </span>
        <span
          v-if="index < crumbs.length - 1"
          class="breadcrumb-separator"
          aria-hidden="true"
        >
          ›
        </span>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
defineOptions({
  name: 'AppBreadcrumb'
});

export interface BreadcrumbItem {
  label: string;
  to?: string | null;
}

withDefaults(defineProps<{
  crumbs: BreadcrumbItem[];
}>(), {
  crumbs: () => []
});
</script>

<style scoped>
.breadcrumb-nav {
  padding: var(--space-2) 0;
}

.breadcrumb-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
}

.breadcrumb-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.breadcrumb-link {
  color: rgba(255, 255, 255, 0.75);
  text-decoration: none;
  font-weight: 500;
  transition: color var(--transition-fast);
}

.breadcrumb-link:hover {
  color: #FFFFFF;
  text-decoration: underline;
}

.breadcrumb-separator {
  color: rgba(255, 255, 255, 0.45);
  font-size: var(--font-size-base);
  user-select: none;
}

.breadcrumb-current {
  color: #FFFFFF;
  font-weight: 600;
}
</style>
