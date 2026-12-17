<template>
  <div class="page">
    <div class="class-header">
      <div>
        <h1 class="page-title">{{ className }} Students</h1>
        <p class="class-subtitle">{{ sectionName }} Section &bull; {{ students.length }} Enrolled Students</p>
      </div>
      <div class="class-header-actions">
        <!-- Always offered: a class whose students have all moved up or
             graduated still has the terms they were here for. -->
        <button type="button" class="btn btn-secondary btn-broadsheet" @click="goToClassView('broadsheet')">📊 Broadsheet</button>
        <button type="button" class="btn btn-secondary btn-report-cards" @click="goToClassView('report-cards')">🖨 Report Cards</button>
        <button v-if="students.length > 0" type="button" class="btn btn-secondary btn-promote" @click="showPromote = true">⬆ Promote</button>
        <button class="btn btn-primary" @click="openAddForm">+ Add Student</button>
      </div>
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
            :aria-pressed="viewMode === 'list'"
            @click="viewMode = 'list'"
            title="List View"
            aria-label="List View"
          >
            ☰ List
          </button>
          <button
            class="toggle-btn"
            :class="{ active: viewMode === 'grid' }"
            :aria-pressed="viewMode === 'grid'"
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
          <button
            type="button"
            class="student-item-main"
            :aria-label="`Open ${student.fullName}`"
            @click="goToStudent(student.id)"
          >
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
          </button>
          <div class="student-actions">
            <button class="btn btn-secondary btn-sm btn-edit-student" @click.stop="viewProperties(student)" title="Edit Properties" :aria-label="`Properties of ${student.fullName}`">Properties</button>
            <button class="btn btn-ghost-danger btn-sm btn-icon btn-delete-student" @click.stop="deleteStudent(student.id)" title="Delete Student" :aria-label="`Delete ${student.fullName}`"><span aria-hidden="true">🗑️</span></button>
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

        <h3 class="grid-student-name">
          <button type="button" class="grid-card-open" @click.stop="goToStudent(student.id)">{{ student.fullName }}</button>
        </h3>

        <div class="grid-tags">
          <span v-if="student.gender" class="grid-tag">{{ student.gender }}</span>
          <span v-if="student.bloodGroup" class="grid-tag">🩸 {{ student.bloodGroup }}</span>
        </div>

        <div class="grid-actions" @click.stop>
          <button class="btn btn-secondary btn-sm btn-block btn-edit-student" @click="viewProperties(student)" :aria-label="`Properties of ${student.fullName}`">Properties</button>
          <button class="btn btn-ghost-danger btn-sm btn-icon btn-delete-student" @click="deleteStudent(student.id)" title="Delete" :aria-label="`Delete ${student.fullName}`"><span aria-hidden="true">🗑️</span></button>
        </div>
      </div>
    </div>

    <!-- Empty Search Results State -->
    <div v-else-if="students.length > 0 && filteredStudents.length === 0" class="no-results-card">
      <p>No students match "<strong>{{ searchQuery }}</strong>"</p>
      <button class="btn btn-secondary" @click="searchQuery = ''">Clear Search</button>
    </div>

    <!-- Empty State -->
    <div v-else class="empty-state-card">
      <p class="empty-state-msg">No students enrolled in {{ className }} yet.</p>
      <button class="btn btn-primary" @click="openAddForm">+ Add First Student</button>
    </div>

    <!-- Overlay -->
    <div v-if="showForm" class="overlay" @click="closeForm"></div>

    <!-- Student Form Modal -->
    <div
      v-if="showForm"
      ref="formDialog"
      class="form-container"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-form-title"
      tabindex="-1"
      @keydown="onFormKeydown"
    >
      <header class="form-head">
        <div>
          <h2 id="student-form-title">{{ editingStudentId ? 'Edit Student' : 'Add Student' }}</h2>
          <p class="form-subtitle">
            {{ editingStudentId ? `Update the details of a student in ${className}` : `Enroll a new student into ${className}` }}
          </p>
        </div>
        <button type="button" class="btn btn-ghost-danger btn-icon close-x" aria-label="Close" @click="closeForm">
          <span aria-hidden="true">&times;</span>
        </button>
      </header>

      <form class="student-form" @submit.prevent="saveStudent">
        <div class="form-body">

          <fieldset class="form-section">
            <legend>Student information</legend>
            <div class="student-info">

              <!-- Passport photo: the circle is the control -->
              <div class="photo-field">
                <label class="photo-picker" :class="{ 'has-photo': passportPreview }">
                  <img v-if="passportPreview" :src="passportPreview" alt="Passport photo" />
                  <template v-else>
                    <LineIcon name="camera" class="photo-icon" />
                    <span class="photo-action">Upload Photo</span>
                    <span class="photo-limit">Image, max 5MB</span>
                  </template>
                  <input type="file" id="passport" aria-label="Passport photo" @change="handlePassportUpload" accept="image/*" />
                </label>
                <span v-if="passportPreview" class="photo-change" aria-hidden="true">Click to change</span>
                <div v-if="passportError" class="field-error" role="alert">{{ passportError }}</div>
              </div>

              <div class="student-info-fields">
                <div class="form-group">
                  <label for="fullName">Full Name</label>
                  <input type="text" id="fullName" v-model="newStudent.fullName" placeholder="Enter full name" :class="{ 'input-error': formErrors.fullName }" :aria-invalid="Boolean(formErrors.fullName)" data-autofocus />
                  <div v-if="formErrors.fullName" class="field-error" role="alert">{{ formErrors.fullName }}</div>
                </div>

                <div class="form-group">
                  <label for="dob">Date of Birth</label>
                  <input type="date" id="dob" v-model="newStudent.dob" :class="{ 'input-error': formErrors.dob }" :aria-invalid="Boolean(formErrors.dob)" />
                  <div v-if="formErrors.dob" class="field-error" role="alert">{{ formErrors.dob }}</div>
                </div>

                <!-- Class: only for a student already in one, to move them -->
                <div v-if="editingStudentId" class="form-group">
                  <label for="studentClass">Class</label>
                  <select id="studentClass" v-model="formClass" class="form-select">
                    <optgroup v-for="section in SECTIONS" :key="section.name" :label="section.name">
                      <option v-for="name in section.classes" :key="name" :value="{ section: section.name, class: name }">{{ name }}</option>
                    </optgroup>
                  </select>
                  <div v-if="isMoving" class="field-note">
                    Moves to {{ formClass.class }}, with the results of {{ periodLabel(period) }}. Results from other terms stay with {{ className }}.
                  </div>
                </div>

                <div class="form-group">
                  <span id="gender-label" class="group-label">Gender</span>
                  <div class="choice-group" role="radiogroup" aria-labelledby="gender-label">
                    <label v-for="option in GENDERS" :key="option" class="choice">
                      <input type="radio" :value="option" v-model="newStudent.gender" name="gender" />
                      <span>{{ option }}</span>
                    </label>
                  </div>
                  <div v-if="formErrors.gender" class="field-error" role="alert">{{ formErrors.gender }}</div>
                </div>
              </div>
            </div>
          </fieldset>

          <fieldset class="form-section">
            <legend>Health &amp; medical</legend>
            <div class="form-grid">
              <div class="form-group">
                <span id="blood-group-label" class="group-label">Blood Group</span>
                <div class="choice-group choice-group-wrap" role="radiogroup" aria-labelledby="blood-group-label">
                  <label v-for="option in BLOOD_GROUPS" :key="option" class="choice">
                    <input type="radio" :value="option" v-model="newStudent.bloodGroup" name="bloodGroup" />
                    <span>{{ option }}</span>
                  </label>
                </div>
                <div v-if="formErrors.bloodGroup" class="field-error" role="alert">{{ formErrors.bloodGroup }}</div>
              </div>

              <div class="form-group">
                <label for="allergies">Allergies (if any)</label>
                <input type="text" id="allergies" v-model="newStudent.allergies" placeholder="e.g. Peanuts, Penicillin" />
              </div>
            </div>
          </fieldset>

          <fieldset class="form-section">
            <legend>Guardian &amp; family details</legend>
            <div class="form-grid">
              <div class="form-group">
                <label for="gName">Guardian's Name</label>
                <input type="text" id="gName" v-model="newStudent.gName" placeholder="Full name of guardian" />
              </div>

              <div class="form-group">
                <label for="gNumber">Guardian's Phone</label>
                <input type="tel" id="gNumber" v-model="newStudent.gNumber" placeholder="Phone number" />
              </div>

              <div class="form-group">
                <label for="mName">Mother's (Maiden) Name</label>
                <input type="text" id="mName" v-model="newStudent.mName" placeholder="Mother's maiden name" />
              </div>

              <div class="form-group">
                <label for="fName">Father's Name</label>
                <input type="text" id="fName" v-model="newStudent.fName" placeholder="Father's full name" />
              </div>
            </div>
          </fieldset>

        </div>

        <!-- Stays in view while the fields scroll -->
        <footer class="form-foot">
          <div v-if="submitError" class="submit-error" role="alert">{{ submitError }}</div>
          <div class="button-group">
            <button type="button" class="btn btn-secondary" @click="closeForm">Cancel</button>
            <button type="submit" class="btn btn-primary">{{ editingStudentId ? 'Update Student' : 'Save Student' }}</button>
          </div>
        </footer>
      </form>
    </div>

    <PromoteDialog
      :visible="showPromote"
      :cls="thisClass()"
      :students="students"
      :period="period"
      @promote="promote"
      @cancel="showPromote = false"
    />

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

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import db from "../db";
import { getClassStudents, moveStudents, graduateStudents } from "../data/students";
import { SECTIONS, type ClassRef } from '../data/sections';
import { classPositions, deleteStudentResults, moveTermResult } from '../data/results';
import { periodLabel } from '../utils/terms';
import { usePeriod } from '../composables/usePeriod';
import { showToast } from '../utils/toast';
import { compressImage } from '../utils/imageUtils';
import { useDialog } from '../composables/useDialog';
import ConfirmDialog from './ui/ConfirmDialog.vue';
import PromoteDialog from './ui/PromoteDialog.vue';
import LineIcon from './ui/LineIcon.vue';
import type { StudentWithPosition } from '../data/types';

