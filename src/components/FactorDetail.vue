<template>
  <el-dialog
    v-model="visible"
    :title="factor?.name || '因子详情'"
    width="800px"
    :before-close="handleClose"
    class="factor-detail-dialog"
  >
    <div v-if="factor" class="factor-detail-content">
      <!-- 基本信息 -->
      <div class="detail-section">
        <h3 class="section-title">基本信息</h3>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">因子ID：</span>
            <span class="value">{{ factor.id }}</span>
          </div>
          <div class="info-item">
            <span class="label">因子名称：</span>
            <span class="value">{{ factor.name }}</span>
          </div>
          <div class="info-item">
            <span class="label">因子类型：</span>
            <span class="value">{{ factor.type }}</span>
          </div>
          <div class="info-item">
            <span class="label">时间频率：</span>
            <span class="value">{{ factor.frequency }}</span>
          </div>
          <div class="info-item">
            <span class="label">敏感度：</span>
            <el-tag :type="getSensitivityType(factor.sensitivity)" size="small">
              {{ getSensitivityLabel(factor.sensitivity) }}
            </el-tag>
          </div>
          <div class="info-item">
            <span class="label">状态：</span>
            <el-tag :type="factor.status === 'active' ? 'success' : 'info'" size="small">
              {{ factor.status === 'active' ? '已启用' : '未启用' }}
            </el-tag>
          </div>
         
          <div class="info-item">
            <span class="label">更新时间：</span>
            <span class="value">{{ factor.updateTime }}</span>
          </div>
        </div>
      </div>

      <!-- 因子描述 -->
      <div class="detail-section">
        <h3 class="section-title">因子描述</h3>
        <div class="description-content">
          {{ factor.description }}
        </div>
      </div>

      <!-- 公式（LaTeX） -->
      <div class="detail-section">
        <h3 class="section-title">公式（LaTeX）</h3>
        <div class="formula-content">
          <LatexFormula :latex="getFactorLatex(factor)" :display="true" />
        </div>
      </div>

     

      <!-- 参数说明 -->
      <div class="detail-section">
        <h3 class="section-title">参数说明</h3>
        <div class="parameters-content">
          <el-table :data="getFactorParameters(factor)" style="width: 100%" size="small">
            <el-table-column prop="name" label="参数名称" width="150" />
            <el-table-column prop="type" label="参数类型" width="120" />
            <el-table-column prop="defaultValue" label="默认值" width="100" />
            <el-table-column prop="description" label="说明" />
          </el-table>
        </div>
      </div>

      <!-- 使用示例 -->
      <div class="detail-section">
        <h3 class="section-title">使用示例</h3>
        <div class="example-content">
          <el-alert
            :title="getUsageExample(factor)"
            type="info"
            :closable="false"
            show-icon
          />
        </div>
      </div>

      <!-- 相关因子 -->
      <div class="detail-section">
        <h3 class="section-title">相关因子</h3>
        <div class="related-factors">
          <el-tag
            v-for="relatedFactor in getRelatedFactors(factor)"
            :key="relatedFactor.id"
            class="related-factor-tag"
            @click="viewRelatedFactor(relatedFactor)"
          >
            {{ relatedFactor.name }}
          </el-tag>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">关闭</el-button>
        <el-button type="primary" @click="editFactor">编辑因子</el-button>
        <el-button type="success" @click="useFactor">使用此因子</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script>
import { computed } from 'vue'
import LatexFormula from '@/components/Formula.vue'
import { ElMessage } from 'element-plus'

