<template>
  <div class="strategy-editor-container">
    <!-- 面包屑导航 -->
    <div class="breadcrumb-container">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item :to="{ path: '/' }">{{ t('breadcrumb.home') }}</el-breadcrumb-item>
        <el-breadcrumb-item :to="{ path: '/scenarios' }">{{ t('menu.scenarios') }}</el-breadcrumb-item>
        <el-breadcrumb-item :to="{ path: `/scenario/${getCurrentScenarioId()}` }">{{ t('breadcrumb.scenarioDetail') }}</el-breadcrumb-item>
        <el-breadcrumb-item>{{ t('secondary.strategy') }}</el-breadcrumb-item>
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

         
     <!-- 策略列表视图 -->
     <div v-if="viewMode === 'list'" class="strategy-list-view">
       <div class="table-container">
         <div class="table-header">
           <h2>策略列表</h2>
           <div class="header-actions">
             <el-button type="primary" @click="createNewStrategyWithScene">
               <el-icon><Plus /></el-icon>
               新建策略
             </el-button>
             <el-button @click="showTemplateLibrary">
               <el-icon><Collection /></el-icon>
               策略模板库
             </el-button>
           </div>
         </div>
         
         <el-table :data="strategies" class="data-table" stripe>
           <el-table-column prop="name" label="策略名称" width="180" />
           <el-table-column prop="type" label="类型" width="120">
             <template #default="{row}">
               <el-tag :type="getStrategyTypeTag(row.type)">{{ row.type }}</el-tag>
             </template>
           </el-table-column>
           <el-table-column prop="scene" label="适用场景" width="150" />
           <el-table-column prop="description" label="策略描述" show-overflow-tooltip />
           <el-table-column prop="updatedAt" label="更新时间" width="180">
             <template #default="{row}">
               {{ formatDate(row.updatedAt) }}
             </template>
           </el-table-column>
           <el-table-column label="操作" width="220" fixed="right">
             <template #default="{row}">
               <el-button size="small" @click="editStrategy(row)">编辑</el-button>
               <el-button size="small" @click="cloneStrategy(row)">复制</el-button>
               <el-button size="small" type="danger" @click="deleteStrategy(row)">删除</el-button>
             </template>
           </el-table-column>
         </el-table>
       </div>
     </div>
     
     <!-- 策略编辑视图 -->
     <div v-else class="strategy-edit-view">
       <div class="editor-header">
         <el-button @click="backToList" type="text">
           <el-icon><ArrowLeft /></el-icon>返回列表
         </el-button>
         <h2>{{ currentStrategy.name || '新策略' }}</h2>
         <div class="header-actions">
           <el-button @click="saveStrategy" type="success">
             <el-icon><Check /></el-icon>保存策略
           </el-button>
           <el-button @click="saveAsTemplate" type="primary" plain>
             <el-icon><FolderAdd /></el-icon>存为模板
           </el-button>
           <el-button @click="testStrategy" type="warning">
             <el-icon><VideoPlay /></el-icon>测试策略
           </el-button>
           <el-button @click="showBacktestDialog" type="info">
             <el-icon><DataAnalysis /></el-icon>回测策略
           </el-button>
         </div>
       </div>
       
       <div class="editor-main">
         <!-- 左侧因子面板 -->
         <div class="left-panel">
           <el-tabs type="border-card" class="panel-tabs">
             <el-tab-pane label="因子库">
               <div class="factor-search">
                 <el-input v-model="factorSearch" placeholder="搜索因子" clearable>
                   <template #prefix>
                     <el-icon><Search /></el-icon>
                   </template>
                 </el-input>
               </div>
               
               <el-collapse v-model="activeFactorCategories" class="factor-collapse">
                 <el-collapse-item v-for="category in filteredFactorCategories" 
                   :key="category.id" :title="category.name" :name="category.id">
                   <div class="factor-list">
                     <div v-for="factor in category.factors" 
                       :key="factor.id" class="factor-item" 
                       draggable="true" @dragstart="onFactorDragStart($event, factor)">
                       <el-icon :size="16"><component :is="factor.icon || 'TrendCharts'" /></el-icon>
                       <span>{{ factor.name }}</span>
                       <el-tag v-if="factor.isCustom" size="small" effect="plain" type="info">自定义</el-tag>
                     </div>
                   </div>
                 </el-collapse-item>
               </el-collapse>
               
               <div class="custom-factor-btn">
                 <el-button @click="openCustomFactorDialog" type="primary" text>
                   <el-icon><Plus /></el-icon>添加自定义因子
                 </el-button>
               </div>
             </el-tab-pane>
             
             <el-tab-pane label="交易动作">
               <div class="action-list">
                 <div v-for="action in filteredTradingActions" 
                   :key="action.id" class="action-item" 
                   draggable="true" @dragstart="onActionDragStart($event, action)">
                   <el-icon :size="16"><component :is="action.icon || 'Operation'" /></el-icon>
                   <span>{{ action.name }}</span>
                 </div>
               </div>
             </el-tab-pane>
           </el-tabs>
         </div>
         
         <!-- 中间编辑区 -->
         <div class="center-panel">
           <!-- 选股场景固定，不展示场景选择器 -->
           
           <div class="editor-area" 
             @dragover.prevent="onDragOver"
             @drop.prevent="onDrop">
             
             <!-- 初始操作 -->
             <div class="initial-operation">
               <h3>初始操作</h3>
               <div class="operation-content">
                 <el-select v-model="initialAction" placeholder="选择初始操作" size="small">
                   <el-option 
                     v-for="action in initialActions"
                     :key="action.value"
                     :label="action.label"
                     :value="action.value" />
                 </el-select>
               </div>
             </div>
             
             <!-- 策略逻辑 -->
             <div class="strategy-logic">
               <h3>策略逻辑</h3>
               
               <div v-if="logicBlocks.length === 0" class="empty-logic">
                 <el-icon><Plus /></el-icon>
                 <p>拖拽因子和动作到此处构建策略</p>
               </div>
               
               <template v-for="(block, index) in logicBlocks" :key="block.id">
                 <!-- 条件组开始 -->
                 <div v-if="block.type === 'group-start'" class="condition-group">
                   <div class="group-header">
                     <span class="group-title">条件组 {{ block.groupId }}</span>
                     <div class="group-actions">
                       <el-button size="small" @click="changeGroupLogic(block.groupId)" circle>
                         <el-icon><Refresh /></el-icon>
                       </el-button>
                       <el-button size="small" type="danger" 
                         @click="removeGroup(block.groupId)" circle>
                         <el-icon><Close /></el-icon>
                       </el-button>
                     </div>
                   </div>
                   <div class="group-body">
                     <el-tag class="group-logic-tag" :type="getLogicTagType(block.logic)">
                       {{ block.logic }}
                     </el-tag>
                   </div>
                 </div>
                 
                 <!-- 因子条件块 -->
                 <div v-else-if="block.type === 'factor'"
                   class="logic-block factor-block"
                   :class="{ 'in-group': block.groupId }">
                   <div class="block-header">
                     <div class="block-title">
                       <el-icon><component :is="block.icon || 'TrendCharts'" /></el-icon>
                       <span>{{ block.name }}</span>
                     </div>
                     <el-button size="small" type="danger" 
                       @click="removeBlock(index)" circle>
                       <el-icon><Close /></el-icon>
                     </el-button>
                   </div>
                   
                   <div class="block-content">
                     <div class="factor-config">
                       <el-select v-model="block.condition" placeholder="条件" size="small">
                         <el-option label="大于" value=">" />
                         <el-option label="小于" value="<" />
                         <el-option label="等于" value="==" />
                         <el-option label="不等于" value="!=" />
                         <el-option label="区间" value="between" />
                         <el-option label="不在区间" value="not between" />
                       </el-select>
                       
                       <template v-if="!block.condition.includes('between')">
                         <el-input-number v-model="block.value" :precision="block.precision || 2" size="small" />
                         <span v-if="block.unit" class="unit">{{ block.unit }}</span>
                       </template>
                       <template v-else>
                         <div class="between-input">
                           <el-input-number v-model="block.minValue" :precision="block.precision || 2" size="small" />
                           <span class="between-separator">至</span>
                           <el-input-number v-model="block.maxValue" :precision="block.precision || 2" size="small" />
                           <span v-if="block.unit" class="unit">{{ block.unit }}</span>
                         </div>
                       </template>
                     </div>
                   </div>
                 </div>
                 
                 <!-- 交易动作块 -->
                 <div v-else-if="block.type === 'action'"
                   class="logic-block action-block"
                   :class="{ 'in-group': block.groupId }">
                   <div class="block-header">
                     <div class="block-title">
                       <el-icon><component :is="block.icon || 'Operation'" /></el-icon>
                       <span>{{ block.name }}</span>
                     </div>
                     <el-button size="small" type="danger" 
                       @click="removeBlock(index)" circle>
                       <el-icon><Close /></el-icon>
                     </el-button>
                   </div>
                   
                   <div class="block-content">
                     <div class="action-config">
                       <el-input v-model="block.amount" placeholder="数量/金额" size="small">
                         <template #append>
                           <el-select v-model="block.amountType" style="width: 80px" size="small">
                             <el-option label="股" value="share" />
                             <el-option label="元" value="yuan" />
                             <el-option label="%" value="percent" />
                             <el-option label="手" value="hand" />
                           </el-select>
                         </template>
                       </el-input>
                       
                       <el-select v-model="block.target" placeholder="目标" size="small">
                         <el-option label="全部持仓" value="all" />
                         <el-option label="指定股票" value="specific" />
                         <el-option label="持仓最多" value="top-holding" />
                         <el-option label="持仓最少" value="bottom-holding" />
                         <el-option label="条件选集逐只执行" value="selected-set" />
                       </el-select>
                       
                       <el-input v-if="block.target === 'specific'" 
                         v-model="block.stockCode" placeholder="股票代码" size="small" />

                       <!-- 选股场景特有：执行方式简化（市价/限价）与可选限价 -->
                       <div class="execution-row">
                         <el-select v-model="block.execType" placeholder="执行方式" size="small" style="width: 120px;">
                           <el-option label="市价" value="market" />
                           <el-option label="限价" value="limit" />
                         </el-select>
                         <el-input v-if="block.execType === 'limit'" v-model="block.limitPrice" placeholder="限价(元)" size="small" style="width: 140px; margin-left: 8px;" />
                       </div>
                       
                       <!-- 选股场景特有：当按手下单时的提示 -->
                       <div v-if="block.amountType === 'hand'" class="hint">按手下单（常见一手=100股，实际以标的规则为准）</div>
                     </div>
                   </div>
                 </div>
                 
                 <!-- 逻辑连接符 -->
                 <div v-if="shouldShowLogicConnector(index)" class="logic-connector">
                   <el-select v-model="block.logic" placeholder="逻辑" size="small">
                     <el-option label="AND" value="AND" />
                     <el-option label="OR" value="OR" />
                     <el-option label="THEN" value="THEN" />
                     <el-option label="NOT" value="NOT" />
                   </el-select>
                 </div>
                 
                 <!-- 条件组结束 -->
                 <div v-if="block.type === 'group-end'" class="group-footer">
                   <el-tag class="group-result-tag" type="success">
                     THEN
                   </el-tag>
                 </div>
               </template>
               
               <!-- 添加条件组按钮 -->
               <div class="add-group-btn">
                 <el-button @click="addConditionGroup" type="primary" plain>
                   <el-icon><FolderAdd /></el-icon>添加条件组
                 </el-button>
               </div>
             </div>
             
             <!-- 结束操作 -->
             <div class="end-operation">
               <h3>结束操作</h3>
               <div class="operation-content">
                 <el-select v-model="endAction" placeholder="选择结束操作" size="small">
                   <el-option 
                     v-for="action in endActions"
                     :key="action.value"
                     :label="action.label"
                     :value="action.value" />
                 </el-select>
               </div>
             </div>
           </div>
         </div>
         
         <!-- 右侧参数面板 -->
         <div class="right-panel">
           <el-tabs type="border-card" class="panel-tabs">
             <el-tab-pane label="策略参数">
               <el-form :model="strategyParams" label-width="100px" size="small">
                 <el-form-item label="策略名称">
                   <el-input v-model="strategyParams.name" />
                 </el-form-item>
                 
                 <el-form-item label="策略类型">
                   <el-select v-model="strategyParams.type" placeholder="选择类型">
                     <el-option label="选股策略" value="选股" />
                     <el-option label="交易策略" value="交易" />
                     <el-option label="风控策略" value="风控" />
                     <el-option label="组合策略" value="组合" />
                   </el-select>
                 </el-form-item>
                 
                 <el-form-item label="调仓频率">
                   <el-select v-model="strategyParams.rebalanceFreq">
                     <el-option label="每日" value="daily" />
                     <el-option label="每周" value="weekly" />
                     <el-option label="每月" value="monthly" />
                     <el-option label="每季度" value="quarterly" />
                   </el-select>
                 </el-form-item>
                 
                 <el-form-item label="止损设置">
                   <el-input-number v-model="strategyParams.stopLoss" 
                     :min="0" :max="100" controls-position="right" /> %
                 </el-form-item>
                 
                 <el-form-item label="止盈设置">
                   <el-input-number v-model="strategyParams.takeProfit" 
                     :min="0" :max="100" controls-position="right" /> %
                 </el-form-item>
                 
                 <el-form-item label="最大持仓">
                   <el-input-number v-model="strategyParams.maxPosition" 
                     :min="1" :max="100" controls-position="right" /> 只
                 </el-form-item>
                 
                 <el-form-item label="单只上限">
                   <el-input-number v-model="strategyParams.singlePositionLimit" 
                     :min="1" :max="100" controls-position="right" /> %
                 </el-form-item>
                 
                 <el-form-item label="策略描述">
                   <el-input v-model="strategyParams.description" type="textarea" :rows="3" />
                 </el-form-item>
               </el-form>
             </el-tab-pane>
             
             <el-tab-pane label="策略预览">
               <div class="strategy-preview">
                 <pre>{{ strategyLogicPreview }}</pre>
               </div>
               
               <div class="preview-actions">
                 <el-button @click="copyPreview" type="primary" plain size="small">
                   <el-icon><DocumentCopy /></el-icon>复制代码
                 </el-button>
                 <el-button @click="exportAsImage" plain size="small">
                   <el-icon><Picture /></el-icon>导出图片
                 </el-button>
               </div>
             </el-tab-pane>
           </el-tabs>
         </div>
       </div>
     </div>

    <!-- 策略模板库对话框 -->
    <el-dialog v-model="templateLibraryVisible" title="策略模板库" width="800px">
      <div class="template-library">
        <div class="template-filters">
          <el-select v-model="templateFilterType" placeholder="模板类型" clearable style="width: 150px; margin-right: 16px;">
            <el-option label="全部" value=""></el-option>
            <el-option label="趋势策略" value="trend"></el-option>
            <el-option label="均值回归" value="mean-reversion"></el-option>
            <el-option label="套利策略" value="arbitrage"></el-option>
            <el-option label="动量策略" value="momentum"></el-option>
          </el-select>
          <el-input v-model="templateSearchGlobal" placeholder="搜索模板" clearable style="width: 300px;">
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>
        
        <div class="template-grid">
          <div v-for="template in filteredGlobalTemplates" 
            :key="template.id" class="template-card"
            :class="{ 'selected': selectedTemplate && selectedTemplate.id === template.id }"
            @click="selectTemplate(template)">
            <div class="template-card-header">
              <h4>{{ template.name }}</h4>
              <el-tag :type="getTemplateTypeTag(template.type)" size="small">{{ template.type }}</el-tag>
            </div>
            <p class="template-description">{{ template.description }}</p>
            <div class="template-stats">
              <span>评分: {{ template.rating }}/5</span>
              <span>使用次数: {{ template.usageCount }}</span>
            </div>
            <div class="template-author">
              <span>作者: {{ template.author }}</span>
              <span>更新时间: {{ formatDate(template.updatedAt) }}</span>
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="templateLibraryVisible = false">取消</el-button>
        <el-button type="primary" @click="applySelectedTemplate">应用模板</el-button>
      </template>
    </el-dialog>

    <!-- 回测对话框 -->
    <el-dialog v-model="backtestDialogVisible" title="策略回测" width="600px">
      <el-form :model="backtestForm" label-width="120px">
        <el-form-item label="回测名称">
          <el-input v-model="backtestForm.name" placeholder="请输入回测名称" />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="backtestForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="初始资金">
          <el-input-number v-model="backtestForm.initialCapital" :min="1000" :step="1000" style="width: 100%" />
        </el-form-item>
        <el-form-item label="手续费率">
          <el-input-number v-model="backtestForm.commission" :min="0" :max="1" :step="0.001" :precision="3" style="width: 100%" />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="backtestDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="startBacktest">开始回测</el-button>
      </template>
    </el-dialog>

    <!-- 标签页内容结束 -->
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useClipboard } from '@vueuse/core'
import html2canvas from 'html2canvas'
import * as XLSX from 'xlsx'
import { useRouter } from 'vue-router'
import { useTabManager } from '@/composables/useTabManager'

