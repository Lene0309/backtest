<template>
  <div class="scenarios-management">
    <!-- 头部区域 -->
    <div class="management-header">
      <div class="header-content">
        <h1 class="header-title">场景管理</h1>
      </div>
      <el-button 
        type="primary" 
        class="create-button"
        @click="handleCreate"
      >
        <el-icon><Plus /></el-icon>
        创建场景
      </el-button>
    </div>

    <!-- 场景列表（页面内不再有左侧导航，由全局侧栏负责） -->
    <div class="table-header">
      <h2 class="table-title">场景</h2>
      <div class="filter-section">
        <!-- 场景类型筛选 -->
        <el-select
          v-model="selectedType"
          placeholder="选择场景类型"
          class="type-filter"
          clearable
        >
          <el-option
            v-for="type in scenarioTypes"
            :key="type.value"
            :label="type.label"
            :value="type.value"
          />
        </el-select>
        
        <el-input
          v-model="filterKeyword"
          placeholder="搜索名称/描述/类型"
          class="search-input"
          clearable
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>
    </div>

    <div class="keyword-filter" v-if="keywordOptions.length">
      <div class="keyword-filter-label">关键词筛选:</div>
      <div class="keyword-chips">
        <el-check-tag
          v-for="kw in keywordOptions"
          :key="kw"
          :checked="selectedKeywords.includes(kw)"
          @change="toggleKeyword(kw)"
        >{{ kw }}</el-check-tag>
      </div>
    </div>

    <div class="scenario-table-container">
      <el-table :data="paginatedScenarios" style="width: 100%" height="560">
        <el-table-column label="场景名称" min-width="240">
          <template #default="scope">
            <div>
              <div style="font-weight: 600;">{{ scope.row.name }}</div>
              <div class="row-desc">{{ scope.row.description }}</div>
              <div class="row-tags">
                <el-tag v-for="tag in scope.row.keywords" :key="tag" size="small" effect="plain">{{ tag }}</el-tag>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="120" />
        <el-table-column label="状态" width="100">
          <template #default="scope">
            <span class="status-badge" :class="'status-' + scope.row.status"></span>
            {{ scope.row.statusText }}
          </template>
        </el-table-column>
        <el-table-column prop="dataSource" label="数据源" width="120" />
        <el-table-column label="最后修改" width="120" prop="lastModified" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="scope">
            <div class="action-buttons">
              <el-icon class="action-icon" @click="viewScenario(scope.row.id)"><View /></el-icon>
              <el-dropdown trigger="click" @command="handleAction($event, scope.row.id)">
                <el-icon class="action-icon"><MoreFilled /></el-icon>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="edit">
                      <el-icon><Edit /></el-icon>编辑
                    </el-dropdown-item>
                    <el-dropdown-item command="duplicate">
                      <el-icon><CopyDocument /></el-icon>复制
                    </el-dropdown-item>
                    <el-dropdown-item command="delete" divided>
                      <el-icon><Delete /></el-icon>删除
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页组件 -->
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="totalScenarios"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 创建/编辑场景对话框 -->
    <el-dialog
      v-model="showEditDialog"
      :title="isEditMode ? '编辑场景' : '创建新场景'"
      width="600px"
      class="scenario-dialog"
      @close="resetForm"
    >
      <el-form
        :model="currentScenario"
        :rules="rules"
        ref="scenarioForm"
        label-width="100px"
        label-position="top"
        @submit.prevent="saveScenario"
      >
        <el-form-item label="场景名称" prop="name">
          <el-input
            v-model="currentScenario.name"
            placeholder="请输入场景名称"
            class="dialog-input"
          />
        </el-form-item>
        
        <el-form-item label="场景描述" prop="description">
          <el-input
            v-model="currentScenario.description"
            type="textarea"
            :rows="3"
            placeholder="请输入场景描述"
            class="dialog-textarea"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
        
        <el-form-item label="场景类型" prop="type">
          <el-select
            v-model="currentScenario.type"
            placeholder="请选择场景类型"
            class="dialog-select"
          >
            <el-option
              v-for="type in scenarioTypes"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>
        </el-form-item>
        
        <el-form-item label="场景图标">
          <el-upload
            class="avatar-uploader"
            action="#"
            :show-file-list="false"
            :before-upload="beforeAvatarUpload"
            :http-request="handleAvatarUpload"
          >
            <img v-if="currentScenario.avatar" :src="currentScenario.avatar" class="avatar" />
            <div v-else class="avatar-uploader-placeholder">
              <el-icon><Plus /></el-icon>
              <span>上传图标</span>
            </div>
          </el-upload>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="showEditDialog = false">取消</el-button>
          <el-button type="primary" @click="saveScenario">
            {{ isEditMode ? '更新场景' : '创建场景' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Plus,
  MoreFilled,
  Edit,
  CopyDocument,
  Delete,
  View,
  Search
} from '@element-plus/icons-vue'

export default {
  name: 'ScenariosManagement',
  components: {
    Plus,
    MoreFilled,
    Edit,
    CopyDocument,
    Delete,
    View,
    Search
  },
  setup() {
    const router = useRouter()
    const showEditDialog = ref(false)
    const isEditMode = ref(false)
    const scenarioForm = ref(null)
    const filterKeyword = ref('')
    const selectedKeywords = ref([])
    const selectedType = ref('')
    const factorFilter = ref('')
    const activePane = ref('scenes')
    
    // 分页相关
    const currentPage = ref(1)
    const pageSize = ref(10)
    
    // 当前编辑的场景
    const currentScenario = reactive({
      id: null,
      name: '',
      description: '',
      type: '',
      avatar: '',
      dataSource: '',
      status: 'running',
      recordCount: 0
    })
    
    // 表单验证规则
    const rules = {
      name: [
        { required: true, message: '请输入场景名称', trigger: 'blur' },
        { max: 50, message: '长度不超过50个字符', trigger: 'blur' }
      ],
      description: [
        { required: true, message: '请输入场景描述', trigger: 'blur' },
        { max: 200, message: '长度不超过200个字符', trigger: 'blur' }
      ],
      type: [
        { required: true, message: '请选择场景类型', trigger: 'change' }
      ]
    }
    
    // 场景类型选项
    const scenarioTypes = [
      { value: '选股策略', label: '选股策略' },
      { value: '价值投资', label: '价值投资' },
      { value: '动量策略', label: '动量策略' },
      { value: '行业轮动', label: '行业轮动' },
      { value: 'ST交易', label: 'ST交易' },
      { value: '套利场景', label: '套利场景' },
      { value: '量化因子', label: '量化因子' },
      { value: '宏观对冲', label: '宏观对冲' }
    ]
    
    // 场景数据（附带关键词）
    const scenarios = ref([
      {
        id: 1,
        name: '科技股选股场景',
        description: '基于技术指标分析的科技股选股策略',
        type: '选股策略',
        avatar: 'https://img.icons8.com/color/96/000000/stock.png',
        status: 'running',
        statusText: '运行中',
        dataSource: '默认数据',
        recordCount: 2500,
        lastModified: '2024-01-20',
        createTime: new Date('2024-01-20'),
        keywords: ['科技', '选股', '技术指标']
      },
      {
        id: 2,
        name: '价值投资场景',
        description: '长期价值投资策略，关注低估值高质量股票',
        type: '价值投资',
        avatar: 'https://img.icons8.com/color/96/000000/investment.png',
        status: 'running',
        statusText: '运行中',
        dataSource: '自定义数据',
        recordCount: 1800,
        lastModified: '2024-01-18',
        createTime: new Date('2024-01-18'),
        keywords: ['价值', '长期']
      },
      {
        id: 3,
        name: '动量交易场景',
        description: '基于价格动量的短期交易策略',
        type: '动量策略',
        avatar: 'https://img.icons8.com/color/96/000000/trend.png',
        status: 'error',
        statusText: '错误',
        dataSource: '自定义数据',
        recordCount: 0,
        lastModified: '2024-01-19',
        createTime: new Date('2024-01-19'),
        keywords: ['动量', '短期', '技术']
      },
      {
        id: 4,
        name: '超跌反弹策略',
        description: '基于技术指标的股票超跌反弹策略，捕捉市场超跌机会',
        type: '选股',
        avatar: 'https://img.icons8.com/color/96/000000/stock.png',
        status: 'running',
        statusText: '运行中',
        dataSource: '默认数据',
        recordCount: 1200,
        lastModified: '2024-01-15',
        createTime: new Date('2024-01-15'),
        keywords: ['反弹', '技术', '风险']
      },
      {
        id: 5,
        name: '行业轮动策略',
        description: '根据经济周期进行行业轮动配置，优化资产配置',
        type: '行业轮动',
        avatar: 'https://img.icons8.com/color/96/000000/cycle.png',
        status: 'running',
        statusText: '运行中',
        dataSource: '自定义数据',
        recordCount: 950,
        lastModified: '2024-01-10',
        createTime: new Date('2024-01-10'),
        keywords: ['行业', '轮动', '资产配置']
      },
      {
        id: 6,
        name: '多因子选股',
        description: '结合技术、情绪等多维度因子的选股策略',
        type: '量化因子',
        avatar: 'https://img.icons8.com/color/96/000000/filter.png',
        status: 'running',
        statusText: '运行中',
        dataSource: '默认数据',
        recordCount: 2100,
        lastModified: '2024-01-05',
        createTime: new Date('2024-01-05'),
        keywords: ['多因子', '量化', '选股']
      }
    ])
    
    // 关键词集合
    const keywordOptions = computed(() => {
      const set = new Set()
      scenarios.value.forEach(s => (s.keywords || []).forEach(k => set.add(k)))
      return Array.from(set)
    })
    
    // 根据筛选条件过滤场景
    const filteredScenarios = computed(() => {
      let list = scenarios.value
      
      // 关键词搜索筛选
      if (filterKeyword.value) {
        const kw = filterKeyword.value.toLowerCase()
        list = list.filter(s =>
          s.name.toLowerCase().includes(kw) ||
          s.description.toLowerCase().includes(kw) ||
          s.type.toLowerCase().includes(kw)
        )
      }
      
      // 场景类型筛选
      if (selectedType.value) {
        list = list.filter(s => s.type === selectedType.value)
      }
      
      // 关键词标签筛选
      if (selectedKeywords.value.length) {
        list = list.filter(s => selectedKeywords.value.every(k => (s.keywords || []).includes(k)))
      }
      
      return list
    })
    
    // 持久化场景名称到 localStorage，供其他页使用
    const SCENE_NAMES_KEY = 'scenarioNames'
    const persistScenarioNames = () => {
      try {
        const names = scenarios.value.map(s => s.name)
        localStorage.setItem(SCENE_NAMES_KEY, JSON.stringify(names))
      } catch (e) {
        // ignore
      }
    }

    // 分页后的场景列表
    const paginatedScenarios = computed(() => {
      const start = (currentPage.value - 1) * pageSize.value
      const end = start + pageSize.value
      return filteredScenarios.value.slice(start, end)
    })
    
    // 总场景数量
    const totalScenarios = computed(() => filteredScenarios.value.length)
    
    // 分页事件处理
    const handleSizeChange = (size) => {
      pageSize.value = size
      currentPage.value = 1 // 重置到第一页
    }
    
    const handleCurrentChange = (page) => {
      currentPage.value = page
    }

    const toggleKeyword = (kw) => {
      const idx = selectedKeywords.value.indexOf(kw)
      if (idx === -1) selectedKeywords.value.push(kw)
      else selectedKeywords.value.splice(idx, 1)
    }

    // 通用因子库（示例）
    const commonFactors = ref([
      { id: 'f1', name: 'PE_TTM', type: '基本面', category: '估值', frequency: '日', active: true, description: '滚动市盈率' },
      { id: 'f2', name: 'PB', type: '基本面', category: '估值', frequency: '日', active: true, description: '市净率' },
      { id: 'f3', name: 'RSI_14', type: '技术面', category: '动量', frequency: '日', active: true, description: '14日相对强弱指标' },
      { id: 'f4', name: 'VOL_5', type: '技术面', category: '量能', frequency: '日', active: false, description: '5日成交量均值' },
      { id: 'f5', name: 'MKT_CAP', type: '基本面', category: '规模', frequency: '日', active: true, description: '总市值' },
      { id: 'f6', name: 'RET_1M', type: '技术面', category: '动量', frequency: '日', active: true, description: '近1月收益率' }
    ])

    const filteredFactors = computed(() => {
      if (!factorFilter.value) return commonFactors.value
      const kw = factorFilter.value.toLowerCase()
      return commonFactors.value.filter(f =>
        f.name.toLowerCase().includes(kw) ||
        f.category.toLowerCase().includes(kw) ||
        f.type.toLowerCase().includes(kw)
      )
    })
    
    // 获取场景类型对应的颜色
    const getScenarioTypeColor = (type) => {
      const colorMap = {
        '选股': 'success',
        '选股策略': 'success',
        '价值投资': 'warning',
        '动量策略': 'info',
        '行业轮动': 'danger',
        'ST交易': '',
        '套利场景': 'primary',
        '量化因子': 'success',
        '宏观对冲': 'primary'
      }
      return colorMap[type] || 'info'
    }
    
    // 格式化日期
    const formatDate = (date) => {
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      })
    }
    
    // 查看场景详情
    const viewScenario = (id) => {
      router.push(`/scenario/${id}`)
    }
    
    // 处理新建场景按钮点击
    const handleCreate = () => {
      resetForm()
      showEditDialog.value = true
      isEditMode.value = false
    }
    
    // 头像上传前校验
    const beforeAvatarUpload = (file) => {
      const isImage = file.type === 'image/jpeg' || file.type === 'image/png'
      const isLt2M = file.size / 1024 / 1024 < 2
      
      if (!isImage) {
        ElMessage.error('头像只能是 JPG/PNG 格式!')
      }
      if (!isLt2M) {
        ElMessage.error('头像大小不能超过 2MB!')
      }
      return isImage && isLt2M
    }
    
    // 处理头像上传
    const handleAvatarUpload = (options) => {
      const reader = new FileReader()
      reader.readAsDataURL(options.file)
      reader.onload = () => {
        currentScenario.avatar = reader.result
      }
    }
    
    // 保存场景（创建或更新）
    const saveScenario = () => {
      scenarioForm.value?.validate((valid) => {
        if (valid) {
          if (isEditMode.value) {
            // 更新场景
            const index = scenarios.value.findIndex(s => s.id === currentScenario.id)
            if (index !== -1) {
              scenarios.value[index] = { 
                ...scenarios.value[index],
                ...currentScenario,
                statusText: currentScenario.status === 'running' ? '运行中' : '错误'
              }
              ElMessage.success('场景更新成功！')
              persistScenarioNames()
            }
          } else {
            // 创建新场景
            const scenario = {
              id: Date.now(),
              ...currentScenario,
              statusText: currentScenario.status === 'running' ? '运行中' : '错误',
              lastModified: new Date().toISOString().split('T')[0],
              createTime: new Date(),
              dataSource: '默认数据',
              recordCount: Math.floor(Math.random() * 2000)
            }
            scenarios.value.unshift(scenario)
            ElMessage.success('场景创建成功！')
            persistScenarioNames()
          }
          showEditDialog.value = false
        }
      })
    }
    
    // 重置表单
    const resetForm = () => {
      currentScenario.id = null
      currentScenario.name = ''
      currentScenario.description = ''
      currentScenario.type = ''
      currentScenario.avatar = ''
      currentScenario.status = 'running'
      currentScenario.recordCount = 0
      isEditMode.value = false
    }
    
    // 处理场景操作（编辑/复制/删除）
    const handleAction = (command, id) => {
      const scenario = scenarios.value.find(s => s.id === id)
      if (!scenario) return
      
      switch (command) {
        case 'edit':
          isEditMode.value = true
          Object.assign(currentScenario, JSON.parse(JSON.stringify(scenario)))
          showEditDialog.value = true
          break
        case 'duplicate':
          duplicateScenario(scenario)
          break
        case 'delete':
          deleteScenario(id)
          break
      }
    }
    
    // 复制场景
    const duplicateScenario = (scenario) => {
      const newScenario = {
        ...scenario,
        id: Date.now(),
        name: `${scenario.name} (副本)`,
        lastModified: new Date().toISOString().split('T')[0],
        createTime: new Date()
      }
      scenarios.value.unshift(newScenario)
      ElMessage.success('场景复制成功！')
      persistScenarioNames()
    }
    
    // 删除场景
    const deleteScenario = (id) => {
      ElMessageBox.confirm('确定要删除该场景吗？删除后无法恢复', '警告', {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'confirm-delete',
        cancelButtonClass: 'cancel-delete'
      }).then(() => {
        scenarios.value = scenarios.value.filter(s => s.id !== id)
        ElMessage.success('删除成功！')
        persistScenarioNames()
      }).catch(() => {})
    }

    onMounted(() => {
      persistScenarioNames()
    })
    
    return {
      scenarios,
      filteredScenarios,
      paginatedScenarios,
      totalScenarios,
      keywordOptions,
      selectedKeywords,
      selectedType,
      toggleKeyword,
      commonFactors,
      factorFilter,
      filteredFactors,
      activePane,
      scenarioTypes,
      showEditDialog,
      isEditMode,
      currentScenario,
      rules,
      scenarioForm,
      filterKeyword,
      currentPage,
      pageSize,
      getScenarioTypeColor,
      formatDate,
      viewScenario,
      handleCreate,
      beforeAvatarUpload,
      handleAvatarUpload,
      saveScenario,
      resetForm,
      handleAction,
      duplicateScenario,
      deleteScenario,
      handleSizeChange,
      handleCurrentChange
    }
  }
}
</script>

