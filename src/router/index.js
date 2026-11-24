import { createRouter, createWebHistory } from 'vue-router';
import HomePage from '../components/HomePage.vue';
import SectionPage from '../components/SectionPage.vue';
import ClassPage from '../components/ClassPage.vue';
import StudentPage from '../components/StudentPage.vue';
import SettingsView from '../views/SettingsView.vue';
import NotFoundView from '../views/NotFoundView.vue';

const VALID_SECTIONS = ['Nursery', 'Primary', 'Secondary'];

const routes = [
  { path: '/', component: HomePage },
  { path: '/settings', component: SettingsView },
  {
    path: '/section/:sectionName',
    component: SectionPage,
    beforeEnter: (to, from, next) => {
      if (VALID_SECTIONS.includes(to.params.sectionName)) {
        next();
      } else {
        next({ name: 'NotFound' });
      }
    }
  },
  {
    path: '/class/:sectionName/:className',
    component: ClassPage,
    beforeEnter: (to, from, next) => {
      if (VALID_SECTIONS.includes(to.params.sectionName)) {
        next();
      } else {
        next({ name: 'NotFound' });
      }
    }
  },
  { path: '/student/:sectionName/:className/:studentId', component: StudentPage },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFoundView }
];

export default createRouter({
  history: createWebHistory(),
  routes,
});

