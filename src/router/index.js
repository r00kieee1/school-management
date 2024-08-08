import Vue from 'vue';
import VueRouter from 'vue-router';
import HomePage from '../components/HomePage.vue';
import SectionPage from '../components/SectionPage.vue';
import ClassPage from '../components/ClassPage.vue';
import StudentPage from '../components/StudentPage.vue';

Vue.use(VueRouter);

const routes = [
  { path: '/', component: HomePage },
  { path: '/section/:sectionName', component: SectionPage },
  { path: '/class/:sectionName/:className', component: ClassPage },
  { path: '/student/:sectionName/:className/:studentId', component: StudentPage }
];

const router = new VueRouter({
  routes
});

export default router;
