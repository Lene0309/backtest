<template>
  <div class="factors-container">
    <div class="header">
      <h1>因子库</h1>
    </div>


    <!-- 搜索和筛选 -->
    <div class="search-filter-section">
          <el-input
            v-model="filters.search"
        placeholder="请输入需要查询因子的ID、因子名称、英文名称、标签"
        style="width: 400px; margin-right: 16px;"
            clearable
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-select v-model="filters.type" placeholder="因子类型" style="width: 150px; margin-right: 16px;" clearable>
                  <el-option label="技术因子" value="技术因子" />
                  <el-option label="财务因子" value="财务因子" />
                </el-select>
      <el-select v-model="filters.frequency" placeholder="时间频率" style="width: 150px; margin-right: 16px;" clearable>
                  <el-option label="日频" value="日频" />
                  <el-option label="月频" value="月频" />
                  <el-option label="季频" value="季频" />
                </el-select>
      <el-select v-model="filters.scenario" placeholder="应用场景" style="width: 150px; margin-right: 16px;" clearable>
                  <el-option label="用户行为分析" value="用户行为分析" />
                  <el-option label="股票投资分析" value="股票投资分析" />
                  <el-option label="企业财务分析" value="企业财务分析" />
                  <el-option label="风险管理" value="风险管理" />
                </el-select>
      <el-checkbox v-model="filters.myFavorites">我收藏的</el-checkbox>
      <el-checkbox v-model="filters.myPreferred">我偏好的</el-checkbox>
        </div>

    <!-- 因子列表 -->
    <div class="factors-table-container">
      <div class="table-header">
        <div class="table-title">因子列表</div>
        <div class="table-actions" style="display:flex;align-items:center;gap:12px;">
          <el-select v-model="currentSceneName" filterable allow-create default-first-option placeholder="切换场景" style="width:220px;">
            <el-option v-for="s in sceneNameOptions" :key="s" :label="s" :value="s" />
          </el-select>
          <el-tag v-if="currentSceneName" type="info" size="small">当前场景：{{ currentSceneName }}</el-tag>
        </div>
      </div>
      
      <el-table :data="paginatedFactors" style="width: 100%" stripe>
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="因子" min-width="320">
          <template #default="scope">
            <div class="factor-name">
              <span class="factor-name-text" @click="viewFactorDetail(scope.row)">{{ scope.row.name }}</span>
              <el-icon 
                class="star-icon"
                :style="{ color: isFavoritedForCurrentScene(scope.row) ? '#f7ba2a' : '#c0c4cc' }"
                @click.stop="toggleFavorite(scope.row)"
                title="收藏到当前场景"
              ><Star /></el-icon>
              <div 
                class="heart-icon"
                :class="{ 'heart-active': isPreferred(scope.row) }"
                @click.stop="togglePreference(scope.row)"
                title="偏好因子"
              ></div>
            </div>
            
          </template>
        </el-table-column>
        <el-table-column prop="type" label="因子类型" width="120">
          <template #default="scope">
            <el-tag type="primary" size="small">{{ scope.row.type }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="frequency" label="时间频率" width="120">
          <template #default="scope">
            <el-tag type="success" size="small">{{ scope.row.frequency }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="scenario" label="应用场景" width="140">
          <template #default="scope">
            <el-tag v-if="scope.row.scenario" type="warning" size="small">{{ scope.row.scenario }}</el-tag>
            <el-tag v-else type="info" size="small">未设置</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="250" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'active' ? 'success' : 'info'" size="small">
              {{ scope.row.status === 'active' ? '已启用' : '未启用' }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button size="small" @click="editFactor(scope.row)">编辑</el-button>
                 
            <el-button size="small" type="danger" @click="deleteFactor(scope.row)">删除</el-button>
            </template>
        </el-table-column>
          </el-table>
          
          <!-- 分页组件 -->
          <div class="pagination-container">
            <el-pagination
              v-model:current-page="currentPage"
              v-model:page-size="pageSize"
              :page-sizes="[10, 20, 50, 100]"
              :total="totalFactors"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleSizeChange"
              @current-change="handleCurrentChange"
            />
          </div>
        </div>

    <!-- 因子详情弹窗 -->
    <FactorDetail
      v-model="showFactorDetail"
      :factor="selectedFactor"
      @edit="handleEditFactor"
      @use="handleUseFactor"
    />
  </div>
</template>

<script>
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Star } from '@element-plus/icons-vue'
import FactorDetail from '@/components/FactorDetail.vue'

export default {
  name: 'FactorSetting',
  components: {
    Search,
    Star,
    FactorDetail
  },
  setup() {
    const showCreateFactorDialog = ref(false)
    const showFactorDetail = ref(false)
    const selectedFactor = ref(null)
    const currentSceneName = ref('超跌反弹策略')
    const sceneNameOptions = ref([])
    const SCENE_NAMES_KEY = 'scenarioNames'
    const loadSceneNames = () => {
      try {
        const names = JSON.parse(localStorage.getItem(SCENE_NAMES_KEY) || '[]')
        sceneNameOptions.value = Array.isArray(names) ? names : []
        // 若默认场景不在列表，追加
        if (currentSceneName.value && !sceneNameOptions.value.includes(currentSceneName.value)) {
          sceneNameOptions.value.unshift(currentSceneName.value)
        }
      } catch {
        sceneNameOptions.value = [currentSceneName.value].filter(Boolean)
      }
    }
    loadSceneNames()
    const FAVORITES_KEY = 'sceneFavorites'
    const PREFERENCES_KEY = 'factorPreferences'
    const favoritesMap = ref({})
    const preferencesMap = ref({})
    
    const loadFavorites = () => {
      try { favoritesMap.value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '{}') } catch { favoritesMap.value = {} }
    }
    const saveFavorites = () => localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoritesMap.value))
    
    const loadPreferences = () => {
      try { preferencesMap.value = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}') } catch { preferencesMap.value = {} }
    }
    const savePreferences = () => localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferencesMap.value))
    
    const ensureSceneBucket = (map, scene) => { if (!map[scene]) map[scene] = [] }
    
    // 初始化收藏和偏好
    loadFavorites()
    loadPreferences()
    const isFavoritedForCurrentScene = (factor) => {
      const scene = currentSceneName.value
      if (!scene) return false
      ensureSceneBucket(favoritesMap.value, scene)
      // 兼容字符串或对象存储
      const list = favoritesMap.value[scene]
      return list.some(item => (typeof item === 'string' ? item === factor.name : item?.name === factor.name))
    }
    const getFactorLatex = (factor) => {
      const n = factor?.name || ''
      const dict = {
        '市盈率': '\\text{PE} = \\frac{\\text{股价}}{\\text{每股收益(EPS)}}',
        '市净率': '\\text{PB} = \\frac{\\text{股价}}{\\text{每股净资产(BVPS)}}',
        'ROE': '\\text{ROE} = \\frac{\\text{净利润}}{\\text{股东权益}}',
        '成交量': '\\text{VOL}_t',
        'MACD': '\\text{MACD} = \\text{EMA}_{12}(P) - \\text{EMA}_{26}(P)',
        'RSI': '\\text{RSI}_{14} = 100 - \\frac{100}{1 + RS}',
        '布林带': '\\text{BOLL} = MA_n \\pm k\\cdot \\sigma_n',
        'KDJ指标': '\\text{KDJ}: K,D,J \\text{由随机指标计算}',
        '成交量比率': '\\text{VR} = \\frac{\\sum V_+}{\\sum V_-}',
        '价格动量': '\\text{MOM}_{n} = P_t - P_{t-n}',
        '波动率': '\\sigma_n = \\sqrt{\\frac{1}{n}\\sum (r_t - \bar r)^2}',
        '毛利率': '\\text{毛利率} = \\frac{\\text{毛利}}{\\text{营业收入}}',
        '净利率': '\\text{净利率} = \\frac{\\text{净利润}}{\\text{营业收入}}',
        '资产负债率': '\\text{资产负债率} = \\frac{\\text{负债总额}}{\\text{资产总额}}',
        '流动比率': '\\text{流动比率} = \\frac{\\text{流动资产}}{\\text{流动负债}}',
        '速动比率': '\\text{速动比率} = \\frac{\\text{速动资产}}{\\text{流动负债}}',
        '存货周转率': '\\text{存货周转率} = \\frac{\\text{营业成本}}{\\text{平均存货}}'
      }
      // 英文/代号匹配
      const dict2 = {
        'PE_TTM': '\\text{PE}_{TTM} = \\frac{P}{EPS_{TTM}}',
        'PB': '\\text{PB} = \\frac{P}{BVPS}',
        'RSI_14': '\\text{RSI}_{14} = 100 - \\frac{100}{1 + RS}',
        'VOL_5': '\\overline{VOL}_5',
        'MKT_CAP': '\\text{MktCap} = \\text{Price} \\times \\text{Shares}',
        'RET_1M': '\\text{RET}_{1M} = \\frac{P_t}{P_{t-21}} - 1'
      }
      return dict[n] || dict2[n] || `\\text{${n}}`
    }
    const favoriteToCurrentScene = (factor) => {
      if (!currentSceneName.value) { ElMessage.warning('请先选择场景'); return }
      ensureSceneBucket(favoritesMap.value, currentSceneName.value)
      const list = favoritesMap.value[currentSceneName.value]
      const exists = list.some(item => (typeof item === 'string' ? item === factor.name : item?.name === factor.name))
      if (!exists) {
        list.push({ name: factor.name, formula: getFactorLatex(factor) })
        saveFavorites()
        ElMessage.success('已收藏到当前场景')
      } else {
        ElMessage.info('当前场景已收藏该因子')
      }
    }
    const toggleFavorite = (factor) => {
      if (!currentSceneName.value) { ElMessage.warning('请先选择场景'); return }
      ensureSceneBucket(favoritesMap.value, currentSceneName.value)
      const list = favoritesMap.value[currentSceneName.value]
      const idx = list.findIndex(item => (typeof item === 'string' ? item === factor.name : item?.name === factor.name))
      if (idx === -1) {
        list.push({ name: factor.name, formula: getFactorLatex(factor) })
        ElMessage.success('已收藏到当前场景')
      } else {
        list.splice(idx, 1)
        ElMessage.success('已取消收藏')
      }
      saveFavorites()
    }
    
    const isPreferred = (factor) => {
      return preferencesMap.value[factor.name] === true
    }
    
    const togglePreference = (factor) => {
      if (preferencesMap.value[factor.name]) {
        preferencesMap.value[factor.name] = false
        ElMessage.success('已取消偏好')
      } else {
        preferencesMap.value[factor.name] = true
        ElMessage.success('已设为偏好因子')
      }
      savePreferences()
    }
    
    // 分页相关
    const currentPage = ref(1)
    const pageSize = ref(10)

    const filters = reactive({
      search: '',
      type: '',
      frequency: '',
      scenario: '',
      myCreated: false,
      myFavorites: false,
      myPreferred: false
    })

    // 模拟因子数据
    const allFactors = ref([
      {
        id: 1,
        name: '访问次数001',
        description: '一段时间内用户的访问次数',
        type: '技术因子',
        frequency: '日频',
        scenario: '用户行为分析',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2025-04-18 14:13:58',
        isStarred: true,
        isPreferred: false
      },
      {
        id: 2,
        name: '停留时长',
        description: '用户在产品中的停留时长',
        type: '技术因子',
        frequency: '日频',
        scenario: '用户行为分析',
        sensitivity: 'core',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-10-08 12:32:48',
        isStarred: true,
        isPreferred: true
      },
      {
        id: 3,
        name: '转化率',
        description: '用户行为转化率指标',
        type: '技术因子',
        frequency: '日频',
        scenario: '用户行为分析',
        sensitivity: 'important',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-09-15 10:25:30',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 4,
        name: '市盈率',
        description: '股价与每股收益的比率',
        type: '财务因子',
        frequency: '月频',
        scenario: '股票投资分析',
        sensitivity: 'important',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-08-20 16:45:12',
        isStarred: false,
        isPreferred: true
      },
      {
        id: 5,
        name: '市净率',
        description: '股价与每股净资产的比率',
        type: '财务因子',
        frequency: '月频',
        scenario: '股票投资分析',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-07-10 09:15:45',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 6,
        name: 'ROE',
        description: '净资产收益率',
        type: '财务因子',
        frequency: '季频',
        scenario: '企业财务分析',
        sensitivity: 'core',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-06-25 14:30:20',
        isStarred: true,
        isPreferred: true
      },
      {
        id: 7,
        name: '成交量',
        description: '股票交易成交量',
        type: '技术因子',
        frequency: '日频',
        scenario: '股票投资分析',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-05-12 11:20:35',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 8,
        name: 'MACD',
        description: '移动平均收敛发散指标',
        type: '技术因子',
        frequency: '日频',
        scenario: '股票投资分析',
        sensitivity: 'important',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-04-08 13:40:18',
        isStarred: false,
        isPreferred: true
      },
      {
        id: 9,
        name: 'RSI',
        description: '相对强弱指数',
        type: '技术因子',
        frequency: '日频',
        scenario: '股票投资分析',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-03-15 15:25:42',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 10,
        name: '布林带',
        description: '布林带技术指标',
        type: '技术因子',
        frequency: '日频',
        scenario: '股票投资分析',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-02-28 10:50:30',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 11,
        name: 'KDJ指标',
        description: '随机指标KDJ',
        type: '技术因子',
        frequency: '日频',
        scenario: '股票投资分析',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-01-15 09:30:25',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 12,
        name: '成交量比率',
        description: '成交量与平均成交量的比率',
        type: '技术因子',
        frequency: '日频',
        scenario: '股票投资分析',
        sensitivity: 'important',
        status: 'active',
        creator: 'admin',
        updateTime: '2024-01-10 14:20:15',
        isStarred: false,
        isPreferred: true
      },
      {
        id: 13,
        name: '价格动量',
        description: '价格变化动量指标',
        type: '技术因子',
        frequency: '日频',
        scenario: '股票投资分析',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2023-12-25 16:45:30',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 14,
        name: '波动率',
        description: '价格波动率指标',
        type: '技术因子',
        frequency: '日频',
        scenario: '风险管理',
        sensitivity: 'important',
        status: 'active',
        creator: 'admin',
        updateTime: '2023-12-20 11:15:45',
        isStarred: false,
        isPreferred: true
      },
      {
        id: 15,
        name: '毛利率',
        description: '企业毛利率指标',
        type: '财务因子',
        frequency: '季频',
        scenario: '企业财务分析',
        sensitivity: 'important',
        status: 'active',
        creator: 'admin',
        updateTime: '2023-12-15 13:25:20',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 16,
        name: '净利率',
        description: '企业净利率指标',
        type: '财务因子',
        frequency: '季频',
        scenario: '企业财务分析',
        sensitivity: 'core',
        status: 'active',
        creator: 'admin',
        updateTime: '2023-12-10 10:35:18',
        isStarred: true,
        isPreferred: true
      },
      {
        id: 17,
        name: '资产负债率',
        description: '企业资产负债率指标',
        type: '财务因子',
        frequency: '季频',
        scenario: '风险管理',
        sensitivity: 'important',
        status: 'active',
        creator: 'admin',
        updateTime: '2023-12-05 15:40:22',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 18,
        name: '流动比率',
        description: '企业流动比率指标',
        type: '财务因子',
        frequency: '季频',
        scenario: '风险管理',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2023-11-30 12:50:35',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 19,
        name: '速动比率',
        description: '企业速动比率指标',
        type: '财务因子',
        frequency: '季频',
        scenario: '风险管理',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2023-11-25 09:20:40',
        isStarred: false,
        isPreferred: false
      },
      {
        id: 20,
        name: '存货周转率',
        description: '企业存货周转率指标',
        type: '财务因子',
        frequency: '季频',
        scenario: '企业财务分析',
        sensitivity: 'normal',
        status: 'active',
        creator: 'admin',
        updateTime: '2023-11-20 14:30:25',
        isStarred: false,
        isPreferred: false
      }
    ])

    // 计算属性
    const filteredFactors = computed(() => {
      let factors = allFactors.value.filter(factor => {
        // 搜索筛选
    const searchMatch = !filters.search ||
      factor.name.toLowerCase().includes(filters.search.toLowerCase()) ||
          factor.description.toLowerCase().includes(filters.search.toLowerCase()) ||
          factor.id.toString().includes(filters.search)

    // 类型筛选
    const typeMatch = !filters.type || factor.type === filters.type

    // 频率筛选
    const frequencyMatch = !filters.frequency || factor.frequency === filters.frequency

    // 应用场景筛选
    const scenarioMatch = !filters.scenario || factor.scenario === filters.scenario

        // 我创建的筛选
        const createdMatch = !filters.myCreated || factor.creator === 'admin'

        // 我收藏的筛选
        const favoritesMatch = !filters.myFavorites || factor.isStarred

        // 我偏好的筛选
        const preferredMatch = !filters.myPreferred || preferencesMap.value[factor.name] === true

        return searchMatch && typeMatch && frequencyMatch && scenarioMatch && createdMatch && favoritesMatch && preferredMatch
      })
      
      // 排序：偏好因子且在当前场景已收藏的优先显示
      factors.sort((a, b) => {
        const aPreferred = preferencesMap.value[a.name] === true
        const bPreferred = preferencesMap.value[b.name] === true
        const aFavorited = isFavoritedForCurrentScene(a)
        const bFavorited = isFavoritedForCurrentScene(b)
        
        // 偏好且收藏的排在最前面
        if (aPreferred && aFavorited && !(bPreferred && bFavorited)) return -1
        if (bPreferred && bFavorited && !(aPreferred && aFavorited)) return 1
        
        // 偏好因子排在前面
        if (aPreferred && !bPreferred) return -1
        if (bPreferred && !aPreferred) return 1
        
        // 收藏因子排在前面
        if (aFavorited && !bFavorited) return -1
        if (bFavorited && !aFavorited) return 1
        
        return 0
      })
      
      return factors
    })

    // 分页计算属性
    const paginatedFactors = computed(() => {
      const start = (currentPage.value - 1) * pageSize.value
      const end = start + pageSize.value
      return filteredFactors.value.slice(start, end)
    })

    const totalFactors = computed(() => filteredFactors.value.length)

    const stats = reactive({
      totalFactor: allFactors.value.length,
      customFactor: allFactors.value.filter(f => f.isStarred).length,
      activeUse: 956,
      avgScore: 4.4
    })

    // 方法

    const editFactor = (factor) => {
      ElMessage.info(`编辑因子: ${factor.name}`)
    }

    const toggleFactorStatus = (factor) => {
      factor.status = factor.status === 'active' ? 'inactive' : 'active'
      ElMessage.success(`因子已${factor.status === 'active' ? '启用' : '停用'}`)
    }

    const deleteFactor = async (factor) => {
      try {
        await ElMessageBox.confirm(`确认删除因子 "${factor.name}"?`, '警告', {
          confirmButtonText: '确认',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const index = allFactors.value.findIndex(f => f.id === factor.id)
        if (index > -1) {
          allFactors.value.splice(index, 1)
          ElMessage.success('删除成功')
        }
      } catch {
        // 用户取消
      }
    }

    const viewFactorDetail = (factor) => {
      selectedFactor.value = factor
      showFactorDetail.value = true
    }

    const handleEditFactor = (factor) => {
      ElMessage.info(`编辑因子: ${factor.name}`)
      // 这里可以跳转到编辑页面或打开编辑弹窗
    }

    const handleUseFactor = (factor) => {
      ElMessage.success(`已选择因子: ${factor.name}`)
      // 这里可以将因子添加到策略中
    }

    // 分页事件处理
    const handleSizeChange = (val) => {
      pageSize.value = val
      currentPage.value = 1
    }

    const handleCurrentChange = (val) => {
      currentPage.value = val
    }

    return {
      showCreateFactorDialog,
      showFactorDetail,
      selectedFactor,
      currentSceneName,
      sceneNameOptions,
      isFavoritedForCurrentScene,
      favoriteToCurrentScene,
      toggleFavorite,
      isPreferred,
      togglePreference,
      getFactorLatex,
      currentPage,
      pageSize,
      filters,
      filteredFactors,
      paginatedFactors,
      totalFactors,
      stats,
      editFactor,
      toggleFactorStatus,
      deleteFactor,
      viewFactorDetail,
      handleEditFactor,
      handleUseFactor,
      handleSizeChange,
      handleCurrentChange
    }
  }
}
</script>

