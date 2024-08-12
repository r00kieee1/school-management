<template>
    <div v-if="student">
      <h1>{{ student.name }}</h1>
      <table>
        <thead>
          <tr>
            <th>Subject</th>
            <th>Test Mark (Max 40)</th>
            <th>Exam Mark (Max 60)</th>
            <th>Total</th>
            <th>Grade</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(result, index) in results" :key="index">
            <td>
              <select v-model="result.subject">
                <option disabled value="">Select a subject</option>
                <option v-for="subject in subjects" :key="subject">{{ subject }}</option>
              </select>
            </td>
            <td>
              <input 
                type="number" 
                v-model.number="result.testMark" 
                @input="validateTestMark(index)" 
                placeholder="Test Mark" 
                :disabled="!result.subject" 
              />
            </td>
            <td>
              <input 
                type="number" 
                v-model.number="result.examMark" 
                @input="validateExamMark(index)" 
                placeholder="Exam Mark" 
                :disabled="!result.subject" 
              />
            </td>
            <td>{{ result.total }}</td>
            <td :style="{ color: result.gradeColor }">{{ result.grade }}</td>
          </tr>
        </tbody>
      </table>
      <button @click="addRow" :disabled="results.length >= 16">Add Subject</button>
      <button @click="saveScores">Save Scores</button>
    </div>
    <div v-else>
      <p>Student not found.</p>
    </div>
  </template>
  
  <script>
  import db from '../db';
  import { validationMixin } from '../mixins/validationMixin'; // Shared validation logic
  
  export default {
    mixins: [validationMixin],
    data() {
      return {
        sectionName: this.$route.params.sectionName,
        className: this.$route.params.className,
        studentId: this.$route.params.studentId,
        student: null,
        results: [],
        subjects: [
          'Mathematics', 'English', 'Science', 'Social Studies', 'Physical Education', 
          'Art', 'Music', 'Computer Science', 'History', 'Geography', 'French', 
          'Religious Studies', 'Civic Education', 'Health Education', 'Agricultural Science', 
          'Home Economics'
        ]
      };
    },
    async created() {
      await this.getStudentDetails();
    },
    methods: {
      async getStudentDetails() {
        this.student = await db.students.get(Number(this.studentId));
        if (this.student) {
          this.results = this.student.subjects.length 
            ? this.student.subjects 
            : [{ subject: '', testMark: null, examMark: null, total: 0, grade: '', gradeColor: '' }];
        }
      },
      addRow() {
        if (this.results.length < 16) {
          this.results.push({ subject: '', testMark: null, examMark: null, total: 0, grade: '', gradeColor: '' });
        }
      },
      async saveScores() {
        const invalidEntry = this.results.some(result => !result.subject || result.testMark === null || result.examMark === null);
        if (invalidEntry) {
          alert('Please enter correct data for all fields before saving.');
          return;
        }
  
        if (this.student) {
          await db.students.update(this.studentId, { subjects: this.results });
          await this.calculatePositions();
        }
      }
    }
  };
  </script>
  