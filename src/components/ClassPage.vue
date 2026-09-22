<template>
  <div>
    <h1>{{ className }} Students</h1>

    <!-- Student List -->
    <ul>
      <li v-for="student in students" :key="student.id">
        <span @click="goToStudent(student.id)" class="student-name">{{ student.fullName }}</span>
        <button class="butn" @click="deleteStudent(student.id)">🗑️</button>
        <button class="butn1" @click="viewProperties(student)">Properties</button>
      </li>
    </ul>

    <!-- Empty State -->
    <p v-if="students.length === 0" class="empty-state">No students in this class yet.</p>

    <!-- Add Student Button -->
    <h2><button class="butn1" @click="openAddForm">+ Add Student</button></h2>

    <!-- Overlay -->
    <div v-if="showForm" class="overlay" @click="closeForm"></div>

    <!-- Student Form -->
    <div v-if="showForm" class="form-container">
      <span class="close-x" @click="closeForm">&times;</span>
      <h2>{{ editingStudentId ? 'Edit Student' : 'Add Student' }}</h2>
      <form @submit.prevent="saveStudent">
        <div class="form-grid">

          <!-- Full Name -->
          <div class="form-group form-group-inline" style="grid-column: span 2;">
            <label for="fullName">Full Name:</label>
            <div style="flex: 1;">
              <input type="text" id="fullName" v-model="newStudent.fullName" :class="{ 'input-error': formErrors.fullName }" />
              <div v-if="formErrors.fullName" class="field-error">{{ formErrors.fullName }}</div>
            </div>
          </div>

          <!-- Date of Birth -->
          <div class="form-group form-group-inline" style="grid-column: span 2;">
            <label for="dob">Date of Birth:</label>
            <div style="flex: 1;">
              <input type="date" id="dob" v-model="newStudent.dob" :class="{ 'input-error': formErrors.dob }" />
              <div v-if="formErrors.dob" class="field-error">{{ formErrors.dob }}</div>
            </div>
          </div>

          <!-- Gender (Radio) -->
          <div class="form-group">
            <label>Gender:</label>
            <div class="radio-group">
              <label class="radio-option"><input type="radio" value="Male" v-model="newStudent.gender" /> Male</label>
              <label class="radio-option"><input type="radio" value="Female" v-model="newStudent.gender" /> Female</label>
              <label class="radio-option"><input type="radio" value="Other" v-model="newStudent.gender" /> Other</label>
            </div>
            <div v-if="formErrors.gender" class="field-error">{{ formErrors.gender }}</div>
          </div>

          <!-- Blood Group (Radio) -->
          <div class="form-group">
            <label>Blood Group:</label>
            <div class="radio-group">
              <label class="radio-option"><input type="radio" value="A+" v-model="newStudent.bloodGroup" /> A+</label>
              <label class="radio-option"><input type="radio" value="A-" v-model="newStudent.bloodGroup" /> A-</label>
              <label class="radio-option"><input type="radio" value="B+" v-model="newStudent.bloodGroup" /> B+</label>
              <label class="radio-option"><input type="radio" value="B-" v-model="newStudent.bloodGroup" /> B-</label>
              <label class="radio-option"><input type="radio" value="AB+" v-model="newStudent.bloodGroup" /> AB+</label>
              <label class="radio-option"><input type="radio" value="AB-" v-model="newStudent.bloodGroup" /> AB-</label>
              <label class="radio-option"><input type="radio" value="O+" v-model="newStudent.bloodGroup" /> O+</label>
              <label class="radio-option"><input type="radio" value="O-" v-model="newStudent.bloodGroup" /> O-</label>
            </div>
            <div v-if="formErrors.bloodGroup" class="field-error">{{ formErrors.bloodGroup }}</div>
          </div>

          <!-- Guardian Name -->
          <div class="form-group">
            <label for="gName">Guardian's Name:</label>
            <input type="text" id="gName" v-model="newStudent.gName" />
          </div>

          <!-- Guardian Number -->
          <div class="form-group">
            <label for="gNumber">Guardian's Phone:</label>
            <input type="tel" id="gNumber" v-model="newStudent.gNumber" />
          </div>

          <!-- Mother's Name -->
          <div class="form-group">
            <label for="mName">Mother's (Maiden) Name:</label>
            <input type="text" id="mName" v-model="newStudent.mName" />
          </div>

          <!-- Father's Name -->
          <div class="form-group">
            <label for="fName">Father's Name:</label>
            <input type="text" id="fName" v-model="newStudent.fName" />
          </div>

          <!-- Allergies -->
          <div class="form-group" style="grid-column: span 2;">
            <label for="allergies">Allergies (if any):</label>
            <input type="text" id="allergies" v-model="newStudent.allergies" />
          </div>

          <!-- Passport Upload -->
          <div class="form-group" style="grid-column: span 2;">
            <label for="passport">Passport Photo (Max 5MB):</label>
            <input type="file" id="passport" @change="handlePassportUpload" accept="image/*" />
            <div class="passport-upload-note">Only image files under 5MB are allowed.</div>
            <div v-if="passportError" style="color: red; font-size: 13px;">{{ passportError }}</div>
            <img v-if="passportPreview" :src="passportPreview" alt="Preview" />
          </div>

        </div>

        <!-- Submit Error -->
        <div v-if="submitError" class="submit-error">{{ submitError }}</div>

        <!-- Buttons -->
        <div class="button-group">
          <button type="submit">{{ editingStudentId ? 'Update' : 'Save' }}</button>
          <button type="button" @click="closeForm">Cancel</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import db from "../db";
