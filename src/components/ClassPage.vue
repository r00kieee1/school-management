<template>
  <div>
    <h1>{{ className }} Students</h1>

    <!-- Student List -->
    <ul>
      <li v-for="student in students" :key="student.id">
        <span @click="goToStudent(student.id)" class="student-name">{{ student.fullName }}</span>
        <button class="butn1" @click="viewProperties(student)">Properties</button>
        <button class="butn" @click="deleteStudent(student.id)">🗑️</button>
      </li>
    </ul>

    <!-- Add Student Button -->
    <h2><button class="butn1" @click="showForm = true">+ Add Student</button></h2>

    <!-- Student Form -->
    <div v-if="showForm" class="form-container">
      <div 
        v-if="showPropertiesModal" 
        class="close-x" 
        @click="closeForm"
        title="Close"
      >
        &times;
      </div>

      <form @submit.prevent="addStudent">
        <div class="form-grid">
        <!-- Full Name -->
        <div class="form-group form-group-inline" style="grid-column: span 2;">
          <label for="fullName">Full Name:</label>
          <input type="text" id="fullName" v-model="newStudent.fullName" />
        </div>

        <!-- Date of Birth -->
        <div class="form-group form-group-inline" style="grid-column: span 2;">
          <label for="dob">Date of Birth:</label>
          <input type="date" id="dob" v-model="newStudent.dob" />
        </div>

        <!-- Gender (Radio) -->
        <div class="form-group">
          <label>Gender:</label>
          <div class="radio-group">
            <label class="radio-option">
              <input type="radio" value="Male" v-model="newStudent.gender" /> Male
            </label>
            <label class="radio-option">
              <input type="radio" value="Female" v-model="newStudent.gender" /> Female
            </label>
            <label class="radio-option">
              <input type="radio" value="Other" v-model="newStudent.gender" /> Other
            </label>
          </div>
        </div>

        <!-- Blood Group (Radio) -->
        <div class="form-group">
          <label>Blood Group:</label>
          <div class="radio-group">
            <label class="radio-option">
              <input type="radio" value="A+" v-model="newStudent.bloodGroup" /> A+
            </label>
            <label class="radio-option">
              <input type="radio" value="A-" v-model="newStudent.bloodGroup" /> A-
            </label>
            <label class="radio-option">
              <input type="radio" value="B+" v-model="newStudent.bloodGroup" /> B+
            </label>
            <label class="radio-option">
              <input type="radio" value="B-" v-model="newStudent.bloodGroup" /> B-
            </label>
            <label class="radio-option">
              <input type="radio" value="AB+" v-model="newStudent.bloodGroup" /> AB+
            </label>
            <label class="radio-option">
              <input type="radio" value="AB-" v-model="newStudent.bloodGroup" /> AB-
            </label>
            <label class="radio-option">
              <input type="radio" value="O+" v-model="newStudent.bloodGroup" /> O+
            </label>
            <label class="radio-option">
              <input type="radio" value="O-" v-model="newStudent.bloodGroup" /> O-
            </label>
          </div>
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
          <label for="mName">Mother’s (Maiden) Name:</label>
          <input type="text" id="mName" v-model="newStudent.mName" />
        </div>

        <!-- Father's Name -->
        <div class="form-group">
          <label for="fName">Father’s Name:</label>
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
        <!-- Buttons -->
        <div class="button-group">
          <button
            v-if="!showPropertiesModal"
            type="submit"
          >
            Save
          </button>
          <!-- Only show Cancel if not in properties modal -->
          <button 
            v-if="!showPropertiesModal"
            type="button" 
            @click="closeForm"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import db from "../db";
import './ClassPage.css';

export default {
  data() {
    return {
      sectionName: this.$route.params.sectionName,
      className: this.$route.params.className,
      students: [],
      newStudent: { fullName: "", gender: "", dob: "", mName:"", fName:"", gName:"", gNumber:"", allergies:"", bloodGroup:"", passport: null },
      passportError: "",
      showForm: false,
      passportPreview: null,
      showPropertiesModal: false,
      selectedStudent: null,
    };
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
      if (
        this.newStudent.passport &&
        this.newStudent.passport.size > 5 * 1024 * 1024
      ) {
        this.passportError = "Passport must be less than 5MB.";
        return;
      }

      let passportBase64 = "";
      if (this.newStudent.passport instanceof File) {
        passportBase64 = await this.convertToBase64(this.newStudent.passport);
      } else if (typeof this.newStudent.passport === 'string') {
        passportBase64 = this.newStudent.passport;
      }

      await db.students.add({
        ...this.newStudent,
        passport: passportBase64,
        section: this.sectionName,
        class: this.className,
      });
      this.resetForm();
      this.getStudents();
    },

    resetForm() {
      this.newStudent = { fullName: "", gender: "", dob: "", mName:"", fName:"", gName:"", gNumber:"", allergies:"", bloodGroup:"", passport: null };
      this.passportError = "";
      this.passportPreview = null;
      this.showForm = false;
    },
    closeForm() {
      this.resetForm();
      this.showPropertiesModal = false; // Reset modal state on close
    },
    async deleteStudent(id) {
      await db.students.delete(id);
      this.getStudents();
    },
    goToStudent(studentId) {
      this.$router.push(`/student/report/${studentId}`);
    },
    viewProperties(student) {
      this.newStudent = { ...student };
      this.passportPreview = student.passport || null;
      this.showForm = true;
      this.showPropertiesModal = true; // Add this line
    },
    closePropertiesModal() {
      this.showPropertiesModal = false;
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