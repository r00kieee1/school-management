<template>
  <div class="page home">
    <header class="home-intro">
      <p class="home-eyebrow">{{ period.session }} session</p>
      <h1 class="home-title">{{ termLabel(period.term) }}</h1>

      <template v-if="counts">
        <p v-if="counts.total > 0" class="home-lede">
          <b>{{ plural(counts.total, 'student') }}</b> in <b>{{ plural(totalClasses, 'class', 'classes') }}</b>
          across <b>{{ plural(sections.length, 'section') }}</b>.
        </p>
        <template v-else>
          <p class="home-lede">
            The school has <b>{{ plural(totalClasses, 'class', 'classes') }}</b> in
            <b>{{ plural(sections.length, 'section') }}</b> and no students yet. Open a class to add the first one.
          </p>
          <router-link class="home-cta" :to="firstClassPath">
            Add the first student <LineIcon name="arrow-right" />
          </router-link>
        </template>
      </template>
    </header>

    <div class="section-grid">
      <section
        v-for="(section, index) in sections"
        :key="section.name"
        class="section-panel"
        :class="BANDS[index % BANDS.length]"
        :aria-labelledby="`section-${section.name}`"
      >
        <div class="section-band">
          <div>
            <h2 :id="`section-${section.name}`" class="section-name">{{ section.name }}</h2>
            <p class="section-description">{{ section.description }}</p>
          </div>
          <LineIcon class="section-icon" :name="ICONS[section.name] ?? 'book'" />
        </div>

        <div class="section-body">
          <p class="section-count">
            <b>{{ counts?.bySection[section.name] ?? 0 }}</b>{{ ' ' }}
            <span>{{ counts?.bySection[section.name] === 1 ? 'student' : 'students' }} in {{ plural(section.classes.length, 'class', 'classes') }}</span>
          </p>

          <ul class="class-links">
            <li v-for="name in section.classes" :key="name">
              <router-link class="class-link" :to="`/class/${section.name}/${name}`">
                <span class="class-name">{{ name }}</span>{{ ' ' }}
                <!-- How many are in the class; nothing until they are counted. -->
                <span v-if="counts" class="class-count" :class="{ 'is-empty': classCount(section.name, name) === 0 }">
                  {{ classCount(section.name, name) }}<span class="visually-hidden">{{ classCount(section.name, name) === 1 ? ' student' : ' students' }}</span>
                </span>
                <LineIcon name="chevron-right" />
              </router-link>
            </li>
          </ul>

          <router-link class="section-open" :to="`/section/${section.name}`">Open {{ section.name }}</router-link>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { countActiveStudents, type StudentCounts } from '../data/students';
import { SECTIONS, TOTAL_CLASSES } from '../data/sections';
import { usePeriod } from '../composables/usePeriod';
import { termLabel } from '../utils/terms';
import LineIcon, { type LineIconName } from './ui/LineIcon.vue';

const sections = SECTIONS;
const totalClasses = TOTAL_CLASSES;
const { period } = usePeriod();

// Each panel has a blue of its own, stepping from the lightest to the deepest
// in the order of the sections. Its band is that blue, and so are its links
// and its button when pointed at.
const BANDS = ['band-light', 'band-dark', 'band-deep'];
const ICONS: Record<string, LineIconName> = { Nursery: 'sprout', Primary: 'book', Secondary: 'cap' };

// Where "Add the first student" leads: the school's first class.
const firstClassPath = `/class/${sections[0].name}/${sections[0].classes[0]}`;

// Not known until the students have been counted, so the page does not say
// "no students yet" while it is still counting.
const counts = ref<StudentCounts | null>(null);

onMounted(async () => {
  try {
    counts.value = await countActiveStudents();
  } catch (err) {
    console.error('Failed to count the students:', err);
  }
});

function classCount(section: string, name: string): number {
  return counts.value?.byClass[section]?.[name] ?? 0;
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
</script>

<style scoped>
.home {
  padding-top: var(--space-10);
  padding-bottom: var(--space-12);
}

/* ── The term in use, and the school in one sentence ─────────── */
.home-eyebrow {
  font-size: var(--font-size-xs);
  font-weight: 650;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--color-royal);
}

.home-title {
  margin-top: var(--space-2);
  font-size: 2.875rem;
  font-weight: 750;
  line-height: 1.08;
  letter-spacing: -0.01em;
  color: var(--color-ink);
}

