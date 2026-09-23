<template>
  <div class="page">
    <div class="dashboard-header">
      <div>
        <h1 class="page-title">Dashboard Overview</h1>
        <p class="dashboard-subtitle">Welcome to the School Management System</p>
      </div>
    </div>

    <!-- Quick Stats Cards -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon-wrapper stat-icon-students">
          <span class="stat-icon" aria-hidden="true">👥</span>
        </div>
        <div class="stat-details">
          <span class="stat-value">{{ totalStudents }}</span>
          <span class="stat-label">Total Students</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon-wrapper stat-icon-classes">
          <span class="stat-icon" aria-hidden="true">🏫</span>
        </div>
        <div class="stat-details">
          <span class="stat-value">{{ totalClasses }}</span>
          <span class="stat-label">Active Classes</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon-wrapper stat-icon-sections">
          <span class="stat-icon" aria-hidden="true">📂</span>
        </div>
        <div class="stat-details">
          <span class="stat-value">{{ sections.length }}</span>
          <span class="stat-label">School Sections</span>
        </div>
      </div>
    </div>

    <!-- Sections Overview -->
    <div class="sections-section">
      <h2 class="section-heading">School Sections</h2>
      <div class="section-grid">
        <button
          v-for="section in sections"
          :key="section.name"
          class="section-card"
          @click="goToSection(section.name)"
          :id="`section-btn-${section.name.toLowerCase()}`"
        >
          <div class="section-card-top">
            <span class="section-icon" aria-hidden="true">{{ section.icon }}</span>
            <span class="section-badge">{{ sectionStudentCounts[section.name] || 0 }} Students</span>
          </div>
          <div class="section-card-body">
            <h3 class="section-name">{{ section.name }} Section</h3>
            <p class="section-info">{{ section.classesCount }} Classes Available</p>
          </div>
          <div class="section-card-footer">
            <span class="section-action">Explore Section</span>
            <span class="section-arrow" aria-hidden="true">→</span>
          </div>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import db from '../db';

interface SectionInfo {
  name: string;
  icon: string;
  classesCount: number;
}

const router = useRouter();

const totalStudents = ref<number>(0);
const sectionStudentCounts = reactive<Record<string, number>>({
  Nursery: 0,
  Primary: 0,
  Secondary: 0
});

const sections: SectionInfo[] = [
  { name: 'Nursery', icon: '🌱', classesCount: 3 },
  { name: 'Primary', icon: '📚', classesCount: 5 },
  { name: 'Secondary', icon: '🎓', classesCount: 6 }
];

const totalClasses = computed<number>(() => {
  return sections.reduce((sum, sec) => sum + sec.classesCount, 0);
});

onMounted(async () => {
  await fetchStats();
});

async function fetchStats(): Promise<void> {
  try {
    totalStudents.value = await (db as any).students.count();

    for (const section of sections) {
      const count = await (db as any).students.where('section').equals(section.name).count();
      sectionStudentCounts[section.name] = count;
    }
  } catch (err) {
    console.error('Failed to load dashboard statistics:', err);
  }
}

function goToSection(sectionName: string): void {
  router.push(`/section/${sectionName}`);
}
</script>

<style scoped>
.dashboard-header {
  margin-bottom: var(--space-6);
}

.dashboard-subtitle {
  color: var(--color-text-muted);
  font-size: var(--font-size-md);
  margin-top: calc(-1 * var(--space-2));
}

/* Stats Row */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--space-4);
  margin-bottom: var(--space-8);
}

.stat-card {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-5);
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition-normal), box-shadow var(--transition-normal);
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.stat-icon-wrapper {
  width: 52px;
  height: 52px;
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
}

.stat-icon-students {
  background: rgba(30, 107, 184, 0.12);
}

.stat-icon-classes {
  background: rgba(46, 125, 50, 0.12);
}

.stat-icon-sections {
  background: rgba(224, 86, 36, 0.12);
}

.stat-details {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: var(--font-size-2xl);
  font-weight: 700;
  color: var(--color-text);
  line-height: 1.1;
}

.stat-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  font-weight: 500;
  margin-top: var(--space-1);
}

/* Section Cards */
.sections-section {
  margin-top: var(--space-4);
}

.section-heading {
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: var(--space-4);
}

.section-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: var(--space-6);
}

.section-card {
  display: flex;
  flex-direction: column;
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

.section-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-4);
}

.section-icon {
  font-size: 2.2rem;
}

.section-badge {
  background: var(--color-bg);
  color: var(--color-primary);
  font-size: var(--font-size-xs);
  font-weight: 600;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-full);
  border: 1px solid var(--color-border);
}

.section-card-body {
  flex: 1;
}

.section-name {
  font-size: var(--font-size-lg);
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 var(--space-1) 0;
}

.section-info {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}

.section-card-footer {
  margin-top: var(--space-6);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--color-primary);
  font-weight: 600;
  font-size: var(--font-size-sm);
}

.section-arrow {
  transition: transform var(--transition-normal);
}

.section-card:hover .section-arrow {
  transform: translateX(4px);
}
</style>
