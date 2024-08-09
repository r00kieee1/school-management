<template>
    <div>
      <h1>{{ sectionName }} {{ className }} Students</h1>
      <ul>
        <li v-for="student in students" :key="student.id" @click="goToStudent(student.id)">
          {{ student.name }}
          <button class="butn" @click="confirmDelete(student.id)">🗑️</button>
        </li>
      </ul>
      <input v-model="newStudentName" placeholder="New student name">
      <button class="butn" @click="addStudent">Add Student</button>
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
      async deleteStudent(studentId) {
      // Remove student from the database
      await db.students.delete(studentId);
      // Refresh the list of students
      this.getStudents();
      },
      confirmDelete(studentId) {
      // Confirmation pop-up
      if (confirm('Are you sure you want to delete this student?')) {
        this.deleteStudent(studentId);
      }
    },
      goToStudent(studentId) {
        this.$router.push(`/student/${this.sectionName}/${this.className}/${studentId}`);
      }
    }
  }
  </script>
  
  <style>
  ul {
    list-style-type: none;
    padding: 0;
  }
  
  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }
  
  .butn {
    background-color: red;
    color: white;
    border: none;
    padding: 5px 10px;
    cursor: pointer;
  }
  
  .butn:hover {
    background-color: darkred;
  }
  
  input {
    margin-top: 20px;
    padding: 5px;
    font-size: 16px;
  }
  </style>
