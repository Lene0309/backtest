<template>
  <div class="backtest-container">
    <!-- 面包屑导航 -->
    <div class="breadcrumb-container">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
        <el-breadcrumb-item :to="{ path: '/scenarios' }">场景管理</el-breadcrumb-item>
        <el-breadcrumb-item :to="{ path: `/scenario/${$route.params.scenarioId}` }">场景详情</el-breadcrumb-item>
        <el-breadcrumb-item>回测</el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <!-- 标签页导航 -->
    <div class="tabs-container" v-if="openTabs.length > 0">
      <el-tabs 
        v-model="activeTab" 
        type="card" 
        closable 
        @tab-remove="removeTab"
        @tab-click="(tab) => switchTab(tab.paneName || tab.name)"
      >
        <el-tab-pane
          v-for="tab in openTabs"
          :key="tab.key"
          :label="tab.label"
          :name="tab.key"
        >
          <div class="tab-content">
            <!-- 回测记录表格 -->
            <div class="table-container">
              <div class="table-header">
                <div class="header-left">
                  <h2>回测列表</h2>
                  <span class="record-count">共 {{ backtestRecords.length }} 条记录</span>
                </div>
                <div class="header-right">
                  <el-button type="primary" @click="createNewBacktest" class="create-btn">
                    <el-icon><Plus /></el-icon>
                    新建回测
                  </el-button>
                </div>
              </div>
              
              <el-table :data="backtestRecords" v-loading="loading" class="data-table" stripe>
                <el-table-column prop="name" label="回测名称" min-width="200">
                  <template #default="{row}">
                    <div class="name-cell">
                      <span class="name-text">{{ row.name }}</span>
                      <el-icon v-if="row.isStarred" class="star-icon"><Star /></el-icon>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column prop="strategyName" label="策略名称" min-width="150">
                  <template #default="{row}">
                    <div class="strategy-cell">
                      <el-tag type="info" size="small">{{ row.strategyName }}</el-tag>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column label="时间范围" min-width="200">
                  <template #default="{row}">
                    <div class="date-range-cell">
                      <el-icon class="date-icon"><Calendar /></el-icon>
                      <span>{{ formatDateRange(row.startDate, row.endDate) }}</span>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column prop="granularity" label="粒度" width="100">
                  <template #default="{row}">
                    <el-tag type="success" size="small">{{ formatGranularity(row.granularity) }}</el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="status" label="状态" width="120">
                  <template #default="{row}">
                    <el-tag :type="getStatusType(row.status)" size="small">
                      <el-icon v-if="row.status === 'running'" class="loading-icon"><Loading /></el-icon>
                      {{ formatStatus(row.status) }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="createdAt" label="创建时间" width="180">
                  <template #default="{row}">
                    <div class="time-cell">
                      <el-icon class="time-icon"><Clock /></el-icon>
                      <span>{{ formatDateTime(row.createdAt) }}</span>
                    </div>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="200" fixed="right">
                  <template #default="{row}">
                    <div class="action-buttons">
                      <el-button 
                        v-if="row.status === 'completed'" 
                        type="primary" 
                        size="small" 
                        @click="viewResult"
                        class="action-btn"
                      >
                        <el-icon><View /></el-icon>
                        查看结果
                      </el-button>
                      <el-button 
                        v-else-if="row.status === 'failed'" 
                        type="warning" 
                        size="small" 
                        @click="retryBacktest(row.id)"
                        class="action-btn"
                      >
                        <el-icon><Refresh /></el-icon>
                        重试
                      </el-button>
                      <el-dropdown trigger="click" @command="handleAction">
                        <el-button size="small" class="more-btn">
                          <el-icon><MoreFilled /></el-icon>
                        </el-button>
                        <template #dropdown>
                          <el-dropdown-menu>
                            <el-dropdown-item :command="{action: 'edit', id: row.id}">
                              <el-icon><Edit /></el-icon>
                              编辑
                            </el-dropdown-item>
                            <el-dropdown-item :command="{action: 'copy', id: row.id}">
                              <el-icon><CopyDocument /></el-icon>
                              复制
                            </el-dropdown-item>
                            <el-dropdown-item :command="{action: 'delete', id: row.id}" divided>
                              <el-icon><Delete /></el-icon>
                              删除
                            </el-dropdown-item>
                          </el-dropdown-menu>
                        </template>
                      </el-dropdown>
                    </div>
                  </template>
                </el-table-column>
              </el-table>
            </div>


          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage} from 'element-plus'
