<template>
    <div>
      <h1>{{ sectionName }} {{ className }} Students</h1>
      <ul>
        <li v-for="student in students" :key="student.id" @click="goToStudent(student.id)">
          {{ student.name }}
          <button class="butn" @click="confirmDelete(student.id)">🗑️</button>
        </li>
      </ul>
      <div id="sep">
      <input class="inp" type="text" v-model="newStudentName" placeholder="Enter Student Name">
      <button class="butn1" @click="addStudent">Add Student</button>
    </div>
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
    justify-content: space-between;
    margin-bottom: 5px;
    font-size: medium;
    font-weight: 500;
    cursor: pointer;
    display: flex;
  }
  
  .butn {
    background-color: #385E72;
    color: white;
    border: none;
    padding: 2px 6px;
    cursor: pointer;
  }
  
  .butn1 {
    background-color: #385E72;
    color: white;
    border: none;
    border-radius: 50px;
    padding: 2px 6px;
    cursor: pointer;
    border-color: #D9E4EC;
    display: inline-flex;
    vertical-align: middle;
    width: 21%;
    height: 2%;
    font: 300 16px/1.5 'Roboto', sans-serif;
    transition: .3s;
    position: relative;
    left: 10%;
    justify-content: center;
  }

  .butn:hover {
    background-color: rgb(196, 39, 39);
  }
  
  input {
    margin-top: 20px;
    padding: 5px;
    left: 10%;
    width: 60%;
    border: 3px solid #e9e0e0;
    font: 300 16px/1.5 'Roboto', sans-serif;
    background: #ece8e8;
    transition: border 0.3s linear;

  }
  #sep{
    right: 8.8%;
    position: relative;
  }
  </style>
