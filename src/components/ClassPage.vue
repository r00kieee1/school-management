<template>
    <div>
      <h1>{{ sectionName }} {{ className }} Students</h1>
      <ul>
        <li v-for="student in students" :key="student.id" @click="goToStudent(student.id)">
          {{ student.name }}
        </li>
      </ul>
      <input v-model="newStudentName" placeholder="New student name">
      <button @click="addStudent">Add Student</button>
    </div>
  </template>
  
  <script>
  import db from '../db';
  
  export default {
    data() {
      return {
        sectionName: this.$route.params.sectionName,
        className: this.$route.params.className,
        students: [],
        newStudentName: ''
      }
    },
    created() {
      this.getStudents();
    },
    methods: {
      async getStudents() {
        this.students = await db.students
          .where({ section: this.sectionName, class: this.className })
          .toArray();
      },
      async addStudent() {
        if (this.newStudentName.trim()) {
          await db.students.add({
            name: this.newStudentName,
            section: this.sectionName,
            class: this.className,
            subjects: []
          });
          this.newStudentName = '';
          this.getStudents();
        }
      },
      goToStudent(studentId) {
        this.$router.push(`/student/${this.sectionName}/${this.className}/${studentId}`);
      }
    }
  }
  </script>
  