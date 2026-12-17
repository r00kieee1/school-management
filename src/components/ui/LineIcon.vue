<template>
  <svg
    class="line-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path v-for="d in ICONS[name]" :key="d" :d="d" />
  </svg>
</template>

<script lang="ts">
// The app's line icons, drawn on a 24 by 24 grid. They take the colour of the
// text around them and are sized by the place that uses them; they are
// decoration, so the text beside one says what it is.
const ICONS = {
  sprout: [
    'M12 21v-9',
    'M12 12c0-3.5-2.5-6-7-6 0 4 2.5 6 7 6z',
    'M12 9.5C12 6.5 14 4 18.5 4c0 3.5-2 5.5-6.5 5.5z',
  ],
  book: [
    'M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z',
    'M12 6.5v13',
  ],
  cap: [
    'M2.5 9.5 12 5l9.5 4.5L12 14z',
    'M6.5 11.5V16c1.5 1.4 3.4 2 5.5 2s4-.6 5.5-2v-4.5',
    'M21.5 9.5V15',
  ],
  // Two sliders: the settings.
  sliders: [
    'M4 7h9',
    'M19 7h1',
    'M4 17h1',
    'M11 17h9',
    'M13.5 7a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
    'M5.5 17a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  ],
  camera: [
    'M4 8h3l1.5-2h7L17 8h3v11H4z',
    'M9 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  ],
  'chevron-right': ['m9 6 6 6-6 6'],
  'arrow-right': ['M5 12h14', 'm13 6 6 6-6 6'],
} as const;

export type LineIconName = keyof typeof ICONS;
</script>

<script setup lang="ts">
defineProps<{ name: LineIconName }>();
</script>

<style scoped>
.line-icon {
  width: 1em;
  height: 1em;
  flex-shrink: 0;
}
</style>