import { useTabManager } from '@/composables/useTabManager'
import { 
  Plus, Star, Calendar, Clock, Loading, 
  View, Refresh, MoreFilled, Edit, 
  CopyDocument, Delete 
} from '@element-plus/icons-vue'

// 路由实例
const router = useRouter()

// 标签页管理
const {
  openTabs,
  activeTab,
  initTabs,
  removeTab,
  switchTab,
  updateTabsFromRoute
} = useTabManager()

// 状态管理
const loading = ref(false)



// 统计数据
const stats = reactive({
  totalTests: 3,
  avgReturn: 14.0,
  totalTrades: 245,
  running: 1
})

// 回测记录数据
const backtestRecords = ref([
  {
    id: '1',
    name: '均线策略回测-2023',
    strategyName: '均线策略',
    strategyId: '1',
    startDate: new Date('2023-01-01'),
    endDate: new Date('2023-12-31'),
    granularity: '1d',
    status: 'completed',
    createdAt: new Date('2023-01-15T10:30:00'),
    isStarred: true
  },
  {
    id: '2',
    name: 'RSI策略回测-Q1',
    strategyName: 'RSI策略',
    strategyId: '2',
    startDate: new Date('2023-01-01'),
    endDate: new Date('2023-03-31'),
    granularity: '1d',
    status: 'completed',
    createdAt: new Date('2023-04-05T14:15:00'),
    isStarred: false
  },
  {
    id: '3',
    name: '动量策略测试',
    strategyName: '动量策略',
    strategyId: '3',
    startDate: new Date('2023-06-01'),
    endDate: new Date('2023-06-30'),
    granularity: '1m',
    status: 'running',
    createdAt: new Date('2023-06-15T09:20:00'),
    isStarred: true
  },
  {
    id: '4',
    name: '超跌反弹策略回测',
    strategyName: '超跌反弹策略',
    strategyId: '4',
    startDate: new Date('2023-07-01'),
    endDate: new Date('2023-09-30'),
    granularity: '1d',
    status: 'completed',
    createdAt: new Date('2023-07-10T11:25:00'),
    isStarred: false
  }
])



// 格式化日期范围
const formatDateRange = (start, end) => {
  return `${start.toLocaleDateString()} - ${end.toLocaleDateString()}`
}

// 格式化时间
const formatDateTime = (date) => {
  return date.toLocaleString()
}

// 格式化粒度
const formatGranularity = (granularity) => {
  const map = {
    '1m': '1分钟',
    '5m': '5分钟',
    '10m': '10分钟',
    '1d': '1天',
    '1w': '1周',
    '1M': '1月'
  }
  return map[granularity] || granularity
}

// 格式化状态
const formatStatus = (status) => {
  const map = {
    'pending': '等待中',
    'running': '运行中',
    'completed': '已完成',
    'failed': '失败'
  }
  return map[status] || status
}

// 获取状态标签类型
const getStatusType = (status) => {
  const map = {
    'pending': 'info',
    'running': 'warning',
    'completed': 'success',
    'failed': 'danger'
  }
  return map[status] || ''
}

// 初始化
onMounted(() => {
  initTabs()
  updateTabsFromRoute()
  
  // 从localStorage加载回测记录
  loadBacktestRecords()
  
  // 设置定时器检查localStorage更新
  const checkInterval = setInterval(() => {
    const savedRecords = localStorage.getItem('backtestRecords')
    if (savedRecords) {
      const records = JSON.parse(savedRecords)
      if (records.length !== backtestRecords.value.length) {
        loadBacktestRecords()
      }
    }
  }, 2000) // 每2秒检查一次
  
  // 组件卸载时清除定时器
  onUnmounted(() => {
    clearInterval(checkInterval)
  })
})

// 加载回测记录
const loadBacktestRecords = () => {
  try {
    const savedRecords = localStorage.getItem('backtestRecords')
    if (savedRecords) {
      const records = JSON.parse(savedRecords)
      if (records.length > 0) {
        // 转换日期字符串为Date对象
        const convertedRecords = records.map(record => ({
          ...record,
          startDate: new Date(record.startDate),
          endDate: new Date(record.endDate),
          createdAt: new Date(record.createdAt)
        }))
        backtestRecords.value = convertedRecords
        
        // 更新统计数据
        stats.totalTests = convertedRecords.length
        stats.running = convertedRecords.filter(r => r.status === 'running').length
      }
    } else {
      // 如果localStorage中没有数据，初始化默认数据到localStorage
      localStorage.setItem('backtestRecords', JSON.stringify(backtestRecords.value))
    }
  } catch (error) {
    console.error('加载回测记录失败:', error)
  }
}

