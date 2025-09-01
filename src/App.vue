<template>
  <el-container class="layout-container">
    <!-- 主侧边导航 -->
    <el-aside
      :width="isCollapse ? '48px' : '200px'" 
      class="layout-aside main-sidebar"
    >
      <!-- logo -->
      <div class="sidebar-logo">
        <div class="logo-icon">
          <el-icon><Grid /></el-icon>
        </div>
        <span v-if="!isCollapse" class="logo-text">{{ t('app.title') }}</span>
      </div>

      <!-- 主菜单 -->
      <el-menu
        :default-active="mainActiveMenuKey"
        :collapse="isCollapse"
        :background-color="themeConfig.menuBar"
        :text-color="themeConfig.menuBarColor"
        :active-text-color="themeConfig.primary"
        class="main-sidebar-menu"
        @select="onMainSelect"
      >
        <el-sub-menu index="platform">
          <template #title>
            <el-icon><Grid /></el-icon>
            <span>{{ t('menu.platform') }}</span>
          </template>
          <el-menu-item index="/scenarios">
            <el-icon><TrendCharts /></el-icon>
            <span>{{ t('menu.scenarios') }}</span>
          </el-menu-item>
          <el-menu-item index="/factors">
            <el-icon><Collection /></el-icon>
            <span>{{ t('menu.factors') }}</span>
          </el-menu-item>
        </el-sub-menu>
        
        <el-sub-menu index="system">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>{{ t('menu.system') }}</span>
          </template>
          <el-menu-item index="/settings">
            <el-icon><Setting /></el-icon>
            <span>{{ t('menu.settings') }}</span>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>

      <!-- 折叠按钮 -->
      <div class="sidebar-toggle" @click="toggleCollapse">
        <el-icon>
          <Expand v-if="isCollapse" />
          <Fold v-else />
        </el-icon>
      </div>
    </el-aside>

    <!-- 场景详情页面的二级导航栏 -->
    <el-aside
      v-if="isInScenarioDetail"
      width="160px"
      class="layout-aside secondary-sidebar"
    >
      <!-- 二级导航标题 -->
      <div class="secondary-sidebar-title">
        <span>{{ t('secondary.functions') }}</span>
      </div>
      
      <!-- 二级菜单 -->
      <el-menu
        :default-active="secondaryActiveMenuKey"
        background-color="#ffffff"
        text-color="#606266"
        active-text-color="#6954f0"
        class="secondary-sidebar-menu"
        @select="onSecondarySelect"
      >
        <el-menu-item v-for="item in secondaryMenuItems" :key="item.key" :index="item.key">
          <el-icon><component :is="item.icon" /></el-icon>
          <span>{{ t(`secondary.${item.key}`) }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <!-- 右侧内容 -->
    <el-container>
      <el-header class="layout-header">
        <div class="header-left">
        </div>
        
        <div class="header-right">
          <el-icon class="header-icon"><Search /></el-icon>
          <el-icon class="header-icon"><Setting /></el-icon>
          <el-icon class="header-icon"><Bell /></el-icon>
          <el-avatar class="user-avatar" size="small">
            <el-icon><User /></el-icon>
          </el-avatar>
        </div>
      </el-header>
      
      <!-- 设置对话框 -->
      <el-dialog v-model="showSettings" :title="t('menu.settings')" width="560px">
        <el-form :model="themeConfig" label-width="120px">
          <el-form-item :label="t('settings.theme')">
            <el-radio-group v-model="themeConfig.isDark" @change="(v)=>applyTheme(v ? 'dark' : 'light')">
                          <el-radio-button :label="false">{{ t('settings.light') }}</el-radio-button>
            <el-radio-button :label="true">{{ t('settings.dark') }}</el-radio-button>
            </el-radio-group>
          </el-form-item>

          <el-form-item :label="t('settings.primary')">
            <el-color-picker v-model="themeConfig.primary" @change="updatePrimary" />
          </el-form-item>

          <el-form-item :label="t('settings.language')">
            <el-radio-group v-model="currentLang" @change="setLanguage">
              <el-radio-button label="zh-cn">{{ t('languages.zh-cn') }}</el-radio-button>
              <el-radio-button label="en">{{ t('languages.en') }}</el-radio-button>
            </el-radio-group>
          </el-form-item>

          <el-form-item :label="t('settings.fixedHeader')">
            <el-switch v-model="themeConfig.isFixedHeader" @change="persistConfig" />
          </el-form-item>
          <el-form-item :label="t('settings.collapseMenu')">
            <el-switch v-model="themeConfig.isCollapse" @change="persistConfig" />
          </el-form-item>
          <el-form-item :label="t('settings.uniqueOpened')">
            <el-switch v-model="themeConfig.isUniqueOpened" @change="persistConfig" />
          </el-form-item>
        </el-form>
        <template #footer>
          <span class="dialog-footer">
                      <el-button @click="resetToDefault">{{ t('settings.reset') }}</el-button>
          <el-button type="primary" @click="showSettings=false">{{ t('settings.done') }}</el-button>
          </span>
        </template>
      </el-dialog>

      <el-main class="layout-main">
        <router-view />
      </el-main>
    </el-container>

    <!-- 移动端抽屉 -->
    <el-drawer v-model="drawer" direction="ltr" size="200">
      <el-menu
        :default-active="activeMenuKey"
        background-color="#0b1a28"
        text-color="#a6adb4"
        active-text-color="#ffffff"
        @select="(k)=>{ onSelect(k); drawer=false }"
      >
        <el-menu-item v-for="item in menuItems" :key="item.key" :index="item.key">
          <el-icon><component :is="item.icon" /></el-icon>{{ item.label }}
        </el-menu-item>
      </el-menu>
    </el-drawer>
  </el-container>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTabManager } from '@/composables/useTabManager'
