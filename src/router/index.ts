import { createRouter, createWebHistory } from 'vue-router'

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
      // Редирект на главную для несуществующих маршрутов
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

export default router