// 创建新回测 - 直接跳转到回测执行页面
const createNewBacktest = () => {
  router.push('/backtest/execute')
}

// 查看结果 - 跳转到回测报告页面
const viewResult = () => {
  router.push('/report')
}

// 重试回测
const retryBacktest = (id) => {
  const record = backtestRecords.value.find(r => r.id === id)
  if (record) {
    record.status = 'running'
    stats.running += 1
    ElMessage.info('已重新开始回测')
    
    // 更新localStorage
    localStorage.setItem('backtestRecords', JSON.stringify(backtestRecords.value))
    
    // 模拟回测完成
    setTimeout(() => {
      record.status = 'completed'
      stats.running -= 1
      // 更新localStorage
      localStorage.setItem('backtestRecords', JSON.stringify(backtestRecords.value))
    }, 3000)
  }
}

// 删除记录
const deleteRecord = (id) => {
  const record = backtestRecords.value.find(r => r.id === id)
  if (record && record.status === 'running') {
    stats.running -= 1
  }
  backtestRecords.value = backtestRecords.value.filter(r => r.id !== id)
  stats.totalTests -= 1
  
  // 更新localStorage
  localStorage.setItem('backtestRecords', JSON.stringify(backtestRecords.value))
  
  ElMessage.success('删除成功')
}

// 处理下拉菜单操作
const handleAction = (command) => {
  const { action, id } = command
  switch (action) {
    case 'edit':
      ElMessage.info('编辑功能开发中...')
      break
    case 'copy': {
      const record = backtestRecords.value.find(r => r.id === id)
      if (record) {
        const newRecord = {
          ...record,
          id: Date.now().toString(),
          name: `${record.name} - 副本`,
          createdAt: new Date(),
          status: 'completed'
        }
        backtestRecords.value.unshift(newRecord)
        stats.totalTests += 1
        
        // 更新localStorage
        localStorage.setItem('backtestRecords', JSON.stringify(backtestRecords.value))
        
        ElMessage.success('复制成功')
      }
      break
    }
    case 'delete':
      deleteRecord(id)
      break
  }
}
</script>



<style scoped>
.backtest-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.breadcrumb-container {
  margin-bottom: 20px;
  padding: 16px 20px;
  background: var(--card-background);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--border-color);
}

.table-container {
  background: var(--card-background);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--border-color);
  margin-top: 20px;
  overflow: hidden;
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid var(--border-color);
  background: var(--card-background);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-left h2 {
  margin: 0;
  color: var(--text-color);
  font-size: 18px;
  font-weight: 600;
}

.record-count {
  color: var(--text-secondary);
  font-size: 14px;
  background: var(--card-background);
  padding: 4px 8px;
  border-radius: 4px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.create-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
}

.data-table {
  border: none;
}

.data-table :deep(.el-table__header-wrapper) {
  background: var(--card-background);
}

.data-table :deep(.el-table__header th) {
  background: var(--card-background);
  border-bottom: 1px solid var(--border-color);
  color: var(--text-color);
  font-weight: 500;
  padding: 12px 0;
}

.data-table :deep(.el-table__body tr) {
  background: var(--card-background);
}

.data-table :deep(.el-table__body tr:hover) {
  background: var(--menu-bar-hover-bg);
}

.data-table :deep(.el-table__body td) {
  border-bottom: 1px solid var(--border-color);
  padding: 16px 0;
  color: var(--text-color);
}

.data-table :deep(.el-table__row--striped) {
  background: var(--menu-bar-hover-bg);
}

.data-table :deep(.el-table__row--striped:hover) {
  background: var(--menu-bar-active-bg);
}

/* 表格单元格样式 */
.name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.name-text {
  font-weight: 500;
  color: #262626;
}

.star-icon {
  color: #f59e0b;
  font-size: 14px;
}

.strategy-cell {
  display: flex;
  align-items: center;
}

.date-range-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #595959;
}

.date-icon {
  color: #8c8c8c;
  font-size: 14px;
}

.time-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #8c8c8c;
  font-size: 13px;
}

.time-icon {
  color: #bfbfbf;
  font-size: 14px;
}

.loading-icon {
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.action-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
}

.more-btn {
  padding: 6px 8px;
  border: 1px solid #d9d9d9;
  background: #ffffff;
}

.more-btn:hover {
  border-color: #409eff;
  color: #409eff;
}
</style>