export default {
  name: 'FactorDetail',
  components: { LatexFormula },
  props: {
    modelValue: {
      type: Boolean,
      default: false
    },
    factor: {
      type: Object,
      default: null
    }
  },
  emits: ['update:modelValue', 'edit', 'use'],
  setup(props, { emit }) {
    const visible = computed({
      get: () => props.modelValue,
      set: (value) => emit('update:modelValue', value)
    })

    const handleClose = () => {
      emit('update:modelValue', false)
    }

    const getSensitivityType = (sensitivity) => {
      const typeMap = {
        'normal': '',
        'important': 'warning',
        'core': 'danger'
      }
      return typeMap[sensitivity] || ''
    }

    const getSensitivityLabel = (sensitivity) => {
      const labelMap = {
        'normal': '普通',
        'important': '重要',
        'core': '核心'
      }
      return labelMap[sensitivity] || '普通'
    }

    const getFactorFormula = (factor) => {
      // 根据因子类型返回对应的公式
      const formulaMap = {
        '访问次数001': '访问次数 = COUNT(用户访问记录)',
        '停留时长': '停留时长 = AVG(会话时长)',
        '转化率': '转化率 = 转化用户数 / 总用户数 × 100%',
        '市盈率': '市盈率 = 股价 / 每股收益',
        '市净率': '市净率 = 股价 / 每股净资产',
        'ROE': 'ROE = 净利润 / 股东权益 × 100%',
        '成交量': '成交量 = SUM(当日交易量)',
        'MACD': 'MACD = EMA(12) - EMA(26), Signal = EMA(9, MACD)',
        'RSI': 'RSI = 100 - (100 / (1 + RS)), RS = 平均上涨点数 / 平均下跌点数',
        '布林带': '上轨 = MA(20) + 2×标准差, 下轨 = MA(20) - 2×标准差',
        'KDJ指标': 'K = 100×(C-L9)/(H9-L9), D = MA(3, K), J = 3×K - 2×D',
        '成交量比率': '成交量比率 = 当前成交量 / 平均成交量',
        '价格动量': '动量 = 当前价格 - N日前价格',
        '波动率': '波动率 = 标准差(收益率) × √252',
        '毛利率': '毛利率 = (营业收入 - 营业成本) / 营业收入 × 100%',
        '净利率': '净利率 = 净利润 / 营业收入 × 100%',
        '资产负债率': '资产负债率 = 总负债 / 总资产 × 100%',
        '流动比率': '流动比率 = 流动资产 / 流动负债',
        '速动比率': '速动比率 = (流动资产 - 存货) / 流动负债',
        '存货周转率': '存货周转率 = 营业成本 / 平均存货'
      }
      return formulaMap[factor.name] || '公式待定义'
    }

    const getFactorLatex = (factor) => {
      // 优先使用因子对象上的公式字段
      if (factor && factor.formulaLatex) return factor.formulaLatex
      // 简单从中文公式映射，必要时你可替换为更完整的latex字典
      const map = {
        '市盈率': '\\text{PE} = \\frac{\\text{股价}}{\\text{每股收益(EPS)}}',
        '市净率': '\\text{PB} = \\frac{\\text{股价}}{\\text{每股净资产(BVPS)}}',
        'ROE': '\\text{ROE} = \\frac{\\text{净利润}}{\\text{股东权益}}',
        'MACD': '\\text{MACD} = \\text{EMA}_{12}(P) - \\text{EMA}_{26}(P)',
        'RSI': '\\text{RSI}_{14} = 100 - \\frac{100}{1 + RS}',
        '布林带': '\\text{BOLL} = MA_n \\pm k\\cdot \\sigma_n'
      }
      return map[factor?.name] || `\\text{${factor?.name || ''}}`
    }

    const getFormulaExplanation = (factor) => {
      const explanationMap = {
        '访问次数001': '统计指定时间段内用户的访问次数，用于衡量用户活跃度。',
        '停留时长': '计算用户在产品中的平均停留时间，反映用户粘性。',
        '转化率': '衡量用户从访问到完成目标行为的转化效率。',
        '市盈率': '反映投资者愿意为每1元净利润支付的价格，是衡量股票估值的重要指标。',
        '市净率': '反映股价相对于净资产的溢价程度，用于评估股票的投资价值。',
        'ROE': '衡量股东投入资本的盈利能力，是评估公司经营效率的重要指标。',
        '成交量': '反映股票交易的活跃程度，是技术分析的重要参考指标。',
        'MACD': '通过快慢移动平均线的差值判断趋势变化，是经典的技术分析指标。',
        'RSI': '衡量价格变动的速度和幅度，用于判断超买超卖状态。',
        '布林带': '通过价格波动的标准差判断价格偏离程度，预测价格波动范围。',
        'KDJ指标': '结合价格、成交量等多个维度，判断买卖时机。',
        '成交量比率': '比较当前成交量与历史平均水平，判断市场活跃度。',
        '价格动量': '衡量价格变化的趋势强度，预测价格走势。',
        '波动率': '衡量价格波动的剧烈程度，是风险评估的重要指标。',
        '毛利率': '反映企业产品的盈利能力，是评估企业经营状况的重要指标。',
        '净利率': '反映企业整体盈利能力，是评估企业投资价值的重要指标。',
        '资产负债率': '衡量企业的财务风险，反映企业的资本结构。',
        '流动比率': '衡量企业短期偿债能力，反映企业的流动性状况。',
        '速动比率': '排除存货后的短期偿债能力指标，更准确地反映企业流动性。',
        '存货周转率': '衡量企业存货管理效率，反映企业的运营能力。'
      }
      return explanationMap[factor.name] || '该因子的计算公式说明待补充。'
    }

    const getFactorParameters = (factor) => {
      // 根据因子类型返回参数列表
      const parameterMap = {
        '访问次数001': [
          { name: '时间窗口', type: '时间', defaultValue: '30天', description: '统计访问次数的时间范围' },
          { name: '用户类型', type: '枚举', defaultValue: '全部', description: '统计的用户类型' }
        ],
        '停留时长': [
          { name: '统计周期', type: '时间', defaultValue: '日', description: '统计停留时长的周期' },
          { name: '最小时长', type: '数值', defaultValue: '0秒', description: '最小有效停留时长' }
        ],
        'MACD': [
          { name: '快线周期', type: '数值', defaultValue: '12', description: '快线移动平均周期' },
          { name: '慢线周期', type: '数值', defaultValue: '26', description: '慢线移动平均周期' },
          { name: '信号线周期', type: '数值', defaultValue: '9', description: '信号线移动平均周期' }
        ],
        'RSI': [
          { name: '计算周期', type: '数值', defaultValue: '14', description: 'RSI计算的时间周期' }
        ],
        '布林带': [
          { name: '移动平均周期', type: '数值', defaultValue: '20', description: '移动平均线的周期' },
          { name: '标准差倍数', type: '数值', defaultValue: '2', description: '标准差的倍数' }
        ]
      }
      return parameterMap[factor.name] || [
        { name: '暂无参数', type: '-', defaultValue: '-', description: '该因子无需额外参数' }
      ]
    }

    const getUsageExample = (factor) => {
      const exampleMap = {
        '访问次数001': '在用户行为分析中，可用于识别高活跃用户群体，优化产品功能。',
        '停留时长': '结合转化率分析，优化用户界面和内容推荐策略。',
        '市盈率': '在股票筛选时，可用于识别被低估或高估的股票。',
        'MACD': '在技术分析中，MACD金叉死叉信号可用于判断买卖时机。',
        'RSI': '当RSI超过70时可能超买，低于30时可能超卖，可用于风险控制。'
      }
      return exampleMap[factor.name] || '该因子可根据具体业务场景灵活应用。'
    }

    const getRelatedFactors = (factor) => {
      // 根据因子类型返回相关因子
      const relatedMap = {
        '访问次数001': [
          { id: 2, name: '停留时长' },
          { id: 3, name: '转化率' }
        ],
        '市盈率': [
          { id: 5, name: '市净率' },
          { id: 6, name: 'ROE' }
        ],
        'MACD': [
          { id: 9, name: 'RSI' },
          { id: 10, name: '布林带' }
        ],
        '成交量': [
          { id: 12, name: '成交量比率' },
          { id: 13, name: '价格动量' }
        ]
      }
      return relatedMap[factor.name] || []
    }

    const viewRelatedFactor = (relatedFactor) => {
      ElMessage.info(`查看相关因子: ${relatedFactor.name}`)
      // 这里可以触发查看相关因子的逻辑
    }

    const editFactor = () => {
      emit('edit', props.factor)
      handleClose()
    }

    const useFactor = () => {
      emit('use', props.factor)
      handleClose()
    }

    return {
      visible,
      handleClose,
      getSensitivityType,
      getSensitivityLabel,
      getFactorFormula,
      getFactorLatex,
      getFormulaExplanation,
      getFactorParameters,
      getUsageExample,
      getRelatedFactors,
      viewRelatedFactor,
      editFactor,
      useFactor
    }
  }
}
</script>

