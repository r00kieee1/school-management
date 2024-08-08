import Vue from 'vue';
import App from './App.vue';
import router from './router';
import db from './db';

Vue.config.productionTip = false;

new Vue({
  router,
  db,
  render: h => h(App)
}).$mount('#app');
