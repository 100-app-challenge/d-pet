import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import '@/styles/index.ts'

createApp(App).use(createPinia()).mount('#app')