<style scoped>
.factor-detail-dialog {
  border-radius: 8px;
}

.factor-detail-content {
  max-height: 70vh;
  overflow-y: auto;
}

.detail-section {
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.detail-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #98add5;
  margin: 0 0 16px 0;
  padding-bottom: 8px;
  border-bottom: 2px solid #409eff;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 12px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.label {
  font-weight: 500;
  color: #606266;
  min-width: 80px;
}

.value {
  color: #a0afcc;
}

.description-content {
  background: var(--card-background);
  padding: 16px;
  border-radius: 6px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.formula-content {
  background: var(--card-background);
  padding: 16px;
  border-radius: 6px;
}

.formula-display {
  background: #97a0af;
  color: #333c48;
  padding: 16px;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-size: 14px;
  margin-bottom: 16px;
  white-space: pre-wrap;
}

.formula-explanation h4 {
  margin: 0 0 8px 0;
  color: #303133;
  font-size: 14px;
}

.formula-explanation p {
  margin: 0;
  color: #606266;
  line-height: 1.6;
}

.parameters-content {
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
}

.example-content {
  margin-top: 8px;
}

.related-factors {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.related-factor-tag {
  cursor: pointer;
  transition: all 0.3s;
}

.related-factor-tag:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .info-grid {
    grid-template-columns: 1fr;
  }
  
  .formula-display {
    font-size: 12px;
    padding: 12px;
  }
}
</style>
