import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router/index.ts'
import { useThemeStore } from './stores/theme.ts'
import { useI18nStore } from './stores/i18n.ts'
import './assets/main.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
useI18nStore(pinia).initLocale()
useThemeStore(pinia).initTheme()
app.use(router)

app.mount('#app')
