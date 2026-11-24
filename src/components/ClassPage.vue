<template>
  <div class="page">
    <div class="class-header">
      <div>
        <h1 class="page-title">{{ className }} Students</h1>
        <p class="class-subtitle">{{ sectionName }} Section &bull; {{ students.length }} Enrolled Students</p>
      </div>
      <button class="btn-primary" @click="openAddForm">+ Add Student</button>
    </div>

    <!-- Controls Toolbar (Search, Filter, Sort, View Toggle) -->
    <div class="toolbar-card" v-if="students.length > 0">
      <div class="search-box">
        <span class="search-icon" aria-hidden="true">🔍</span>
        <input
          type="text"
          v-model="searchQuery"
          placeholder="Search students by name, gender, or blood group..."
          class="search-input"
          aria-label="Search students"
        />
        <button
          v-if="searchQuery"
          class="clear-search-btn"
          @click="searchQuery = ''"
          aria-label="Clear search"
        >
          &times;
        </button>
      </div>

      <div class="filter-controls">
        <div class="select-group">
          <label for="sort-select" class="control-label">Sort by:</label>
          <select id="sort-select" v-model="sortBy" class="control-select">
            <option value="name-asc">Name (A → Z)</option>
            <option value="name-desc">Name (Z → A)</option>
            <option value="rank-asc">Class Rank (1st → Last)</option>
            <option value="gender">Gender</option>
          </select>
        </div>

        <div class="view-toggle" role="group" aria-label="View mode">
          <button
            class="toggle-btn"
            :class="{ active: viewMode === 'list' }"
            @click="viewMode = 'list'"
            title="List View"
            aria-label="List View"
          >
            ☰ List
          </button>
          <button
            class="toggle-btn"
            :class="{ active: viewMode === 'grid' }"
            @click="viewMode = 'grid'"
            title="Grid View"
            aria-label="Grid View"
          >
            ⊞ Grid
          </button>
        </div>
      </div>
    </div>

    <!-- Student List View -->
    <div v-if="viewMode === 'list' && filteredStudents.length > 0" class="student-list-container">
      <ul class="student-list">
        <li v-for="student in filteredStudents" :key="student.id" class="student-list-item">
          <div class="student-item-main" @click="goToStudent(student.id)">
            <div class="student-thumb">
              <img v-if="student.passport" :src="student.passport" :alt="student.fullName" />
              <div v-else class="thumb-placeholder">{{ getInitials(student.fullName) }}</div>
            </div>
            <div class="student-item-info">
              <span class="student-name">{{ student.fullName }}</span>
              <div class="student-meta-mini">
                <span v-if="student.position" class="rank-mini">#{{ student.position }}</span>
                <span v-if="student.gender" class="tag-mini">{{ student.gender }}</span>
                <span v-if="student.bloodGroup" class="tag-mini">🩸 {{ student.bloodGroup }}</span>
              </div>
            </div>
          </div>
          <div class="student-actions">
            <button class="butn1" @click.stop="viewProperties(student)" title="Edit Properties">Properties</button>
            <button class="butn" @click.stop="deleteStudent(student.id)" title="Delete Student">🗑️</button>
          </div>
        </li>
      </ul>
    </div>

    <!-- Student Grid View -->
    <div v-else-if="viewMode === 'grid' && filteredStudents.length > 0" class="student-grid">
      <div
        v-for="student in filteredStudents"
        :key="student.id"
        class="student-grid-card"
        @click="goToStudent(student.id)"
      >
        <div class="grid-card-header">
          <div class="grid-avatar">
            <img v-if="student.passport" :src="student.passport" :alt="student.fullName" />
            <div v-else class="grid-placeholder">{{ getInitials(student.fullName) }}</div>
          </div>
          <span v-if="student.position" class="rank-badge">🏆 #{{ student.position }}</span>
        </div>

        <h3 class="grid-student-name">{{ student.fullName }}</h3>

        <div class="grid-tags">
          <span v-if="student.gender" class="grid-tag">{{ student.gender }}</span>
          <span v-if="student.bloodGroup" class="grid-tag">🩸 {{ student.bloodGroup }}</span>
        </div>

        <div class="grid-actions" @click.stop>
          <button class="btn-grid-edit" @click="viewProperties(student)">Properties</button>
          <button class="btn-grid-delete" @click="deleteStudent(student.id)" title="Delete">🗑️</button>
        </div>
      </div>
    </div>

    <!-- Empty Search Results State -->
    <div v-else-if="students.length > 0 && filteredStudents.length === 0" class="no-results-card">
      <p>No students match "<strong>{{ searchQuery }}</strong>"</p>
      <button class="btn-secondary" @click="searchQuery = ''">Clear Search</button>
    </div>

    <!-- Empty State -->
    <div v-else class="empty-state-card">
      <p class="empty-state-msg">No students enrolled in {{ className }} yet.</p>
      <button class="btn-primary" @click="openAddForm">+ Add First Student</button>
    </div>

    <!-- Overlay -->
    <div v-if="showForm" class="overlay" @click="closeForm"></div>

    <!-- Student Form Modal -->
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

    <!-- Delete Confirmation Modal -->
    <ConfirmDialog
      :visible="showDeleteConfirm"
      title="Delete Student"
      :message="deleteConfirmMessage"
      confirm-text="Delete"
      cancel-text="Cancel"
      type="danger"
      @confirm="handleConfirmDelete"
      @cancel="showDeleteConfirm = false"
    />
  </div>