import {
  Grid,
  TrendCharts,
  Setting,
  Collection,
  Fold,
  Expand,
  Search,
  Bell,
  User,
  Upload,
  Histogram
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

// 标签页管理器
const { addTab } = useTabManager()

const isCollapse = ref(false)
const drawer = ref(false)
const showSettings = ref(false)

// 主题配置
const themeConfig = ref({
  isDrawer: false,
  isCreateWebHistory: true,
  primary: '#6954f0',
  isDark: false,
  topBar: '#ffffff',
  topBarColor: '#606266',
  isTopBarColorGradual: false,
  menuBar: '#FFFFFF',
  menuBarColor: '#606266',
  menuBarActiveColor: '#f0edfd',
  isMenuBarColorGradual: false,
  columnsMenuBar: '#333333',
  columnsMenuBarColor: '#eaeaea',
  columnsMenuBarActiveColor: '#ffffff',
  isColumnsMenuBarColorGradual: false,
  isColumnsMenuHoverPreload: false,
  isCollapse: false,
  isUniqueOpened: true,
  isFixedHeader: true,
  isFixedHeaderChange: false,
  isClassicSplitMenu: true,
  isLockScreen: false,
  lockScreenTime: 30,
  isShowLogo: true,
  isShowLogoChange: false,
  isBreadcrumb: true,
  isTagsview: true,
  isBreadcrumbIcon: false,
  isTagsviewIcon: false,
  isCacheTagsView: true,
  isSortableTagsView: true,
  isShareTagsView: false,
  isFooter: false,
  isGrayscale: false,
  isInvert: false,
  isWatermark: false,
  watermarkText: '回测平台',
  tagsStyle: 'tags-style-five',
  animation: 'opacitys',
  columnsAsideStyle: 'columns-round',
  columnsAsideLayout: 'columns-vertical',
  layout: 'defaults',
  isRequestRoutes: true,
  globalTitle: '回测平台',
  globalViceTitle: '回测平台',
  globalViceTitleMsg: '后台权限管理框架',
  globalI18n: 'zh-cn',
  globalComponentSize: 'large'
})

// 当前主题状态
const currentTheme = ref(localStorage.getItem('theme') || 'light')

// 深色主题配置
const darkThemeConfig = {
  isDark: true,
  topBar: '#000000',
  topBarColor: '#ffffff',
  menuBar: '#000000',
  
  
  menuBarColor: '#ffffff',
  menuBarActiveColor: '#6954f0',
  columnsMenuBar: '#333333',
  columnsMenuBarColor: '#eaeaea',
  columnsMenuBarActiveColor: '#ffffff',
  // 主内容区域背景色
  mainBackground: '#121212',
  mainTextColor: '#ffffff',
  cardBackground: '#1e1e1e',
  borderColor: '#333333'
}

// 浅色主题配置
const lightThemeConfig = {
  isDark: false,
  topBar: '#ffffff',
  topBarColor: '#606266',
  menuBar: '#FFFFFF',
  menuBarColor: '#606266',
  menuBarActiveColor: '#f0edfd',
  columnsMenuBar: '#333333',
  columnsMenuBarColor: '#eaeaea',
  columnsMenuBarActiveColor: '#ffffff',
  // 主内容区域背景色
  mainBackground: '#ffffff',
  mainTextColor: '#1d2129',
  cardBackground: '#ffffff',
  borderColor: '#e8eaed'
}

// 应用主题配置
const applyTheme = (theme) => {
  const config = theme === 'dark' ? darkThemeConfig : lightThemeConfig
  
  // 更新主题配置
  Object.assign(themeConfig.value, config)
  
  // 设置文档属性
  document.documentElement.setAttribute('data-theme', theme)
  document.documentElement.style.setProperty('--primary-color', themeConfig.value.primary)
  document.documentElement.style.setProperty('--top-bar-bg', themeConfig.value.topBar)
  document.documentElement.style.setProperty('--top-bar-color', themeConfig.value.topBarColor)
  document.documentElement.style.setProperty('--menu-bar-bg', themeConfig.value.menuBar)
  document.documentElement.style.setProperty('--menu-bar-color', themeConfig.value.menuBarColor)
  document.documentElement.style.setProperty('--menu-bar-active-color', themeConfig.value.menuBarActiveColor)
  
  // 设置主内容区域的主题变量
  document.documentElement.style.setProperty('--background-color', themeConfig.value.mainBackground || (theme === 'dark' ? '#121212' : '#ffffff'))
  document.documentElement.style.setProperty('--text-color', themeConfig.value.mainTextColor || (theme === 'dark' ? '#ffffff' : '#000000'))
  document.documentElement.style.setProperty('--card-background', themeConfig.value.cardBackground || (theme === 'dark' ? '#1e1e1e' : '#ffffff'))
  document.documentElement.style.setProperty('--border-color', themeConfig.value.borderColor || (theme === 'dark' ? '#333333' : '#e8eaed'))
  
  // 设置场景管理页面的CSS变量
  if (theme === 'dark') {
    document.documentElement.style.setProperty('--bg-page', '#121212')
    document.documentElement.style.setProperty('--text-main', '#ffffff')
    document.documentElement.style.setProperty('--text-regular', '#e0e0e0')
    document.documentElement.style.setProperty('--text-secondary', '#b0b0b0')
    document.documentElement.style.setProperty('--bg-card', '#1e1e1e')
    document.documentElement.style.setProperty('--border-light', '#444')
    document.documentElement.style.setProperty('--border-lighter', '#333')
    document.documentElement.style.setProperty('--chip-bg', '#2a2a2a')
  } else {
    document.documentElement.style.setProperty('--bg-page', '#ffffff')
    document.documentElement.style.setProperty('--text-main', '#1d2129')
    document.documentElement.style.setProperty('--text-regular', '#4e5969')
    document.documentElement.style.setProperty('--text-secondary', '#86909c')
    document.documentElement.style.setProperty('--bg-card', '#ffffff')
    document.documentElement.style.setProperty('--border-light', '#e5e6eb')
    document.documentElement.style.setProperty('--border-lighter', '#f2f3f5')
    document.documentElement.style.setProperty('--chip-bg', '#f2f3f5')
  }
  
  // 保存到本地存储
  localStorage.setItem('theme', theme)
  localStorage.setItem('themeConfig', JSON.stringify(themeConfig.value))
  currentTheme.value = theme
}

// 初始化主题
const initTheme = () => {
  const savedTheme = localStorage.getItem('theme') || 'light'
  const savedConfig = localStorage.getItem('themeConfig')
  
  if (savedConfig) {
    try {
      Object.assign(themeConfig.value, JSON.parse(savedConfig))
    } catch (e) {
      console.warn('Failed to parse saved theme config')
    }
  }
  
  applyTheme(savedTheme)
}

// 初始化
initTheme()

// 确保语言正确初始化
onMounted(() => {
  console.log('App.vue mounted, currentLang:', currentLang.value)
  console.log('localStorage lang:', localStorage.getItem('lang'))
  // 如果没有设置语言，强制设置为中文
  if (!localStorage.getItem('lang')) {
    currentLang.value = 'zh-cn'
    localStorage.setItem('lang', 'zh-cn')
    console.log('Language set to zh-cn')
  }
})

const toggleCollapse = () => (isCollapse.value = !isCollapse.value)

// 主题切换处理（设置页直接引入 applyTheme）
// 已无本地使用函数

// i18n (lightweight) -------------------------------------------------
const currentLang = ref(localStorage.getItem('lang') || 'zh-cn')
const messages = {
  'zh-cn': {
    app: {
      title: '回测平台',
      subtitle: '后台权限管理框架'
    },
    menu: {
      platform: '平台管理',
      scenarios: '场景管理',
      factors: '通用因子库',
      system: '系统管理',
      settings: '设置'
    },
    secondary: {
      functions: '功能',
      data: '数据上传',
      factors: '场景因子库',
      strategy: '策略',
      backtest: '回测'
    },
    settings: {
      theme: '主题设置',
      language: '语言设置',
      notifications: '通知设置',
      about: '关于系统',
      primary: '主色调',
      light: '浅色',
      dark: '深色',
      fixedHeader: '固定顶部',
      collapseMenu: '菜单折叠',
      uniqueOpened: '唯一展开',
      reset: '恢复默认',
      done: '完成'
    },
    languages: {
      'zh-cn': '简体中文',
      'en': 'English'
    }
  },
  en: {
    app: {
      title: 'Admin Platform',
      subtitle: 'Backend Permission Management Framework'
    },
    menu: {
      platform: 'Platform',
      scenarios: 'Scenarios',
      factors: 'Factor Library',
      system: 'System',
      settings: 'Settings'
    },
    secondary: {
      functions: 'Functions',
      data: 'Data Upload',
      factors: 'Scenario Factors',
      strategy: 'Strategy',
      backtest: 'Backtest'
    },
    settings: {
      theme: 'Theme',
      language: 'Language',
      notifications: 'Notifications',
      about: 'About',
      primary: 'Primary Color',
      light: 'Light',
      dark: 'Dark',
      fixedHeader: 'Fixed Header',
      collapseMenu: 'Collapse Menu',
      uniqueOpened: 'Unique Opened',
      reset: 'Reset',
      done: 'Done'
    },
    languages: {
      'zh-cn': '简体中文',
      'en': 'English'
    }
  }
}
const t = (key) => {
  console.log('t() called with key:', key, 'currentLang:', currentLang.value)
  const parts = key.split('.')
  let obj = messages[currentLang.value]
  for (const p of parts) {
    if (!obj) break
    obj = obj[p]
  }
  console.log('t() result:', obj || key)
  return obj || key
}

const setLanguage = (lang) => {
  currentLang.value = lang
  localStorage.setItem('lang', lang)
  // 可以在此处发出自定义事件，供页面内需要多语言的组件监听
  window.dispatchEvent(new CustomEvent('lang-change', { detail: { lang } }))
}
// -------------------------------------------------------------------

const updatePrimary = (color) => {
  document.documentElement.style.setProperty('--primary-color', color)
  persistConfig()
}

const persistConfig = () => {
  localStorage.setItem('themeConfig', JSON.stringify(themeConfig.value))
}

const resetToDefault = () => {
  const defaults = {
    isDrawer:false,
    isCreateWebHistory:true,
    primary:'#6954f0',
    isDark:false,
    topBar:'#ffffff',
    topBarColor:'#606266',
    isTopBarColorGradual:false,
    menuBar:'#FFFFFF',
    menuBarColor:'#606266',
    menuBarActiveColor:'#f0edfd',
    isMenuBarColorGradual:false,
    columnsMenuBar:'#333333',
    columnsMenuBarColor:'#eaeaea',
    columnsMenuBarActiveColor:'#ffffff',
    isColumnsMenuBarColorGradual:false,
    isColumnsMenuHoverPreload:false,
    isCollapse:false,
    isUniqueOpened:true,
    isFixedHeader:true,
    isFixedHeaderChange:false,
    isClassicSplitMenu:true,
    isLockScreen:false,
    lockScreenTime:30,
    isShowLogo:true,
    isShowLogoChange:false,
    isBreadcrumb:true,
    isTagsview:true,
    isBreadcrumbIcon:false,
    isTagsviewIcon:false,
    isCacheTagsView:true,
    isSortableTagsView:true,
    isShareTagsView:false,
    isFooter:false,
    isGrayscale:false,
    isInvert:false,
    isWatermark:false,
    watermarkText: t('app.title'),
    tagsStyle:'tags-style-five',
    animation:'opacitys',
    columnsAsideStyle:'columns-round',
    columnsAsideLayout:'columns-vertical',
    layout:'columns',
    isRequestRoutes:true,
    globalTitle: t('app.title'),
    globalViceTitle: t('app.title'),
    globalViceTitleMsg: t('app.subtitle'),
    globalI18n: currentLang.value,
    globalComponentSize:'large'
  }
  Object.assign(themeConfig.value, defaults)
  applyTheme(themeConfig.value.isDark ? 'dark' : 'light')
  persistConfig()
}

// 设置命令处理入口移除

// 修复：调整二级导航显示条件（在场景详情页、策略页、回测页都显示）
const isInScenarioDetail = computed(() => 
  route.path.startsWith('/scenario/') || 
  route.path === '/strategy' || 
  route.path === '/backtest'
)

// 主导航的激活状态
const mainActiveMenuKey = computed(() => {
  if (route.path.startsWith('/scenario/') || route.path === '/strategy' || route.path === '/backtest') {
    return '/scenarios' // 场景详情页、策略页、回测页时，场景管理保持激活状态
  }
  return route.path
})

// 二级导航菜单项
const secondaryMenuItems = computed(() => ([
  { key: 'data', icon: Upload },
  { key: 'factors', icon: Collection },
  { key: 'strategy', icon: Setting },
  { key: 'backtest', icon: Histogram }
]))

// 二级导航的激活状态
const secondaryActiveMenuKey = computed(() => {
  if (route.path.startsWith('/scenario/')) {
    return route.hash?.replace('#', '') || 'data' // 默认显示数据上传
  }
  // 在策略编辑页面时，策略导航保持激活
  if (route.path === '/strategy') {
    return 'strategy'
  }
  // 在回测页面时，回测导航保持激活
  if (route.path === '/backtest') {
    return 'backtest'
  }
  return 'data' // 默认选中数据上传
})

// 主导航选择事件
const onMainSelect = (key) => {
  router.push(key)
}

// 创建标签页对象的辅助函数
const createTabObject = (key, scenarioId) => {
  // 延迟国际化调用，确保语言已经初始化
  const getLabel = (key) => {
    try {
      return t(`secondary.${key}`)
    } catch (error) {
      console.warn('Internationalization not ready, using fallback:', key)
      // 提供默认的中文标签作为后备
      const fallbackLabels = {
        'data': '数据上传',
        'factors': '场景因子库',
        'strategy': '策略',
        'backtest': '回测'
      }
      return fallbackLabels[key] || key
    }
  }
  
  const tabMap = {
    'data': {
      key: 'data',
      label: getLabel('data'),
      path: `/scenario/${scenarioId}`,
      closable: false
    },
    'factors': {
      key: 'factors',
      label: getLabel('factors'),
      path: `/scenario/${scenarioId}#factors`,
      closable: true
    },
    'strategy': {
      key: 'strategy',
      label: getLabel('strategy'),
      path: `/strategy?scenarioId=${scenarioId}`,
      closable: true
    },
    'backtest': {
      key: 'backtest',
      label: getLabel('backtest'),
      path: `/backtest?scenarioId=${scenarioId}`,
      closable: true
    }
  }
  return tabMap[key]
}

// 二级导航选择事件
const onSecondarySelect = (key) => {
  const currentPath = route.path
  
  // 1. 场景详情页内的跳转逻辑
  if (currentPath.startsWith('/scenario/')) {
    const scenarioId = currentPath.split('/').pop() // 从/scenario/123中提取123
    
    switch (key) {
      case 'data':
      case 'factors':
        // 数据上传/场景因子库：在当前场景页用hash导航
        router.replace({ path: currentPath, hash: `#${key}` })
        break
      case 'strategy':{
        // 策略：跳转到策略编辑页（可携带场景ID，方便关联场景）
        router.push({ 
          path: '/strategy', 
          query: { scenarioId } // 携带场景ID，便于策略关联该场景
        })
        // 添加策略标签页
        const tabObject = createTabObject('strategy', scenarioId)
        if (tabObject) {
          addTab(tabObject)
        }
        break
      }
      case 'backtest':{
        // 回测：跳转到回测记录页（同理携带场景ID）
        router.push({ 
          path: '/backtest', 
          query: { scenarioId } 
        })
        // 添加回测标签页
        const tabObject = createTabObject('backtest', scenarioId)
        if (tabObject) {
          addTab(tabObject)
        }
        break
      }
    }
  } 
  // 2. 策略页和回测页内的跳转逻辑
  else if (currentPath === '/strategy' || currentPath === '/backtest') {
    const scenarioId = route.query.scenarioId || '1'
    
    switch (key) {
      case 'data':
      case 'factors': {
        // 从query参数中获取场景ID，如果没有则使用默认值
        router.replace({ path: `/scenario/${scenarioId}`, hash: `#${key}` })
        break
      }
      case 'strategy':
        // 已经在策略页，无需跳转
        if (currentPath !== '/strategy') {
          router.push('/strategy')
        }
        break
      case 'backtest':
        // 已经在回测页，无需跳转
        if (currentPath !== '/backtest') {
          router.push('/backtest')
        }
        break
    }
  }
  // 3. 其他页面的异常处理
  else {
    switch (key) {
      case 'strategy':
        router.push('/strategy')
        break
      case 'backtest':
        router.push('/backtest')
        break
      case 'factors':
        router.push('/factors')
        break
    }
  }
}

// 兼容移动端抽屉菜单
const menuItems = computed(() => [
  { key: '/scenarios', label: '场景管理', icon: Grid },
  { key: '/factors', label: '因子库', icon: TrendCharts },
  { key: '/settings', label: '系统设置', icon: Setting }
])
const activeMenuKey = computed(() => {
  if (route.path.startsWith('/scenario/')) return '/scenarios'
  return route.path
})
const onSelect = (key) => {
  router.push(key)
}




</script>

<style scoped>
/* 头部样式 */
.layout-header {
  background: var(--top-bar-bg);
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
  color: var(--top-bar-color);
  height: 60px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.header-icon {
  font-size: 18px;
  cursor: pointer;
  color: var(--top-bar-color);
  padding: 8px;
  border-radius: 4px;
  transition: all 0.3s ease;
}

.header-icon:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--primary-color);
}

