import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

const app = createApp(App)

// 注册所有图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(router)
app.use(ElementPlus)
app.mount('#app')

// 静默 ResizeObserver 循环类警告（开发环境常见，无功能影响）
if (typeof window !== 'undefined') {
  try {
    const originalConsoleError = console.error
    console.error = function (...args) {
      if (args && typeof args[0] === 'string' && args[0].includes('ResizeObserver loop')) {
        return
      }
      originalConsoleError.apply(console, args)
    }
    window.addEventListener('error', (e) => {
      if (e && typeof e.message === 'string' && e.message.includes('ResizeObserver loop')) {
        e.preventDefault()
      }
    })
  } catch (e) {
    // ignore
  }
}