// The student form: a student without the section and class, which come from
// the page the form is on.
type StudentForm = Omit<StudentWithPosition, 'section' | 'class'>;

const route = useRoute();
const router = useRouter();

const GENDERS = ['Male', 'Female', 'Other'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const sectionName = ref<string>((route.params.sectionName as string) || '');
const className = ref<string>((route.params.className as string) || '');
const students = ref<StudentWithPosition[]>([]);
const { period, ready } = usePeriod();

const emptyStudent = (): StudentForm => ({
  fullName: "", gender: "", dob: "", mName: "", fName: "",
  gName: "", gNumber: "", allergies: "", bloodGroup: "", passport: null,
});

const newStudent = reactive<StudentForm>(emptyStudent());
const passportError = ref<string>("");
const passportPreview = ref<string | null>(null);
const showForm = ref<boolean>(false);
const formDialog = ref<HTMLElement | null>(null);
const { onKeydown: onFormKeydown } = useDialog(formDialog, { open: showForm, close: () => closeForm() });
const editingStudentId = ref<number | null>(null);
// The class the form will save the student in: this page's, until the Class
// field of the edit form is changed.
const thisClass = (): ClassRef => ({ section: sectionName.value, class: className.value });
const formClass = ref<ClassRef>(thisClass());
const isMoving = computed<boolean>(() =>
  formClass.value.section !== sectionName.value || formClass.value.class !== className.value
);
const formErrors = reactive<Record<string, string>>({});
const submitError = ref<string>("");
const searchQuery = ref<string>("");
const sortBy = ref<string>("name-asc");
const viewMode = ref<'list' | 'grid'>("list");

const showDeleteConfirm = ref<boolean>(false);
const studentToDeleteId = ref<number | null>(null);
const deleteConfirmMessage = ref<string>("");

const filteredStudents = computed<StudentWithPosition[]>(() => {
  let result = [...students.value];

  // Filter by search query
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase().trim();
    result = result.filter(student => {
      const nameMatch = student.fullName && student.fullName.toLowerCase().includes(query);
      const genderMatch = student.gender && student.gender.toLowerCase().includes(query);
      const bloodMatch = student.bloodGroup && student.bloodGroup.toLowerCase().includes(query);
      return nameMatch || genderMatch || bloodMatch;
    });
  }

  // Sort
  result.sort((a, b) => {
    if (sortBy.value === 'name-asc') {
      return (a.fullName || '').localeCompare(b.fullName || '');
    } else if (sortBy.value === 'name-desc') {
      return (b.fullName || '').localeCompare(a.fullName || '');
    } else if (sortBy.value === 'rank-asc') {
      return (a.position || 9999) - (b.position || 9999) || (a.fullName || '').localeCompare(b.fullName || '');
    } else if (sortBy.value === 'gender') {
      return (a.gender || '').localeCompare(b.gender || '');
    }
    return 0;
  });

  return result;
});

