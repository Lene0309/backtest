<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <div class="settings-page">
    <h2 class="title">{{ title }}</h2>

    <!-- 主题设置 -->
    <el-card class="section">
      <template #header>{{ t('settings.theme') }}</template>
      <div class="row">
        <el-icon><Sunny /></el-icon>
        <el-switch v-model="cfg.isDark" :active-value="true" :inactive-value="false" @change="onThemeToggle" />
        <el-icon><Moon /></el-icon>
      </div>
      <div class="row">
        <span class="label">{{ isZh ? '主题颜色' : 'Primary' }}</span>
        <el-color-picker v-model="cfg.primary" @change="onPrimaryChange" />
      </div>
    </el-card>

    <!-- 界面设置 -->
    <el-card class="section">
      <template #header>{{ isZh ? '界面设置' : 'Interface' }}</template>
      <div class="row">
        <span class="label">{{ isZh ? '显示标签' : 'Show Tags' }}</span>
        <el-switch v-model="cfg.isTagsview" @change="persist" />
      </div>
      <div class="row">
        <span class="label">{{ isZh ? '显示Logo' : 'Show Logo' }}</span>
        <el-switch v-model="cfg.isShowLogo" @change="persist" />
      </div>
      <div class="row">
        <span class="label">{{ isZh ? '显示水印' : 'Show Watermark' }}</span>
        <el-switch v-model="cfg.isWatermark" @change="persist" />
      </div>
      <div class="row">
        <span class="label">{{ isZh ? '侧边栏配色' : 'Sidebar Palette' }}</span>
        <el-radio-group v-model="sidebarPalette" @change="applySidebarPalette">
          <el-radio :label="'classic'">{{ isZh ? '经典蓝' : 'Classic' }}</el-radio>
          <el-radio :label="'pure'">{{ isZh ? '极简白' : 'Pure' }}</el-radio>
        </el-radio-group>
      </div>
    </el-card>

    <!-- 导航设置 -->
    <el-card class="section">
      <template #header>{{ isZh ? '导航设置' : 'Navigation' }}</template>
      <div class="nav-modes">
        <div :class="['mode-card', { active: cfg.layout==='columns' }]" @click="setLayout('columns')">
          <div class="mode-left"></div>
          <div class="mode-content"></div>
          <div class="mode-title">{{ isZh ? '左侧模式' : 'Left' }}</div>
        </div>
        <div :class="['mode-card', { active: cfg.layout==='top' }]" @click="setLayout('top')">
          <div class="mode-top"></div>
          <div class="mode-content"></div>
          <div class="mode-title">{{ isZh ? '顶部模式' : 'Top' }}</div>
        </div>
        <div :class="['mode-card', { active: cfg.layout==='mix' }]" @click="setLayout('mix')">
          <div class="mode-top"></div>
          <div class="mode-left small"></div>
          <div class="mode-content"></div>
          <div class="mode-title">{{ isZh ? '混合模式' : 'Mix' }}</div>
        </div>
      </div>
    </el-card>

    <!-- 语言设置 -->
    <el-card class="section">
      <template #header>{{ t('settings.language') }}</template>
      <el-radio-group v-model="lang" @change="setLanguage">
        <el-radio-button label="zh-cn">简体中文</el-radio-button>
        <el-radio-button label="en">English</el-radio-button>
      </el-radio-group>
    </el-card>

    <div class="actions">
      <el-button @click="reset">{{ isZh ? '恢复默认' : 'Reset' }}</el-button>
      <el-button type="primary" @click="goBack">{{ isZh ? '返回' : 'Back' }}</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Sunny, Moon } from '@element-plus/icons-vue'

const lang = ref(localStorage.getItem('lang') || 'zh-cn')
const isZh = computed(() => lang.value === 'zh-cn')

const t = (key) => {
  const dict = {
    'zh-cn': { settings: { theme: '主题设置', language: '语言设置' } },
    en: { settings: { theme: 'Theme', language: 'Language' } }
  }
  const parts = key.split('.')
  let obj = dict[lang.value]
  parts.forEach(p => { obj = obj?.[p] })
  return obj || key
}

const title = computed(() => (isZh.value ? '设置' : 'Settings'))

const cfg = ref({
  ...(JSON.parse(localStorage.getItem('themeConfig') || '{}'))
})

