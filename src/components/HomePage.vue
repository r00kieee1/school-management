<template>
    <div>
      <h1>School Sections</h1>
      <button class="btn" @click="goToSection('Nursery')">Nursery</button>
      <button class="btn" @click="goToSection('Primary')">Primary</button>
      <button class="btn" @click="goToSection('Secondary')">Secondary</button>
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
  
  <style scoped>
* {
    color: #385E72;
}

  .btn {
  background: #D9E4EC;
  border-color: #385E72;
  padding: 2px;
  border-end-end-radius: 30px;
  border-start-start-radius: 30px;
  display: inline-block;
  vertical-align: top;
  width: 25%;
  height: 40px;
  color: #385E72;
  cursor: pointer;
  font: 300 16px/1.5 'Roboto', sans-serif;
  transition: background 0.5s linear;
}

  .btn:hover {
  background: #385E72;
  color: #D9E4EC;
  border-color: #D9E4EC;
}

</style>
