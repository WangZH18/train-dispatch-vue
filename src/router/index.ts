// 修复：RouteRecordRaw 为类型，使用 type-only 导入；并调整路由为布局+子路由结构。
import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('../views/Dashboard.vue'),
    children: [
      { path: '', redirect: '/line' },
      { path: 'line', component: () => import('../views/LineView.vue') },
      { path: 'signal', component: () => import('../views/SignalView.vue') },
      { path: 'train', component: () => import('../views/TrainView.vue') },
      { path: 'timetable', component: () => import('../views/TimetableView.vue') },
      { path: 'dispatch', component: () => import('../views/DispatchPanel.vue') },
    ],
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router