.user-avatar {
  cursor: pointer;
}



.theme-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--top-bar-color);
  font-size: 14px;
  padding: 8px 12px;
  border-radius: 6px;
  transition: all 0.3s ease;
}

.theme-toggle:hover {
  background: var(--menu-bar-hover-bg);
  color: var(--primary-color);
}

.setting-button {
  color: var(--top-bar-color);
  font-size: 18px;
  padding: 8px;
  border-radius: 6px;
  transition: all 0.3s ease;
}

.setting-button:hover {
  background: var(--menu-bar-hover-bg);
  color: var(--primary-color);
}

/* 深色主题样式 - 现在通过CSS变量自动应用 */

/* 全局主题变量 */
:root {
  --primary-color: #6954f0;
  --background-color: #ffffff;
  --text-color: #000000;
  --border-color: #e8eaed;
  --card-background: #ffffff;
  --sidebar-background: #f5f6fa;
  --top-bar-bg: #ffffff;
  --top-bar-color: #000000;
  --menu-bar-bg: #FFFFFF;
  --menu-bar-color: #000000;
  --menu-bar-active-color: #f0edfd;
  --menu-bar-active-bg: #f0edfd;
  --menu-bar-hover-bg: #2a2a2a;
  
  /* 场景管理页面的CSS变量 */
  --primary: #0052d9;
  --primary-light: #e5f0ff;
  --text-main: #1d2129;
  --text-regular: #4e5969;
  --text-secondary: #86909c;
  --border-light: #e5e6eb;
  --border-lighter: #f2f3f5;
  --bg-page: #ffffff;
  --bg-card: #ffffff;
  --shadow-sm: 0 1px 2px 0 rgba(79, 78, 75, 0.03);
  --shadow-md: 0 4px 12px 0 rgba(0, 0, 0, 0.05);
  --shadow-lg: 0 10px 28px 0 rgba(0, 0, 0, 0.08);
  --radius: 8px;
  --radius-lg: 12px;
  --chip-bg: #f2f3f5;
}

