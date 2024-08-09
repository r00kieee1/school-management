<template>
  <div id="app">
    <header>
      <h1 class="big">School Management System</h1>
      <nav>
        <router-link to="/" class="home-link">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3L2 12h3v8h6v-5h2v5h6v-8h3L12 3z" fill="currentColor"/>
          </svg>
        </router-link>
      </nav>
    </header>

    <main>
      <router-view></router-view>
    </main>
  </div>
</template>

<script>
export default {
  name: 'App'
}
</script>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #385E72;
  margin-top: 1px;
}

header {
  background-color: #6AABD2;
  padding: 20px;
  color: white;
}

nav a {
  font-weight: bolder;
  color: white;
  margin: 0 10px;
  text-decoration: none;
}

.big {
  font-size: 45px;
}

nav a.router-link-exact-active {
  text-decoration: underline;
}

main {
  margin-top: 20px;
}
</style>