import './ClassPage.css';
import { rankStudents } from '../utils/grading';

const emptyStudent = () => ({
  fullName: "", gender: "", dob: "", mName: "", fName: "",
  gName: "", gNumber: "", allergies: "", bloodGroup: "", passport: null,
});

export default {
  data() {
    return {
      sectionName: this.$route.params.sectionName,
      className: this.$route.params.className,
      students: [],
      newStudent: emptyStudent(),
      passportError: "",
      passportPreview: null,
      showForm: false,
      editingStudentId: null,
      formErrors: {},
      submitError: "",
    };
  },
  created() {
    this.getStudents();
  },
  methods: {
    async getStudents() {
      try {
        this.students = await db.students
          .where({ section: this.sectionName, class: this.className })
          .toArray();
      } catch (err) {
        console.error("Failed to load students:", err);
      }
    },

    validate() {
      const errors = {};
      if (!this.newStudent.fullName.trim()) errors.fullName = "Full name is required.";
      if (!this.newStudent.dob) errors.dob = "Date of birth is required.";
      if (!this.newStudent.gender) errors.gender = "Please select a gender.";
      if (!this.newStudent.bloodGroup) errors.bloodGroup = "Please select a blood group.";
      this.formErrors = errors;
      return Object.keys(errors).length === 0;
    },

    async saveStudent() {
      if (!this.validate()) return;
      if (this.passportError) return;

      this.submitError = "";

      let passportBase64 = "";
      if (this.newStudent.passport instanceof File) {
        passportBase64 = await this.convertToBase64(this.newStudent.passport);
      } else if (typeof this.newStudent.passport === 'string') {
        passportBase64 = this.newStudent.passport;
      }

      const studentData = {
        ...this.newStudent,
        passport: passportBase64,
        section: this.sectionName,
        class: this.className,
      };

      try {
        if (this.editingStudentId) {
          await db.students.update(this.editingStudentId, studentData);
        } else {
          await db.students.add(studentData);
        }
        this.resetForm();
        await this.getStudents();
      } catch (err) {
        console.error("Failed to save student:", err);
        this.submitError = "Failed to save student. Please try again.";
      }
    },

    openAddForm() {
      this.editingStudentId = null;
      this.newStudent = emptyStudent();
      this.passportPreview = null;
      this.passportError = "";
      this.formErrors = {};
      this.submitError = "";
      this.showForm = true;
    },

    resetForm() {
      this.newStudent = emptyStudent();
      this.passportError = "";
      this.passportPreview = null;
      this.showForm = false;
      this.editingStudentId = null;
      this.formErrors = {};
      this.submitError = "";
    },

    closeForm() {
      this.resetForm();
    },

    async deleteStudent(id) {
      if (!confirm("Are you sure you want to delete this student? This cannot be undone.")) return;
      try {
        await db.students.delete(id);
        await this.recalculateRanks();
        await this.getStudents();
      } catch (err) {
        console.error("Failed to delete student:", err);
      }
    },

    async recalculateRanks() {
      const students = await db.students
        .where({ section: this.sectionName, class: this.className })
        .toArray();
      const ranked = rankStudents(students);
      await Promise.all(ranked.map(s =>
        db.students.update(s.id, { position: s.position })
      ));
    },

    goToStudent(studentId) {
      this.$router.push(`/student/${this.sectionName}/${this.className}/${studentId}`);
    },

    viewProperties(student) {
      this.editingStudentId = student.id;
      this.newStudent = { ...student };
      this.passportPreview = student.passport || null;
      this.formErrors = {};
      this.submitError = "";
      this.passportError = "";
      this.showForm = true;
    },

    handlePassportUpload(event) {
      const file = event.target.files[0];
      if (file && file.size <= 5 * 1024 * 1024) {
        this.newStudent.passport = file;
        this.passportError = "";
        const reader = new FileReader();
        reader.onload = e => {
          this.passportPreview = e.target.result;
        };
        reader.readAsDataURL(file);
      } else {
        this.newStudent.passport = null;
        this.passportPreview = null;
        this.passportError = "File must be an image less than 5MB.";
      }
    },

    convertToBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
      });
    },
  },
};
</script>
