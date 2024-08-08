<template>
    <div>
      <h1>School Sections</h1>
      <button @click="goToSection('Nursery')">Nursery</button>
      <button @click="goToSection('Primary')">Primary</button>
      <button @click="goToSection('Secondary')">Secondary</button>
    </div>
  </template>
  
  <script>
  export default {
    methods: {
      goToSection(sectionName) {
        this.$router.push(`/section/${sectionName}`);
      }
    }
  }
  </script>
  