[data-theme="dark"] {
  --primary-color: #6954f0;
  --background-color: #121212;
  --text-color: #ffffff;
  --border-color: #333;
  --card-background: #1e1e1e;
  --sidebar-background: #1f1f1f;
  --top-bar-bg: #000000;
  --top-bar-color: #ffffff;
  --menu-bar-bg: #000000;
  --menu-bar-color: #ffffff;
  --menu-bar-active-color: #6954f0;
  --menu-bar-active-bg: #333a5c;
  --menu-bar-hover-bg: #2a2a2a;
  
  /* 覆盖场景管理页面的CSS变量 */
  --primary: #6954f0;
  --primary-light: #333a5c;
  --text-main: #ffffff;
  --text-regular: #e0e0e0;
  --text-secondary: #b0b0b0;
  --border-light: #444;
  --border-lighter: #333;
  --bg-page: #121212;
  --bg-card: #1e1e1e;
  --shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.3);
  --shadow-md: 0 4px 12px 0 rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 10px 28px 0 rgba(0, 0, 0, 0.5);
  --radius: 8px;
  --radius-lg: 12px;
  --chip-bg: #2a2a2a;
}

/* 原有样式不变，无需修改 */
.layout-container {
  height: 100vh;
  background: var(--background-color);
}

.main-sidebar {
  background: var(--menu-bar-bg);
  width: 200px;
  transition: width 0.3s;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.08);
  border-right: 1px solid var(--border-color);
}

