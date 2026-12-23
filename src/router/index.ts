import { createRouter, createWebHistory } from 'vue-router'
import { useProjectStore } from '@/stores/useProjectStore'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'projects',
      component: () => import('@/views/ProjectsView.vue'),
      meta: { title: 'Проекты' },
    },
    {
      path: '/estimate',
      name: 'estimate',
      component: () => import('@/views/EstimateView.vue'),
      meta: { title: 'Смета' },
    },
    {
      path: '/planner',
      name: 'planner',
      component: () => import('@/views/PlannerView.vue'),
      meta: { title: 'Планировщик' },
    },
    {
      // Редирект на главную для несуществующих маршрутов
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

router.beforeEach((to) => {
  if (to.name === 'estimate' || to.name === 'planner') {
    const store = useProjectStore()
    if (!store.activeProject) {
      return { name: 'projects' }
    }
  }
  return true
})

export default router
