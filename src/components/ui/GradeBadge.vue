<template>
  <span
    class="grade-badge"
    :class="badgeClass"
  >
    {{ grade || '—' }}
  </span>
</template>

<script>
export default {
  name: 'GradeBadge',
  props: {
    grade: {
      type: String,
      default: ''
    }
  },
  computed: {
    badgeClass() {
      if (!this.grade) return 'grade-none';
      const clean = this.grade.trim().toUpperCase();
      switch (clean) {
        case 'A+': return 'grade-a-plus';
        case 'A':  return 'grade-a';
        case 'B':  return 'grade-b';
        case 'C':  return 'grade-c';
        case 'D':  return 'grade-d';
        case 'E':  return 'grade-e';
        case 'F':  return 'grade-f';
        default:   return 'grade-default';
      }
    }
  }
}
</script>

<style scoped>
.grade-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  padding: 2px 10px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: 700;
  letter-spacing: 0.02em;
  text-align: center;
}

.grade-none {
  background: #F3F4F6;
  color: #6B7280;
}

.grade-a-plus {
  background: #EDE9FE;
  color: #5B21B6;
  border: 1px solid #DDD6FE;
}

.grade-a {
  background: #DCFCE7;
  color: #14532D;
  border: 1px solid #BBF7D0;
}

.grade-b {
  background: #E0F2FE;
  color: #0369A1;
  border: 1px solid #BAE6FD;
}

.grade-c {
  background: #FEF3C7;
  color: #92400E;
  border: 1px solid #FDE68A;
}

.grade-d {
  background: #FFEDD5;
  color: #9A3412;
  border: 1px solid #FED7AA;
}

.grade-e {
  background: #FDE8E8;
  color: #9B1C1C;
  border: 1px solid #FBD5D5;
}

.grade-f {
  background: #FEE2E2;
  color: #991B1B;
  border: 1px solid #FECACA;
}

.grade-default {
  background: #F3F4F6;
  color: #374151;
}
</style>