.sidebar-logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--menu-bar-color);
  font-weight: 600;
  gap: 12px;
  background: var(--menu-bar-bg);
  border-bottom: 1px solid var(--border-color);
  padding: 0 16px;
}

.logo-icon {
  width: 32px;
  height: 32px;
  background: var(--primary-color);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 18px;
}

.logo-text {
  font-size: 16px;
  white-space: nowrap;
  font-weight: 600;
}

.main-sidebar-menu {
  flex: 1;
  border-right: none !important;
  background: var(--menu-bar-bg) !important;
}

.main-sidebar-menu .el-menu-item,
.main-sidebar-menu .el-sub-menu__title {
  height: 48px;
  line-height: 48px;
  border-radius: 0;
  margin: 0;
  transition: all 0.3s ease;
  position: relative;
  color: var(--menu-bar-color);
  border-left: 3px solid transparent;
  padding-left: 20px !important;
}

.main-sidebar-menu .el-menu-item:hover,
.main-sidebar-menu .el-sub-menu__title:hover {
  background: var(--menu-bar-hover-bg) !important;
  color: var(--primary-color) !important;
  border-left-color: var(--primary-color);
}

.main-sidebar-menu .el-menu-item.is-active {
  background: var(--menu-bar-active-bg) !important;
  color: var(--menu-bar-active-color) !important;
  border-left-color: var(--primary-color);
}