</template>

<script>
import db from "../db";
import './ClassPage.css';
import { rankStudents } from '../utils/grading';
import { showToast } from '../utils/toast';
import ConfirmDialog from './ui/ConfirmDialog.vue';

const emptyStudent = () => ({
  fullName: "", gender: "", dob: "", mName: "", fName: "",
  gName: "", gNumber: "", allergies: "", bloodGroup: "", passport: null,
});

export default {
  name: 'ClassPage',
  components: {
    ConfirmDialog
  },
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
      searchQuery: "",
      sortBy: "name-asc",
      viewMode: "list",
      showDeleteConfirm: false,
      studentToDeleteId: null,
      deleteConfirmMessage: "",
    };
  },
  computed: {
    filteredStudents() {
      let result = [...this.students];

      // Filter by search query
      if (this.searchQuery.trim()) {
        const query = this.searchQuery.toLowerCase().trim();
        result = result.filter(student => {
          const nameMatch = student.fullName && student.fullName.toLowerCase().includes(query);
          const genderMatch = student.gender && student.gender.toLowerCase().includes(query);
          const bloodMatch = student.bloodGroup && student.bloodGroup.toLowerCase().includes(query);
          return nameMatch || genderMatch || bloodMatch;
        });
      }

      // Sort
      result.sort((a, b) => {
        if (this.sortBy === 'name-asc') {
          return (a.fullName || '').localeCompare(b.fullName || '');
        } else if (this.sortBy === 'name-desc') {
          return (b.fullName || '').localeCompare(a.fullName || '');
        } else if (this.sortBy === 'rank-asc') {
          return (a.position || 9999) - (b.position || 9999);
        } else if (this.sortBy === 'gender') {
          return (a.gender || '').localeCompare(b.gender || '');
        }
        return 0;
      });

      return result;
    }
  },
  created() {
    this.getStudents();
  },
  methods: {
    getInitials(name) {
      if (!name) return '?';
      return name
        .split(' ')
        .filter(Boolean)
        .map(n => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
    },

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

      const isEditing = Boolean(this.editingStudentId);
      const studentData = {
        ...this.newStudent,
        passport: passportBase64,
        section: this.sectionName,
        class: this.className,
      };

      try {
        if (isEditing) {
          await db.students.update(this.editingStudentId, studentData);
        } else {
          await db.students.add(studentData);
        }
        this.resetForm();
        await this.getStudents();
        showToast(isEditing ? 'Student updated successfully!' : 'Student added successfully!', 'success');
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

    deleteStudent(id) {
      const student = this.students.find(s => s.id === id);
      const name = student ? student.fullName : 'this student';
      this.studentToDeleteId = id;
      this.deleteConfirmMessage = `Are you sure you want to delete ${name}? This action cannot be undone.`;
      this.showDeleteConfirm = true;
    },

    async handleConfirmDelete() {
      const id = this.studentToDeleteId;
      this.showDeleteConfirm = false;
      this.studentToDeleteId = null;
      if (!id) return;
      try {
        await db.students.delete(id);
        await this.recalculateRanks();
        await this.getStudents();
        showToast('Student deleted successfully', 'info');
      } catch (err) {
        console.error("Failed to delete student:", err);
        showToast('Failed to delete student', 'error');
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
