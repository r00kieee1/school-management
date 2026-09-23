<template>
  <div class="page not-found-page">
    <div class="not-found-card">
      <div class="error-badge">404 Error</div>
      <h1 class="error-title">Page Not Found</h1>
      <p class="error-desc">
        The page or school section you are looking for does not exist, has been removed, or is temporarily unavailable.
      </p>
      <div class="error-actions">
        <router-link to="/" class="btn-home">
          ← Return to Dashboard
        </router-link>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'NotFoundView'
}
</script>

<style scoped>
.not-found-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
}

.not-found-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-10) var(--space-8);
  max-width: 500px;
  width: 100%;
  text-align: center;
  box-shadow: var(--shadow-md);
}

.error-badge {
  display: inline-block;
  background: #FEE2E2;
  color: var(--color-danger);
  border: 1px solid #FECACA;
  font-size: var(--font-size-xs);
  font-weight: 700;
  padding: 4px 12px;
  border-radius: var(--radius-full);
  margin-bottom: var(--space-4);
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.error-title {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: var(--color-text);
  margin: 0 0 var(--space-3) 0;
}

.error-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.6;
  margin: 0 0 var(--space-6) 0;
}

.error-actions {
  display: flex;
  justify-content: center;
}

.btn-home {
  display: inline-flex;
  align-items: center;
  padding: var(--space-3) var(--space-6);
  background: var(--color-primary);
  color: #FFFFFF;
  text-decoration: none;
  font-weight: 600;
  font-size: var(--font-size-sm);
  border-radius: var(--radius-md);
  transition: background var(--transition-fast);
}

.btn-home:hover {
  background: var(--color-primary-hover);
  text-decoration: none;
}
</style>