.main-sidebar-menu .el-sub-menu.is-active .el-sub-menu__title {
  background: var(--menu-bar-active-bg) !important;
  color: var(--menu-bar-active-color) !important;
  border-left-color: var(--primary-color);
}

.secondary-sidebar {
  background: var(--card-background);
  width: 160px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.08);
  border-right: 1px solid var(--border-color);
}

.secondary-sidebar-title {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--card-background);
  border-bottom: 1px solid var(--border-color);
  color: var(--text-color);
  font-size: 14px;
  font-weight: 600;
}

.secondary-sidebar-menu {
  flex: 1;
  border-right: none !important;
  background: var(--card-background) !important;
}

.secondary-sidebar-menu .el-menu-item {
  height: 48px;
  line-height: 48px;
  border-radius: 0;
  margin: 0;
  transition: all 0.3s ease;
  position: relative;
  color: var(--text-color);
  border-left: 3px solid transparent;
  padding-left: 20px !important;
}

.secondary-sidebar-menu .el-menu-item:hover {
  background: var(--menu-bar-hover-bg) !important;
  color: #6954f0 !important;
  border-left-color: #6954f0;
}

.secondary-sidebar-menu .el-menu-item.is-active {
  background: var(--menu-bar-active-bg) !important;
  color: var(--menu-bar-active-color) !important;
  border-left-color: var(--primary-color);
}

.sidebar-toggle {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #666666;
  cursor: pointer;
  border-top: 1px solid var(--border-color);
  background: var(--menu-bar-bg);
}

.sidebar-toggle:hover {
  color: #1890ff;
}

/* 主内容区域背景跟随主题 */
.layout-main {
  padding: 24px;
  overflow-y: auto;
  background: var(--background-color);
  min-height: calc(100vh - 64px);
}

/* 确保页面容器也跟随主题 */
.scenarios-management,
.factors-container,
.scenario-detail {
  background: var(--background-color);
  color: var(--text-color);
  min-height: 100%;
}

/* 浅色主题下的页面样式 */
.scenarios-management {
  background: #ffffff !important;
  color: var(--text-main) !important;
}

.scenarios-management .management-header,
.scenarios-management .table-header,
.scenarios-management .keyword-filter,
.scenarios-management .scenario-table-container,
.scenarios-management .pagination-container {
  background: transparent !important;
  color: var(--text-main) !important;
}

.scenarios-management h1,
.scenarios-management h2,
.scenarios-management h3,
.scenarios-management .header-title,
.scenarios-management .table-title,
.scenarios-management .keyword-filter-label {
  color: var(--text-main) !important;
}

.scenarios-management .row-desc,
.scenarios-management .action-icon {
  color: var(--text-secondary) !important;
}

.scenarios-management .action-icon:hover {
  color: var(--primary) !important;
}

/* 深色主题下的页面特定样式 */
[data-theme="dark"] .scenarios-management,
[data-theme="dark"] .factors-container,
[data-theme="dark"] .scenario-detail {
  background: var(--background-color);
  color: var(--text-color);
}

/* 场景管理页面的深色主题样式 */
[data-theme="dark"] .scenarios-management {
  background: var(--background-color) !important;
  color: var(--text-color) !important;
}

[data-theme="dark"] .scenarios-management .management-header,
[data-theme="dark"] .scenarios-management .table-header,
[data-theme="dark"] .scenarios-management .keyword-filter,
[data-theme="dark"] .scenarios-management .scenario-table-container,
[data-theme="dark"] .scenarios-management .pagination-container {
  background: var(--background-color) !important;
  color: var(--text-color) !important;
}

[data-theme="dark"] .scenarios-management h1,
[data-theme="dark"] .scenarios-management h2,
[data-theme="dark"] .scenarios-management h3,
[data-theme="dark"] .scenarios-management .header-title,
[data-theme="dark"] .scenarios-management .table-title,
[data-theme="dark"] .scenarios-management .keyword-filter-label {
  color: var(--text-color) !important;
}