<style scoped>
.factors-container {
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
  background: var(--background-color);
}

/* 白底黑字，蓝白调主题 */
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  background: var(--card-background);
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.header h1 {
  margin: 0;
  color: var(--text-color);
  font-size: 24px;
  font-weight: 600;
}





.stats-cards {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.stat-card {
  background: var(--card-background);
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  padding: 15px 20px;
  flex: 1;
  min-width: 180px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.stat-title {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.stat-value {
  font-size: 20px;
  font-weight: 500;
  color: var(--text-color);
}

.search-filter-section {
  margin-bottom: 20px;
  padding: 20px;
  background: var(--card-background);
  border-radius: 8px;
  border: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.factors-table-container {
  background: var(--card-background);
  border-radius: 8px;
  border: 1px solid var(--border-color);
  overflow: hidden; /* 抑制表格内容导致的观察器抖动 */
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid var(--border-color);
  background: var(--card-background);
}

.table-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
}

.factor-name {
  display: flex;
  align-items: center;
  gap: 8px;
}

.factor-name-text {
  color: var(--primary-color);
  cursor: pointer;
  text-decoration: none;
  transition: color 0.3s;
}

.factor-name-text:hover {
  color: var(--primary-color);
  text-decoration: underline;
}

.star-icon {
  color: #f7ba2a;
  font-size: 14px;
  cursor: pointer;
  transition: color 0.3s;
}

.heart-icon {
  cursor: pointer;
  transition: all 0.3s;
  margin-left: 8px;
  width: 14px;
  height: 14px;
  position: relative;
  display: inline-block;
}

.heart-icon::before {
  content: '';
  position: absolute;
  width: 8px;
  height: 8px;
  background: transparent;
  border: 1px solid #ff4757;
  border-radius: 50%;
  top: 2px;
  left: 3px;
}

.heart-icon::after {
  content: '';
  position: absolute;
  width: 8px;
  height: 8px;
  background: transparent;
  border: 1px solid #ff4757;
  border-radius: 50%;
  top: 2px;
  right: 3px;
}

.heart-icon::before {
  transform: rotate(-45deg);
  transform-origin: 50% 50%;
}

.heart-icon::after {
  transform: rotate(45deg);
  transform-origin: 50% 50%;
}

.heart-icon.heart-active::before,
.heart-icon.heart-active::after {
  background: #ff4757;
  border-color: #ff4757;
}

.heart-icon:hover {
  transform: scale(1.1);
}

.star-icon:hover,
.heart-icon:hover {
  transform: scale(1.1);
}

/* 表格样式 - 深色主题 */
.el-table {
  width: 100% !important;
  border-radius: 8px;
  overflow: hidden; /* 防止滚动条与尺寸变动触发 ResizeObserver 抖动 */
  background: var(--card-background) !important;
}

/* 强制隐藏表格 body 包裹层的溢出，减少 ResizeObserver 重复通知 */
.el-table__body-wrapper {
  overflow: hidden !important;
}

.el-table th {
  background: var(--card-background) !important;
  color: var(--text-color) !important;
  font-weight: 600 !important;
  font-size: 14px !important;
  border-bottom: 1px solid var(--border-color) !important;
}

.el-table td {
  color: var(--text-color) !important;
  font-size: 14px !important;
  border-bottom: 1px solid var(--border-color) !important;
  background: var(--card-background) !important;
}

.el-table--striped .el-table__body tr.el-table__row--striped td {
  background: var(--menu-bar-hover-bg) !important;
}

.el-table__body tr:hover > td {
  background: var(--menu-bar-hover-bg) !important;
}

/* 标签样式 */
.el-tag {
  border-radius: 3px;
  font-size: 12px;
  font-weight: 500;
  border: none;
}

.el-tag--success {
  background: #f6ffed;
  color: #52c41a;
  border: 1px solid #b7eb8f;
}

.el-tag--warning {
  background: #fffbe6;
  color: #faad14;
  border: 1px solid #ffe58f;
}

.el-tag--danger {
  background: #fff2f0;
  color: #ff4d4f;
  border: 1px solid #ffccc7;
}

.el-tag--info {
  background: var(--card-background);
  color: var(--text-secondary);
  border: 1px solid var(--border-color);
}

@media (max-width: 768px) {
  .search-filter-section {
    flex-direction: column;
    align-items: stretch;
  }
  
  .search-filter-section .el-input,
  .search-filter-section .el-select {
    width: 100% !important;
    margin-right: 0 !important;
    margin-bottom: 8px;
  }
  
  .table-header {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
}

.pagination-container {
  display: flex;
  justify-content: center;
  padding: 20px 0;
  background: var(--card-background);
  border-top: 1px solid var(--border-color);
}
</style>