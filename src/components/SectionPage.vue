<template>
  <div class="page">
    <h1 class="page-title">{{ sectionName }} Classes</h1>
    <div class="class-grid">
      <button
        v-for="className in classes"
        :key="className"
        class="class-card"
        :id="`class-btn-${className.replace(/\s+/g, '-').toLowerCase()}`"
        @click="goToClass(className)"
      >
        <span class="class-icon" aria-hidden="true">🏫</span>
        <span class="class-name">{{ className }}</span>
        <span class="class-arrow" aria-hidden="true">→</span>
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'SectionPage',
  data() {
    return {
      sectionName: this.$route.params.sectionName,
      classes: []
    }
  },
  created() {
    this.getClasses();
  },
  methods: {
    getClasses() {
      const sectionClasses = {
        Nursery: ['Pre-Nursery', 'Nursery 1', 'Nursery 2'],
        Primary: ['Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5'],
        Secondary: ['JSS-1', 'JSS-2', 'JSS-3', 'SS-1', 'SS-2', 'SS-3']
      };
      this.classes = sectionClasses[this.sectionName] || [];
    },
    goToClass(className) {
      this.$router.push(`/class/${this.sectionName}/${className}`);
    }
  }
}
</script>

<style scoped>
.class-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: var(--space-4);
  margin-top: var(--space-4);
}

.class-card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4) var(--space-5);
  cursor: pointer;
  font-family: var(--font-body);
  text-align: left;
  box-shadow: var(--shadow-xs);
  transition: box-shadow var(--transition-normal), transform var(--transition-normal), border-color var(--transition-normal);
}
.class-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
  border-color: var(--color-primary);
}

.class-icon { font-size: 1.4rem; flex-shrink: 0; }

.class-name {
  flex: 1;
  font-size: var(--font-size-md);
  font-weight: 600;
  color: var(--color-text);
}

.class-arrow {
  font-size: var(--font-size-md);
  color: var(--color-primary);
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity var(--transition-normal), transform var(--transition-normal);
}
.class-card:hover .class-arrow { opacity: 1; transform: translateX(0); }
</style>
