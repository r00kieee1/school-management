import { createRouter, createWebHistory } from 'vue-router';
import HomePage from '../components/HomePage.vue';
import SectionPage from '../components/SectionPage.vue';
import ClassPage from '../components/ClassPage.vue';
import StudentPage from '../components/StudentPage.vue';
import SettingsView from '../views/SettingsView.vue';

const routes = [
  { path: '/', component: HomePage },
  { path: '/settings', component: SettingsView },
  { path: '/section/:sectionName', component: SectionPage },
  { path: '/class/:sectionName/:className', component: ClassPage },
  { path: '/student/:sectionName/:className/:studentId', component: StudentPage },
];

export default createRouter({
  history: createWebHistory(),
  routes,
});