<style scoped lang="scss">
// 使用全局CSS变量，不再重新定义

.scenarios-management {
  max-width: 1280px;
  margin: 0 auto;
  padding: 24px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'PingFang SC',
    'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  color: var(--text-main);
  background: var(--bg-page);
  min-height: 100vh;
}

// ———— 主体布局 ————
.layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 16px;
}

.sidebar {
  background: var(--bg-card);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  padding: 12px 0;
  height: calc(100vh - 140px);
  position: sticky;
  top: 24px;
  display: flex;
  flex-direction: column;
}

.sidebar-title {
  padding: 0 16px 8px;
  font-size: 12px;
  color: var(--text-secondary);
}

.menu {
  border-right: 0;
}

.content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.panel {
  background: var(--bg-card);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
}

// ———— 头部 ————
.management-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;

  .header-title {
    font-size: 24px;
    font-weight: 600;
    margin: 0;
  }

  .header-description {
    margin: 8px 0 0;
    font-size: 14px;
    color: var(--text-regular);
  }

  .create-button {
    font-weight: 500;
  }
}

// ———— 表格容器 ————
.scenario-table-container {
  background: var(--bg-card);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  margin-bottom: 16px;
}

.pagination-container {
  display: flex;
  justify-content: center;
  padding: 20px 0;
  background: var(--bg-card);
  border-radius: var(--radius);
  box-shadow: var(--shadow-sm);
}