// 纯前端实现：使用本地内存 + localStorage 持久化收藏关系


export default {
  name: 'StrategyEditor',
      setup() {
    
    const router = useRouter()
    
    // 国际化支持
    const currentLang = ref(localStorage.getItem('lang') || 'zh-cn')
    const messages = {
      'zh-cn': {
        menu: {
          scenarios: '场景管理',
          factors: '通用因子库',
          settings: '设置'
        },
        breadcrumb: {
          home: '首页',
          scenarioDetail: '场景详情'
        },
        secondary: {
          data: '数据上传',
          factors: '场景因子库',
          strategy: '策略',
          backtest: '回测'
        }
      },
      en: {
        menu: {
          scenarios: 'Scenarios',
          factors: 'Factor Library',
          settings: 'Settings'
        },
        breadcrumb: {
          home: 'Home',
          scenarioDetail: 'Scenario Detail'
        },
        secondary: {
          data: 'Data Upload',
          factors: 'Scenario Factors',
          strategy: 'Strategy',
          backtest: 'Backtest'
        }
      }
    }
    
    const t = (key) => {
      const parts = key.split('.')
      let obj = messages[currentLang.value]
      for (const p of parts) {
        if (!obj) break
        obj = obj[p]
      }
      return obj || key
    }

    // 标签页管理器
    const { 
      openTabs, 
      activeTab, 
      initTabs, 
      removeTab, 
      switchTab, 
      updateTabsFromRoute,
      getCurrentScenarioId 
    } = useTabManager()
    


    // 视图状态
    const viewMode = ref('list') // 'list' 或 'edit'
    const activeFactorCategories = ref(['technical'])
    const customFactorDialogVisible = ref(false)
    const templateDialogVisible = ref(false)
    const templateLibraryVisible = ref(false)
    const backtestDialogVisible = ref(false)
    
    // 搜索过滤
    const factorSearch = ref('')
    const templateSearch = ref('')
    const templateTypeFilter = ref('')
    const templateSceneFilter = ref('')
    const templateFilterType = ref('')
    const templateSearchGlobal = ref('')
    const selectedTemplate = ref(null)
    
    // 策略数据
    const strategies = ref([])
    const currentStrategy = ref({})
    const logicBlocks = ref([])
    const initialAction = ref('no_action')
    const endAction = ref('no_action')
    let groupIdCounter = 1
    
    // 策略参数
    const strategyParams = reactive({
      name: '',
      type: '',
      scene: '',
      description: '',
      rebalanceFreq: 'daily',
      stopLoss: 10,
      takeProfit: 20,
      maxPosition: 10,
      singlePositionLimit: 20
    })
    
    // 自定义因子表单
    const customFactorForm = reactive({
      name: '',
      category: '',
      formula: '',
      returnType: 'number',
      unit: '',
      precision: 2,
      description: ''
    })
    
    // 回测相关
    const backtestForm = reactive({
      name: '',
      dateRange: [new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], new Date().toISOString().split('T')[0]],
      initialCapital: 100000,
      benchmark: '000300.SH',
      commission: 0.0003,
      slippage: 0.0001,
      uploadedData: []
    })
    
    const generatedStrategy = ref(null)
    
    // 因子库数据
    const factorCategories = ref([
      {
        id: 'technical',
        name: '技术因子',
        factors: [
          { id: 'f1', name: '5日涨跌幅', icon: 'TrendCharts', unit: '%', precision: 2 },
          { id: 'f2', name: '10日涨跌幅', icon: 'TrendCharts', unit: '%', precision: 2 },
          { id: 'f3', name: '20日涨跌幅', icon: 'TrendCharts', unit: '%', precision: 2 },
          { id: 'f4', name: '60日涨跌幅', icon: 'TrendCharts', unit: '%', precision: 2 },
          { id: 'f5', name: 'RSI(14)', icon: 'DataAnalysis', precision: 2 },
          { id: 'f6', name: 'MACD(12,26,9)', icon: 'DataAnalysis', precision: 2 },
          { id: 'f7', name: 'KDJ(9,3,3)', icon: 'DataAnalysis', precision: 2 },
          { id: 'f8', name: '布林带宽度', icon: 'DataAnalysis', precision: 2 },
          { id: 'f9', name: '突破20日均线', icon: 'Select', returnType: 'boolean' },
          { id: 'f10', name: '跌破20日均线', icon: 'Select', returnType: 'boolean' }
        ]
      },
      {
        id: 'financial',
        name: '财务因子',
        factors: [
          { id: 'f11', name: '市盈率(PE)', icon: 'Money', precision: 2 },
          { id: 'f12', name: '市净率(PB)', icon: 'Money', precision: 2 },
          { id: 'f13', name: 'ROE', icon: 'PieChart', unit: '%', precision: 2 },
          { id: 'f14', name: '营收增长率', icon: 'TrendCharts', unit: '%', precision: 2 },
          { id: 'f15', name: '净利润增长率', icon: 'TrendCharts', unit: '%', precision: 2 },
          { id: 'f16', name: '资产负债率', icon: 'PieChart', unit: '%', precision: 2 }
        ]
      },
      {
        id: 'volume',
        name: '量价因子',
        factors: [
          { id: 'f17', name: '5日量比', icon: 'DataLine', precision: 2 },
          { id: 'f18', name: '成交量突破', icon: 'DataLine', returnType: 'boolean' },
          { id: 'f19', name: '资金流入', icon: 'Money', unit: '万元', precision: 0 },
          { id: 'f20', name: '换手率', icon: 'Refresh', unit: '%', precision: 2 }
        ]
      },
      {
        id: 'custom',
        name: '自定义因子',
        factors: [
          { 
            id: 'cf1', 
            name: '超跌反弹因子', 
            icon: 'Warning', 
            description: '5日跌幅超过10%且RSI低于30',
            formula: '5日涨跌幅 < -10% AND RSI(14) < 30',
            returnType: 'boolean',
            isCustom: true
          },
          { 
            id: 'cf2', 
            name: '波动率因子', 
            icon: 'DataLine', 
            description: '20日历史波动率',
            formula: 'STD(returns, 20)',
            unit: '%',
            precision: 2,
            isCustom: true
          }
        ]
      }
    ])
    
    // 交易动作
    const tradingActions = ref([
      // 选股：仅买卖（不显示加/减/清仓/调仓）
      { id: 'a1', name: '买入', icon: 'Top', scenes: ['选股', '买卖执行', 'ST交易', '套利', '宏观对冲'] },
      { id: 'a2', name: '卖出', icon: 'Bottom', scenes: ['选股', '买卖执行', 'ST交易', '套利', '宏观对冲'] },
      { id: 'a3', name: '加仓', icon: 'TopRight', scenes: ['调仓', '买卖执行', '行业轮动', '套利', '量化因子', '宏观对冲'] },
      { id: 'a4', name: '减仓', icon: 'BottomRight', scenes: ['调仓', '买卖执行', '行业轮动', '套利', '量化因子', '宏观对冲'] },
      { id: 'a5', name: '清仓', icon: 'Delete', scenes: ['调仓', '买卖执行', '行业轮动', 'ST交易', '套利', '量化因子', '宏观对冲'] },
      { id: 'a6', name: '调仓', icon: 'RefreshRight', scenes: ['调仓', '行业轮动', '量化因子', '宏观对冲', '套利'] }
    ])
    
    const filteredTradingActions = computed(() => {
      // 固定选股场景：只显示场景标注包含"选股"的动作
      const sceneLabel = '选股'
      return tradingActions.value.filter(a => !a.scenes || a.scenes.includes(sceneLabel))
    })
    
    // 初始和结束操作
    const initialActions = ref([
      { value: 'open_buy', label: '开盘买入指定股票' },
      { value: 'open_sell', label: '开盘卖出指定股票' },
      { value: 'no_action', label: '无操作' }
    ])
    
    const endActions = ref([
      { value: 'close_sell', label: '收盘清仓' },
      { value: 'hold', label: '保持持仓' },
      { value: 'no_action', label: '无操作' }
    ])
    
    // 策略场景
    // 固定为选股场景，不再提供切换
    const strategyScenes = ref([{ value: 'stock_selection', label: '选股' }])
    
    // 策略模板
    const strategyTemplates = ref([
      {
        id: 't1',
        name: '超跌反弹策略',
        type: '选股',
        scene: '熊市',
        description: '5日跌幅超过10%且RSI低于30时买入',
        author: '系统',
        usageCount: 156,
        rating: 4.7,
        updatedAt: '2024-01-15T10:00:00',
        preview: `IF 5日涨跌幅 < -10% AND RSI(14) < 30 THEN 买入 10000元`,
        logic: [
          { type: 'factor', id: 'f1', condition: '<', value: -10, logic: 'AND' },
          { type: 'factor', id: 'f5', condition: '<', value: 30, logic: 'THEN' },
          { type: 'action', id: 'a1', amount: '10000', amountType: 'yuan', target: 'all' }
        ],
        params: {
          initialCapital: 100000,
          rebalanceFreq: 'weekly',
          stopLoss: 15,
          takeProfit: 30
        }
      },
      {
        id: 't2',
        name: '趋势跟踪策略',
        type: '交易',
        scene: '上升趋势',
        description: '突破20日均线买入，跌破卖出',
        author: '系统',
        usageCount: 89,
        rating: 4.5,
        updatedAt: '2024-01-10T14:30:00',
        preview: `IF 突破20日均线 THEN 买入 10000元\nIF 跌破20日均线 THEN 卖出 全部持仓`,
        logic: [
          { type: 'factor', id: 'f9', condition: '==', value: true, logic: 'THEN' },
          { type: 'action', id: 'a1', amount: '10000', amountType: 'yuan', target: 'all' },
          { type: 'factor', id: 'f10', condition: '==', value: true, logic: 'THEN' },
          { type: 'action', id: 'a2', amount: '100', amountType: 'percent', target: 'all' }
        ],
        params: {
          initialCapital: 100000,
          rebalanceFreq: 'daily',
          stopLoss: 8,
          takeProfit: 20
        }
      }
    ])
    
    // 计算属性
    const filteredFactorCategories = computed(() => {
      const search = factorSearch.value.toLowerCase()
      if (!search) return factorCategories.value
      
      return factorCategories.value.map(category => {
        const factors = category.factors.filter(factor => 
          factor.name.toLowerCase().includes(search)
        )
        return { ...category, factors }
      }).filter(category => category.factors.length > 0)
    })
    
    const filteredTemplates = computed(() => {
      return strategyTemplates.value.filter(template => {
        const matchesSearch = template.name.toLowerCase().includes(templateSearch.value.toLowerCase()) || 
                            template.description.toLowerCase().includes(templateSearch.value.toLowerCase())
        const matchesType = !templateTypeFilter.value || 
                          template.type === templateTypeFilter.value
        const matchesScene = !templateSceneFilter.value || 
                           template.scene === templateSceneFilter.value
        return matchesSearch && matchesType && matchesScene
      })
    })

    const filteredGlobalTemplates = computed(() => {
      return strategyTemplates.value.filter(template => {
        const matchesSearch = template.name.toLowerCase().includes(templateSearchGlobal.value.toLowerCase()) || 
                            template.description.toLowerCase().includes(templateSearchGlobal.value.toLowerCase())
        const matchesType = !templateFilterType.value || 
                          template.type === templateFilterType.value
        return matchesSearch && matchesType
      })
    })
    

    
    const strategyLogicPreview = computed(() => {
      let preview = `策略名称: ${strategyParams.name}\n`
      preview += `策略类型: ${strategyParams.type}\n`
      preview += `适用场景: ${currentStrategy.value.scene || '未设置'}\n\n`
      
      preview += '初始操作: ' + (initialActions.value.find(a => a.value === initialAction.value)?.label || '无操作')
      preview += '\n\n策略逻辑:\n'
      
      let inGroup = false
      let groupConditions = []
     
      logicBlocks.value.forEach((block, index) => {
        if (block.type === 'group-start') {
          inGroup = true
          preview += `IF (\n`
          return
        }
        
        if (block.type === 'group-end') {
          inGroup = false
          preview += `  ${groupConditions.join(' ')}\n) THEN {\n`
          groupConditions = []
          return
        }
        
        if (block.type === 'factor') {
          let conditionStr = ''
          if (block.condition === 'between') {
            conditionStr = `${block.name} 在 ${block.minValue}${block.unit || ''} 至 ${block.maxValue}${block.unit || ''} 之间`
          } else if (block.condition === 'not between') {
            conditionStr = `${block.name} 不在 ${block.minValue}${block.unit || ''} 至 ${block.maxValue}${block.unit || ''} 之间`
          } else {
            conditionStr = `${block.name} ${block.condition} ${block.value}${block.unit || ''}`
          }
          
          if (inGroup) {
            groupConditions.push(conditionStr)
            if (logicBlocks.value[index + 1]?.type !== 'group-end') {
              groupConditions.push(block.logic)
            }
          } else {
            preview += `IF ${conditionStr} ${block.logic}\n`
          }
        }
        
        if (block.type === 'action') {
          let actionStr = `${block.name} `
          if (block.amountType === 'percent') {
            actionStr += `${block.amount}% 的 `
          } else {
            if (block.amountType === 'yuan') actionStr += `${block.amount}元 `
            else if (block.amountType === 'share') actionStr += `${block.amount}股 `
            else if (block.amountType === 'hand') actionStr += `${block.amount}手 `
            else actionStr += `${block.amount} `
          }
          
          if (block.target === 'all') {
            actionStr += '全部持仓'
          } else if (block.target === 'specific') {
            actionStr += `股票 ${block.stockCode || '未指定'}`
          } else if (block.target === 'selected-set') {
            actionStr += '条件选集逐只执行'
          } else {
            actionStr += block.target
          }
          
          if (inGroup) {
            preview += `  ${actionStr}\n`
          } else {
            preview += `THEN ${actionStr}\n`
          }
        }
      })
      
      preview += '\n结束操作: ' + (endActions.value.find(a => a.value === endAction.value)?.label || '无操作')
      
      return preview || '暂无策略逻辑'
    })
    
    // 方法
    const createNewStrategy = () => {
      currentStrategy.value = { 
        id: Date.now().toString(),
        name: '新策略',
        isNew: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      // 重置参数
      Object.assign(strategyParams, {
        name: '新策略',
        type: '',
        scene: '',
        description: '',
        rebalanceFreq: 'daily',
        stopLoss: 10,
        takeProfit: 20,
        maxPosition: 10,
        singlePositionLimit: 20
      })
      
      initialAction.value = 'no_action'
      endAction.value = 'no_action'
      logicBlocks.value = []
      viewMode.value = 'edit'
    }
    
    const editStrategy = (strategy) => {
      currentStrategy.value = { ...strategy }
      
      // 这里应该加载策略数据
      // 模拟加载策略数据
      Object.assign(strategyParams, {
        name: strategy.name,
        type: strategy.type,
        scene: strategy.scene,
        description: strategy.description || '',
        rebalanceFreq: strategy.rebalanceFreq || 'daily',
        stopLoss: strategy.stopLoss || 10,
        takeProfit: strategy.takeProfit || 20,
        maxPosition: strategy.maxPosition || 10,
        singlePositionLimit: strategy.singlePositionLimit || 20
      })
      
      // 模拟加载策略逻辑
      if (strategy.id === '1') {
        logicBlocks.value = [
          { 
            type: 'factor', 
            id: 'f1',
            name: '5日涨跌幅',
            icon: 'TrendCharts',
            condition: '<',
            value: -10,
            unit: '%',
            precision: 2,
            logic: 'AND'
          },
          { 
            type: 'factor',
            id: 'f5',
            name: 'RSI(14)',
            icon: 'DataAnalysis',
            condition: '<',
            value: 30,
            precision: 2,
            logic: 'THEN'
          },
          { 
            type: 'action',
            id: 'a1',
            name: '买入',
            icon: 'Top',
            amount: '10000',
            amountType: 'yuan',
            target: 'all'
          }
        ]
      } else if (strategy.id === '2') {
        logicBlocks.value = [
          { 
            type: 'factor',
            id: 'f9',
            name: '突破20日均线',
            icon: 'Select',
            condition: '==',
            value: true,
            logic: 'THEN'
          },
          { 
            type: 'action',
            id: 'a1',
            name: '买入',
            icon: 'Top',
            amount: '10000',
            amountType: 'yuan',
            target: 'all'
          },
          { 
            type: 'factor',
            id: 'f10',
            name: '跌破20日均线',
            icon: 'Select',
            condition: '==',
            value: true,
            logic: 'THEN'
          },
          { 
            type: 'action',
            id: 'a2',
            name: '卖出',
            icon: 'Bottom',
            amount: '100',
            amountType: 'percent',
            target: 'all'
          }
        ]
      } else {
        logicBlocks.value = []
      }
      
      viewMode.value = 'edit'
    }
    
    const cloneStrategy = (strategy) => {
      currentStrategy.value = { 
        ...strategy,
        id: Date.now().toString(),
        name: `${strategy.name}(复制)`,
        isNew: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      // 克隆策略参数
      Object.assign(strategyParams, {
        name: `${strategy.name}(复制)`,
        type: strategy.type,
        scene: strategy.scene,
        description: strategy.description || '',
        rebalanceFreq: strategy.rebalanceFreq || 'daily',
        stopLoss: strategy.stopLoss || 10,
        takeProfit: strategy.takeProfit || 20,
        maxPosition: strategy.maxPosition || 10,
        singlePositionLimit: strategy.singlePositionLimit || 20
      })
      
      // 克隆策略逻辑
      logicBlocks.value = JSON.parse(JSON.stringify(strategy.logicBlocks || []))
      
      viewMode.value = 'edit'
    }
    
    const deleteStrategy = (strategy) => {
      ElMessageBox.confirm(`确定删除策略 "${strategy.name}" 吗?`, '警告', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        strategies.value = strategies.value.filter(s => s.id !== strategy.id)
        ElMessage.success('策略已删除')
      }).catch(() => {})
    }
    
    const backToList = () => {
      viewMode.value = 'list'
    }
    
    const saveStrategy = () => {
      if (!strategyParams.name.trim()) {
        ElMessage.warning('请输入策略名称')
        return
      }
      
      if (!strategyParams.type) {
        ElMessage.warning('请选择策略类型')
        return
      }
      
      const strategyData = {
        ...strategyParams,
        id: currentStrategy.value.id,
        scene: currentStrategy.value.scene,
        logicBlocks: logicBlocks.value,
        initialAction: initialAction.value,
        endAction: endAction.value,
        updatedAt: new Date().toISOString()
      }
      
      if (currentStrategy.value.isNew) {
        // 新增策略
        strategyData.createdAt = new Date().toISOString()
        strategies.value.unshift(strategyData)
        ElMessage.success('策略创建成功')
      } else {
        // 更新策略
        const index = strategies.value.findIndex(s => s.id === currentStrategy.value.id)
        if (index !== -1) {
          strategies.value[index] = strategyData
        }
        ElMessage.success('策略更新成功')
      }
      
      backToList()
    }
    
    const saveStrategyFromData = () => {
      if (!generatedStrategy.value) {
        ElMessage.warning('请先上传交易数据')
        return
      }
      
      currentStrategy.value = {
        id: Date.now().toString(),
        name: generatedStrategy.value.name,
        isNew: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        scene: generatedStrategy.value.scene,
        logicBlocks: [],
        initialAction: 'no_action',
        endAction: 'no_action'
      }
      
      // 设置策略参数
      Object.assign(strategyParams, {
        name: generatedStrategy.value.name,
        type: generatedStrategy.value.type,
        scene: generatedStrategy.value.scene,
        description: generatedStrategy.value.description,
        rebalanceFreq: generatedStrategy.value.params.rebalanceFreq,
        stopLoss: generatedStrategy.value.params.stopLoss,
        takeProfit: generatedStrategy.value.params.takeProfit,
        maxPosition: generatedStrategy.value.params.maxPosition,
        singlePositionLimit: generatedStrategy.value.params.singlePositionLimit
      })
      
      // 清空逻辑块
      logicBlocks.value = []
      
      // 关闭对话框
      backtestDialogVisible.value = false
      
      // 切换到编辑视图
      viewMode.value = 'edit'
      
      ElMessage.success('策略已从数据生成，请继续编辑或直接保存')
    }
    
    const saveAsTemplate = () => {
      ElMessageBox.prompt('请输入模板名称', '保存为模板', {
        confirmButtonText: '保存',
        cancelButtonText: '取消',
        inputValue: `${strategyParams.name}模板`
      }).then(({ value }) => {
        const newTemplate = {
          id: `t${Date.now()}`,
          name: value,
          type: strategyParams.type,
          scene: currentStrategy.value.scene,
          description: strategyParams.description || '无描述',
          creator: '当前用户',
          usageCount: 0,
          rating: 0,
          preview: strategyLogicPreview.value.split('\n').slice(0, 5).join('\n'),
          logic: JSON.parse(JSON.stringify(logicBlocks.value)),
          params: JSON.parse(JSON.stringify(strategyParams))
        }
        
        strategyTemplates.value.unshift(newTemplate)
        ElMessage.success('模板保存成功')
      }).catch(() => {})
    }
    
    const testStrategy = () => {
      if (logicBlocks.value.length === 0) {
        ElMessage.warning('请先构建策略逻辑')
        return
      }
      
      ElMessage.info('策略测试功能开发中...')
    }
    
    // 因子和动作拖拽
    const onFactorDragStart = (event, factor) => {
      event.dataTransfer.setData('text/plain', JSON.stringify({
        type: 'factor',
        ...factor
      }))
    }
    
    const onActionDragStart = (event, action) => {
      event.dataTransfer.setData('text/plain', JSON.stringify({
        type: 'action',
        ...action
      }))
    }
    
    const onDragOver = (event) => {
      event.preventDefault()
    }
    
    const onDrop = (event) => {
      event.preventDefault()
      const data = JSON.parse(event.dataTransfer.getData('text/plain'))
      
      const newBlock = {
        id: Date.now().toString(),
        type: data.type,
        name: data.name,
        icon: data.icon,
        logic: 'AND'
      }
      
      if (data.type === 'factor') {
        Object.assign(newBlock, {
          condition: '>',
          value: 0,
          minValue: 0,
          maxValue: 10,
          unit: data.unit,
          precision: data.precision
        })
      } else if (data.type === 'action') {
        Object.assign(newBlock, {
          amount: '10000',
          amountType: 'yuan',
          target: 'all',
          stockCode: ''
        })
      }
      
      logicBlocks.value.push(newBlock)
    }
    
    const removeBlock = (index) => {
      // 如果是条件组的开始或结束，需要一起删除
      const block = logicBlocks.value[index]
      if (block.type === 'group-start') {
        const endIndex = logicBlocks.value.findIndex(
          b => b.type === 'group-end' && b.groupId === block.groupId
        )
        if (endIndex !== -1) {
          logicBlocks.value.splice(index, endIndex - index + 1)
        } else {
          logicBlocks.value.splice(index, 1)
        }
      } else if (block.type === 'group-end') {
        const startIndex = logicBlocks.value.findIndex(
          b => b.type === 'group-start' && b.groupId === block.groupId
        )
        if (startIndex !== -1) {
          logicBlocks.value.splice(startIndex, index - startIndex + 1)
        } else {
          logicBlocks.value.splice(index, 1)
        }
      } else {
        logicBlocks.value.splice(index, 1)
      }
    }
    
    const addConditionGroup = () => {
      const groupId = groupIdCounter++
      
      logicBlocks.value.push({
        id: Date.now().toString(),
        type: 'group-start',
        groupId: groupId,
        logic: 'AND'
      })
      
      // 添加一个示例因子
      logicBlocks.value.push({
        id: (Date.now() + 1).toString(),
        type: 'factor',
        name: '5日涨跌幅',
        icon: 'TrendCharts',
        condition: '>',
        value: 0,
        unit: '%',
        precision: 2,
        logic: 'AND',
        groupId: groupId
      })
      
      // 添加一个示例动作
      logicBlocks.value.push({
        id: (Date.now() + 2).toString(),
        type: 'action',
        name: '买入',
        icon: 'Top',
        amount: '10000',
        amountType: 'yuan',
        target: 'all',
        groupId: groupId
      })
      
      logicBlocks.value.push({
        id: (Date.now() + 3).toString(),
        type: 'group-end',
        groupId: groupId
      })
    }
    
    const changeGroupLogic = (groupId) => {
      const startBlock = logicBlocks.value.find(
        b => b.type === 'group-start' && b.groupId === groupId
      )
      
      if (startBlock) {
        startBlock.logic = startBlock.logic === 'AND' ? 'OR' : 'AND'
      }
    }
    
    const removeGroup = (groupId) => {
      const startIndex = logicBlocks.value.findIndex(
        b => b.type === 'group-start' && b.groupId === groupId
      )
      const endIndex = logicBlocks.value.findIndex(
        b => b.type === 'group-end' && b.groupId === groupId
      )
      
      if (startIndex !== -1 && endIndex !== -1) {
        logicBlocks.value.splice(startIndex, endIndex - startIndex + 1)
      }
    }
    
    const shouldShowLogicConnector = (index) => {
      const block = logicBlocks.value[index]
      const nextBlock = logicBlocks.value[index + 1]
      
      if (!block || !nextBlock) return false
      if (block.type === 'group-start' || block.type === 'group-end') return false
      if (nextBlock.type === 'group-end') return false
      
      return true
    }
    
    // 模板管理
    const showTemplateLibrary = () => {
      templateLibraryVisible.value = true
    }

    const selectTemplate = (template) => {
      selectedTemplate.value = template
    }

    const applySelectedTemplate = () => {
      if (!selectedTemplate.value) {
        ElMessage.warning('请先选择一个模板')
        return
      }
      
      loadTemplate(selectedTemplate.value)
      templateLibraryVisible.value = false
      selectedTemplate.value = null
    }


    
    const loadTemplate = (template) => {
      ElMessage.success(`加载模板: ${template.name}`)
      
      currentStrategy.value = {
        id: Date.now().toString(),
        name: `${template.name}(模板)`,
        isNew: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        scene: template.scene
      }
      
      // 加载模板参数
      Object.assign(strategyParams, {
        name: `${template.name}(模板)`,
        type: template.type,
        scene: template.scene,
        description: template.description,
        rebalanceFreq: template.params.rebalanceFreq || 'daily',
        stopLoss: template.params.stopLoss || 10,
        takeProfit: template.params.takeProfit || 20,
        maxPosition: template.params.maxPosition || 10,
        singlePositionLimit: template.params.singlePositionLimit || 20
      })
      
      // 加载模板逻辑
      logicBlocks.value = JSON.parse(JSON.stringify(template.logic))
      
      templateDialogVisible.value = false
      viewMode.value = 'edit'
    }
    
    const previewTemplate = (template) => {
      ElMessageBox.alert(template.preview, template.name, {
        confirmButtonText: '确定',
        customClass: 'template-preview-dialog'
      })
    }
    
    // 自定义因子
    const openCustomFactorDialog = () => {
      customFactorDialogVisible.value = true
    }
    
    const saveCustomFactor = () => {
      if (!customFactorForm.name.trim()) {
        ElMessage.warning('请输入因子名称')
        return
      }
      
      if (!customFactorForm.formula.trim()) {
        ElMessage.warning('请输入因子公式')
        return
      }
      
      const newFactor = {
        id: `cf${Date.now()}`,
        name: customFactorForm.name,
        formula: customFactorForm.formula,
        returnType: customFactorForm.returnType,
        unit: customFactorForm.unit,
        precision: customFactorForm.precision,
        description: customFactorForm.description,
        isCustom: true
      }
      
      // 添加到对应的分类
      const category = factorCategories.value.find(c => c.id === customFactorForm.category)
      if (category) {
        category.factors.unshift(newFactor)
      } else {
        // 默认添加到技术因子
        factorCategories.value[0].factors.unshift(newFactor)
      }
      
      ElMessage.success('自定义因子添加成功')
      customFactorDialogVisible.value = false
      
      // 重置表单
      Object.assign(customFactorForm, {
        name: '',
        category: '',
        formula: '',
        returnType: 'number',
        unit: '',
        precision: 2,
        description: ''
      })
    }
    
    // 预览操作
    const { copy } = useClipboard()
    
    const copyPreview = () => {
      copy(strategyLogicPreview.value)
      ElMessage.success('策略代码已复制')
    }
    
    const exportAsImage = () => {
      const element = document.querySelector('.strategy-preview pre')
      html2canvas(element).then(canvas => {
        const link = document.createElement('a')
        link.download = `${strategyParams.name || '策略'}.png`
        link.href = canvas.toDataURL('image/png')
        link.click()
      })
    }

    // 从路由读取场景并默认化
    const urlParams = new URLSearchParams(window.location.search)
    const incomingScene = urlParams.get('scene')
    if (!currentStrategy.value.scene) {
      if (incomingScene === 'stock_selection') {
        currentStrategy.value.scene = 'stock_selection'
      }
    }

    // 新建策略时根据场景默认设置为选股并过滤动作
    const createNewStrategyWithScene = () => {
      createNewStrategy()
      if (incomingScene === 'stock_selection') {
        currentStrategy.value.scene = 'stock_selection'
      }
    }
    
    // 回测相关方法
    const showBacktestDialog = () => {
      backtestForm.initialCapital = strategyParams.initialCapital
      backtestDialogVisible.value = true
      generatedStrategy.value = null
    }
    
    const startBacktest = () => {
      if (!backtestForm.name || !backtestForm.dateRange || backtestForm.dateRange.length !== 2) {
        ElMessage.warning('请填写完整的回测信息')
        return
      }
      
      ElMessage.success('正在跳转到回测执行页面...')
      backtestDialogVisible.value = false
      
      // 将回测参数存储到 localStorage，供 BacktestExecute 页面使用
      const backtestData = {
        name: backtestForm.name,
        dateRange: backtestForm.dateRange,
        initialCapital: backtestForm.initialCapital,
        commission: backtestForm.commission,
        strategyParams: strategyParams,
        logicBlocks: logicBlocks.value
      }
      localStorage.setItem('backtestData', JSON.stringify(backtestData))
      
      // 跳转到回测执行页面
      router.push('/backtest/execute')
    }
    
    const downloadBacktestTemplate = () => {
      // 创建模板数据 - 更丰富的模板
      const templateData = [
        {
          "日期": "2023-01-03",
          "股票代码": "600000.SH",
          "股票名称": "浦发银行",
          "操作": "买入",
          "价格": 10.25,
          "数量": 1000,
          "成交金额": 10250,
          "手续费": 3.08,
          "印花税": 0,
          "总成本": 10253.08,
          "持仓数量": 1000,
          "持仓成本": 10.253,
          "当前市值": 10250,
          "盈亏": -3.08,
          "盈亏比例": -0.03,
          "策略信号": "金叉买入",
          "备注": "技术指标金叉信号"
        },
        {
          "日期": "2023-01-10",
          "股票代码": "600000.SH",
          "股票名称": "浦发银行",
          "操作": "卖出",
          "价格": 10.50,
          "数量": 500,
          "成交金额": 5250,
          "手续费": 1.58,
          "印花税": 5.25,
          "总成本": 5256.83,
          "持仓数量": 500,
          "持仓成本": 10.253,
          "当前市值": 5250,
          "盈亏": 123.50,
          "盈亏比例": 2.41,
          "策略信号": "止盈卖出",
          "备注": "达到5%止盈目标"
        },
        {
          "日期": "2023-01-15",
          "股票代码": "000001.SZ",
          "股票名称": "平安银行",
          "操作": "买入",
          "价格": 15.20,
          "数量": 800,
          "成交金额": 12160,
          "手续费": 3.65,
          "印花税": 0,
          "总成本": 12163.65,
          "持仓数量": 800,
          "持仓成本": 15.205,
          "当前市值": 12160,
          "盈亏": -3.65,
          "盈亏比例": -0.03,
          "策略信号": "突破买入",
          "备注": "突破20日均线"
        }
      ]
      
      // 创建策略参数表
      const paramData = [
        {"参数": "初始资金", "值": "100000", "说明": "回测起始资金"},
        {"参数": "手续费率", "值": "0.0003", "说明": "交易手续费率"},
        {"参数": "印花税率", "值": "0.001", "说明": "卖出时收取"},
        {"参数": "滑点", "值": "0.0001", "说明": "交易滑点率"},
        {"参数": "基准指数", "值": "000300.SH", "说明": "沪深300指数"},
        {"参数": "回测周期", "值": "2023-01-01至2023-12-31", "说明": "回测时间范围"},
        {"参数": "最大持仓", "值": "10", "说明": "最大持仓股票数量"},
        {"参数": "单只上限", "值": "20%", "说明": "单只股票最大仓位"}
      ]
      
      // 创建策略逻辑表
      const logicData = [
        {"条件类型": "技术指标", "条件": "5日均线上穿20日均线", "操作": "买入", "仓位": "10%"},
        {"条件类型": "技术指标", "条件": "RSI(14) > 70", "操作": "卖出", "仓位": "全部"},
        {"条件类型": "止损", "条件": "亏损超过8%", "操作": "卖出", "仓位": "全部"},
        {"条件类型": "止盈", "条件": "盈利超过20%", "操作": "卖出", "仓位": "50%"}
      ]
      
      // 创建工作簿
      const workbook = XLSX.utils.book_new()
      
      // 添加交易数据表
      const tradeSheet = XLSX.utils.json_to_sheet(templateData)
      XLSX.utils.book_append_sheet(workbook, tradeSheet, "交易数据")
      
      // 添加策略参数表
      const paramSheet = XLSX.utils.json_to_sheet(paramData)
      XLSX.utils.book_append_sheet(workbook, paramSheet, "策略参数")
      
      // 添加策略逻辑表
      const logicSheet = XLSX.utils.json_to_sheet(logicData)
      XLSX.utils.book_append_sheet(workbook, logicSheet, "策略逻辑")
      
      // 添加说明工作表
      const instructions = [
        ["策略回测数据导入模板说明"],
        [],
        ["交易数据表字段说明:"],
        ["日期", "交易日期，格式YYYY-MM-DD"],
        ["股票代码", "股票代码，如600000.SH或000001.SZ"],
        ["股票名称", "股票名称，可选"],
        ["操作", "买入或卖出"],
        ["价格", "交易价格"],
        ["数量", "交易数量"],
        ["成交金额", "价格*数量，自动计算"],
        ["手续费", "交易手续费，自动计算"],
        ["印花税", "卖出时收取，自动计算"],
        ["总成本", "成交金额+手续费+印花税，自动计算"],
        ["持仓数量", "交易后持仓数量，自动计算"],
        ["持仓成本", "交易后持仓成本，自动计算"],
        ["当前市值", "价格*持仓数量，自动计算"],
        ["盈亏", "当前市值-总成本，自动计算"],
        ["盈亏比例", "盈亏/总成本，自动计算"],
        ["策略信号", "触发交易的策略信号"],
        ["备注", "交易备注信息"],
        [],
        ["使用说明:"],
        ["1. 只需填写必填字段（日期、股票代码、操作、价格、数量）"],
        ["2. 其他字段系统会自动计算或可选填写"],
        ["3. 支持批量导入多只股票的交易记录"],
        ["4. 系统会根据导入数据自动分析策略表现"]
      ]
      const instructionSheet = XLSX.utils.aoa_to_sheet(instructions)
      XLSX.utils.book_append_sheet(workbook, instructionSheet, "说明")
      
      // 生成Excel文件并下载
      XLSX.writeFile(workbook, "策略回测模板.xlsx")
      
      ElMessage.success('模板下载成功')
    }
    
    const handleExcelUpload = async (file) => {
      try {
        const data = await readExcel(file.raw)
        backtestForm.uploadedData.push({
          file,
          data
        })
        
        // 根据上传的数据生成策略
        generateStrategyFromData(data)
        
        ElMessage.success(`成功导入 ${data.length} 条交易数据`)
      } catch (error) {
        ElMessage.error('导入Excel失败: ' + error.message)
      }
    }
    
    const readExcel = (file) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target.result)
            const workbook = XLSX.read(data, { type: 'array' })
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
            const jsonData = XLSX.utils.sheet_to_json(firstSheet)
            resolve(jsonData)
          } catch (error) {
            reject(error)
          }
        }
        reader.onerror = (error) => reject(error)
        reader.readAsArrayBuffer(file)
      })
    }
    
    const generateStrategyFromData = (data) => {
      if (!data || data.length === 0) return
      
      // 解析数据中的日期范围
      const dates = data.map(item => new Date(item.日期 || item.date))
      const minDate = new Date(Math.min(...dates)).toISOString().split('T')[0]
      const maxDate = new Date(Math.max(...dates)).toISOString().split('T')[0]
      
      // 解析交易类型
      const buyCount = data.filter(item => item.操作 === '买入' || item.action === 'buy').length
      const sellCount = data.filter(item => item.操作 === '卖出' || item.action === 'sell').length
      
      // 计算策略表现
      const totalTrades = data.length
      const profitableTrades = data.filter(item => {
        const profit = item.盈亏 || item.profit
        return profit > 0
      }).length
      const winRate = totalTrades > 0 ? (profitableTrades / totalTrades * 100).toFixed(2) : 0
      
      // 创建策略预览
      let preview = `根据交易数据生成的策略\n\n`
      preview += `时间范围: ${minDate} 至 ${maxDate}\n`
      preview += `交易次数: ${totalTrades} (买入 ${buyCount} 次, 卖出 ${sellCount} 次)\n`
      preview += `胜率: ${winRate}%\n\n`
      preview += `策略逻辑:\n`
      preview += `IF 满足交易条件 THEN 执行相应交易\n`
      
      // 生成策略对象
      generatedStrategy.value = {
        name: `基于交易数据的策略_${new Date().toLocaleDateString()}`,
        type: '交易',
        scene: 'all',
        description: `根据上传的交易数据生成的策略，包含${data.length}条交易记录，胜率${winRate}%`,
        dateRange: [minDate, maxDate],
        trades: data,
        performance: {
          totalTrades,
          profitableTrades,
          winRate
        },
        params: {
          initialCapital: backtestForm.initialCapital,
          rebalanceFreq: 'daily',
          stopLoss: 10,
          takeProfit: 20,
          maxPosition: 10,
          singlePositionLimit: 20
        },
        preview
      }
    }
    
    const removeUploadedData = (index) => {
      backtestForm.uploadedData.splice(index, 1)
      if (backtestForm.uploadedData.length === 0) {
        generatedStrategy.value = null
      }
    }
    
    // 辅助函数
    const getStrategyTypeTag = (type) => {
      switch (type) {
        case '选股': return 'success'
        case '交易': return 'warning'
        case '风控': return 'danger'
        case '组合': return 'primary'
        default: return 'info'
      }
    }
    
    const getLogicTagType = (logic) => {
      if (logic === 'AND') return 'primary'
      if (logic === 'OR') return 'success'
      if (logic === 'THEN') return 'info'
      if (logic === 'NOT') return 'warning'
      return 'info'
    }
    
    // 获取模板类型标签样式
    const getTemplateTypeTag = (type) => {
      const typeMap = {
        'trend': 'success',
        'mean-reversion': 'warning',
        'arbitrage': 'danger',
        'momentum': 'info'
      }
      return typeMap[type] || 'info'
    }
    
    const formatDate = (dateStr) => {
      if (!dateStr) return ''
      const date = new Date(dateStr)
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString()
    }
    

    
    // 监听全局语言变化事件
    const handleLangChange = (event) => {
      const newLang = event.detail.lang
      console.log('接收到全局语言变化事件:', newLang)
      currentLang.value = newLang
    }
    
    // 初始化数据
    onMounted(() => {
      // 监听语言变化
      window.addEventListener('lang-change', handleLangChange)
      
      // 初始化标签页
      initTabs()
      updateTabsFromRoute()
      
      // 模拟从API加载策略列表
      setTimeout(() => {
        strategies.value = [
          { 
            id: '1',
            name: '超跌反弹策略',
            type: '选股',
            scene: '熊市',
            description: '5日跌幅超过10%且RSI低于30时买入',
            initialCapital: 100000,
            rebalanceFreq: 'weekly',
            stopLoss: 15,
            takeProfit: 30,
            maxPosition: 10,
            singlePositionLimit: 20,
            createdAt: '2023-05-15T10:00:00',
            updatedAt: '2023-05-20T15:30:00'
          },
          { 
            id: '2',
            name: '趋势跟踪策略',
            type: '交易',
            scene: '上升趋势',
            description: '突破20日均线买入，跌破卖出',
            initialCapital: 100000,
            rebalanceFreq: 'daily',
            stopLoss: 8,
            takeProfit: 20,
            maxPosition: 15,
            singlePositionLimit: 15,
            createdAt: '2023-05-10T09:00:00',
            updatedAt: '2023-05-18T14:20:00'
          },
          { 
            id: '3',
            name: '价值投资策略',
            type: '选股',
            scene: '通用场景',
            description: '低PE高ROE股票组合',
            initialCapital: 100000,
            rebalanceFreq: 'monthly',
            stopLoss: 20,
            takeProfit: 50,
            maxPosition: 20,
            singlePositionLimit: 10,
            createdAt: '2023-05-01T08:30:00',
            updatedAt: '2023-05-15T11:15:00'
          }
        ]
      }, 500)
    })

    // 清理事件监听器
    onBeforeUnmount(() => {
      window.removeEventListener('lang-change', handleLangChange)
    })
    
    return {
      // 国际化相关函数
      t,
      
      // 标签页管理
      openTabs,
      activeTab,
      removeTab,
      switchTab,
      
      viewMode,
      activeFactorCategories,
      customFactorDialogVisible,
      templateDialogVisible,
      templateLibraryVisible,
      backtestDialogVisible,
      factorSearch,
      templateSearch,
      templateTypeFilter,
      templateSceneFilter,
      templateFilterType,
      templateSearchGlobal,
      selectedTemplate,
      filteredGlobalTemplates,
      strategies,
      currentStrategy,
      logicBlocks,
      initialAction,
      endAction,
      strategyParams,
      customFactorForm,
      backtestForm,
      generatedStrategy,
      factorCategories,
      filteredFactorCategories,
      filteredTemplates,
      strategyLogicPreview,
      createNewStrategy,
      editStrategy,
      cloneStrategy,
      deleteStrategy,
      backToList,
      saveStrategy,
      saveStrategyFromData,
      saveAsTemplate,
      testStrategy,
      onFactorDragStart,
      onActionDragStart,
      onDragOver,
      onDrop,
      createNewStrategyWithScene,
      addConditionGroup,
      changeGroupLogic,
      removeGroup,
      shouldShowLogicConnector,
      removeBlock,
      getLogicTagType,
      tradingActions,
      filteredTradingActions,
      initialActions,
      endActions,
      strategyScenes,
      openCustomFactorDialog,
      saveCustomFactor,
      showTemplateLibrary,
      loadTemplate,
      previewTemplate,
      selectTemplate,
      applySelectedTemplate,
      showBacktestDialog,
      startBacktest,
      downloadBacktestTemplate,
      handleExcelUpload,
      removeUploadedData,
      getStrategyTypeTag,
      getTemplateTypeTag,
      formatDate,
      getCurrentScenarioId,
      copyPreview,
      exportAsImage

    }
  }
}
</script>