// 初始默认
if (!cfg.value || Object.keys(cfg.value).length === 0) {
  cfg.value = {
    isDrawer:false,isCreateWebHistory:true,primary:'#6954f0',isDark:false,topBar:'#ffffff',topBarColor:'#606266',
    isTopBarColorGradual:false,menuBar:'#FFFFFF',menuBarColor:'#606266',menuBarActiveColor:'#f0edfd',isMenuBarColorGradual:false,
    columnsMenuBar:'#333333',columnsMenuBarColor:'#eaeaea',columnsMenuBarActiveColor:'#ffffff',isColumnsMenuBarColorGradual:false,
    isColumnsMenuHoverPreload:false,isCollapse:false,isUniqueOpened:true,isFixedHeader:true,isFixedHeaderChange:false,
    isClassicSplitMenu:true,isLockScreen:false,lockScreenTime:30,isShowLogo:true,isShowLogoChange:false,isBreadcrumb:true,
    isTagsview:true,isBreadcrumbIcon:false,isTagsviewIcon:false,isCacheTagsView:true,isSortableTagsView:true,isShareTagsView:false,
    isFooter:false,isGrayscale:false,isInvert:false,isWatermark:false,watermarkText:'中台Admin',tagsStyle:'tags-style-five',
    animation:'opacitys',columnsAsideStyle:'columns-round',columnsAsideLayout:'columns-vertical',layout:'columns',
    isRequestRoutes:true,globalTitle:'中台Admin',globalViceTitle:'中台Admin',globalViceTitleMsg:'后台权限管理框架',globalI18n: lang.value,
    globalComponentSize:'large'
  }
}

const sidebarPalette = ref(cfg.value.menuBar === '#FFFFFF' ? 'pure' : 'classic')