onMounted(async () => {
  await getStudents();
});

watch(period, async () => {
  await getStudents();
});

function getInitials(name?: string): string {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

async function getStudents(): Promise<void> {
  try {
    const cls = { section: sectionName.value, class: className.value };
    const list = await getClassStudents(cls);
    await ready;
    // Positions belong to the term in use, not to the student record.
    const positions = await classPositions(cls, period.value);
    students.value = list.map(s => ({ ...s, position: s.id !== undefined ? positions.get(s.id) : undefined }));
  } catch (err) {
    console.error("Failed to load students:", err);
  }
}

function validate(): boolean {
  Object.keys(formErrors).forEach(key => delete formErrors[key]);
  if (!newStudent.fullName.trim()) formErrors.fullName = "Full name is required.";
  if (!newStudent.dob) formErrors.dob = "Date of birth is required.";
  if (!newStudent.gender) formErrors.gender = "Please select a gender.";
  if (!newStudent.bloodGroup) formErrors.bloodGroup = "Please select a blood group.";
  return Object.keys(formErrors).length === 0;
}

async function saveStudent(): Promise<void> {
  if (!validate()) return;
  if (passportError.value) return;

  submitError.value = "";

  const passportBase64 = typeof newStudent.passport === 'string' ? newStudent.passport : "";
  const isEditing = Boolean(editingStudentId.value);
  const movedTo = isEditing && isMoving.value ? formClass.value.class : null;
  const studentData: StudentWithPosition = {
    ...newStudent,
    passport: passportBase64,
    ...(isEditing ? formClass.value : thisClass()),
  };
  delete studentData.position;

  try {
    if (isEditing && editingStudentId.value) {
      await db.students.update(editingStudentId.value, studentData);
      // A student moved from here was in the wrong class: the term in use
      // goes with them, so they are ranked where they now are.
      if (movedTo) await moveTermResult(editingStudentId.value, period.value, formClass.value);
    } else {
      await db.students.add(studentData);
    }
    resetForm();
    await getStudents();
    if (movedTo) {
      showToast(`${studentData.fullName} moved to ${movedTo}`, 'success');
    } else {
      showToast(isEditing ? 'Student updated successfully!' : 'Student added successfully!', 'success');
    }
  } catch (err) {
    console.error("Failed to save student:", err);
    submitError.value = "Failed to save student. Please try again.";
  }
}

function openAddForm(): void {
  editingStudentId.value = null;
  Object.assign(newStudent, emptyStudent());
  passportPreview.value = null;
  passportError.value = "";
  Object.keys(formErrors).forEach(key => delete formErrors[key]);
  submitError.value = "";
  showForm.value = true;
}

function resetForm(): void {
  Object.assign(newStudent, emptyStudent());
  passportError.value = "";
  passportPreview.value = null;
  showForm.value = false;
  editingStudentId.value = null;
  formClass.value = thisClass();
  Object.keys(formErrors).forEach(key => delete formErrors[key]);
  submitError.value = "";
}

function closeForm(): void {
  resetForm();
}

function deleteStudent(id?: number): void {
  if (!id) return;
  const student = students.value.find(s => s.id === id);
  const name = student ? student.fullName : 'this student';
  studentToDeleteId.value = id;
  deleteConfirmMessage.value = `Are you sure you want to delete ${name}? This action cannot be undone.`;
  showDeleteConfirm.value = true;
}

async function handleConfirmDelete(): Promise<void> {
  const id = studentToDeleteId.value;
  showDeleteConfirm.value = false;
  studentToDeleteId.value = null;
  if (!id) return;
  try {
    await db.students.delete(id);
    await deleteStudentResults(id);
    await getStudents();
    showToast('Student deleted successfully', 'info');
  } catch (err) {
    console.error("Failed to delete student:", err);
    showToast('Failed to delete student', 'error');
  }
}

const showPromote = ref<boolean>(false);

// Moves the ticked students up to `target`, or out of the school as graduates
// when there is no class after this one. Anyone unticked stays.
async function promote(studentIds: number[], target: ClassRef | null): Promise<void> {
  showPromote.value = false;
  const who = studentIds.length === 1 ? '1 student' : `${studentIds.length} students`;
  try {
    if (target) {
      await moveStudents(studentIds, target);
    } else {
      await graduateStudents(studentIds, period.value);
    }
    await getStudents();
    showToast(target ? `${who} promoted to ${target.class}` : `${who} graduated from ${className.value}`, 'success');
  } catch (err) {
    console.error("Failed to promote the class:", err);
    showToast('Failed to promote the class', 'error');
  }
}

// The pages that sit under a class.
function goToClassView(view: 'broadsheet' | 'report-cards'): void {
  router.push(`/class/${sectionName.value}/${className.value}/${view}`);
}

function goToStudent(studentId?: number): void {
  if (!studentId) return;
  router.push(`/student/${sectionName.value}/${className.value}/${studentId}`);
}

function viewProperties(student: StudentWithPosition): void {
  editingStudentId.value = student.id ?? null;
  formClass.value = thisClass();
  Object.assign(newStudent, student);
  passportPreview.value = student.passport || null;
  Object.keys(formErrors).forEach(key => delete formErrors[key]);
  submitError.value = "";
  passportError.value = "";
  showForm.value = true;
}

async function handlePassportUpload(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file && file.type && file.type.startsWith('image/')) {
    if (file.size > 5 * 1024 * 1024) {
      passportError.value = "File must be an image less than 5MB.";
      return;
    }
    passportError.value = "";
    try {
      const compressed = await compressImage(file, 300, 300, 0.8);
      newStudent.passport = compressed;
      passportPreview.value = compressed;
    } catch (err) {
      console.error("Failed to process image:", err);
      passportError.value = "Failed to process image. Please try another file.";
    }
  } else if (file) {
    newStudent.passport = null;
    passportPreview.value = null;
    passportError.value = "File must be an image less than 5MB.";
  }
}
</script>

<!-- Scoped, so nothing here reaches another page. Buttons come from main.css. -->
<style scoped src="./ClassPage.css"></style>
