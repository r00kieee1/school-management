<template>
  <div v-if="student">
    <h1>{{ student.name }}</h1>
    <div v-for="subject in subjects" :key="subject.name">
      <h2>{{ subject.name }}</h2>
      <input v-model.number="subject.score" placeholder="Score">
      <input v-model="subject.grade" placeholder="Grade">
    </div>
    <button @click="saveScores">Save Scores</button>
  </div>
  <div v-else>
    <p>Student Entry Succesfully Deleted.</p>
  </div>
</template>

<script>
import db from '../db';

export default {
  data() {
    return {
      sectionName: this.$route.params.sectionName,
      className: this.$route.params.className,
      studentId: this.$route.params.studentId,
      student: null,
      subjects: []
    };
  },
  async created() {
    await this.getStudentDetails();
  },
  methods: {
    async getStudentDetails() {
      this.student = await db.students.get(Number(this.studentId));
      if (this.student) {
        this.subjects = this.student.subjects;
      }
    },
    async saveScores() {
      if (this.student) {
        await db.students.update(this.studentId, { subjects: this.subjects });
        this.calculatePositions();
      }
    },
    async calculatePositions() {
      const students = await db.students
        .where({ section: this.sectionName, class: this.className })
        .toArray();
      
      students.forEach(student => {
        student.totalScore = student.subjects.reduce((sum, subj) => sum + subj.score, 0);
      });
      
      students.sort((a, b) => b.totalScore - a.totalScore);
      
      students.forEach((student, index) => {
        student.position = index + 1;
      });
      
      await Promise.all(students.map(student => 
        db.students.update(student.id, { position: student.position })
      ));
    }
  }
}
</script>
