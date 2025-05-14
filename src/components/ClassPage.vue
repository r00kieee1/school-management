<template>
  <div>
    <h1>{{ sectionName }} - {{ className }} Students</h1>

    <!-- Student List -->
    <ul>
      <li v-for="student in students" :key="student.id">
        <span @click="goToStudent(student.id)" class="student-name">{{ student.fullName }}</span>
        <button class="butn" @click="deleteStudent(student.id)">🗑️</button>
        <button class="butn1" @click="viewProperties(student)">Properties</button>
      </li>
    </ul>

    <!-- Add Student Button -->
    <button class="butn1" @click="showForm = !showForm">+ Add Student</button>

    <!-- Student Form -->
    <div v-if="showForm" class="form-container">
      <form @submit.prevent="addStudent">
        <label for="passport">Upload Passport Photo (Max 5MB):</label>
        <input type="file" id="passport" @change="handlePassportUpload" accept="image/*" />
        <img v-if="passportPreview" :src="passportPreview" alt="Passport Preview" width="100" />
        <p v-if="passportError" class="error">{{ passportError }}</p>
        
        <label for="fullName">Full Name:</label>
        <input type="text" id="fullName" v-model="newStudent.fullName" placeholder="Enter Full Name" />

        <label for="gender">Gender:</label>
        <div>
          <label><input type="radio" value="Male" v-model="newStudent.gender" /> Male</label>
          <label><input type="radio" value="Female" v-model="newStudent.gender" /> Female</label>
          <label><input type="radio" value="Other" v-model="newStudent.gender" /> Other</label>
        </div>

        <label for="bloodGroup">Blood Group:</label>
        <div>
          <label><input type="radio" value="A+" v-model="newStudent.bloodGroup" /> A+</label>
          <label><input type="radio" value="A-" v-model="newStudent.bloodGroup" /> A-</label>
          <label><input type="radio" value="B+" v-model="newStudent.bloodGroup" /> B+</label>
          <label><input type="radio" value="B-" v-model="newStudent.bloodGroup" /> B-</label>
          <label><input type="radio" value="AB+" v-model="newStudent.bloodGroup" /> AB+</label>
          <label><input type="radio" value="AB-" v-model="newStudent.bloodGroup" /> AB-</label>
          <label><input type="radio" value="O+" v-model="newStudent.bloodGroup" /> O+</label>
          <label><input type="radio" value="O-" v-model="newStudent.bloodGroup" /> O-</label>
        </div>

        <label for="dob">DOB:</label>
        <input type="date" id="dob" v-model="newStudent.dob" />

        <label for="mName">Mother's (maiden) Name:</label>
        <input type="text" id="mName" v-model="newStudent.mName" placeholder="Enter Mother's Full Name" />

        <label for="fName">Father's Full Name:</label>
        <input type="text" id="fName" v-model="newStudent.fName" placeholder="Enter Father's Full Name" />

        <label for="gName">Guardian's Full Name:</label>
        <input type="text" id="gName" v-model="newStudent.gName" placeholder="Enter Guardian's Full Name" />

        <label for="gNumber">Guardian's Phone Number:</label>
        <input type="number" id="gNumber" v-model="newStudent.gNumber" placeholder="Enter Guardian's Phone Number" />

        <label for="allergies">Allergies:</label>
        <input type="text" id="allergies" v-model="newStudent.allergies" placeholder="Enter Student's Allergies(If Any)" />

        <button type="submit">Save</button>
        <button type="button" @click="showForm = false">Cancel</button>
      </form>
    </div>

    <!-- Properties Modal -->
    <div v-if="showPropertiesModal" class="modal">
      <h3>Student Details</h3>
      <ul>
        <li><strong>Full Name:</strong> {{ selectedStudent.fullName }}</li>
        <li><strong>Gender:</strong> {{ selectedStudent.gender }}</li>
        <li><strong>DOB:</strong> {{ selectedStudent.dob }}</li>
      </ul>
      <button @click="closePropertiesModal">Close</button>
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
      if(
        this.newStudent.passport &&
        this.newStudent.passport.size > 5 * 1024 * 1024
      ) {
        this.passportError = "Passport must be less than 5MB.";
        return;
      }

      let passportBase64 = "";
      if (this.newStudent.passport) {
        passportBase64 = await this.convertToBase64(this.newStudent.passport);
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
      this.showForm = false;
    },
    async deleteStudent(id) {
      await db.students.delete(id);
      this.getStudents();
    },
    goToStudent(studentId) {
      this.$router.push(`/student/report/${studentId}`);
    },
    viewProperties(student) {
      this.selectedStudent = student;
      this.showPropertiesModal = true;
    },
    closePropertiesModal() {
      this.showPropertiesModal = false;
    },
    handlePassportUpload(event) {
      const file = event.target.files[0];
      if (file && file.size <= 5 * 1024 * 1024) {
        this.newStudent.passport = file;
        this.passportError = "";
      } else {
        this.newStudent.passport = null;
        this.passportError = "File must be an image less than 5MB.";
      }
    },
  },
};
</script>