.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-lighter);

  .table-title {
    font-size: 16px;
    font-weight: 600;
    margin: 0;
  }

  .filter-section {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .type-filter {
    width: 160px;
  }

  .search-input {
    width: 200px;
  }
}

// ———— 关键词筛选 ————
.keyword-filter {
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-lighter);
  display: flex;
  align-items: center;
  gap: 12px;
}

.keyword-filter-label { font-size: 12px; color: var(--text-secondary); }

.keyword-chips { display: flex; flex-wrap: wrap; gap: 8px; }

.row-desc { font-size: 12px; color: var(--text-secondary); margin-top: 4px; }

.row-tags { margin-top: 6px; display: flex; gap: 6px; flex-wrap: wrap; }

.factor-name { font-weight: 600; }

// ———— 状态指示器 ————
.status-badge {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 8px;
}

.status-running {
  background-color: #00a854;
}

.status-error {
  background-color: #f56c6c;
}

// ———— 操作按钮 ————
.action-buttons {
  display: flex;
  gap: 12px;
  align-items: center;
}

.action-icon {
  cursor: pointer;
  font-size: 16px;
  color: var(--text-secondary);
  
  &:hover {
    color: var(--primary);
  }
}

// ———— 对话框 ————
.scenario-dialog {
  :deep(.el-dialog) {
    border-radius: var(--radius-lg);
  }
  :deep(.el-dialog__header) {
    border-bottom: 1px solid var(--border-lighter);
    padding: 20px 24px;
    font-weight: 600;
  }
  :deep(.el-dialog__body) {
    padding: 24px;
  }
  :deep(.el-dialog__footer) {
    padding: 16px 24px;
    border-top: 1px solid var(--border-lighter);
  }

  .avatar-uploader {
    display: flex;
    justify-content: center;

    .avatar {
      width: 100px;
      height: 100px;
      border-radius: var(--radius);
      object-fit: cover;
    }

    .avatar-uploader-placeholder {
      width: 100px;
      height: 100px;
      border: 1px dashed var(--border-light);
      border-radius: var(--radius);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: var(--text-secondary);
      transition: border-color 0.2s;
      &:hover {
        border-color: var(--primary);
      }
      .el-icon {
        font-size: 28px;
        margin-bottom: 6px;
      }
      span {
        font-size: 12px;
      }
    }
  }
}

// ———— 响应式 ————
@media (max-width: 1024px) {
  .layout { grid-template-columns: 1fr; }
}

@media (max-width: 768px) {
  .scenarios-management {
    padding: 16px;
  }
  
  .management-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }
  
  
  .table-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .filter-section {
    width: 100%;
  }
  
  .search-input {
    width: 100%;
  }
}
</style>