/* 确保场景管理页面中的所有文本元素在深色主题下可见 */
[data-theme="dark"] .scenarios-management * {
  color: inherit;
}

[data-theme="dark"] .scenarios-management .row-desc,
[data-theme="dark"] .scenarios-management .action-icon {
  color: var(--text-secondary) !important;
}

[data-theme="dark"] .scenarios-management .action-icon:hover {
  color: var(--primary) !important;
}

/* 确保表格和卡片在深色主题下正确显示 */
[data-theme="dark"] .el-table {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
}

[data-theme="dark"] .el-card {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

/* 让常用 Element 组件也跟随暗色变量 */
:deep(.el-card) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
}

/* Element Plus菜单组件的主题适配 */
:deep(.el-menu) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
}

/* 标签页组件的深色主题 */
:deep(.el-tabs) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
}

:deep(.el-tabs__header) {
  background-color: var(--card-background) !important;
  border-bottom-color: var(--border-color) !important;
}

:deep(.el-tabs__nav-wrap) {
  background-color: var(--card-background) !important;
}

:deep(.el-tabs__nav) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
}

:deep(.el-tabs__item) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

:deep(.el-tabs__item:hover) {
  background-color: var(--menu-bar-hover-bg) !important;
  color: var(--primary-color) !important;
}

:deep(.el-tabs__item.is-active) {
  background-color: var(--menu-bar-active-bg) !important;
  color: var(--menu-bar-active-color) !important;
  border-bottom-color: var(--primary-color) !important;
}

:deep(.el-tabs__content) {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
}

:deep(.el-tab-pane) {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
}

:deep(.el-sub-menu .el-menu) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
}

:deep(.el-menu-item) {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
}

:deep(.el-menu-item:hover) {
  background-color: var(--menu-bar-hover-bg) !important;
  color: var(--primary-color) !important;
}

:deep(.el-menu-item.is-active) {
  background-color: var(--menu-bar-active-bg) !important;
  color: var(--menu-bar-active-color) !important;
}
:deep(.el-table),
:deep(.el-table__header th),
:deep(.el-table__body td) {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
  border-color: var(--border-color) !important;
}
:deep(.el-input__wrapper),
:deep(.el-select .el-select__wrapper),
:deep(.el-textarea__wrapper) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
}

:deep(.el-input__inner),
:deep(.el-textarea__inner) {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
}

:deep(.el-select__input) {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
}

:deep(.el-select-dropdown) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
}

:deep(.el-select-dropdown__item) {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
}

:deep(.el-select-dropdown__item:hover) {
  background-color: var(--menu-bar-hover-bg) !important;
  color: var(--primary-color) !important;
}

:deep(.el-select-dropdown__item.selected) {
  background-color: var(--menu-bar-active-bg) !important;
  color: var(--menu-bar-active-color) !important;
}
:deep(.el-text),
:deep(.el-form-item__label),
:deep(.el-table),
:deep(.el-table th),
:deep(.el-table td),
:deep(.el-form-item__label) {
  color: var(--text-color) !important;
}

/* 按钮组件的深色主题 */
:deep(.el-button) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

:deep(.el-button:hover) {
  background-color: var(--menu-bar-hover-bg) !important;
  border-color: var(--primary-color) !important;
  color: var(--primary-color) !important;
}

:deep(.el-button--primary) {
  background-color: var(--primary-color) !important;
  border-color: var(--primary-color) !important;
  color: #ffffff !important;
}

:deep(.el-button--primary:hover) {
  background-color: var(--primary-color) !important;
  border-color: var(--primary-color) !important;
  color: #ffffff !important;
  opacity: 0.8;
}

/* 复选框组件的深色主题 */
:deep(.el-checkbox__input) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
}

:deep(.el-checkbox__input.is-checked) {
  background-color: var(--primary-color) !important;
  border-color: var(--primary-color) !important;
}

:deep(.el-checkbox__label) {
  color: var(--text-color) !important;
}

/* 标签组件的深色主题 */
:deep(.el-tag) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

:deep(.el-tag--primary) {
  background-color: var(--primary-color) !important;
  border-color: var(--primary-color) !important;
  color: #ffffff !important;
}

/* 分页组件的深色主题 */
:deep(.el-pagination) {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
}

:deep(.el-pagination .el-pager li) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

:deep(.el-pagination .el-pager li:hover) {
  background-color: var(--menu-bar-hover-bg) !important;
  color: var(--primary-color) !important;
}

:deep(.el-pagination .el-pager li.is-active) {
  background-color: var(--primary-color) !important;
  color: #ffffff !important;
}

/* 对话框组件的深色主题 */
:deep(.el-dialog) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
}