<!-- <template>
    <div>
      <h1>{{ sectionName }} {{ className }} Students</h1>
      <ul>
        <li v-for="student in students" :key="student.id" @click="goToStudent(student.id)">
          {{ student.name }}
          <button class="butn" @click="deleteStudent(student.id)">🗑️</button>
        </li>
      </ul>
      <div id="sep">
      <input class="inp" v-model="newStudentName" placeholder="Enter Student Name" @input="filterInput">
      <button class="butn1" @click="addStudent">Add Student</button>
        <div class="popper" v-if="showPopper" :class="{ 'active': showPopper }">
          <img src="/images/Exclamation.png" style="width: 150px; height: 150px;">
          <h3>Name Not valid!</h3>
          <p>Please Enter A Student's Name!</p>
          <button type="button" @click="closePopper()">OK</button>
        </div>

        <div v-if="showPopper" class="overlay"></div>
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
        showPopper: false,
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
      filterInput(event) {
        const value = event.target.value;
        this.newStudentName = value.replace(/[^a-zA-Z\s]/g, '');
      },
      async addStudent() {
        if (this.newStudentName.trim() !== '') {
          await db.students.add({
            name: this.newStudentName,
            section: this.sectionName,
            class: this.className,
            subjects: []
          });
          this.newStudentName = '';
          this.getStudents();
        } else {
        this.showPopper = true;
        }
      },
      async deleteStudent(studentId) {
      await db.students.delete(studentId);
      this.getStudents();
      },
      closePopper() {
      this.showPopper = false;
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
    border-color: #6AABD2;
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
  
  #sep{
    right: 8.8%;
    position: relative;
  }

  .popper {
  width: 300px;
  background: #D9E4EC;
  border-radius: 6px;
  position: absolute;
  left: 50%;
  text-align: center;
  padding: 0 30px 30px;
  color: #333;
  visibility: visible;
  transition: all 0.5s ease-in-out;
  z-index: 1000;
}

.popper.active {
  bottom: 3%;
  transform: translateX(-32%) scale(1);
  opacity: 1;
  transition: all 0.5s ease-in-out;
}

.popper h2 {
  font-size: 38px;
  font-weight: 500;
  margin: 30px 0 10px;
}

.popper button {
  width: 100%;
  margin-top: 50px;
  padding: 10px 0;
  background: #6AABD2;
  color: #385E72;
  border: 0;
  outline: none;
  font-size: 18px;
  border-radius: 4px;
  cursor: pointer;
  box-shadow: 0 5px 5px rgba(0, 0, 0, 0.2);
}

.popper button:hover {
  background: #6AABD2;
  color: #D9E4EC;
}

.popper img {
  width: 100px;
  margin-top: -50px;
  border-radius: 50%;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
  background-color: #6AABD2;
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
  </style> -->
