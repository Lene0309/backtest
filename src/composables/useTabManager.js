import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

// 全局标签页状态
const globalTabs = ref([])
const globalActiveTab = ref('')

// 标签页管理器
export function useTabManager() {
  const route = useRoute()
  const router = useRouter()

  // 获取当前场景ID
  const getCurrentScenarioId = () => {
    return route.params.scenarioId || route.query.scenarioId || 'default'
  }

  // 初始化标签页
  const initTabs = () => {
    const scenarioId = getCurrentScenarioId()
    
    // 如果还没有标签页，初始化默认标签页
    if (globalTabs.value.length === 0) {
      globalTabs.value = [
        {
          key: 'data',
          label: '数据上传', // 这里暂时保持中文，后续可以通过参数传入
          path: `/scenario/${scenarioId}`,
          closable: false
        },
        {
          key: 'factors',
          label: '场景因子库', // 这里暂时保持中文，后续可以通过参数传入
          path: `/scenario/${scenarioId}#factors`,
          closable: true
        },
        {
          key: 'strategy',
          label: '策略', // 这里暂时保持中文，后续可以通过参数传入
          path: `/strategy?scenarioId=${scenarioId}`,
          closable: true
        },
        {
          key: 'backtest',
          label: '回测', // 这里暂时保持中文，后续可以通过参数传入
          path: `/backtest?scenarioId=${scenarioId}`,
          closable: true
        }
      ]
      globalActiveTab.value = 'data'
    }
  }

  // 添加标签页
  const addTab = (tab) => {
    // 确保tab对象是有效的
    if (!tab || !tab.key) {
      console.warn('addTab: invalid tab object', tab)
      return
    }
    
    const existingTab = globalTabs.value.find(t => t.key === tab.key)
    if (!existingTab) {
      globalTabs.value.push(tab)
    }
    globalActiveTab.value = tab.key
  }

  // 移除标签页
  const removeTab = (targetKey) => {
    // 确保targetKey是有效的
    if (!targetKey) {
      console.warn('removeTab: targetKey is undefined or null')
      return
    }
    
    const tabs = globalTabs.value
    let activeKey = globalActiveTab.value
    let lastIndex = -1

    // 找到要删除的标签页索引
    tabs.forEach((tab, index) => {
      if (tab.key === targetKey) {
        lastIndex = index
      }
    })

    if (lastIndex === -1) {
      console.warn(`removeTab: tab with key "${targetKey}" not found`)
      return
    }

    // 如果删除的是当前激活的标签页，需要激活其他标签页
    if (activeKey === targetKey) {
      if (tabs.length === 1) {
        // 如果只有一个标签页，不能删除
        return
      } else if (lastIndex === tabs.length - 1) {
        // 如果删除的是最后一个，激活前一个
        activeKey = tabs[lastIndex - 1].key
      } else {
        // 否则激活下一个
        activeKey = tabs[lastIndex + 1].key
      }
    }

    // 删除标签页
    globalTabs.value = tabs.filter(tab => tab.key !== targetKey)
    globalActiveTab.value = activeKey

    // 跳转到激活的标签页
    const activeTab = globalTabs.value.find(tab => tab.key === activeKey)
    if (activeTab) {
      try {
        const scenarioId = getCurrentScenarioId()
        
        // 根据标签页类型进行路由跳转
        if (activeTab.key === 'strategy') {
          // 策略页面跳转到独立页面
          router.push({ 
            path: '/strategy', 
            query: { scenarioId } 
          })
        } else if (activeTab.key === 'backtest') {
          // 回测页面跳转到独立页面
          router.push({ 
            path: '/backtest', 
            query: { scenarioId } 
          })
        } else if (activeTab.key === 'factors') {
          // 场景因子库页面
          router.push({ 
            path: `/scenario/${scenarioId}`, 
            hash: '#factors' 
          })
        } else if (activeTab.key === 'data') {
          // 数据上传页面
          router.push(`/scenario/${scenarioId}`)
        } else if (activeTab.path && activeTab.path.includes('#')) {
          // 处理带hash的路径
          const [path, hash] = activeTab.path.split('#')
          router.push({ path, hash: `#${hash}` })
        } else if (activeTab.path && activeTab.path.includes('?')) {
          // 处理带查询参数的路径
          const [path, queryString] = activeTab.path.split('?')
          const query = {}
          queryString.split('&').forEach(param => {
            const [key, value] = param.split('=')
            query[key] = value
          })
          router.push({ path, query })
        } else if (activeTab.path) {
          // 处理普通路径
          router.push(activeTab.path)
        }
      } catch (error) {
        console.warn('路由跳转失败:', error)
        // 如果跳转失败，尝试跳转到默认页面
        const scenarioId = getCurrentScenarioId()
        router.push(`/scenario/${scenarioId}`)
      }
    }
  }

  // 切换标签页
  const switchTab = (tabKey) => {
    // 确保tabKey是有效的
    if (!tabKey) {
      console.warn('switchTab: tabKey is undefined or null')
      return
    }
    
    console.log('switchTab called with tabKey:', tabKey)
    console.log('Current globalTabs:', globalTabs.value)
    
    const tab = globalTabs.value.find(t => t.key === tabKey)
    console.log('Found tab:', tab)
    
    if (tab) {
      globalActiveTab.value = tabKey
      try {
        const scenarioId = getCurrentScenarioId()
        console.log('Switching to tab:', tab.key, 'with scenarioId:', scenarioId)
        
        // 根据标签页类型进行路由跳转
        if (tab.key === 'strategy') {
          // 策略页面跳转到独立页面
          console.log('Navigating to strategy page')
          router.push({ 
            path: '/strategy', 
            query: { scenarioId } 
          })
        } else if (tab.key === 'backtest') {
          // 回测页面跳转到独立页面
          console.log('Navigating to backtest page')
          router.push({ 
            path: '/backtest', 
            query: { scenarioId } 
          })
        } else if (tab.key === 'factors') {
          // 场景因子库页面
          console.log('Navigating to factors page')
          router.push({ 
            path: `/scenario/${scenarioId}`, 
            hash: '#factors' 
          })
        } else if (tab.key === 'data') {
          // 数据上传页面
          console.log('Navigating to data page')
          router.push(`/scenario/${scenarioId}`)
        } else if (tab.path && tab.path.includes('#')) {
          // 处理带hash的路径
          const [path, hash] = tab.path.split('#')
          router.push({ path, hash: `#${hash}` })
        } else if (tab.path && tab.path.includes('?')) {
          // 处理带查询参数的路径
          const [path, queryString] = tab.path.split('?')
          const query = {}
          queryString.split('&').forEach(param => {
            const [key, value] = param.split('=')
            query[key] = value
          })
          router.push({ path, query })
        } else if (tab.path) {
          // 处理普通路径
          router.push(tab.path)
        }
      } catch (error) {
        console.warn('路由跳转失败:', error)
        // 如果跳转失败，尝试跳转到默认页面
        const scenarioId = getCurrentScenarioId()
        router.push(`/scenario/${scenarioId}`)
      }
    } else {
      console.warn('Tab not found:', tabKey)
    }
  }

  // 根据当前路由更新标签页
  const updateTabsFromRoute = () => {
    try {
      const scenarioId = getCurrentScenarioId()
      const currentPath = route.path
      const hash = route.hash?.replace('#', '')

      // 根据当前路径和hash确定标签页类型
      let tabKey = 'data'
      let tabLabel = '数据上传' // 这里暂时保持中文，后续可以通过参数传入
      let tabPath = `/scenario/${scenarioId}`

      if (currentPath.includes('/strategy')) {
        tabKey = 'strategy'
        tabLabel = '策略' // 这里暂时保持中文，后续可以通过参数传入
        tabPath = `/strategy?scenarioId=${scenarioId}`
      } else if (currentPath.includes('/backtest')) {
        tabKey = 'backtest'
        tabLabel = '回测' // 这里暂时保持中文，后续可以通过参数传入
        tabPath = `/backtest?scenarioId=${scenarioId}`
      } else if (currentPath.includes('/scenario/')) {
        // 检查hash来确定具体的标签页
        if (hash === 'factors') {
          tabKey = 'factors'
          tabLabel = '场景因子库' // 这里暂时保持中文，后续可以通过参数传入
          tabPath = `/scenario/${scenarioId}#factors`
        } else {
          // 默认是数据上传
          tabKey = 'data'
          tabLabel = '数据上传' // 这里暂时保持中文，后续可以通过参数传入
          tabPath = `/scenario/${scenarioId}`
        }
      }

      // 添加或更新标签页
      const tab = {
        key: tabKey,
        label: tabLabel,
        path: tabPath,
        closable: tabKey !== 'data'
      }

      addTab(tab)
    } catch (error) {
      console.warn('updateTabsFromRoute error:', error)
    }
  }

  // 计算属性
  const openTabs = computed(() => globalTabs.value)
  const activeTab = computed({
    get: () => globalActiveTab.value,
    set: (value) => {
      globalActiveTab.value = value
    }
  })

  return {
    openTabs,
    activeTab,
    initTabs,
    addTab,
    removeTab,
    switchTab,
    updateTabsFromRoute,
    getCurrentScenarioId
  }
}