:deep(.el-dialog__header) {
  background-color: var(--card-background) !important;
  border-bottom-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

:deep(.el-dialog__body) {
  background-color: var(--card-background) !important;
  color: var(--text-color) !important;
}

:deep(.el-dialog__footer) {
  background-color: var(--card-background) !important;
  border-top-color: var(--border-color) !important;
}

/* 表单组件的深色主题 */
:deep(.el-form-item__label) {
  color: var(--text-color) !important;
}

:deep(.el-form-item__content) {
  color: var(--text-color) !important;
}

/* 面包屑组件的深色主题 */
:deep(.el-breadcrumb__item) {
  color: var(--text-color) !important;
}

:deep(.el-breadcrumb__inner) {
  color: var(--text-color) !important;
}

:deep(.el-breadcrumb__separator) {
  color: var(--text-color) !important;
}

@media (max-width: 768px) {
  .layout-aside {
    display: none;
  }

  .mobile-toggle {
    display: block;
  }
}
</style>

<style>
html, body, #app {
  background: var(--background-color) !important;
  color: var(--text-color) !important;
}
/* 覆盖通用容器默认背景 */
.el-main, .el-scrollbar__view {
  background: var(--background-color) !important;
}
/* 默认文本颜色 */
.el-text, .el-link, .el-breadcrumb, .el-breadcrumb__inner, .el-breadcrumb__separator {
  color: var(--text-color) !important;
}

/* 确保所有页面容器都应用主题 */
.scenarios-management,
.factors-container,
.scenario-detail,
.strategy-edit,
.backtest-container {
  background: var(--background-color) !important;
  color: var(--text-color) !important;
}

/* 确保所有容器都应用深色主题 */
.scenario-detail .breadcrumb-container,
.scenario-detail .tabs-container,
.scenario-detail .panel,
.scenario-detail .header,
.scenario-detail .content,
.strategy-editor-container .breadcrumb-container,
.strategy-editor-container .tabs-container,
.strategy-editor-container .table-container,
.strategy-editor-container .strategy-list-view,
.backtest-container .breadcrumb-container,
.backtest-container .table-container,
.report-container .header,
.report-container .overview-card,
.report-container .overview-item,
.report-container .scenario-metric,
.report-container .scenario-chart,
.report-container .conclusion-content {
  background: var(--card-background) !important;
  border-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

/* 确保标签页内容区域应用深色主题 */
.scenario-detail .el-tabs__content,
.scenario-detail .tab-content,
.strategy-editor-container .el-tabs__content,
.strategy-editor-container .tab-content {
  background: var(--card-background) !important;
  color: var(--text-color) !important;
}

/* 确保表格容器应用深色主题 */
.strategy-editor-container .table-header,
.backtest-container .table-header {
  background: var(--card-background) !important;
  border-bottom-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

.strategy-editor-container .table-header h2,
.backtest-container .table-header h2 {
  color: var(--text-color) !important;
}

/* 确保BackTestReport页面的文本元素应用深色主题 */
.report-container .item-title,
.report-container .item-value,
.report-container .benchmark,
.report-container .metric-name,
.report-container .metric-benchmark,
.report-container .metric-description,
.report-container .comparison-text,
.report-container h1,
.report-container h4,
.report-container h5,
.report-container p {
  color: var(--text-color) !important;
}

.report-container .benchmark,
.report-container .metric-benchmark,
.report-container .metric-description {
  color: var(--text-secondary) !important;
}

/* 深色主题下的特殊处理 */
[data-theme="dark"] {
  /* 确保所有文本元素在深色主题下可见 */
  .el-text,
  .el-link,
  .el-breadcrumb,
  .el-breadcrumb__inner,
  .el-breadcrumb__separator,
  h1, h2, h3, h4, h5, h6,
  p, span, div,
  label, input, textarea, select {
    color: var(--text-color) !important;
  }
  
  /* 确保所有输入框和表单元素应用深色主题 */
  input, textarea, select {
    background-color: var(--card-background) !important;
    border-color: var(--border-color) !important;
  }
  
  /* 确保占位符文本在深色主题下可见 */
  input::placeholder,
  textarea::placeholder {
    color: var(--text-secondary) !important;
  }
  
  /* 确保所有背景元素在深色主题下正确显示 */
  .el-main,
  .el-scrollbar__view,
  .scenarios-management,
  .factors-container,
  .scenario-detail,
  .strategy-edit,
  .backtest-container {
    background: var(--background-color) !important;
  }
  
  /* 确保导航栏使用正确的背景色 */
  .layout-header,
  .layout-aside,
  .main-sidebar,
  .secondary-sidebar {
    background: var(--top-bar-bg) !important;
  }
  
  /* 确保Element Plus子菜单应用深色主题 */
  .el-sub-menu .el-menu {
    background-color: var(--card-background) !important;
    border-color: var(--border-color) !important;
  }
  
  .el-sub-menu .el-menu-item {
    background-color: var(--card-background) !important;
    color: var(--text-color) !important;
  }
  
  .el-sub-menu .el-menu-item:hover {
    background-color: var(--menu-bar-hover-bg) !important;
    color: var(--primary-color) !important;
  }
  
  .el-sub-menu .el-menu-item.is-active {
    background-color: var(--menu-bar-active-bg) !important;
    color: var(--menu-bar-active-color) !important;
  }
  
  /* 确保所有Element Plus组件在深色主题下正确显示 */
  .el-input,
  .el-select,
  .el-textarea,
  .el-button,
  .el-checkbox,
  .el-radio,
  .el-tag,
  .el-pagination,
  .el-dialog,
  .el-form,
  .el-breadcrumb {
    background-color: var(--card-background) !important;
    color: var(--text-color) !important;
  }
  
  /* 确保图标颜色在深色主题下正确 */
  .el-icon {
    color: var(--text-color) !important;
  }
  
  /* 确保链接颜色在深色主题下正确 */
  a {
    color: var(--primary-color) !important;
  }
  
  a:hover {
    color: var(--primary-color) !important;
    opacity: 0.8;
  }
}
</style>