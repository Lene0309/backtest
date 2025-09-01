<template>
    <div class="backtest-container">
      <div class="header">
        <h1>回测执行</h1>
        <el-button @click="$router.go(-1)" icon="ArrowLeft">返回</el-button>
      </div>
  
      <div class="backtest-content">
        <!-- 左侧回测参数配置 -->
        <div class="left-panel">
          <el-card class="config-card">
            <template #header>
              <span>回测参数配置</span>
            </template>
            
            <el-form :model="backtestParams" label-width="120px" ref="paramsForm">
              <el-form-item label="回测名称" prop="name"
                :rules="[{ required: true, message: '请输入回测名称', trigger: 'blur' }]">
                <el-input v-model="backtestParams.name" placeholder="请输入回测名称" />
              </el-form-item>
              
              <el-form-item label="选择策略" prop="strategyId"
                :rules="[{ required: true, message: '请选择策略', trigger: 'change' }]">
                <el-select 
                  v-model="backtestParams.strategyId" 
                  placeholder="请选择策略"
                  style="width: 100%"
                  @change="onStrategyChange"
                >
                  <el-option
                    v-for="strategy in availableStrategies"
                    :key="strategy.id"
                    :label="strategy.name"
                    :value="strategy.id"
                  />
                </el-select>
              </el-form-item>
              
              <el-form-item label="初始资金" prop="initialCapital" 
                :rules="[{ required: true, message: '请输入初始资金', trigger: 'blur' },
                        { type: 'number', min: 1000, message: '初始资金不能小于1000', trigger: 'blur' }]">
                <el-input-number 
                  v-model="backtestParams.initialCapital" 
                  :min="1000" 
                  :step="1000"
                  style="width: 100%"
                  placeholder="初始资金"
                />
              </el-form-item>
              
              <el-form-item label="交易手续费" required>
                <el-row :gutter="10">
                  <el-col :span="12">
                    <el-select v-model="backtestParams.feeType" style="width: 100%">
                      <el-option label="比例" value="percentage" />
                      <el-option label="固定值" value="fixed" />
                    </el-select>
                  </el-col>
                  <el-col :span="12">
                    <el-input-number 
                      v-model="backtestParams.feeValue" 
                      :min="0" 
                      :max="backtestParams.feeType === 'percentage' ? 100 : 10000"
                      style="width: 100%"
                      :placeholder="backtestParams.feeType === 'percentage' ? '手续费率%' : '手续费金额'"
                    />
                  </el-col>
                </el-row>
              </el-form-item>
              
              <el-form-item label="滑点设置">
                <el-input-number 
                  v-model="backtestParams.slippage" 
                  :min="0" 
                  :max="100"
                  style="width: 100%"
                  placeholder="滑点百分比"
                />
              </el-form-item>
              
              <el-form-item label="回测时间范围" prop="dateRange"
                :rules="[{ required: true, message: '请选择回测时间范围', trigger: 'change' }]">
                <el-date-picker
                  v-model="backtestParams.dateRange"
                  type="daterange"
                  range-separator="至"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  style="width: 100%"
                  :disabled-date="disabledDate"
                />
              </el-form-item>
              
              <el-form-item label="回测粒度" prop="granularity"
                :rules="[{ required: true, message: '请选择回测粒度', trigger: 'change' }]">
                <el-select v-model="backtestParams.granularity" style="width: 100%">
                  <el-option label="1分钟" value="1m" />
                  <el-option label="5分钟" value="5m" />
                  <el-option label="10分钟" value="10m" />
                  <el-option label="1天" value="1d" />
                  <el-option label="1周" value="1w" />
                  <el-option label="1月" value="1M" />
                </el-select>
              </el-form-item>
              
              <el-form-item label="单次回测频率">
                <el-select v-model="backtestParams.rebalanceFreq" style="width: 100%">
                  <el-option label="每日" value="daily" />
                  <el-option label="每周" value="weekly" />
                  <el-option label="每月" value="monthly" />
                </el-select>
              </el-form-item>
              
              <el-form-item>
                <el-button 
                  type="primary" 
                  @click="validateAndStartBacktest" 
                  :loading="isBacktesting"
                  style="width: 100%"
                >
                  {{ isBacktesting ? '回测中...' : '开始回测' }}
                </el-button>
              </el-form-item>
            </el-form>
          </el-card>
          
          <!-- 策略信息 -->
          <el-card class="strategy-card">
            <template #header>
              <span>当前策略</span>
            </template>
            
            <div v-if="currentStrategy" class="strategy-info">
              <h4>{{ currentStrategy.name }}</h4>
              <p>{{ currentStrategy.description }}</p>
              <el-tag>{{ currentStrategy.type }}</el-tag>
              <div class="factor-validity">
                <p>因子时间有效性：</p>
                <el-tag :type="factorValidity.valid ? 'success' : 'danger'">
                  {{ factorValidity.valid ? '有效' : '无效' }}
                </el-tag>
                <p v-if="!factorValidity.valid" class="error-msg">{{ factorValidity.message }}</p>
              </div>
            </div>
            
            <el-empty v-else description="暂无策略配置" />
          </el-card>
        </div>
  
        <!-- 右侧回测进度 -->
        <div class="right-panel">
          <el-card class="result-card">
            <template #header>
              <span>回测进度</span>
            </template>
            
            <div v-if="isBacktesting" class="backtest-progress">
              <el-progress 
                :percentage="backtestProgress" 
                :status="backtestProgress === 100 ? 'success' : ''"
              />
              <p class="progress-text">{{ progressText }}</p>
              
              <div v-if="backtestProgress === 100" class="progress-complete">
                <el-icon class="success-icon"><CircleCheck /></el-icon>
                <p>回测完成！</p>
                <el-button type="primary" @click="viewBacktestResult">查看结果</el-button>
              </div>
            </div>
            
            <el-empty v-else description="请先执行回测" />
          </el-card>
        </div>
      </div>
    </div>
  </template>
  
  <script>
  import { ref, reactive, onMounted } from 'vue'
  import { ElMessage } from 'element-plus'
  import { useRouter } from 'vue-router'
  
  export default {
    name: 'BacktestExecute',
    setup() {
      const router = useRouter()
      const isBacktesting = ref(false)
      const backtestProgress = ref(0)
      const progressText = ref('准备开始回测...')
      const paramsForm = ref(null)
      
      // Available strategies
      const availableStrategies = ref([
        { id: '1', name: '均线策略', description: '5日均线上穿20日均线买入' },
        { id: '2', name: 'RSI策略', description: 'RSI低于30买入，高于70卖出' },
        { id: '3', name: '动量策略', description: '过去20日涨幅大于10%买入' },
        { id: '4', name: '超跌反弹策略', description: '股价大幅下跌后寻找反弹机会' },
        { id: '5', name: '布林带策略', description: '价格触及布林带下轨买入，上轨卖出' },
        { id: '6', name: 'MACD策略', description: 'MACD金叉买入，死叉卖出' }
      ])
      
      // Backtest parameters
      const backtestParams = reactive({
        name: '',
        strategyId: '',
        initialCapital: 100000,
        feeType: 'percentage',
        feeValue: 0.1,
        slippage: 0.1,
        dateRange: [new Date('2024-01-01'), new Date('2024-01-31')],
        granularity: '1d',
        rebalanceFreq: 'daily'
      })
      
      // Current strategy
      const currentStrategy = ref({
        name: '超跌反弹策略',
        description: '当5日涨跌幅小于-10%且RSI小于30时买入',
        type: '信号驱动',
        factors: [
          { name: '5日涨跌幅', frequency: ['1d', '1w', '1M'] },
          { name: 'RSI', frequency: ['1d', '1w', '1M', '1m', '5m', '10m'] }
        ]
      })
      
      // Factor validity
      const factorValidity = reactive({
        valid: true,
        message: ''
      })
      
      // Mock daily data function
      const mockDailyData = (startDate, endDate) => {
        const data = []
        const start = new Date(startDate)
        const end = new Date(endDate)
        let current = new Date(start)
        
        while (current <= end) {
          // Skip weekends
          if (current.getDay() > 0 && current.getDay() < 6) {
            data.push({
              timestamp: current.toISOString(),
              open: Math.random() * 100 + 10,
              high: Math.random() * 100 + 10,
              low: Math.random() * 100 + 10,
              close: Math.random() * 100 + 10,
              volume: Math.floor(Math.random() * 10000)
            })
          }
          current.setDate(current.getDate() + 1)
        }
        
        return data
      }
      
      // Generate minute data
      const generateMinuteData = (startDate, endDate, granularity) => {
        const data = []
        const start = new Date(startDate)
        const end = new Date(endDate)
        
        let step = 1
        if (granularity === '5m') step = 5
        if (granularity === '10m') step = 10
        
        let current = new Date(start)
        
        while (current <= end) {
          const day = current.getDay()
          
          if (day > 0 && day < 6) {
            for (let hour = 9; hour <= 15; hour++) {
              if (hour === 11 || hour === 12 || hour < 9 || hour > 15) continue
              
              const startMinute = hour === 9 ? 30 : 0
              const endMinute = hour === 15 ? 0 : (hour === 11 ? 30 : 59)
              
              for (let minute = startMinute; minute <= endMinute; minute += step) {
                if (hour === 11 && minute > 30) break
                if (hour === 15 && minute > 0) break
                
                const time = new Date(current)
                time.setHours(hour, minute, 0, 0)
                
                if (time > end) break
                
                data.push({
                  timestamp: time.toISOString(),
                  open: Math.random() * 100 + 10,
                  high: Math.random() * 100 + 10,
                  low: Math.random() * 100 + 10,
                  close: Math.random() * 100 + 10,
                  volume: Math.floor(Math.random() * 10000)
                })
              }
            }
          }
          
          current.setDate(current.getDate() + 1)
          current.setHours(0, 0, 0, 0)
        }
        
        return data
      }
      
      // Check factor validity
      const checkFactorValidity = () => {
        const selectedGranularity = backtestParams.granularity
        let valid = true
        let message = ''
        
        for (const factor of currentStrategy.value.factors) {
          if (!factor.frequency.includes(selectedGranularity)) {
            valid = false
            message = `因子"${factor.name}"不支持${selectedGranularity}粒度`
            break
          }
        }
        
        factorValidity.valid = valid
        factorValidity.message = message
        
        return valid
      }
      
      // Strategy change handler
      const onStrategyChange = (strategyId) => {
        const selectedStrategy = availableStrategies.value.find(s => s.id === strategyId)
        if (selectedStrategy) {
          currentStrategy.value = {
            name: selectedStrategy.name,
            description: selectedStrategy.description,
            type: '信号驱动',
            factors: [
              { name: '5日涨跌幅', frequency: ['1d', '1w', '1M'] },
              { name: 'RSI', frequency: ['1d', '1w', '1M', '1m', '5m', '10m'] }
            ]
          }
        }
      }
      
      // Disable future dates
      const disabledDate = (time) => {
        return time.getTime() > Date.now()
      }
      
      // Validate and start backtest
      const validateAndStartBacktest = async () => {
        try {
          await paramsForm.value.validate()
          
          // 简化验证逻辑，直接开始回测
          startBacktest()
        } catch (error) {
          console.error('参数验证失败:', error)
        }
      }
      
      // Start backtest
      const startBacktest = async () => {
        try {
          isBacktesting.value = true
          backtestProgress.value = 0
          progressText.value = '正在初始化回测环境...'
          
          const [startDate, endDate] = backtestParams.dateRange
          let historicalData = []
          
          if (['1m', '5m', '10m'].includes(backtestParams.granularity)) {
            progressText.value = '正在加载分钟级历史数据...'
            historicalData = generateMinuteData(startDate, endDate, backtestParams.granularity)
          } else {
            progressText.value = '正在加载日线历史数据...'
            historicalData = mockDailyData(startDate, endDate)
          }
          
          const totalSteps = historicalData.length
          let currentStep = 0
          
          const progressInterval = setInterval(() => {
            if (currentStep < totalSteps) {
              const progress = Math.min(100, (currentStep / totalSteps) * 100)
              backtestProgress.value = Math.floor(progress)
              
              if (progress < 30) {
                progressText.value = '正在加载历史数据...'
              } else if (progress < 60) {
                progressText.value = '正在执行策略逻辑...'
              } else if (progress < 90) {
                progressText.value = '正在计算风险指标...'
              } else {
                progressText.value = '正在生成回测报告...'
              }
              
              currentStep++
            } else {
              clearInterval(progressInterval)
              backtestProgress.value = 100
              progressText.value = '回测完成！'
              
              // 保存回测记录到localStorage
              const backtestRecord = {
                id: Date.now().toString(),
                name: backtestParams.name || '未命名回测',
                strategyName: currentStrategy.value?.name || '未命名策略',
                strategyId: backtestParams.strategyId || '1',
                startDate: backtestParams.dateRange?.[0] ? new Date(backtestParams.dateRange[0]) : new Date(),
                endDate: backtestParams.dateRange?.[1] ? new Date(backtestParams.dateRange[1]) : new Date(),
                granularity: backtestParams.granularity || '1d',
                status: 'completed',
                createdAt: new Date(),
                isStarred: false
              }
              
              // 获取现有的回测记录
              const existingRecords = JSON.parse(localStorage.getItem('backtestRecords') || '[]')
              existingRecords.unshift(backtestRecord)
              localStorage.setItem('backtestRecords', JSON.stringify(existingRecords))
              
              ElMessage.success('回测完成！记录已保存')
            }
          }, 50)
        } catch (error) {
          console.error('回测执行失败:', error)
          ElMessage.error('回测执行失败: ' + error.message)
          isBacktesting.value = false
        }
      }
      
      // View backtest result
      const viewBacktestResult = () => {
        // 在实际应用中，这里应该保存回测结果并获取ID
        const backtestId = Date.now().toString()
        router.push({ name: 'Report', params: { id: backtestId } })
      }
      
      onMounted(() => {
        // 从 localStorage 读取从 StrategyEdit 传递过来的回测数据
        const backtestDataStr = localStorage.getItem('backtestData')
        if (backtestDataStr) {
          try {
            const backtestData = JSON.parse(backtestDataStr)
            
            // 更新回测参数
            if (backtestData.name) {
              backtestParams.name = backtestData.name
            }
            if (backtestData.dateRange) {
              backtestParams.dateRange = backtestData.dateRange
            }
            if (backtestData.initialCapital) {
              backtestParams.initialCapital = backtestData.initialCapital
            }
            if (backtestData.commission) {
              backtestParams.feeValue = backtestData.commission * 100 // 转换为百分比
            }
            
            // 更新当前策略信息
            if (backtestData.strategyParams) {
              currentStrategy.value = {
                name: backtestData.strategyParams.name || '未命名策略',
                description: backtestData.strategyParams.description || '无描述',
                type: backtestData.strategyParams.type || '选股策略',
                factors: backtestData.logicBlocks ? backtestData.logicBlocks.filter(block => block.type === 'factor') : []
              }
            }
            
            console.log('已加载回测数据:', backtestData)
          } catch (error) {
            console.error('解析回测数据失败:', error)
            ElMessage.error('加载回测数据失败')
          }
        }
        
        checkFactorValidity()
      })
      
      return {
        isBacktesting,
        backtestProgress,
        progressText,
        backtestParams,
        currentStrategy,
        factorValidity,
        paramsForm,
        disabledDate,
        validateAndStartBacktest,
        viewBacktestResult,
        availableStrategies,
        onStrategyChange
      }
    }
  }
  </script>
  
  <style scoped>
  .backtest-container {
    padding: 20px;
    height: calc(100vh - 40px);
    display: flex;
    flex-direction: column;
  }
  
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }
  
  .header h1 {
    margin: 0;
    color: #303133;
  }
  
  .backtest-content {
    display: flex;
    gap: 20px;
    flex: 1;
    min-height: 0;
  }
  
  .left-panel {
    width: 400px;
    flex-shrink: 0;
  }
  
  .right-panel {
    flex: 1;
    min-width: 0;
  }
  
  .config-card, .strategy-card, .result-card {
    margin-bottom: 20px;
    height: 100%;
  }
  
  .strategy-info {
    padding: 10px;
  }
  
  .strategy-info h4 {
    margin: 0 0 10px 0;
    color: #303133;
  }
  
  .strategy-info p {
    color: #606266;
    margin: 10px 0;
    line-height: 1.5;
  }
  
  .factor-validity {
    margin-top: 15px;
    padding-top: 15px;
    border-top: 1px solid #eee;
  }
  
  .error-msg {
    color: #f56c6c;
    font-size: 12px;
    margin-top: 5px;
  }
  
  .backtest-progress {
    padding: 20px;
    text-align: center;
  }
  
  .progress-text {
    margin: 20px 0;
    color: #606266;
  }
  
  .progress-complete {
    margin-top: 30px;
  }
  
  .success-icon {
    font-size: 48px;
    color: #67c23a;
    margin-bottom: 16px;
  }
  
  .progress-complete p {
    margin: 16px 0;
    color: #67c23a;
    font-size: 18px;
  }
  </style>