.home-lede {
  margin-top: var(--space-3);
  max-width: 40rem;
  font-size: 1.0625rem;
  line-height: 1.5;
  color: #454B5C;
  /* Holds its line while the students are counted, so the panels do not jump. */
  min-height: 1.5em;
}

.home-lede b {
  font-weight: 650;
  color: var(--color-ink);
}

.home-cta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-4);
  min-height: 2.75rem;
  padding: 0 var(--space-5);
  font-size: 0.90625rem;
  font-weight: 600;
  color: #FFFFFF;
  background: var(--color-royal);
  border-radius: var(--radius-full);
  text-decoration: none;
  transition: background var(--transition-fast);
}

.home-cta:hover {
  background: var(--color-royal-hover);
  text-decoration: none;
}

/* ── Section panels ──────────────────────────────────────────── */
.section-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-5);
  margin-top: var(--space-10);
}

.section-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--color-surface);
  border: 1px solid #D9DFF0;
  border-radius: var(--radius-sm);
}

.section-band {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-6);
  color: #FFFFFF;
  background: var(--band);
}

.band-light { --band: var(--color-royal-light); }
.band-dark { --band: var(--color-royal-dark); }
.band-deep { --band: var(--color-royal-deep); }

.section-name {
  font-size: 1.5625rem;
  font-weight: 700;
  letter-spacing: -0.025em;
}

.section-description {
  margin-top: 2px;
  font-size: var(--font-size-sm);
  color: rgba(255, 255, 255, 0.85);
}

.section-icon {
  width: 2.375rem;
  height: 2.375rem;
  opacity: 0.85;
}

.section-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: var(--space-5) var(--space-6) var(--space-6);
}

.section-count {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-royal-tint);
}

.section-count b {
  font-size: 2.25rem;
  font-weight: 750;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: var(--color-royal);
}

.section-count span {
  font-size: 0.90625rem;
  color: #5B6275;
}

.class-links {
  flex: 1;
  list-style: none;
  margin: 0;
  padding: var(--space-1) 0 0;
}

.class-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 2.375rem;
  font-size: 0.9375rem;
  font-weight: 550;
  color: var(--color-ink);
  border-bottom: 1px dotted #D5DBEA;
  text-decoration: none;
  transition: color var(--transition-fast);
}

.class-name {
  flex: 1;
}

/* How many students are in the class. */
.class-count {
  margin-right: var(--space-2);
  font-size: var(--font-size-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #5B6275;
}

.class-count.is-empty {
  font-weight: 500;
  color: #8E96AB;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.class-link .line-icon {
  width: 0.875rem;
  height: 0.875rem;
  color: #8E96AB;
  transition: color var(--transition-fast), transform var(--transition-fast);
}

.class-link:hover {
  color: var(--band);
  text-decoration: none;
}

.class-link:hover .line-icon {
  color: var(--band);
  transform: translateX(2px);
}

.section-open {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: var(--space-5);
  min-height: 2.625rem;
  font-size: 0.90625rem;
  font-weight: 650;
  color: var(--band);
  border: 1.5px solid var(--band);
  border-radius: var(--radius-full);
  text-decoration: none;
  transition: background var(--transition-fast), color var(--transition-fast);
}

.section-open:hover {
  color: #FFFFFF;
  background: var(--band);
  text-decoration: none;
}

/* Two panels a row would leave one alone on the second, so below three
   across they stack. */
@media (max-width: 900px) {
  .section-grid {
    grid-template-columns: 1fr;
    gap: var(--space-4);
    margin-top: var(--space-8);
  }
}

@media (max-width: 640px) {
  .home {
    padding-top: var(--space-6);
    padding-bottom: var(--space-8);
  }
  .home-title {
    font-size: 2.25rem;
  }
  .home-lede {
    font-size: var(--font-size-md);
  }
  .section-band {
    padding: var(--space-4) var(--space-5);
  }
  .section-body {
    padding: var(--space-4) var(--space-5) var(--space-5);
  }
  /* Tall enough for a finger. */
  .class-link {
    min-height: 2.75rem;
  }
  .section-open {
    min-height: 2.75rem;
  }
  .home-cta {
    display: flex;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .class-link .line-icon {
    transition: none;
  }
  .class-link:hover .line-icon {
    transform: none;
  }
}
</style>
