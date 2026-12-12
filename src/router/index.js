import { createRouter, createWebHistory } from 'vue-router';
import HomePage from '../components/HomePage.vue';
import SectionPage from '../components/SectionPage.vue';
import ClassPage from '../components/ClassPage.vue';
import StudentPage from '../components/StudentPage.vue';
import SettingsView from '../views/SettingsView.vue';
import BroadsheetView from '../views/BroadsheetView.vue';
import ClassReportCardsView from '../views/ClassReportCardsView.vue';
import NotFoundView from '../views/NotFoundView.vue';
import { isSection, isClassIn } from '../data/sections';

const routes = [
  { path: '/', component: HomePage },
  { path: '/settings', component: SettingsView },
  { path: '/section/:sectionName', component: SectionPage, meta: { checks: 'section' } },
  { path: '/class/:sectionName/:className', component: ClassPage, meta: { checks: 'class' } },
  // `crumb` names a page that sits under a class, for the breadcrumb.
  { path: '/class/:sectionName/:className/broadsheet', component: BroadsheetView, meta: { checks: 'class', crumb: 'Broadsheet' } },
  { path: '/class/:sectionName/:className/report-cards', component: ClassReportCardsView, meta: { checks: 'class', crumb: 'Report Cards' } },
  { path: '/student/:sectionName/:className/:studentId', component: StudentPage, meta: { checks: 'class' } },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFoundView }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// A section or class that the school does not have shows the Not Found page,
// under the address that was asked for. This runs on every navigation, so it
// also covers going from one class straight to another.
router.beforeEach(to => {
  const { sectionName, className } = to.params;
  const known =
    to.meta.checks === 'section' ? isSection(sectionName)
    : to.meta.checks === 'class' ? isClassIn(sectionName, className)
    : true;
  if (known) return true;
  return {
    name: 'NotFound',
    params: { pathMatch: to.path.substring(1).split('/') },
    query: to.query,
    hash: to.hash,
  };
});

export default router;
