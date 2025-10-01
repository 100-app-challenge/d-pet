import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/views/home/index.vue'
import Setting from '@/views/setting/index.vue'

const routes = [
  {
    path: '/',
    children: [
      {
        path: '',
        name: 'home',
        component: Home,
      },
    ],
  },
  {
    path: '/setting',
    name: 'settingWindow',
    component: Setting,
  },
]

const router = createRouter({
  // 设置成 html5 模式,subWindow 才能正常工作
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
