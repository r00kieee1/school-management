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

    <!-- Add Student Button -->
    <h2><button class="butn1" @click="showForm = true">+ Add Student</button></h2>

    <!-- Student Form -->
    <div v-if="showForm" class="form-container">
      <form @submit.prevent="addStudent">
        <div class="form-grid">
        <!-- Full Name -->
        <div class="form-group form-group-inline">
          <label for="fullName">Full Name:</label>
          <input type="text" id="fullName" v-model="newStudent.fullName" />
        </div>

        <!-- Date of Birth -->
        <div class="form-group form-group-inline">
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
          <button type="submit">Save</button>
          <button type="button" @click="closeForm">Cancel</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script>
import db from "../db"; // Dexie database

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
  
<style>
  ul {
    list-style-type: none;
    padding: 0;
  }
  
  li {
    justify-content: space-between;
    margin-bottom: 0.4rem;
    font-size: medium;
    font-weight: 500;
    cursor: pointer;
    display: flex;
  }
  
  .butn {
    background-color: #385E72;
    color: white;
    border: none;
    padding: 0.2rem 0.6rem;
    cursor: pointer;
  }
  
  .butn1 {
    background-color: #385E72;
    color: white;
    border: none;
    border-radius: 0.8rem;
    padding: 0.2rem 0.6rem;
    cursor: pointer;
    border-color: #6AABD2;
    display: flex;
    vertical-align: middle;
    width: 15%;
    height: 2 rem;
    font: 300 16px/1.5 'Roboto', sans-serif;
    transition: .3s;
    position: absolute;
    left: 10%;
    justify-content: center;
  }

  .butn:hover {
    background-color: rgb(196, 39, 39);
  }
  
  .butn1:hover {
    background-color: #6AABD2;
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

  .form-container {
  max-width: 640px;
  background: #f9fbfc;
  border-radius: 12px;
  position: absolute;
  left: 50%;
  top: 5%;
  transform: translateX(-50%);
  padding: 40px 30px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.15);
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  color: #333;
  z-index: 1000;
  transition: all 0.3s ease-in-out;
}

.form-container h2 {
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 25px;
  color: #2c3e50;
  text-align: center;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group-inline {
  flex-direction: row !important;
  align-items: center;
  gap: 16px;
}

.form-group-inline label {
  margin-bottom: 0;
  min-width: 110px;
  text-align: right;
}

.form-group-inline input {
  margin-top: 0;
  flex: 1;
}

.form-container label {
  margin-bottom: 6px;
  font-size: 15px;
  font-weight: 500;
  color: #444;
}

.form-container input,
.form-container select,
.form-container textarea {
  padding: 10px 14px;
  font-size: 14px;
  border: 1px solid #ccc;
  border-radius: 6px;
  background: #fff;
  transition: border-color 0.3s ease;
}

.form-container input:focus,
.form-container select:focus,
.form-container textarea:focus {
  border-color: #6AABD2;
  outline: none;
}

/* Flex Radio Buttons */
.radio-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.radio-option {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
}

/* Button styling */
.form-container .button-group {
  display: flex;
  justify-content: space-between;
  margin-top: 30px;
  gap: 15px;
}

.form-container button {
  flex: 1;
  padding: 12px;
  background: #6AABD2;
  color: white;
  font-size: 16px;
  font-weight: 500;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.3s ease;
}

.form-container button:hover {
  background: #568fb8;
}

/* Passport preview styling */
.form-container img {
  width: 120px;
  height: 120px;
  margin: 0 auto 10px;
  display: block;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  background-color: #e3eef5;
}

.passport-upload-note {
  font-size: 13px;
  color: #666;
  margin-top: 5px;
}


.overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 999;
}
</style>