<style scoped>
.strategy-editor-container {
  min-height: 100vh; /* 适应内容高度，窗口最小填满 */
  display: flex;
  flex-direction: column;
  padding: 20px;
  background-color: var(--card-background);
  overflow: visible; /* 由页面滚动适配最长列 */
}

/* 面包屑导航样式 */
.breadcrumb-container {
  margin-bottom: 20px;
  padding: 16px 20px;
  background: var(--card-background);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--border-color);
  color: var(--text-color);
}

/* 标签页容器样式 */
.tabs-container {
  margin-bottom: 20px;
  background: var(--card-background);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.tabs-container .el-tabs__header {
  margin: 0;
  background: var(--card-background);
  border-bottom: 1px solid var(--border-color);
}

.tabs-container .el-tabs__nav-wrap {
  padding: 0 20px;
}

.tabs-container .el-tabs__item {
  height: 40px;
  line-height: 40px;
  font-size: 14px;
  color: var(--text-secondary, #666666);
  border: none;
  background: transparent;
  transition: all 0.3s ease;
}

.tabs-container .el-tabs__item:hover {
  color: #6954f0;
  background: var(--menu-bar-hover-bg, #f0f0ff);
}

.tabs-container .el-tabs__item.is-active {
  color: #6954f0;
  background: var(--menu-bar-hover-bg, #f0f0ff);
  border-bottom: 2px solid #6954f0;
}

.tabs-container .el-tabs__content {
  padding: 20px;
}

.tab-content {
  min-height: 400px;
}

.strategy-list-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: var(--card-background);
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.table-container {
  background: var(--card-background);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--border-color);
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

.table-header h2 {
  margin: 0;
  color: var(--text-color);
  font-size: 16px;
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 10px;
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
  background: var(--menu-bar-hover-bg, #f5f5f5);
}

.data-table :deep(.el-table__body td) {
  border-bottom: 1px solid var(--border-color);
  padding: 16px 0;
  color: var(--text-color);
}

.data-table :deep(.el-table__row--striped) {
  background: var(--menu-bar-hover-bg, #f5f5f5);
}

.data-table :deep(.el-table__row--striped:hover) {
  background: var(--menu-bar-hover-bg, #f0f0f0);
}

.strategy-edit-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: var(--card-background);
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.editor-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid var(--border-color);
}

.editor-header h2 {
  margin: 0 20px;
  flex: 1;
  color: var(--text-color);
  font-weight: 600;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.editor-main {
  flex: 1;
  display: flex;
  gap: 15px;
  min-height: 0;
  overflow: visible; /* 使用页面滚动 */
}

.left-panel, .right-panel {
  width: 300px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  height: auto; /* 跟随内容 */
  overflow: visible; /* 由外层统一滚动 */
}

.center-panel {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.panel-tabs {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: visible; /* 由外层统一滚动 */
  height: 100%;
}

.panel-tabs :deep(.el-tabs__content) {
  flex: 1;
  overflow: visible; /* 由外层统一滚动 */
  height: auto;
}

.panel-tabs :deep(.el-tab-pane) {
  height: auto;
  overflow: visible;
  padding: 15px;
  background: var(--card-background);
  color: var(--text-color);
}

/* 面板标签页主题 */
.panel-tabs :deep(.el-tabs__header) {
  background: var(--card-background);
  border-bottom: 1px solid var(--border-color);
}

.panel-tabs :deep(.el-tabs__nav-wrap) {
  background: var(--card-background);
}

.panel-tabs :deep(.el-tabs__item) {
  background: var(--card-background);
  color: var(--text-color);
  border: none;
}

.panel-tabs :deep(.el-tabs__item:hover) {
  background: var(--menu-bar-hover-bg, #f5f5f5);
  color: var(--text-color);
}

.panel-tabs :deep(.el-tabs__item.is-active) {
  background: var(--menu-bar-hover-bg, #f5f5f5);
  color: var(--text-color);
  border-bottom: 2px solid #409eff;
}

.panel-tabs :deep(.el-tabs__content) {
  background: var(--card-background);
  color: var(--text-color);
}

.panel-tabs :deep(.el-tabs__nav) {
  background: var(--card-background);
}

.panel-tabs :deep(.el-tabs__nav-prev),
.panel-tabs :deep(.el-tabs__nav-next) {
  color: var(--text-color);
}

.panel-tabs :deep(.el-form) {
  height: auto;
  overflow: visible;
  background: var(--card-background);
  color: var(--text-color);
}

/* 表单元素主题 */
.panel-tabs :deep(.el-form-item__label) {
  color: var(--text-color);
}

.panel-tabs :deep(.el-input__wrapper) {
  background: var(--card-background);
  border: 1px solid var(--border-color);
  color: var(--text-color);
}

.panel-tabs :deep(.el-input__inner) {
  background: var(--card-background);
  color: var(--text-color);
}

.panel-tabs :deep(.el-select .el-input__wrapper) {
  background: var(--card-background);
  border: 1px solid var(--border-color);
}

.panel-tabs :deep(.el-select-dropdown) {
  background: var(--card-background);
  border: 1px solid var(--border-color);
}

.panel-tabs :deep(.el-select-dropdown__item) {
  color: var(--text-color);
}

.panel-tabs :deep(.el-select-dropdown__item:hover) {
  background: var(--menu-bar-hover-bg, #f5f5f5);
  color: var(--text-color);
}

.panel-tabs :deep(.el-textarea__inner) {
  background: var(--card-background);
  border: 1px solid var(--border-color);
  color: var(--text-color);
}

.strategy-scene {
  margin-bottom: 15px;
}

.editor-area {
  flex: 1;
  padding: 20px;
  background: var(--card-background);
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
  overflow: visible; /* 由外层统一滚动 */
  height: auto;
  min-height: 0;
}

.factor-search {
  margin-bottom: 15px;
}

.factor-collapse {
  margin-bottom: 10px;
}

/* 折叠卡片主题 */
.factor-collapse :deep(.el-collapse) {
  background: var(--card-background);
  border: none;
}

.factor-collapse :deep(.el-collapse-item) {
  background: var(--card-background);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  margin-bottom: 8px;
}

.factor-collapse :deep(.el-collapse-item__header) {
  background: var(--card-background);
  color: var(--text-color);
  border: none;
  padding: 12px 16px;
  font-weight: 500;
}

.factor-collapse :deep(.el-collapse-item__header:hover) {
  background: var(--menu-bar-hover-bg, #f5f5f5);
  color: var(--text-color);
}

.factor-collapse :deep(.el-collapse-item__header.is-active) {
  background: var(--menu-bar-hover-bg, #f5f5f5);
  color: var(--text-color);
  border-bottom: 1px solid var(--border-color);
}

.factor-collapse :deep(.el-collapse-item__content) {
  background: var(--card-background);
  color: var(--text-color);
  border: none;
  padding: 16px;
}

.factor-collapse :deep(.el-collapse-item__wrap) {
  background: var(--card-background);
  border: none;
}

.factor-collapse :deep(.el-icon) {
  color: var(--text-color);
}

.factor-list, .action-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.factor-item, .action-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--card-background);
  border-radius: 4px;
  cursor: grab;
  border-left: 3px solid transparent;
  font-size: 14px;
  transition: all 0.3s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  color: var(--text-color);
}

.factor-item {
  border-left-color: #409eff;
}

.action-item {
  border-left-color: #67c23a;
}

.factor-item:hover, .action-item:hover {
  background: var(--menu-bar-hover-bg, #f5f5f5);
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.custom-factor-btn {
  margin-top: 15px;
  text-align: center;
  padding-top: 10px;
  border-top: 1px dashed var(--border-color);
}

.initial-operation, .end-operation {
  margin-bottom: 20px;
  padding: 15px;
  border: 1px dashed var(--border-color);
  border-radius: 8px;
  background: var(--card-background);
  transition: all 0.3s;
  color: var(--text-color);
}

.initial-operation:hover, .end-operation:hover {
  border-color: #409eff;
  background: var(--menu-bar-hover-bg, #f5f5f5);
}

.initial-operation h3, .end-operation h3 {
  margin-top: 0;
  margin-bottom: 10px;
  color: var(--text-color);
  font-size: 16px;
}

.operation-content {
  display: flex;
  justify-content: center;
}

.strategy-logic {
  flex: 1;
  margin-bottom: 20px;
}

.strategy-logic h3 {
  margin-top: 0;
  margin-bottom: 15px;
  color: var(--text-color);
  font-size: 16px;
}

.empty-logic {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: var(--text-color);
  border-radius: 8px;
  background: var(--card-background);
  border: 2px dashed var(--border-color);
  margin-bottom: 20px;
  transition: all 0.3s;
  cursor: pointer;
}

.empty-logic:hover {
  border-color: #409eff;
  color: #409eff;
}

.empty-logic .el-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.empty-logic p {
  margin: 0;
  font-size: 14px;
}

.logic-block {
  background: var(--card-background);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 15px;
  position: relative;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
  color: var(--text-color);
}

.logic-block:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.factor-block {
  border-left: 4px solid #409eff;
}

.action-block {
  border-left: 4px solid #67c23a;
}

.in-group {
  margin-left: 30px;
  border-left-width: 3px;
}

.block-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.block-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: bold;
  color: var(--text-color);
}

.block-content {
  margin-bottom: 10px;
}

.factor-config, .action-config {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}

.between-input {
  display: flex;
  align-items: center;
  gap: 8px;
}

.between-separator {
  color: var(--text-secondary, #909399);
  font-size: 12px;
}

.unit {
  margin-left: 5px;
  color: var(--text-secondary, #909399);
  font-size: 12px;
}

.logic-connector {
  margin: 10px 0;
  padding: 8px 0;
  display: flex;
  justify-content: center;
}

.condition-group {
  border: 1px solid var(--border-color);
  border-radius: 8px;
  margin-bottom: 15px;
  background: var(--card-background);
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.group-header {
  padding: 10px 15px;
  background: var(--card-background);
  border-bottom: 1px solid var(--border-color);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.group-title {
  font-weight: bold;
  color: var(--text-color);
}

.group-actions {
  display: flex;
  gap: 5px;
}

.group-body {
  padding: 15px;
}

.group-logic-tag {
  margin-bottom: 10px;
}

.group-footer {
  padding: 10px;
  background: var(--card-background);
  border-top: 1px solid var(--border-color);
  text-align: center;
}

.group-result-tag {
  font-weight: bold;
}

.add-group-btn {
  margin: 15px 0;
  text-align: center;
}

.strategy-preview {
  background: var(--card-background);
  padding: 15px;
  border-radius: 8px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
  max-height: 400px;
  overflow-y: auto;
  margin-bottom: 15px;
  border: 1px solid var(--border-color);
  color: var(--text-color);
}

.preview-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.template-library {
  display: flex;
  flex-direction: column;
  height: 70vh;
}

.template-filters {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
  padding: 15px;
  background: var(--card-background);
  border-radius: 8px;
  border: 1px solid var(--border-color);
}

.template-grid {
  flex: 1;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 15px;
  padding: 5px;
}

.template-card {
  cursor: pointer;
  transition: all 0.3s;
  padding: 15px;
  background: var(--card-background);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
}

.template-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border-color: #409eff;
}

.template-card.selected {
  border-color: #409eff;
  background: rgba(64, 158, 255, 0.05);
}

.template-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 10px;
}

.template-card-header h4 {
  margin: 0;
  font-size: 16px;
  color: var(--text-color);
  flex: 1;
}

.template-description {
  color: var(--text-secondary, #606266);
  font-size: 14px;
  margin: 10px 0;
  line-height: 1.5;
}

.template-stats {
  display: flex;
  gap: 15px;
  font-size: 12px;
  color: var(--text-secondary, #909399);
  margin: 10px 0;
}

.template-author {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--text-secondary, #909399);
  margin-top: 10px;
}

.template-filter {
  display: flex;
  gap: 15px;
  margin-bottom: 15px;
  padding: 10px;
  background: var(--card-background);
  border-radius: 8px;
}

.template-list {
  flex: 1;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 15px;
  padding: 5px;
}

.template-card {
  cursor: pointer;
  transition: all 0.3s;
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 8px;
  overflow: hidden;
}

.template-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.15);
}

.template-header {
  margin-bottom: 10px;
  padding: 15px 15px 0;
}

.template-header h3 {
  margin: 0 0 8px 0;
  font-size: 16px;
  color: var(--text-color);
}

.template-meta {
  display: flex;
  gap: 8px;
}

.template-desc {
  color: var(--text-secondary, #606266);
  font-size: 14px;
  margin: 10px 15px;
  flex: 1;
  line-height: 1.5;
}

.template-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  font-size: 12px;
  color: var(--text-secondary, #909399);
  margin: 10px 15px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.template-preview {
  background: var(--card-background);
  padding: 10px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 12px;
  white-space: pre-wrap;
  max-height: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  margin: 0 15px 10px;
  border: 1px solid var(--border-color);
}

.template-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 10px 15px;
  border-top: 1px solid var(--border-color);
}

.backtest-container {
  display: flex;
  flex-direction: column;
  height: 70vh;
}

.backtest-config {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
}

.backtest-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 15px 0;
  border-top: 1px solid var(--border-color);
  margin-top: 20px;
}

.generated-strategy {
  margin-top: 20px;
  padding: 15px;
  background: var(--card-background);
  border-radius: 8px;
}

.generated-strategy h3 {
  margin-top: 0;
  margin-bottom: 15px;
  color: var(--text-color);
}

.upload-actions {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}

.uploaded-data {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 1200px) {
  .editor-main {
    flex-direction: column;
  }
  
  .left-panel, .right-panel {
    width: 100%;
    margin-bottom: 15px;
  }
  
  .center-panel {
    order: -1;
    margin-bottom: 15px;
  }
}

@media (max-width: 768px) {
  .strategy-editor-container {
    padding: 10px;
  }
  
  .editor-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  
  .editor-header h2 {
    margin: 0;
  }
  
  .header-actions {
    width: 100%;
    justify-content: space-between;
  }
  
  .factor-config, .action-config {
    flex-direction: column;
    align-items: stretch;
  }
  
  .template-filter {
    flex-direction: column;
  }
}

.template-preview-dialog {
  width: 80%;
  max-width: 800px;
}

.template-preview-dialog .el-message-box__content {
  max-height: 60vh;
  overflow-y: auto;
}

.template-preview-dialog pre {
  white-space: pre-wrap;
  font-family: monospace;
  background: var(--card-background);
  padding: 15px;
  border-radius: 4px;
}

.backtest-dialog .el-dialog__body,
.template-dialog .el-dialog__body {
  padding: 20px;
}

.strategy-preview::-webkit-scrollbar,
.panel-tabs .el-tabs__content::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.strategy-preview::-webkit-scrollbar-track,
.panel-tabs .el-tabs__content::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.strategy-preview::-webkit-scrollbar-thumb,
.panel-tabs .el-tabs__content::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.strategy-preview::-webkit-scrollbar-thumb:hover,
.panel-tabs .el-tabs__content::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
.stats-cards {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  flex-wrap: wrap; /* 适配小屏幕 */
}

.stat-card {
  flex: 1;
  min-width: 180px;
  background: var(--card-background);
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  padding: 15px 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.stat-icon {
  font-size: 24px;
  color: #409eff; /* 可根据需求调整颜色 */
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-label {
  font-size: 14px;
  color: var(--text-secondary, #909399);
}

.stat-value {
  font-size: 16px;
  font-weight: 500;
  color: var(--text-color);
}

/* 面包屑导航样式 */

</style>