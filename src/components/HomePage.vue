<template>
  <div class="page">
    <h1 class="page-title">School Sections</h1>
    <div class="section-grid">
      <button
        v-for="section in sections"
        :key="section.name"
        class="section-card"
        @click="goToSection(section.name)"
        :id="`section-btn-${section.name.toLowerCase()}`"
      >
        <span class="section-icon" aria-hidden="true">{{ section.icon }}</span>
        <span class="section-name">{{ section.name }}</span>
        <span class="section-arrow" aria-hidden="true">→</span>
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'HomePage',
  data() {
    return {
      sections: [
        { name: 'Nursery',   icon: '🌱' },
        { name: 'Primary',   icon: '📚' },
        { name: 'Secondary', icon: '🎓' },
      ]
    };
  },
  methods: {
    goToSection(sectionName) {
      this.$router.push(`/section/${sectionName}`);
    }
  }
}
</script>

<style scoped>
.section-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-6);
  margin-top: var(--space-4);
}

.section-card {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-6);
  cursor: pointer;
  transition: box-shadow var(--transition-normal), transform var(--transition-normal), border-color var(--transition-normal);
  text-align: left;
  box-shadow: var(--shadow-sm);
  font-family: var(--font-body);
}
.section-card:hover {
  box-shadow: var(--shadow-lg);
  transform: translateY(-3px);
  border-color: var(--color-primary);
}
.section-card:active { transform: translateY(-1px); }

.section-icon {
  font-size: 2rem;
  flex-shrink: 0;
}

.section-name {
  flex: 1;
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--color-text);
}

.section-arrow {
  font-size: var(--font-size-lg);
  color: var(--color-primary);
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity var(--transition-normal), transform var(--transition-normal);
}
.section-card:hover .section-arrow {
  opacity: 1;
  transform: translateX(0);
}
</style>
