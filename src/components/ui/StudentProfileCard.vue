<template>
  <div class="student-profile-card" v-if="student">
    <div class="profile-header">
      <div class="avatar-container">
        <img
          v-if="student.passport"
          :src="student.passport"
          :alt="student.fullName"
          class="avatar-img"
        />
        <div v-else class="avatar-placeholder" aria-hidden="true">
          {{ avatarInitials }}
        </div>
      </div>

      <div class="profile-identity">
        <div class="name-row">
          <h2 class="student-name">{{ student.fullName }}</h2>
          <span v-if="student.position" class="position-badge">
            🏆 Rank #{{ student.position }}
          </span>
        </div>

        <div class="meta-tags">
          <span class="meta-pill" v-if="student.gender">
            {{ genderIcon }} {{ student.gender }}
          </span>
          <span class="meta-pill" v-if="student.dob">
            🎂 {{ formattedDob }} ({{ studentAge }} yrs)
          </span>
          <span class="meta-pill blood-pill" v-if="student.bloodGroup">
            🩸 Blood Group: <strong>{{ student.bloodGroup }}</strong>
          </span>
        </div>

        <div v-if="student.allergies" class="allergy-alert">
          <span class="allergy-icon" aria-hidden="true">⚠️</span>
          <strong>Allergies:</strong> {{ student.allergies }}
        </div>
      </div>
    </div>

    <!-- Guardian and Parents Details -->
    <div class="profile-details-grid">
      <div class="detail-item" v-if="student.gName || student.gNumber">
        <span class="detail-label">Guardian Info</span>
        <span class="detail-val font-semibold">{{ student.gName || 'N/A' }}</span>
        <a
          v-if="student.gNumber"
          :href="`tel:${student.gNumber}`"
          class="guardian-phone"
        >
          📞 {{ student.gNumber }}
        </a>
      </div>

      <div class="detail-item" v-if="student.fName">
        <span class="detail-label">Father's Name</span>
        <span class="detail-val">{{ student.fName }}</span>
      </div>

      <div class="detail-item" v-if="student.mName">
        <span class="detail-label">Mother's Maiden Name</span>
        <span class="detail-val">{{ student.mName }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

export interface StudentProfile {
  id?: number;
  fullName: string;
  gender?: string;
  dob?: string;
  bloodGroup?: string;
  position?: number;
  allergies?: string;
  gName?: string;
  gNumber?: string;
  fName?: string;
  mName?: string;
  passport?: string | null;
  [key: string]: any;
}

const props = defineProps<{
  student: StudentProfile | null;
}>();

const avatarInitials = computed<string>(() => {
  if (!props.student || !props.student.fullName) return '?';
  return props.student.fullName
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
});

const genderIcon = computed<string>(() => {
  if (props.student?.gender === 'Male') return '👦';
  if (props.student?.gender === 'Female') return '👧';
  return '🧑';
});

const formattedDob = computed<string>(() => {
  if (!props.student?.dob) return '';
  try {
    const date = new Date(props.student.dob);
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return props.student.dob;
  }
});

const studentAge = computed<number>(() => {
  if (!props.student?.dob) return 0;
  const birthDate = new Date(props.student.dob);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return Math.max(0, age);
});
</script>

<style scoped>
.student-profile-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-6);
  margin-bottom: var(--space-6);
  box-shadow: var(--shadow-sm);
}

.profile-header {
  display: flex;
  align-items: flex-start;
  gap: var(--space-6);
  flex-wrap: wrap;
}

.avatar-container {
  width: 96px;
  height: 96px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 2px solid var(--color-border);
  background: var(--color-surface-alt);
  flex-shrink: 0;
}

.avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-2xl);
  font-weight: 700;
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.profile-identity {
  flex: 1;
  min-width: 250px;
}

.name-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-bottom: var(--space-2);
}

.student-name {
  font-size: var(--font-size-2xl);
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.position-badge {
  background: #FEF3C7;
  color: #92400E;
  border: 1px solid #FDE68A;
  padding: 3px 10px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: 700;
}

.meta-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.meta-pill {
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  padding: 3px 10px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.blood-pill strong {
  color: #DC2626;
}

.allergy-alert {
  background: #FEF2F2;
  border: 1px solid #FECACA;
  color: #991B1B;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-1);
}

.profile-details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--space-4);
  margin-top: var(--space-6);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.detail-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 600;
}

.detail-val {
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.font-semibold {
  font-weight: 600;
}

.guardian-phone {
  color: var(--color-primary);
  text-decoration: none;
  font-size: var(--font-size-xs);
  font-weight: 500;
  margin-top: 2px;
}

.guardian-phone:hover {
  text-decoration: underline;
}
</style>
