<template>
    <div>
      <h1>{{ sectionName }} Classes</h1>
      <ul>
        <li v-for="className in classes" :key="className" @click="goToClass(className)">
          {{ className }}
        </li>
      </ul>
    </div>
  </template>
  
  <script>
  export default {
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
        this.classes = sectionClasses[this.sectionName];
      },
      goToClass(className) {
        this.$router.push(`/class/${this.sectionName}/${className}`);
      }
    }
  }
  </script>

  <style scoped>
    li {
        color: #385E72;
        display: flex;
    }
</style>
  