const applyTheme = (dark) => {
  const darkCfg = { 
    topBar: '#1a1a1a', 
    topBarColor: '#ffffff', 
    menuBar: '#1f1f1f', 
    menuBarColor: '#ffffff', 
    menuBarActiveColor: '#6954f0',
    mainBackground: '#121212',
    mainTextColor: '#ffffff',
    cardBackground: '#1e1e1e',
    borderColor: '#333333'
  }
  const lightCfg = { 
    topBar: '#ffffff', 
    topBarColor: '#606266', 
    menuBar: '#FFFFFF', 
    menuBarColor: '#606266', 
    menuBarActiveColor: '#f0edfd',
    mainBackground: '#ffffff',
    mainTextColor: '#1d2129',
    cardBackground: '#ffffff',
    borderColor: '#e8eaed'
  }
  Object.assign(cfg.value, dark ? darkCfg : lightCfg)
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  document.documentElement.style.setProperty('--primary-color', cfg.value.primary || '#6954f0')
  document.documentElement.style.setProperty('--top-bar-bg', cfg.value.topBar)
  document.documentElement.style.setProperty('--top-bar-color', cfg.value.topBarColor)
  document.documentElement.style.setProperty('--menu-bar-bg', cfg.value.menuBar)
  document.documentElement.style.setProperty('--menu-bar-color', cfg.value.menuBarColor)
  document.documentElement.style.setProperty('--menu-bar-active-color', cfg.value.menuBarActiveColor)
  
  // 设置主内容区域的主题变量
  document.documentElement.style.setProperty('--background-color', cfg.value.mainBackground || (dark ? '#121212' : '#ffffff'))
  document.documentElement.style.setProperty('--text-color', cfg.value.mainTextColor || (dark ? '#ffffff' : '#000000'))
  document.documentElement.style.setProperty('--card-background', cfg.value.cardBackground || (dark ? '#1e1e1e' : '#ffffff'))
  document.documentElement.style.setProperty('--border-color', cfg.value.borderColor || (dark ? '#333333' : '#e8eaed'))
  
  // 设置场景管理页面的CSS变量
  if (dark) {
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
  
  persist()
}

const onThemeToggle = (v) => {
  cfg.value.isDark = v
  localStorage.setItem('theme', v ? 'dark' : 'light')
  applyTheme(v)
}

const onPrimaryChange = (color) => {
  cfg.value.primary = color
  document.documentElement.style.setProperty('--primary-color', color)
  persist()
}

const setLanguage = (l) => {
  lang.value = l
  localStorage.setItem('lang', l)
  window.dispatchEvent(new CustomEvent('lang-change', { detail: { lang: l } }))
}

const applySidebarPalette = (p) => {
  if (p === 'classic') {
    cfg.value.menuBar = '#1f1f1f'
    cfg.value.menuBarColor = '#ffffff'
    cfg.value.menuBarActiveColor = '#6954f0'
  } else {
    cfg.value.menuBar = '#FFFFFF'
    cfg.value.menuBarColor = '#606266'
    cfg.value.menuBarActiveColor = '#f0edfd'
  }
  document.documentElement.style.setProperty('--menu-bar-bg', cfg.value.menuBar)
  document.documentElement.style.setProperty('--menu-bar-color', cfg.value.menuBarColor)
  document.documentElement.style.setProperty('--menu-bar-active-color', cfg.value.menuBarActiveColor)
  persist()
}

const setLayout = (layout) => {
  cfg.value.layout = layout
  persist()
}

const persist = () => {
  localStorage.setItem('themeConfig', JSON.stringify(cfg.value))
}

const reset = () => {
  const defaults = {
    isDrawer:false,isCreateWebHistory:true,primary:'#6954f0',isDark:false,topBar:'#ffffff',topBarColor:'#606266',
    isTopBarColorGradual:false,menuBar:'#FFFFFF',menuBarColor:'#606266',menuBarActiveColor:'#f0edfd',isMenuBarColorGradual:false,
    columnsMenuBar:'#333333',columnsMenuBarColor:'#eaeaea',columnsMenuBarActiveColor:'#ffffff',isColumnsMenuBarColorGradual:false,
    isColumnsMenuHoverPreload:false,isCollapse:false,isUniqueOpened:true,isFixedHeader:true,isFixedHeaderChange:false,
    isClassicSplitMenu:true,isLockScreen:false,lockScreenTime:30,isShowLogo:true,isShowLogoChange:false,isBreadcrumb:true,
    isTagsview:true,isBreadcrumbIcon:false,isTagsviewIcon:false,isCacheTagsView:true,isSortableTagsView:true,isShareTagsView:false,
    isFooter:false,isGrayscale:false,isInvert:false,isWatermark:false,watermarkText:'中台Admin',tagsStyle:'tags-style-five',
    animation:'opacitys',columnsAsideStyle:'columns-round',columnsAsideLayout:'columns-vertical',layout:'columns',
    isRequestRoutes:true,globalTitle:'中台Admin',globalViceTitle:'中台Admin',globalViceTitleMsg:'后台权限管理框架',globalI18n: lang.value,
    globalComponentSize:'large',
    mainBackground: '#ffffff',
    mainTextColor: '#1d2129',
    cardBackground: '#ffffff',
    borderColor: '#e8eaed'
  }
  cfg.value = defaults
  sidebarPalette.value = 'pure'
  applyTheme(false)
}

const goBack = () => history.back()

// 初始化
if (localStorage.getItem('theme')) {
  applyTheme(localStorage.getItem('theme') === 'dark')
}
</script>

<script>
export default { name: 'AppSettingsPage' }
</script>

<style scoped>
.settings-page { 
  padding: 16px 20px; 
  color: var(--text-color); 
  background: var(--background-color);
  min-height: 100vh;
}
.title { 
  font-size: 18px; 
  margin-bottom: 12px; 
  color: var(--text-color);
}
.section { 
  margin-bottom: 16px; 
  background: var(--card-background);
  border-color: var(--border-color);
}
.row { 
  margin-top: 12px; 
  display: flex; 
  align-items: center; 
  gap: 12px; 
}
.label { 
  color: var(--text-color); 
  width: 92px; 
  text-align: right; 
}
.actions { 
  margin-top: 8px; 
  display: flex; 
  gap: 8px; 
}

.nav-modes { 
  display: flex; 
  gap: 16px; 
}
.mode-card { 
  width: 120px; 
  border: 1px solid var(--border-color); 
  border-radius: 8px; 
  padding: 8px; 
  cursor: pointer; 
  background: var(--card-background);
}
.mode-card.active { 
  border-color: var(--primary-color); 
  box-shadow: 0 0 0 2px var(--primary-color, #6954f0, 0.2); 
}
.mode-title { 
  text-align: center; 
  margin-top: 6px; 
  font-size: 12px; 
  color: var(--text-color);
}
.mode-left { 
  width: 20px; 
  height: 36px; 
  background: var(--menu-bar-bg); 
  display: inline-block; 
}
.mode-left.small { 
  width: 14px; 
  height: 16px; 
}
.mode-top { 
  width: 100%; 
  height: 12px; 
  background: var(--menu-bar-bg); 
}
.mode-content { 
  width: 100%; 
  height: 36px; 
  background: var(--card-background); 
  border: 1px dashed var(--border-color); 
  margin-top: 4px; 
}

/* 深色主题下的特殊处理 */
:deep(.el-card) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

:deep(.el-card__header) {
  background-color: var(--card-background) !important;
  border-bottom-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

:deep(.el-switch) {
  --el-switch-on-color: var(--primary-color);
}

:deep(.el-radio) {
  color: var(--text-color) !important;
}

:deep(.el-radio-button__inner) {
  background-color: var(--card-background) !important;
  border-color: var(--border-color) !important;
  color: var(--text-color) !important;
}

:deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background-color: var(--primary-color) !important;
  border-color: var(--primary-color) !important;
  color: #ffffff !important;
}
</style>
