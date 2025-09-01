<template>
  <div class="report-container">
    <div class="header">
      <h1>策略回测分析报告</h1>
      <div class="header-actions">
        <el-button @click="exportReport('pdf')" type="primary">
          <el-icon><Document /></el-icon>
          导出PDF
        </el-button>
        <el-button @click="exportReport('excel')" type="success">
          <el-icon><Grid /></el-icon>
          导出Excel
        </el-button>
      </div>
    </div>

    <div class="report-content">
      <!-- 1. 总体结果概览 -->
      <el-card class="overview-card">
        <template #header>
          <div class="card-header">
            <span>策略总体结果</span>
            <el-tag :type="getPerformanceType(reportData.totalReturn, reportData.benchmarkReturn)">
              {{ getPerformanceText(reportData.totalReturn, reportData.benchmarkReturn) }}基准
            </el-tag>
          </div>
        </template>
        
        <div class="overview-grid">
          <div class="overview-item">
            <div class="item-title">策略名称</div>
            <div class="item-value">{{ reportData.strategyName }}</div>
          </div>
          <div class="overview-item">
            <div class="item-title">场景类型</div>
            <div class="item-value">{{ reportData.scenarioType }}</div>
          </div>
          <div class="overview-item">
            <div class="item-title">测试周期</div>
            <div class="item-value">{{ reportData.testPeriod }}</div>
          </div>
          <div class="overview-item">
            <div class="item-title">累计收益</div>
            <div class="item-value" :class="reportData.totalReturn >= 0 ? 'positive' : 'negative'">
              {{ reportData.totalReturn }}%
              <span class="benchmark">(基准: {{ reportData.benchmarkReturn }}%)</span>
            </div>
          </div>
          <div class="overview-item">
            <div class="item-title">年化收益</div>
            <div class="item-value" :class="reportData.annualReturn >= 0 ? 'positive' : 'negative'">
              {{ reportData.annualReturn }}%
              <span class="benchmark">(基准: {{ reportData.benchmarkAnnualReturn }}%)</span>
            </div>
          </div>
          <div class="overview-item">
            <div class="item-title">最大回撤</div>
            <div class="item-value negative">
              {{ reportData.maxDrawdown }}%
              <span class="benchmark">(基准: {{ reportData.benchmarkMaxDrawdown }}%)</span>
            </div>
          </div>
          <div class="overview-item">
            <div class="item-title">夏普比率</div>
            <div class="item-value" :class="reportData.sharpeRatio >= 1 ? 'positive' : 'warning'">
              {{ reportData.sharpeRatio }}
              <span class="benchmark">(基准: {{ reportData.benchmarkSharpeRatio }})</span>
            </div>
          </div>
          <div class="overview-item">
            <div class="item-title">胜率</div>
            <div class="item-value" :class="reportData.winRate >= 50 ? 'positive' : 'warning'">
              {{ reportData.winRate }}%
              <span class="benchmark">(基准: {{ reportData.benchmarkWinRate }}%)</span>
            </div>
          </div>
          <div class="overview-item">
            <div class="item-title">年化波动率</div>
            <div class="item-value">
              {{ reportData.annualVolatility }}%
              <span class="benchmark">(基准: {{ reportData.benchmarkAnnualVolatility }}%)</span>
            </div>
          </div>
        </div>
        
        <div class="strategy-description">
          <h4>策略逻辑描述</h4>
          <div class="description-section">
            <h5>选股规则</h5>
            <p>{{ reportData.strategyDescription.stockSelection }}</p>
          </div>
          <div class="description-section">
            <h5>买卖规则</h5>
            <p>{{ reportData.strategyDescription.tradingRules }}</p>
          </div>
          <div class="description-section">
            <h5>风控规则</h5>
            <p>{{ reportData.strategyDescription.riskControl }}</p>
          </div>
        </div>
      </el-card>

      <!-- 2. 核心指标对比 -->
      <el-card class="metrics-card">
        <template #header>
          <span>核心指标对比分析</span>
        </template>
        
        <el-tabs v-model="activeMetricsTab">
          <!-- 收益指标 -->
          <el-tab-pane label="收益指标" name="return">
            <el-table :data="returnMetrics" style="width: 100%" border>
              <el-table-column prop="metric" label="收益指标" width="180" />
              <el-table-column prop="strategy" label="策略值" align="center" />
              <el-table-column prop="benchmark" label="基准值" align="center" />
              <el-table-column prop="industry" label="行业平均" align="center" />
              <el-table-column label="相对基准" width="120" align="center">
                <template #default="scope">
                  <el-tag :type="getPerformanceType(parseFloat(scope.row.strategy), parseFloat(scope.row.benchmark))" effect="dark">
                    {{ getRelativeValue(scope.row.strategy, scope.row.benchmark) }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
          
          <!-- 风险指标 -->
          <el-tab-pane label="风险指标" name="risk">
            <el-table :data="riskMetrics" style="width: 100%" border>
              <el-table-column prop="metric" label="风险指标" width="180" />
              <el-table-column prop="strategy" label="策略值" align="center" />
              <el-table-column prop="benchmark" label="基准值" align="center" />
              <el-table-column prop="industry" label="行业平均" align="center" />
              <el-table-column label="相对基准" width="120" align="center">
                <template #default="scope">
                  <el-tag :type="getRiskPerformanceType(scope.row.metric, scope.row.strategy, scope.row.benchmark)" effect="dark">
                    {{ getRelativeValue(scope.row.strategy, scope.row.benchmark) }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
          
          <!-- 归因分析 -->
          <el-tab-pane label="归因分析" name="attribution">
            <el-table :data="attributionMetrics" style="width: 100%" border>
              <el-table-column prop="metric" label="归因指标" width="180" />
              <el-table-column prop="strategy" label="策略值" align="center" />
              <el-table-column prop="benchmark" label="基准值" align="center" />
              <el-table-column prop="industry" label="行业平均" align="center" />
              <el-table-column label="解释说明" width="300">
                <template #default="scope">
                  <span class="explanation">{{ scope.row.explanation }}</span>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </el-card>

      <!-- 3. 图表分析 -->
      <el-row :gutter="20" class="charts-section">
        <el-col :span="12">
          <el-card class="chart-card">
            <template #header>
              <span>资产净值与基准对比</span>
            </template>
            <div ref="navChart" class="chart-container"></div>
            <div class="chart-footer">
              <div class="chart-stat">
                <span>策略最终净值: {{ reportData.finalNav.toFixed(2) }}</span>
                <span class="benchmark">(基准: {{ reportData.benchmarkFinalNav.toFixed(2) }})</span>
              </div>
              <div class="chart-stat">
                <span>策略年化收益: {{ reportData.annualReturn }}%</span>
                <span class="benchmark">(基准: {{ reportData.benchmarkAnnualReturn }}%)</span>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="12">
          <el-card class="chart-card">
            <template #header>
              <span>动态回撤对比</span>
            </template>
            <div ref="drawdownChart" class="chart-container"></div>
            <div class="chart-footer">
              <div class="chart-stat">
                <span>策略最大回撤: {{ reportData.maxDrawdown }}%</span>
                <span class="benchmark">(基准: {{ reportData.benchmarkMaxDrawdown }}%)</span>
              </div>
              <div class="chart-stat">
                <span>平均回撤: {{ reportData.avgDrawdown }}%</span>
                <span class="benchmark">(基准: {{ reportData.benchmarkAvgDrawdown }}%)</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="20" class="charts-section">
        <el-col :span="12">
          <el-card class="chart-card">
            <template #header>
              <span>累计收益率对比</span>
            </template>
            <div ref="returnChart" class="chart-container"></div>
            <div class="chart-footer">
              <div class="chart-stat">
                <span>策略累计收益: {{ reportData.totalReturn }}%</span>
                <span class="benchmark">(基准: {{ reportData.benchmarkReturn }}%)</span>
              </div>
              <div class="chart-stat">
                <span>超额收益: {{ (reportData.totalReturn - reportData.benchmarkReturn).toFixed(2) }}%</span>
              </div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :span="12">
          <el-card class="chart-card">
            <template #header>
              <span>月度收益率对比</span>
            </template>
            <div ref="monthlyReturnChart" class="chart-container"></div>
            <div class="chart-footer">
              <div class="chart-stat">
                <span>策略月胜率: {{ reportData.monthlyWinRate }}%</span>
                <span class="benchmark">(基准: {{ reportData.benchmarkMonthlyWinRate }}%)</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 4. 场景特定指标 -->
      <el-card class="scenario-metrics-card">
        <template #header>
          <span>{{ reportData.scenarioType }}场景特定指标分析</span>
        </template>
        
        <div class="scenario-metrics">
          <div class="scenario-intro">
            <h4>场景特性分析</h4>
            <p>{{ scenarioAnalysis.introduction }}</p>
          </div>
          
          <el-row :gutter="20">
            <el-col :span="8" v-for="metric in scenarioMetrics" :key="metric.name">
              <div class="scenario-metric" :class="metric.highlight ? 'highlight-metric' : ''">
                <div class="metric-icon">
                  <el-icon :size="24" :color="getMetricIconColor(metric.value, metric.benchmark)">
                    <component :is="metric.icon" />
                  </el-icon>
                </div>
                <div class="metric-content">
                  <div class="metric-name">{{ metric.name }}</div>
                  <div class="metric-value" :class="getValueColorClass(metric.value, metric.benchmark)">
                    {{ metric.value }}{{ metric.unit }}
                    <span class="metric-benchmark">(基准: {{ metric.benchmark }}{{ metric.unit }})</span>
                  </div>
                  <div class="metric-description">{{ metric.description }}</div>
                  <div class="metric-comparison" v-if="metric.comparison">
                    <el-progress 
                      :percentage="metric.comparison.percentage" 
                      :status="metric.comparison.status"
                      :stroke-width="12"
                      :text-inside="true"
                    />
                    <div class="comparison-text">{{ metric.comparison.text }}</div>
                  </div>
                </div>
              </div>
            </el-col>
          </el-row>
          
          <!-- 场景特定图表 -->
          <div class="scenario-charts">
            <h4>关键指标分析</h4>
            <el-row :gutter="20">
              <el-col :span="12">
                <div class="scenario-chart">
                  <div ref="scenarioChart1" class="chart-container"></div>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="scenario-chart">
                  <div ref="scenarioChart2" class="chart-container"></div>
                </div>
              </el-col>
            </el-row>
          </div>
          
          <!-- 场景分析结论 -->
          <div class="scenario-conclusion">
            <h4>场景表现评估</h4>
            <div class="conclusion-content">
              <el-alert :title="scenarioAnalysis.conclusion.title" :type="scenarioAnalysis.conclusion.type" :closable="false">
                <p>{{ scenarioAnalysis.conclusion.content }}</p>
              </el-alert>
              <div class="improvement-suggestions">
                <h5>优化建议</h5>
                <ul>
                  <li v-for="(suggestion, index) in scenarioAnalysis.improvementSuggestions" :key="index">
                    {{ suggestion }}
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </el-card>

      
      <!-- 5. 行业分析 -->
      <el-card class="industry-card">
    <template #header>
      <span>行业维度分析</span>
    </template>
    
    <el-tabs v-model="activeIndustryTab">
      <el-tab-pane label="行业权重对比" name="weight">
        <el-row :gutter="20">
          <el-col :span="12">
            <div class="industry-chart">
              <h4>策略持仓行业分布</h4>
              <div ref="industryPieChart" class="chart-container"></div>
            </div>
          </el-col>
          
        </el-row>
      </el-tab-pane>
      
      <el-tab-pane label="行业收益贡献" name="performance">
        <div class="industry-performance">
          <h4>行业收益贡献分析</h4>
          
          <div ref="industryPerformanceChart" class="industry-performance-chart-container"></div>
          <div class="performance-table">
            <el-table :data="industryPerformance" style="width: 100%" border>
              <!-- 表格列定义 -->
            </el-table>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </el-card>


      <!-- 6. 交易分析 -->
      <el-card class="trades-card">
        <template #header>
          <span>交易行为分析</span>
        </template>
        
        <el-tabs v-model="activeTradeTab">
          <el-tab-pane label="交易明细" name="detail">
            <div class="trade-filter">
              <el-form :inline="true" :model="tradeFilterForm">
                <el-form-item label="交易方向">
                  <el-select v-model="tradeFilterForm.direction" placeholder="全部" clearable>
                    <el-option label="买入" value="buy" />
                    <el-option label="卖出" value="sell" />
                  </el-select>
                </el-form-item>
                <el-form-item label="行业">
                  <el-select v-model="tradeFilterForm.industry" placeholder="全部" clearable>
                    <el-option 
                      v-for="industry in industryOptions" 
                      :key="industry" 
                      :label="industry" 
                      :value="industry" 
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="日期范围">
                  <el-date-picker
                    v-model="tradeFilterForm.dateRange"
                    type="daterange"
                    range-separator="至"
                    start-placeholder="开始日期"
                    end-placeholder="结束日期"
                    value-format="YYYY-MM-DD"
                  />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="filterTrades">筛选</el-button>
                  <el-button @click="resetTradeFilter">重置</el-button>
                </el-form-item>
              </el-form>
            </div>
            
            <el-table 
              :data="filteredTradesDetail" 
              style="width: 100%" 
              height="400" 
              border
              @sort-change="sortTrades"
            >
              <el-table-column prop="date" label="交易日期" width="120" sortable />
              <el-table-column prop="stockCode" label="股票代码" width="100" />
              <el-table-column prop="stockName" label="股票名称" width="120" />
              <el-table-column prop="industry" label="行业" width="120" />
              <el-table-column prop="action" label="交易方向" width="100" sortable>
                <template #default="scope">
                  <el-tag :type="scope.row.action === '买入' ? 'success' : 'danger'" effect="plain">
                    {{ scope.row.action }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="price" label="成交价格" width="100" align="right" />
              <el-table-column prop="quantity" label="成交数量" width="100" align="right" />
              <el-table-column prop="amount" label="成交金额" width="120" align="right" sortable />
              <el-table-column prop="holdingDays" label="持有天数" width="100" align="center" sortable />
              <el-table-column prop="return" label="收益率" width="100" align="right" sortable>
                <template #default="scope">
                  <span :class="scope.row.return >= 0 ? 'positive' : 'negative'">
                    {{ scope.row.return }}%
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="factor" label="触发因子" />
            </el-table>
            
            <div class="trade-summary">
              <el-row :gutter="20">
                <el-col :span="6">
                  <div class="summary-item">
                    <div class="summary-title">总交易次数</div>
                    <div class="summary-value">{{ tradeSummary.totalTrades }}</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="summary-item">
                    <div class="summary-title">买入/卖出比</div>
                    <div class="summary-value">{{ tradeSummary.buySellRatio }}</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="summary-item">
                    <div class="summary-title">平均持有天数</div>
                    <div class="summary-value">{{ tradeSummary.avgHoldingDays }}</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="summary-item">
                    <div class="summary-title">交易胜率</div>
                    <div class="summary-value" :class="tradeSummary.winRate >= 50 ? 'positive' : 'negative'">
                      {{ tradeSummary.winRate }}%
                    </div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-tab-pane>
          
          <el-tab-pane label="交易行为分析" name="analysis">
        <el-row :gutter="20">
          <el-col :span="12">
            <div class="trade-analysis-chart">
              <h4>交易盈亏分布</h4>
              <div ref="tradeReturnDistributionChart" class="trade-analysis-chart-container"></div>
            </div>
          </el-col>
          <el-col :span="12">
            <div class="trade-analysis-chart">
              <h4>交易频率分析</h4>
              <div ref="tradeFrequencyChart" class="trade-analysis-chart-container"></div>
            </div>
          </el-col>
        </el-row>
        
        <div class="trade-analysis-table">
          <h4>行业交易分析</h4>
          <el-table :data="industryTradeAnalysis" style="width: 100%" border>
            <el-table-column prop="industry" label="行业" width="120" />
            <el-table-column prop="tradeCount" label="交易次数" align="center" />
            <el-table-column prop="buyCount" label="买入次数" align="center" />
            <el-table-column prop="sellCount" label="卖出次数" align="center" />
            <el-table-column prop="avgReturn" label="平均收益" align="center">
              <template #default="scope">
                <span :class="scope.row.avgReturn >= 0 ? 'positive' : 'negative'">
                  {{ scope.row.avgReturn }}%
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="winRate" label="胜率" align="center">
              <template #default="scope">
                <span :class="scope.row.winRate >= 50 ? 'positive' : 'negative'">
                  {{ scope.row.winRate }}%
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="contribution" label="收益贡献" align="center" />
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>
  </el-card>

      <!-- 7. 历史持仓 -->
      <el-card class="positions-card">
        <template #header>
          <span>历史持仓分析</span>
        </template>
        
        <el-tabs v-model="activePositionTab">
          <el-tab-pane label="持仓概览" name="overview">
            <el-row :gutter="20">
              <el-col :span="12">
                <div class="position-chart">
                  <h4>持仓集中度变化</h4>
                  <div ref="positionConcentrationChart" class="chart-container"></div>
                </div>
              </el-col>
              <el-col :span="12">
                <div class="position-chart">
                  <h4>现金比例变化</h4>
                  <div ref="cashRatioChart" class="chart-container"></div>
                </div>
              </el-col>
            </el-row>
            
            <div class="position-summary">
              <el-row :gutter="20">
                <el-col :span="6">
                  <div class="summary-item">
                    <div class="summary-title">平均持仓数量</div>
                    <div class="summary-value">{{ positionSummary.avgPositions }}</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="summary-item">
                    <div class="summary-title">最大持仓数量</div>
                    <div class="summary-value">{{ positionSummary.maxPositions }}</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="summary-item">
                    <div class="summary-title">平均现金比例</div>
                    <div class="summary-value">{{ positionSummary.avgCashRatio }}%</div>
                  </div>
                </el-col>
                <el-col :span="6">
                  <div class="summary-item">
                    <div class="summary-title">换手率</div>
                    <div class="summary-value">{{ positionSummary.turnoverRate }}%</div>
                  </div>
                </el-col>
              </el-row>
            </div>
          </el-tab-pane>
          
          <el-tab-pane label="持仓明细" name="detail">
            <el-table 
              :data="positionsHistory" 
              style="width: 100%" 
              height="500" 
              border
              @sort-change="sortPositions"
            >
              <el-table-column prop="date" label="日期" width="120" sortable />
              <el-table-column prop="totalAssets" label="总资产" width="120" align="right" sortable />
              <el-table-column prop="cash" label="现金" width="100" align="right" />
              <el-table-column prop="positions" label="持仓数量" width="100" align="center" sortable />
              <el-table-column prop="top3Concentration" label="前三集中度" width="120" align="right">
                <template #default="scope">
                  {{ scope.row.top3Concentration }}%
                </template>
              </el-table-column>
              <el-table-column prop="return" label="当日收益" width="100" align="right" sortable>
                <template #default="scope">
                  <span :class="scope.row.return >= 0 ? 'positive' : 'negative'">
                    {{ scope.row.return }}%
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="drawdown" label="回撤" width="100" align="right" sortable>
                <template #default="scope">
                  <span :class="scope.row.drawdown <= 0 ? 'positive' : 'negative'">
                    {{ scope.row.drawdown }}%
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="80" align="center">
                <template #default="scope">
                  <el-button link type="primary" @click="showPositionDetail(scope.row)">
                    详情
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </el-card>

      <!-- 8. 专业对比分析 -->
      <el-card class="comparison-card">
        <template #header>
          <span>专业对比分析</span>
        </template>
        
        <el-tabs v-model="activeComparisonTab">
          <el-tab-pane label="大盘对比" name="market">
            <div class="comparison-content">
              <h4>策略表现 vs 市场指数</h4>
              <p>
                策略累计收益 <strong>{{ reportData.totalReturn }}%</strong>，
                同期沪深300指数收益 <strong>{{ reportData.benchmarkReturn }}%</strong>，
                超额收益 <strong :class="(reportData.totalReturn - reportData.benchmarkReturn) >= 0 ? 'positive' : 'negative'">
                  {{ (reportData.totalReturn - reportData.benchmarkReturn).toFixed(2) }}%
                </strong>
              </p>
              <div ref="marketComparisonChart" class="comparison-chart"></div>
              
              <div class="comparison-metrics">
                <el-row :gutter="20">
                  <el-col :span="8">
                    <div class="metric-card">
                      <div class="metric-title">相对收益</div>
                      <div class="metric-value" :class="(reportData.totalReturn - reportData.benchmarkReturn) >= 0 ? 'positive' : 'negative'">
                        {{ (reportData.totalReturn - reportData.benchmarkReturn).toFixed(2) }}%
                      </div>
                      <div class="metric-description">策略累计收益减去基准收益</div>
                    </div>
                  </el-col>
                  <el-col :span="8">
                    <div class="metric-card">
                      <div class="metric-title">信息比率</div>
                      <div class="metric-value" :class="reportData.informationRatio >= 0 ? 'positive' : 'negative'">
                        {{ reportData.informationRatio.toFixed(2) }}
                      </div>
                      <div class="metric-description">衡量单位跟踪误差带来的超额收益</div>
                    </div>
                  </el-col>
                  <el-col :span="8">
                    <div class="metric-card">
                      <div class="metric-title">跟踪误差</div>
                      <div class="metric-value">
                        {{ reportData.trackingError.toFixed(2) }}%
                      </div>
                      <div class="metric-description">策略与基准收益率的波动差异</div>
                    </div>
                  </el-col>
                </el-row>
              </div>
            </div>
          </el-tab-pane>
          
          <el-tab-pane label="行业对比" name="industry">
        <div class="comparison-content">
          <h4>持仓行业权重 vs 市场行业权重</h4>
          <div ref="industryComparisonChart" class="radar-chart-container"></div>
          
          <div class="industry-comparison-table">
            <el-table :data="industryComparison" style="width: 100%" border>
              <el-table-column prop="industry" label="行业" width="120" />
              <el-table-column prop="strategyWeight" label="策略权重" align="center" />
              <el-table-column prop="marketWeight" label="市场权重" align="center" />
              <el-table-column prop="difference" label="超配/低配" align="center">
                <template #default="scope">
                  <el-tag :type="scope.row.difference >= 0 ? 'success' : 'danger'" effect="plain">
                    {{ scope.row.difference >= 0 ? '+' : '' }}{{ scope.row.difference }}%
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="return" label="行业收益" align="center">
                <template #default="scope">
                  <span :class="scope.row.return >= 0 ? 'positive' : 'negative'">
                    {{ scope.row.return }}%
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="contribution" label="收益贡献" align="center" />
              <el-table-column label="评价" width="120" align="center">
                <template #default="scope">
                  <el-tag :type="getIndustryAllocationType(scope.row.difference, scope.row.return)" size="small">
                    {{ getIndustryAllocationText(scope.row.difference, scope.row.return) }}
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-tab-pane>
      
      <el-tab-pane label="同类策略对比" name="strategy">
        <div class="comparison-content">
          <h4>同类策略关键指标对比</h4>
          <p>
            当前策略在 <strong>{{ similarStrategies.length }}</strong> 个同类策略中表现排名：
            <el-tag :type="getRankType(strategyRank.overall)" effect="dark">
              {{ strategyRank.overall }}
            </el-tag>
          </p>
          
          <div class="strategy-comparison-chart">
            <div ref="strategyComparisonChart" class="strategy-comparison-chart-container"></div>
          </div>
          
          <el-table :data="strategyComparison" style="width: 100%" border>
            <el-table-column prop="metric" label="指标" width="180" />
            <el-table-column prop="current" label="当前策略" align="center" />
            <el-table-column prop="average" label="同类平均" align="center" />
            <el-table-column prop="top25" label="前25%" align="center" />
            <el-table-column label="排名" width="120" align="center">
              <template #default="scope">
                <el-tag :type="getRankType(scope.row.rank)" effect="dark">
                  {{ scope.row.rank }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="评价" width="150" align="center">
              <template #default="scope">
                <span :class="getEvaluationClass(scope.row.evaluation)">
                  {{ scope.row.evaluation }}
                </span>
              </template>
            </el-table-column>
          </el-table>
          
          <div class="strategy-comparison-conclusion">
            <h5>策略综合评价</h5>
            <el-alert :title="strategyConclusion.title" :type="strategyConclusion.type" :closable="false">
              <p>{{ strategyConclusion.content }}</p>
            </el-alert>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </el-card>

    </div>
    
    <!-- 持仓详情对话框 -->
    <el-dialog v-model="positionDetailVisible" title="持仓详情" width="80%">
      <div v-if="currentPositionDetail">
        <el-row :gutter="20">
          <el-col :span="8">
            <div class="detail-item">
              <span class="detail-label">日期：</span>
              <span class="detail-value">{{ currentPositionDetail.date }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="detail-item">
              <span class="detail-label">总资产：</span>
              <span class="detail-value">{{ currentPositionDetail.totalAssets.toLocaleString() }}</span>
            </div>
          </el-col>
          <el-col :span="8">
            <div class="detail-item">
              <span class="detail-label">现金：</span>
              <span class="detail-value">{{ currentPositionDetail.cash.toLocaleString() }}</span>
            </div>
          </el-col>
        </el-row>
        
        <el-divider />
        
        <h4>持仓股票明细</h4>
        <el-table :data="currentPositionDetail.positionDetails" style="width: 100%" height="300" border>
          <el-table-column prop="stockCode" label="股票代码" width="100" />
          <el-table-column prop="stockName" label="股票名称" width="120" />
          <el-table-column prop="industry" label="行业" width="120" />
          <el-table-column prop="quantity" label="持有数量" width="100" align="right" />
          <el-table-column prop="price" label="当前价格" width="100" align="right" />
          <el-table-column prop="value" label="市值" width="120" align="right">
            <template #default="scope">
              {{ scope.row.value.toLocaleString() }}
            </template>
          </el-table-column>
          <el-table-column prop="weight" label="权重" width="100" align="right">
            <template #default="scope">
              {{ scope.row.weight }}%
            </template>
          </el-table-column>
          <el-table-column prop="cost" label="成本价" width="100" align="right" />
          <el-table-column prop="return" label="收益率" width="100" align="right">
            <template #default="scope">
              <span :class="scope.row.return >= 0 ? 'positive' : 'negative'">
                {{ scope.row.return }}%
              </span>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { ref, reactive, onMounted, nextTick, computed } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import {
  Document,
  Grid,
  TrendCharts,
  DataLine,
  Histogram,
  PieChart,
  Money,
  ArrowUp,
  ArrowDown,
  SuccessFilled,
  WarningFilled,
  CircleCheckFilled,
  CircleCloseFilled
} from '@element-plus/icons-vue'

export default {
  name: 'BackTestReport',
  components: {
    Document,
    Grid,
    TrendCharts,
    DataLine,
    Histogram,
    PieChart,
    Money,
    ArrowUp,
    ArrowDown,
    SuccessFilled,
    WarningFilled,
    CircleCheckFilled,
    CircleCloseFilled
  },
  setup() {
    // 标签页状态
    const activeMetricsTab = ref('return')
    const activeIndustryTab = ref('weight')
    const activeTradeTab = ref('detail')
    const activePositionTab = ref('overview')
    const activeComparisonTab = ref('market')
    
    // 图表引用
    const navChart = ref(null)
    const drawdownChart = ref(null)
    const returnChart = ref(null)
    const monthlyReturnChart = ref(null)
    const marketComparisonChart = ref(null)
    const industryComparisonChart = ref(null)
    const industryPieChart = ref(null)
    const industryPerformanceChart = ref(null)
    const scenarioChart1 = ref(null)
    const scenarioChart2 = ref(null)
    const tradeReturnDistributionChart = ref(null)
    const tradeFrequencyChart = ref(null)
    const positionConcentrationChart = ref(null)
    const cashRatioChart = ref(null)
    const strategyComparisonChart = ref(null)
    
    // 对话框状态
    const positionDetailVisible = ref(false)
    const currentPositionDetail = ref(null)
    
    // 筛选表单
    const tradeFilterForm = reactive({
      direction: '',
      industry: '',
      dateRange: ''
    })
    
    // 报告数据
    const reportData = reactive({
      strategyName: '超跌反弹策略',
      scenarioType: '信号选股',
      testPeriod: '2024-01-01 至 2024-12-31',
      totalReturn: 15.6,
      annualReturn: 18.2,
      maxDrawdown: -8.5,
      finalNav: 1.156,
      monthlyWinRate: 66.7,
      annualVolatility: 12.3,
      sharpeRatio: 1.25,
      winRate: 65.2,
      avgDrawdown: -3.2,
      informationRatio: 0.85,
      trackingError: 4.2,
      benchmarkReturn: 8.2,
      benchmarkAnnualReturn: 9.8,
      benchmarkMaxDrawdown: -12.3,
      benchmarkFinalNav: 1.082,
      benchmarkMonthlyWinRate: 58.3,
      benchmarkAnnualVolatility: 15.6,
      benchmarkSharpeRatio: 0.85,
      benchmarkWinRate: 52.1,
      benchmarkAvgDrawdown: -5.8,
      strategyDescription: {
        stockSelection: '选取5日跌幅超过10%且RSI低于30的股票，同时满足成交量放大条件。筛选市值在50-500亿之间的非ST股票。',
        tradingRules: '信号触发次日开盘买入，仓位控制在单只股票不超过总资产的10%。止盈条件为盈利达到15%或RSI超过70，止损条件为亏损达到8%。',
        riskControl: '单行业最大暴露不超过25%，单日最大净买入不超过总资产的20%。整体仓位根据市场波动率动态调整，波动率上升时降低仓位。'
      }
    })
    
    // 指标对比数据
    const returnMetrics = ref([
      { metric: '累计收益率', strategy: '15.6%', benchmark: '8.2%', industry: '12.1%', explanation: '策略总收益表现' },
      { metric: '年化收益率', strategy: '18.2%', benchmark: '9.8%', industry: '14.5%', explanation: '折算为年化收益' },
      { metric: '超额收益率', strategy: '7.4%', benchmark: '0%', industry: '3.2%', explanation: '相对基准的超额收益' },
      { metric: '月度胜率', strategy: '66.7%', benchmark: '58.3%', industry: '62.5%', explanation: '盈利月份占比' },
      { metric: '盈亏比', strategy: '1.85', benchmark: '1.32', industry: '1.56', explanation: '平均盈利/平均亏损' }
    ])
    
    const riskMetrics = ref([
      { metric: '最大回撤', strategy: '-8.5%', benchmark: '-12.3%', industry: '-10.2%', explanation: '最大亏损幅度' },
      { metric: '年化波动率', strategy: '12.3%', benchmark: '15.6%', industry: '13.8%', explanation: '收益波动程度' },
      { metric: '下行波动率', strategy: '8.2%', benchmark: '11.5%', industry: '9.8%', explanation: '负收益波动程度' },
      { metric: 'VaR(95%)', strategy: '-3.2%', benchmark: '-4.8%', industry: '-4.1%', explanation: '95%置信度下日最大亏损' },
      { metric: '平均回撤', strategy: '-3.2%', benchmark: '-5.8%', industry: '-4.5%', explanation: '平均亏损幅度' }
    ])
    
    const attributionMetrics = ref([
      { metric: '阿尔法', strategy: '12.3%', benchmark: '0%', industry: '6.8%', explanation: '超额收益能力' },
      { metric: '贝塔', strategy: '0.85', benchmark: '1.0', industry: '0.92', explanation: '系统性风险暴露' },
      { metric: '夏普比率', strategy: '1.25', benchmark: '0.85', industry: '1.05', explanation: '风险调整后收益' },
      { metric: '信息比率', strategy: '0.85', benchmark: '0', industry: '0.62', explanation: '主动管理能力' },
      { metric: '跟踪误差', strategy: '4.2%', benchmark: '0%', industry: '3.8%', explanation: '相对基准的波动' }
    ])
    
    // 场景特定指标和分析
    const scenarioMetrics = ref([
      {
        name: '信号触发成功率',
        value: 78.5,
        benchmark: 65.2,
        unit: '%',
        icon: 'SuccessFilled',
        description: '信号发出后5日内实现正收益的比例',
        comparison: {
          percentage: 78.5,
          status: 'success',
          text: '高于同类策略平均水平(72.1%)'
        },
        highlight: true
      },
      {
        name: '平均反弹周期',
        value: 5.2,
        benchmark: 4.8,
        unit: '天',
        icon: 'TrendCharts',
        description: '从买入信号触发到卖出信号触发的平均天数',
        comparison: {
          percentage: 65,
          status: '',
          text: '略长于市场平均水平'
        }
      },
      {
        name: '信号频度',
        value: 2.3,
        benchmark: 1.8,
        unit: '次/月',
        icon: 'Histogram',
        description: '每月平均触发有效信号的次数',
        comparison: {
          percentage: 85,
          status: 'success',
          text: '信号机会充足'
        }
      },
      {
        name: '超额收益持续性',
        value: 85.2,
        benchmark: 78.3,
        unit: '%',
        icon: 'CircleCheckFilled',
        description: '信号触发后能持续产生超额收益的概率',
        comparison: {
          percentage: 85.2,
          status: 'success',
          text: '持续性良好'
        },
        highlight: true
      },
      {
        name: '信号提前量',
        value: 1.2,
        benchmark: 1.5,
        unit: '天',
        icon: 'ArrowUp',
        description: '信号发出到实际反弹的平均提前时间',
        comparison: {
          percentage: 75,
          status: '',
          text: '领先市场0.3天'
        }
      },
      {
        name: '反弹幅度',
        value: 8.5,
        benchmark: 6.2,
        unit: '%',
        icon: 'Money',
        description: '信号触发后的平均反弹幅度',
        comparison: {
          percentage: 92,
          status: 'success',
          text: '显著高于市场平均'
        },
        highlight: true
      }
    ])
    
    const scenarioAnalysis = reactive({
      introduction: '该策略为典型的超跌反弹策略，主要捕捉短期过度下跌后的修复机会。从历史回测看，策略在震荡市和下跌市中表现优异，但在单边上涨市场中可能跑输基准。信号触发成功率和反弹幅度是策略的核心优势指标。',
      conclusion: {
        title: '策略场景适应性评估',
        type: 'success',
        content: '该策略在当前市场环境下表现优秀，信号触发成功率和反弹幅度均显著高于市场平均水平，超额收益持续性良好。适合作为震荡市和弱市环境下的辅助策略。'
      },
      improvementSuggestions: [
        '可考虑加入基本面过滤条件，避免陷入"价值陷阱"',
        '优化止盈条件，在强势市场中延长持有周期',
        '增加仓位动态调整机制，根据市场波动率调节仓位',
        '结合行业轮动信号，避免在弱势行业中过度交易'
      ]
    })
    
    // 行业分析数据
    const industryComparison = ref([
      { industry: '银行', strategyWeight: '35%', marketWeight: '25%', difference: 10, return: '6.5%', contribution: '42.3%' },
      { industry: '房地产', strategyWeight: '25%', marketWeight: '15%', difference: 10, return: '4.8%', contribution: '30.8%' },
      { industry: '科技', strategyWeight: '20%', marketWeight: '30%', difference: -10, return: '2.3%', contribution: '14.7%' },
      { industry: '消费', strategyWeight: '15%', marketWeight: '20%', difference: -5, return: '1.5%', contribution: '9.6%' },
      { industry: '其他', strategyWeight: '5%', marketWeight: '10%', difference: -5, return: '0.5%', contribution: '2.6%' }
    ])
    
    const industryPerformance = ref([
      { industry: '银行', weight: '35%', return: '6.5%', contribution: '42.3%', relativeBenchmark: '+2.1%' },
      { industry: '房地产', weight: '25%', return: '4.8%', contribution: '30.8%', relativeBenchmark: '+1.5%' },
      { industry: '科技', weight: '20%', return: '2.3%', contribution: '14.7%', relativeBenchmark: '-0.8%' },
      { industry: '消费', weight: '15%', return: '1.5%', contribution: '9.6%', relativeBenchmark: '-0.5%' },
      { industry: '其他', weight: '5%', return: '0.5%', contribution: '2.6%', relativeBenchmark: '-0.2%' }
    ])
    
    // 交易分析数据
    const tradesDetail = ref([
      {
        date: '2024-01-15',
        stockCode: '000001',
        stockName: '平安银行',
        industry: '银行',
        action: '买入',
        price: 12.50,
        quantity: 800,
        amount: 10000,
        holdingDays: 5,
        return: 10.4,
        factor: '5日涨跌幅 < -10% & RSI < 30'
      },
      {
        date: '2024-01-20',
        stockCode: '000001',
        stockName: '平安银行',
        industry: '银行',
        action: '卖出',
        price: 13.80,
        quantity: 800,
        amount: 11040,
        holdingDays: 5,
        return: 10.4,
        factor: 'RSI > 70'
      },
      {
        date: '2024-01-18',
        stockCode: '600036',
        stockName: '招商银行',
        industry: '银行',
        action: '买入',
        price: 32.50,
        quantity: 300,
        amount: 9750,
        holdingDays: 7,
        return: 8.3,
        factor: '5日涨跌幅 < -10% & RSI < 30'
      },
      {
        date: '2024-01-25',
        stockCode: '600036',
        stockName: '招商银行',
        industry: '银行',
        action: '卖出',
        price: 35.20,
        quantity: 300,
        amount: 10560,
        holdingDays: 7,
        return: 8.3,
        factor: 'RSI > 70'
      },
      {
        date: '2024-02-05',
        stockCode: '000002',
        stockName: '万科A',
        industry: '房地产',
        action: '买入',
        price: 18.60,
        quantity: 500,
        amount: 9300,
        holdingDays: 6,
        return: 7.5,
        factor: '5日涨跌幅 < -10% & RSI < 30'
      },
      {
        date: '2024-02-11',
        stockCode: '000002',
        stockName: '万科A',
        industry: '房地产',
        action: '卖出',
        price: 20.00,
        quantity: 500,
        amount: 10000,
        holdingDays: 6,
        return: 7.5,
        factor: 'RSI > 70'
      },
      {
        date: '2024-03-10',
        stockCode: '600000',
        stockName: '浦发银行',
        industry: '银行',
        action: '买入',
        price: 9.80,
        quantity: 1000,
        amount: 9800,
        holdingDays: 4,
        return: -3.2,
        factor: '5日涨跌幅 < -10% & RSI < 30'
      },
      {
        date: '2024-03-14',
        stockCode: '600000',
        stockName: '浦发银行',
        industry: '银行',
        action: '卖出',
        price: 9.50,
        quantity: 1000,
        amount: 9500,
        holdingDays: 4,
        return: -3.2,
        factor: '止损触发'
      }
    ])
    
    const tradeSummary = reactive({
      totalTrades: 24,
      buySellRatio: '1.2:1',
      avgHoldingDays: 5.8,
      winRate: 68.2
    })
    
    const industryTradeAnalysis = ref([
      { industry: '银行', tradeCount: 12, buyCount: 7, sellCount: 5, avgReturn: 6.8, winRate: 71.4, contribution: '58.3%' },
      { industry: '房地产', tradeCount: 6, buyCount: 3, sellCount: 3, avgReturn: 5.2, winRate: 66.7, contribution: '25.4%' },
      { industry: '科技', tradeCount: 4, buyCount: 2, sellCount: 2, avgReturn: 2.1, winRate: 50.0, contribution: '12.3%' },
      { industry: '消费', tradeCount: 2, buyCount: 1, sellCount: 1, avgReturn: 1.5, winRate: 100.0, contribution: '4.0%' }
    ])
    
    // 持仓分析数据
    const positionsHistory = ref([
      {
        date: '2024-01-15',
        totalAssets: 100000,
        cash: 90000,
        positions: 1,
        top3Concentration: 85.2,
        return: 0,
        drawdown: 0,
        positionDetails: [
          {
            stockCode: '000001',
            stockName: '平安银行',
            industry: '银行',
            quantity: 800,
            price: 12.50,
            value: 10000,
            weight: 10.0,
            cost: 12.50,
            return: 0
          }
        ]
      },
      {
        date: '2024-01-16',
        totalAssets: 101200,
        cash: 90000,
        positions: 1,
        top3Concentration: 85.2,
        return: 1.2,
        drawdown: 0,
        positionDetails: [
          {
            stockCode: '000001',
            stockName: '平安银行',
            industry: '银行',
            quantity: 800,
            price: 12.65,
            value: 10120,
            weight: 10.0,
            cost: 12.50,
            return: 1.2
          }
        ]
      },
      {
        date: '2024-01-18',
        totalAssets: 109750,
        cash: 80250,
        positions: 2,
        top3Concentration: 78.5,
        return: 7.07,
        drawdown: 0,
        positionDetails: [
          {
            stockCode: '000001',
            stockName: '平安银行',
            industry: '银行',
            quantity: 800,
            price: 13.20,
            value: 10560,
            weight: 9.6,
            cost: 12.50,
            return: 5.6
          },
          {
            stockCode: '600036',
            stockName: '招商银行',
            industry: '银行',
            quantity: 300,
            price: 32.50,
            value: 9750,
            weight: 8.9,
            cost: 32.50,
            return: 0
          }
        ]
      },
      {
        date: '2024-01-31',
        totalAssets: 115600,
        cash: 85000,
        positions: 3,
        top3Concentration: 72.3,
        return: 15.6,
        drawdown: -2.1,
        positionDetails: [
          {
            stockCode: '000001',
            stockName: '平安银行',
            industry: '银行',
            quantity: 800,
            price: 13.80,
            value: 11040,
            weight: 9.5,
            cost: 12.50,
            return: 10.4
          },
          {
            stockCode: '600036',
            stockName: '招商银行',
            industry: '银行',
            quantity: 300,
            price: 35.20,
            value: 10560,
            weight: 9.1,
            cost: 32.50,
            return: 8.3
          },
          {
            stockCode: '000002',
            stockName: '万科A',
            industry: '房地产',
            quantity: 500,
            price: 20.00,
            value: 10000,
            weight: 8.7,
            cost: 18.60,
            return: 7.5
          }
        ]
      }
    ])
    
    const positionSummary = reactive({
      avgPositions: 4.2,
      maxPositions: 6,
      avgCashRatio: '18.5',
      turnoverRate: '35.2'
    })
    
    // 专业对比分析数据
    const similarStrategies = ref([
      { name: '当前策略', return: 15.6, maxDrawdown: -8.5, sharpe: 1.25, winRate: 65.2 },
      { name: '均值回归策略A', return: 12.3, maxDrawdown: -9.8, sharpe: 1.05, winRate: 60.5 },
      { name: '超跌反弹策略B', return: 14.2, maxDrawdown: -10.2, sharpe: 1.15, winRate: 62.8 },
      { name: '技术指标策略C', return: 13.5, maxDrawdown: -8.8, sharpe: 1.18, winRate: 63.2 },
      { name: '量化选股策略D', return: 16.8, maxDrawdown: -7.5, sharpe: 1.35, winRate: 68.5 },
      { name: '多因子策略E', return: 11.9, maxDrawdown: -11.2, sharpe: 0.95, winRate: 58.7 }
    ])
    
    const strategyComparison = ref([
      { metric: '累计收益', current: '15.6%', average: '13.7%', top25: '16.2%', rank: '前30%', evaluation: '中等偏上' },
      { metric: '最大回撤', current: '-8.5%', average: '-9.5%', top25: '-7.8%', rank: '前25%', evaluation: '优秀' },
      { metric: '夏普比率', current: '1.25', average: '1.12', top25: '1.30', rank: '前35%', evaluation: '良好' },
      { metric: '胜率', current: '65.2%', average: '62.8%', top25: '67.5%', rank: '前40%', evaluation: '中等' },
      { metric: '信号成功率', current: '78.5%', average: '72.1%', top25: '80.2%', rank: '前28%', evaluation: '优秀' },
      { metric: '超额收益', current: '7.4%', average: '5.2%', top25: '8.1%', rank: '前32%', evaluation: '良好' }
    ])
    
    const strategyRank = reactive({
      overall: '前30%',
      return: '前30%',
      risk: '前25%',
      consistency: '前35%'
    })
    
    const strategyConclusion = reactive({
      title: '策略综合评价',
      type: 'success',
      content: '该策略在同类策略中表现位于前30%，风险控制能力尤为突出，最大回撤指标排名前25%。收益能力中等偏上，信号成功率指标优秀。适合作为核心策略组合的补充，特别适合在震荡市和弱市环境中使用。'
    })
    
    // 计算属性
    const industryOptions = computed(() => {
      return [...new Set(tradesDetail.value.map(trade => trade.industry))]
    })
    
    const filteredTradesDetail = computed(() => {
      let filtered = [...tradesDetail.value]
      
      if (tradeFilterForm.direction) {
        const direction = tradeFilterForm.direction === 'buy' ? '买入' : '卖出'
        filtered = filtered.filter(trade => trade.action === direction)
      }
      
      if (tradeFilterForm.industry) {
        filtered = filtered.filter(trade => trade.industry === tradeFilterForm.industry)
      }
      
      if (tradeFilterForm.dateRange && tradeFilterForm.dateRange.length === 2) {
        const [start, end] = tradeFilterForm.dateRange
        filtered = filtered.filter(trade => trade.date >= start && trade.date <= end)
      }
      
      return filtered
    })
    
    // 方法
    const getPerformanceType = (strategy, benchmark) => {
      return strategy >= benchmark ? 'success' : 'danger'
    }
    
    const getPerformanceText = (strategy, benchmark) => {
      return strategy >= benchmark ? '跑赢' : '跑输'
    }
    
    const getRelativeValue = (strategy, benchmark) => {
      const strategyNum = parseFloat(strategy)
      const benchmarkNum = parseFloat(benchmark)
      const diff = strategyNum - benchmarkNum
      return diff >= 0 ? `+${diff.toFixed(2)}` : diff.toFixed(2)
    }
    
    const getRiskPerformanceType = (metric, strategy, benchmark) => {
      const strategyNum = parseFloat(strategy)
      const benchmarkNum = parseFloat(benchmark)
      
      if (metric.includes('回撤') || metric.includes('波动率') || metric.includes('VaR')) {
        return strategyNum <= benchmarkNum ? 'success' : 'danger'
      }
      return strategyNum >= benchmarkNum ? 'success' : 'danger'
    }
    
    const getRankType = (rank) => {
      if (rank.includes('前10%')) return 'success'
      if (rank.includes('前25%')) return 'primary'
      if (rank.includes('前50%')) return ''
      return 'danger'
    }
    
    const getEvaluationClass = (evaluation) => {
      switch (evaluation) {
        case '优秀': return 'excellent'
        case '良好': return 'good'
        case '中等': return 'medium'
        case '中等偏上': return 'medium-good'
        default: return ''
      }
    }
    
    const getMetricIconColor = (value, benchmark) => {
      return value >= benchmark ? '#67C23A' : '#E6A23C'
    }
    
    const getValueColorClass = (value, benchmark) => {
      if (value >= benchmark * 1.2) return 'excellent'
      if (value >= benchmark) return 'good'
      if (value >= benchmark * 0.8) return 'medium'
      return 'poor'
    }
    
    const getIndustryPerformanceType = (relativeBenchmark) => {
      const value = parseFloat(relativeBenchmark)
      return value >= 0 ? 'success' : 'danger'
    }
    
    const getIndustryPerformanceText = (relativeBenchmark) => {
      const value = parseFloat(relativeBenchmark)
      return value >= 0 ? '跑赢' : '跑输'
    }
    
    const getIndustryAllocationType = (difference, returnValue) => {
      const diff = parseFloat(difference)
      const ret = parseFloat(returnValue)
      return diff >= 0 && ret >= 0 ? 'success' : 
             diff >= 0 && ret < 0 ? 'danger' :
             diff < 0 && ret >= 0 ? 'warning' : 'info'
    }
    
    const getIndustryAllocationText = (difference, returnValue) => {
      const diff = parseFloat(difference)
      const ret = parseFloat(returnValue)
      return diff >= 0 && ret >= 0 ? '超配成功' : 
             diff >= 0 && ret < 0 ? '超配失败' :
             diff < 0 && ret >= 0 ? '低配错失' : '低配正确'
    }
    
    const filterTrades = () => {
      // 过滤逻辑已在计算属性中实现
    }
    
    const resetTradeFilter = () => {
      tradeFilterForm.direction = ''
      tradeFilterForm.industry = ''
      tradeFilterForm.dateRange = ''
    }
    
    const sortTrades = ({ prop, order }) => {
      // 实际项目中这里应该调用API进行排序
      console.log('Sort by:', prop, order)
    }
    
    const sortPositions = ({ prop, order }) => {
      // 实际项目中这里应该调用API进行排序
      console.log('Sort by:', prop, order)
    }
    
    const showPositionDetail = (position) => {
      currentPositionDetail.value = position
      positionDetailVisible.value = true
    }
    
    const exportReport = (format) => {
      ElMessage.success(`${format.toUpperCase()}报告导出功能开发中...`)
    }
    
    // 初始化图表
    const initCharts = () => {
      nextTick(() => {
        // 1. 资产净值曲线
        if (navChart.value) {
          const navChartInstance = echarts.init(navChart.value)
          const dates = ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06', 
                        '2024-07', '2024-08', '2024-09', '2024-10', '2024-11', '2024-12']
          const strategyNav = [1.00, 1.05, 1.12, 1.08, 1.15, 1.18, 
                              1.22, 1.20, 1.25, 1.28, 1.30, 1.156]
          const benchmarkNav = [1.00, 1.02, 1.05, 1.06, 1.08, 1.07,
                               1.09, 1.10, 1.12, 1.13, 1.14, 1.082]
          
          navChartInstance.setOption({
            title: { text: '资产净值变化', left: 'center' },
            tooltip: { 
              trigger: 'axis',
              formatter: params => {
                const strategy = params[0]
                const benchmark = params[1]
                return `
                  <div style="font-weight:bold;margin-bottom:5px">${strategy.axisValue}</div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${strategy.color};margin-right:5px"></span>
                    ${strategy.seriesName}: <strong>${strategy.value}</strong> (${(strategy.value * 100 - 100).toFixed(2)}%)
                  </div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${benchmark.color};margin-right:5px"></span>
                    ${benchmark.seriesName}: <strong>${benchmark.value}</strong> (${(benchmark.value * 100 - 100).toFixed(2)}%)
                  </div>
                `
              }
            },
            legend: { 
              data: ['策略净值', '基准净值'],
              bottom: 0
            },
            grid: { 
              top: '15%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: dates,
              axisLabel: { 
                rotate: 45,
                formatter: value => value.split('-')[1] + '月'
              }
            },
            yAxis: { 
              type: 'value',
              axisLabel: { 
                formatter: value => value.toFixed(2)
              }
            },
            series: [
              {
                data: strategyNav,
                type: 'line',
                smooth: true,
                name: '策略净值',
                lineStyle: { 
                  width: 3,
                  color: '#409EFF'
                },
                itemStyle: { 
                  color: '#409EFF' 
                },
                areaStyle: { 
                  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: 'rgba(64, 158, 255, 0.5)' },
                    { offset: 1, color: 'rgba(64, 158, 255, 0.1)' }
                  ])
                }
              },
              {
                data: benchmarkNav,
                type: 'line',
                smooth: true,
                name: '基准净值',
                lineStyle: { 
                  width: 3,
                  type: 'dashed',
                  color: '#E6A23C'
                },
                itemStyle: { 
                  color: '#E6A23C' 
                }
              }
            ]
          })
        }
        
        // 2. 动态回撤曲线
        if (drawdownChart.value) {
          const drawdownChartInstance = echarts.init(drawdownChart.value)
          const dates = ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06', 
                        '2024-07', '2024-08', '2024-09', '2024-10', '2024-11', '2024-12']
          const strategyDrawdown = [0, -2.1, -1.8, -5.2, -3.1, -4.5, 
                                   -2.8, -6.3, -4.2, -3.7, -2.5, -8.5]
          const benchmarkDrawdown = [0, -3.5, -4.2, -7.8, -6.5, -8.2,
                                    -7.5, -9.6, -8.4, -7.2, -6.8, -12.3]
          
          drawdownChartInstance.setOption({
            title: { text: '动态回撤对比', left: 'center' },
            tooltip: { 
              trigger: 'axis',
              formatter: params => {
                const strategy = params[0]
                const benchmark = params[1]
                return `
                  <div style="font-weight:bold;margin-bottom:5px">${strategy.axisValue}</div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${strategy.color};margin-right:5px"></span>
                    ${strategy.seriesName}: <strong>${strategy.value}%</strong>
                  </div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${benchmark.color};margin-right:5px"></span>
                    ${benchmark.seriesName}: <strong>${benchmark.value}%</strong>
                  </div>
                `
              }
            },
            legend: { 
              data: ['策略回撤', '基准回撤'],
              bottom: 0
            },
            grid: { 
              top: '15%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: dates,
              axisLabel: { 
                rotate: 45,
                formatter: value => value.split('-')[1] + '月'
              }
            },
            yAxis: { 
              type: 'value',
              axisLabel: { 
                formatter: '{value}%'
              }
            },
            series: [
              {
                data: strategyDrawdown,
                type: 'line',
                smooth: true,
                name: '策略回撤',
                lineStyle: { 
                  width: 3,
                  color: '#F56C6C'
                },
                itemStyle: { 
                  color: '#F56C6C' 
                },
                areaStyle: { 
                  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: 'rgba(245, 108, 108, 0.5)' },
                    { offset: 1, color: 'rgba(245, 108, 108, 0.1)' }
                  ])
                }
              },
              {
                data: benchmarkDrawdown,
                type: 'line',
                smooth: true,
                name: '基准回撤',
                lineStyle: { 
                  width: 3,
                  type: 'dashed',
                  color: '#909399'
                },
                itemStyle: { 
                  color: '#909399' 
                }
              }
            ]
          })
        }
        
        // 3. 累计收益率对比
        if (returnChart.value) {
          const returnChartInstance = echarts.init(returnChart.value)
          const dates = ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06', 
                        '2024-07', '2024-08', '2024-09', '2024-10', '2024-11', '2024-12']
          const strategyReturn = [0, 5.2, 12.1, 8.5, 15.0, 18.2, 
                                 22.0, 20.5, 25.3, 28.1, 30.5, 15.6]
          const benchmarkReturn = [0, 2.1, 5.8, 6.2, 8.0, 7.5,
                                  9.2, 10.5, 12.8, 13.5, 14.2, 8.2]
          
          returnChartInstance.setOption({
            title: { text: '累计收益率对比', left: 'center' },
            tooltip: { 
              trigger: 'axis',
              formatter: params => {
                const strategy = params[0]
                const benchmark = params[1]
                return `
                  <div style="font-weight:bold;margin-bottom:5px">${strategy.axisValue}</div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${strategy.color};margin-right:5px"></span>
                    ${strategy.seriesName}: <strong>${strategy.value}%</strong>
                  </div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${benchmark.color};margin-right:5px"></span>
                    ${benchmark.seriesName}: <strong>${benchmark.value}%</strong>
                  </div>
                `
              }
            },
            legend: { 
              data: ['策略收益', '基准收益'],
              bottom: 0
            },
            grid: { 
              top: '15%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: dates,
              axisLabel: { 
                rotate: 45,
                formatter: value => value.split('-')[1] + '月'
              }
            },
            yAxis: { 
              type: 'value',
              axisLabel: { 
                formatter: '{value}%'
              }
            },
            series: [
              {
                data: strategyReturn,
                type: 'line',
                smooth: true,
                name: '策略收益',
                lineStyle: { 
                  width: 3,
                  color: '#409EFF'
                },
                itemStyle: { 
                  color: '#409EFF' 
                }
              },
              {
                data: benchmarkReturn,
                type: 'line',
                smooth: true,
                name: '基准收益',
                lineStyle: { 
                  width: 3,
                  type: 'dashed',
                  color: '#E6A23C'
                },
                itemStyle: { 
                  color: '#E6A23C' 
                }
              }
            ]
          })
        }
        
        // 4. 月度收益率对比
        if (monthlyReturnChart.value) {
          const monthlyReturnChartInstance = echarts.init(monthlyReturnChart.value)
          const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
          const strategyMonthlyReturn = [5.2, 6.9, -3.6, 2.4, 6.5, 3.2, 3.8, -1.5, 4.8, 2.8, 2.4, -14.9]
          const benchmarkMonthlyReturn = [2.1, 3.7, 0.4, 0.4, 1.8, -0.5, 1.7, 1.3, 2.3, 0.7, 0.7, -6.0]
          
          monthlyReturnChartInstance.setOption({
            title: { text: '月度收益率对比', left: 'center' },
            tooltip: { 
              trigger: 'axis',
              axisPointer: { type: 'shadow' },
              formatter: params => {
                const strategy = params[0]
                const benchmark = params[1]
                return `
                  <div style="font-weight:bold;margin-bottom:5px">${strategy.axisValue}</div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${strategy.color};margin-right:5px"></span>
                    ${strategy.seriesName}: <strong>${strategy.value}%</strong>
                  </div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${benchmark.color};margin-right:5px"></span>
                    ${benchmark.seriesName}: <strong>${benchmark.value}%</strong>
                  </div>
                `
              }
            },
            legend: { 
              data: ['策略收益', '基准收益'],
              bottom: 0
            },
            grid: { 
              top: '15%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: months,
              axisLabel: { 
                rotate: 45
              }
            },
            yAxis: { 
              type: 'value',
              axisLabel: { 
                formatter: '{value}%'
              }
            },
            series: [
              {
                data: strategyMonthlyReturn,
                type: 'bar',
                name: '策略收益',
                itemStyle: {
                  color: params => {
                    return params.value >= 0 ? '#67C23A' : '#F56C6C'
                  }
                }
              },
              {
                data: benchmarkMonthlyReturn,
                type: 'bar',
                name: '基准收益',
                itemStyle: {
                  color: params => {
                    return params.value >= 0 ? '#E6A23C' : '#909399'
                  }
                }
              }
            ]
          })
        }
        
        // 5. 行业饼图
        if (industryPieChart.value) {
          const industryPieChartInstance = echarts.init(industryPieChart.value)
          const data = [
            { value: 35, name: '银行' },
            { value: 25, name: '房地产' },
            { value: 20, name: '科技' },
            { value: 15, name: '消费' },
            { value: 5, name: '其他' }
          ]
          
          industryPieChartInstance.setOption({
            title: { 
              text: '持仓行业权重分布', 
              left: 'center',
              subtext: `总行业数: ${data.length}`,
              subtextStyle: {
                color: '#909399',
                fontSize: 12
              }
            },
            tooltip: { 
              trigger: 'item',
              formatter: '{a} <br/>{b}: {c}% ({d}%)'
            },
            legend: { 
              orient: 'vertical', 
              right: 10, 
              top: 'center',
              data: data.map(item => item.name)
            },
            series: [{
              name: '行业权重',
              type: 'pie',
              radius: ['50%', '70%'],
              avoidLabelOverlap: false,
              itemStyle: {
                borderRadius: 10,
                borderColor: '#fff',
                borderWidth: 2
              },
              label: {
                show: false,
                position: 'center'
              },
              emphasis: {
                label: {
                  show: true,
                  fontSize: '18',
                  fontWeight: 'bold',
                  formatter: '{b}\n{c}%'
                }
              },
              labelLine: {
                show: false
              },
              data: data
            }]
          })
        }
        
        // 6. 行业收益贡献
        if (industryPerformanceChart.value) {
          const industryPerformanceChartInstance = echarts.init(industryPerformanceChart.value)
          const industries = ['银行', '房地产', '科技', '消费', '其他']
          const contribution = [42.3, 30.8, 14.7, 9.6, 2.6]
          const relativeReturn = [2.1, 1.5, -0.8, -0.5, -0.2]
          
          industryPerformanceChartInstance.setOption({
            title: { 
              text: '行业收益贡献分析', 
              left: 'center' 
            },
            tooltip: { 
              trigger: 'axis',
              axisPointer: { type: 'shadow' },
              formatter: params => {
                const contrib = params[0]
                const relative = params[1]
                return `
                  <div style="font-weight:bold;margin-bottom:5px">${contrib.axisValue}</div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${contrib.color};margin-right:5px"></span>
                    ${contrib.seriesName}: <strong>${contrib.value}%</strong>
                  </div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${relative.color};margin-right:5px"></span>
                    ${relative.seriesName}: <strong>${relative.value}%</strong>
                  </div>
                `
              }
            },
            legend: { 
              data: ['收益贡献', '相对基准'],
              bottom: 0
            },
            grid: { 
              top: '15%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: industries,
              axisLabel: { 
                rotate: 45
              }
            },
            yAxis: { 
              type: 'value',
              axisLabel: { 
                formatter: '{value}%'
              }
            },
            series: [
              {
                name: '收益贡献',
                type: 'bar',
                barWidth: '40%',
                data: contribution,
                itemStyle: {
                  color: params => {
                    return params.value >= 30 ? '#67C23A' : 
                           params.value >= 20 ? '#409EFF' :
                           params.value >= 10 ? '#E6A23C' : '#909399'
                  }
                }
              },
              {
                name: '相对基准',
                type: 'line',
                symbolSize: 8,
                data: relativeReturn,
                lineStyle: {
                  width: 3,
                  color: '#F56C6C'
                },
                itemStyle: {
                  color: params => {
                    return params.value >= 0 ? '#67C23A' : '#F56C6C'
                  }
                }
              }
            ]
          })
        }
        
        // 7. 场景特定图表1 - 信号触发成功率分布
        if (scenarioChart1.value) {
          const scenarioChart1Instance = echarts.init(scenarioChart1.value)
          const xData = ['<50%', '50-60%', '60-70%', '70-80%', '80-90%', '>90%']
          const yData = [5, 10, 25, 35, 20, 5]
          
          scenarioChart1Instance.setOption({
            title: { 
              text: '信号触发成功率分布', 
              left: 'center',
              subtext: '按不同成功率区间统计信号数量',
              subtextStyle: {
                color: '#909399',
                fontSize: 12
              }
            },
            tooltip: { 
              trigger: 'axis',
              axisPointer: { type: 'shadow' }
            },
            grid: { 
              top: '20%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: xData,
              axisLabel: { 
                rotate: 45
              }
            },
            yAxis: { 
              type: 'value',
              name: '信号数量'
            },
            series: [{
              data: yData,
              type: 'bar',
              itemStyle: {
                color: params => {
                  const colorList = ['#F56C6C', '#E6A23C', '#409EFF', '#67C23A', '#67C23A', '#67C23A']
                  return colorList[params.dataIndex]
                }
              }
            }]
          })
        }
        
        // 8. 场景特定图表2 - 反弹周期分布
        if (scenarioChart2.value) {
          const scenarioChart2Instance = echarts.init(scenarioChart2.value)
          const xData = ['1-3天', '4-5天', '6-7天', '8-10天', '>10天']
          const yData = [15, 35, 25, 15, 10]
          
          scenarioChart2Instance.setOption({
            title: { 
              text: '反弹周期分布', 
              left: 'center',
              subtext: '从信号触发到卖出的持有天数分布',
              subtextStyle: {
                color: '#909399',
                fontSize: 12
              }
            },
            tooltip: { 
              trigger: 'axis',
              axisPointer: { type: 'shadow' }
            },
            grid: { 
              top: '20%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: xData,
              axisLabel: { 
                rotate: 45
              }
            },
            yAxis: { 
              type: 'value',
              name: '信号数量'
            },
            series: [{
              data: yData,
              type: 'bar',
              itemStyle: {
                color: params => {
                  const colorList = ['#67C23A', '#67C23A', '#409EFF', '#E6A23C', '#F56C6C']
                  return colorList[params.dataIndex]
                }
              }
            }]
          })
        }
        
        // 9. 大盘对比图表
        if (marketComparisonChart.value) {
          const marketComparisonChartInstance = echarts.init(marketComparisonChart.value)
          const dates = ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06', 
                        '2024-07', '2024-08', '2024-09', '2024-10', '2024-11', '2024-12']
          const strategyNav = [1.00, 1.05, 1.12, 1.08, 1.15, 1.18, 
                              1.22, 1.20, 1.25, 1.28, 1.30, 1.156]
          const hs300Nav = [1.00, 1.021, 1.058, 1.062, 1.080, 1.075,
                            1.092, 1.105, 1.128, 1.135, 1.142, 1.082]
          
          marketComparisonChartInstance.setOption({
            title: { 
              text: '策略表现 vs 沪深300指数', 
              left: 'center' 
            },
            tooltip: { 
              trigger: 'axis',
              formatter: params => {
                const strategy = params[0]
                const hs300 = params[1]
                return `
                  <div style="font-weight:bold;margin-bottom:5px">${strategy.axisValue}</div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${strategy.color};margin-right:5px"></span>
                    ${strategy.seriesName}: <strong>${strategy.value}</strong> (${(strategy.value * 100 - 100).toFixed(2)}%)
                  </div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${hs300.color};margin-right:5px"></span>
                    ${hs300.seriesName}: <strong>${hs300.value}</strong> (${(hs300.value * 100 - 100).toFixed(2)}%)
                  </div>
                `
              }
            },
            legend: { 
              data: ['策略净值', '沪深300'],
              bottom: 0
            },
            grid: { 
              top: '15%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: dates,
              axisLabel: { 
                rotate: 45,
                formatter: value => value.split('-')[1] + '月'
              }
            },
            yAxis: { 
              type: 'value',
              axisLabel: { 
                formatter: value => value.toFixed(2)
              }
            },
            series: [
              {
                data: strategyNav,
                type: 'line',
                smooth: true,
                name: '策略净值',
                lineStyle: { 
                  width: 3,
                  color: '#409EFF'
                },
                itemStyle: { 
                  color: '#409EFF' 
                }
              },
              {
                data: hs300Nav,
                type: 'line',
                smooth: true,
                name: '沪深300',
                lineStyle: { 
                  width: 3,
                  type: 'dashed',
                  color: '#E6A23C'
                },
                itemStyle: { 
                  color: '#E6A23C' 
                }
              }
            ]
          })
        }
        
        // 10. 行业对比图表
        if (industryComparisonChart.value) {
          const industryComparisonChartInstance = echarts.init(industryComparisonChart.value)
          
          industryComparisonChartInstance.setOption({
            title: { 
              text: '持仓行业权重 vs 市场行业权重', 
              left: 'center' 
            },
            tooltip: { 
              trigger: 'item'
            },
            legend: { 
              data: ['策略权重', '市场权重'],
              bottom: 0
            },
            radar: {
              indicator: [
                { name: '银行', max: 40 },
                { name: '房地产', max: 30 },
                { name: '科技', max: 35 },
                { name: '消费', max: 25 },
                { name: '其他', max: 15 }
              ],
              radius: '65%',
              splitNumber: 4,
              axisName: {
                color: '#333'
              },
              splitArea: {
                areaStyle: {
                  color: ['rgba(255, 255, 255, 0.5)'],
                  shadowColor: 'rgba(0, 0, 0, 0.2)',
                  shadowBlur: 10
                }
              },
              axisLine: {
                lineStyle: {
                  color: 'rgba(0, 0, 0, 0.2)'
                }
              },
              splitLine: {
                lineStyle: {
                  color: 'rgba(0, 0, 0, 0.2)'
                }
              }
            },
            series: [{
              type: 'radar',
              data: [
                {
                  value: [35, 25, 20, 15, 5],
                  name: '策略权重',
                  areaStyle: { 
                    opacity: 0.3,
                    color: '#67C23A'
                  },
                  itemStyle: { 
                    color: '#67C23A' 
                  },
                  lineStyle: {
                    width: 2,
                    color: '#67C23A'
                  }
                },
                {
                  value: [25, 15, 30, 20, 10],
                  name: '市场权重',
                  areaStyle: { 
                    opacity: 0.3,
                    color: '#409EFF'
                  },
                  itemStyle: { 
                    color: '#409EFF' 
                  },
                  lineStyle: {
                    width: 2,
                    color: '#409EFF'
                  }
                }
              ]
            }]
          })
        }
        
        // 11. 交易盈亏分布
        if (tradeReturnDistributionChart.value) {
          const tradeReturnDistributionChartInstance = echarts.init(tradeReturnDistributionChart.value)
          const xData = ['<-10%', '-10%~-5%', '-5%~0%', '0%~5%', '5%~10%', '10%~15%', '>15%']
          const yData = [3, 5, 8, 15, 25, 30, 10]
          
          tradeReturnDistributionChartInstance.setOption({
            title: { 
              text: '交易盈亏分布', 
              left: 'center',
              subtext: '按收益率区间统计交易次数',
              subtextStyle: {
                color: '#909399',
                fontSize: 12
              }
            },
            tooltip: { 
              trigger: 'axis',
              axisPointer: { type: 'shadow' }
            },
            grid: { 
              top: '20%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: xData,
              axisLabel: { 
                rotate: 45
              }
            },
            yAxis: { 
              type: 'value',
              name: '交易次数'
            },
            series: [{
              data: yData,
              type: 'bar',
              itemStyle: {
                color: params => {
                  const colorList = ['#F56C6C', '#F56C6C', '#E6A23C', '#409EFF', '#67C23A', '#67C23A', '#67C23A']
                  return colorList[params.dataIndex]
                }
              }
            }]
          })
        }
        
        // 12. 交易频率分析
        if (tradeFrequencyChart.value) {
          const tradeFrequencyChartInstance = echarts.init(tradeFrequencyChart.value)
          const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
          const buyData = [2, 3, 1, 2, 3, 2, 2, 1, 3, 2, 2, 1]
          const sellData = [1, 2, 1, 2, 2, 2, 1, 1, 2, 2, 1, 1]
          
          tradeFrequencyChartInstance.setOption({
            title: { 
              text: '交易频率分析', 
              left: 'center',
              subtext: '按月统计买入和卖出交易次数',
              subtextStyle: {
                color: '#909399',
                fontSize: 12
              }
            },
            tooltip: { 
              trigger: 'axis',
              axisPointer: { type: 'shadow' }
            },
            legend: { 
              data: ['买入', '卖出'],
              bottom: 0
            },
            grid: { 
              top: '20%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: months,
              axisLabel: { 
                rotate: 45
              }
            },
            yAxis: { 
              type: 'value',
              name: '交易次数'
            },
            series: [
              {
                name: '买入',
                data: buyData,
                type: 'bar',
                itemStyle: {
                  color: '#67C23A'
                }
              },
              {
                name: '卖出',
                data: sellData,
                type: 'bar',
                itemStyle: {
                  color: '#F56C6C'
                }
              }
            ]
          })
        }
        
        // 13. 持仓集中度变化
        if (positionConcentrationChart.value) {
          const positionConcentrationChartInstance = echarts.init(positionConcentrationChart.value)
          const dates = ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06', 
                        '2024-07', '2024-08', '2024-09', '2024-10', '2024-11', '2024-12']
          const top3Data = [85.2, 82.5, 80.3, 78.5, 75.2, 72.3, 70.5, 68.2, 65.8, 63.5, 60.2, 58.5]
          const top5Data = [92.5, 90.8, 88.5, 85.2, 82.5, 80.3, 78.5, 75.2, 72.3, 70.5, 68.2, 65.8]
          
          positionConcentrationChartInstance.setOption({
            title: { 
              text: '持仓集中度变化', 
              left: 'center',
              subtext: '前3和前5大持仓的集中度变化',
              subtextStyle: {
                color: '#909399',
                fontSize: 12
              }
            },
            tooltip: { 
              trigger: 'axis',
              formatter: params => {
                const top3 = params[0]
                const top5 = params[1]
                return `
                  <div style="font-weight:bold;margin-bottom:5px">${top3.axisValue}</div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${top3.color};margin-right:5px"></span>
                    ${top3.seriesName}: <strong>${top3.value}%</strong>
                  </div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${top5.color};margin-right:5px"></span>
                    ${top5.seriesName}: <strong>${top5.value}%</strong>
                  </div>
                `
              }
            },
            legend: { 
              data: ['前3集中度', '前5集中度'],
              bottom: 0
            },
            grid: { 
              top: '20%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: dates,
              axisLabel: { 
                rotate: 45,
                formatter: value => value.split('-')[1] + '月'
              }
            },
            yAxis: { 
              type: 'value',
              axisLabel: { 
                formatter: '{value}%'
              }
            },
            series: [
              {
                name: '前3集中度',
                data: top3Data,
                type: 'line',
                smooth: true,
                lineStyle: { 
                  width: 3,
                  color: '#409EFF'
                },
                itemStyle: { 
                  color: '#409EFF' 
                }
              },
              {
                name: '前5集中度',
                data: top5Data,
                type: 'line',
                smooth: true,
                lineStyle: { 
                  width: 3,
                  color: '#E6A23C'
                },
                itemStyle: { 
                  color: '#E6A23C' 
                }
              }
            ]
          })
        }
        
        // 14. 现金比例变化
        if (cashRatioChart.value) {
          const cashRatioChartInstance = echarts.init(cashRatioChart.value)
          const dates = ['2024-01', '2024-02', '2024-03', '2024-04', '2024-05', '2024-06', 
                        '2024-07', '2024-08', '2024-09', '2024-10', '2024-11', '2024-12']
          const cashRatioData = [25.2, 22.5, 20.3, 18.5, 15.2, 12.3, 10.5, 8.2, 15.8, 13.5, 10.2, 8.5]
          
          cashRatioChartInstance.setOption({
            title: { 
              text: '现金比例变化', 
              left: 'center',
              subtext: '现金占总资产比例的变化趋势',
              subtextStyle: {
                color: '#909399',
                fontSize: 12
              }
            },
            tooltip: { 
              trigger: 'axis',
              formatter: params => {
                const data = params[0]
                return `
                  <div style="font-weight:bold;margin-bottom:5px">${data.axisValue}</div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${data.color};margin-right:5px"></span>
                    现金比例: <strong>${data.value}%</strong>
                  </div>
                `
              }
            },
            grid: { 
              top: '20%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: dates,
              axisLabel: { 
                rotate: 45,
                formatter: value => value.split('-')[1] + '月'
              }
            },
            yAxis: { 
              type: 'value',
              axisLabel: { 
                formatter: '{value}%'
              }
            },
            series: [
              {
                data: cashRatioData,
                type: 'line',
                smooth: true,
                lineStyle: { 
                  width: 3,
                  color: '#67C23A'
                },
                itemStyle: { 
                  color: '#67C23A' 
                },
                areaStyle: { 
                  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                    { offset: 0, color: 'rgba(103, 194, 58, 0.5)' },
                    { offset: 1, color: 'rgba(103, 194, 58, 0.1)' }
                  ])
                }
              }
            ]
          })
        }
        
        // 15. 同类策略对比
        if (strategyComparisonChart.value) {
          const strategyComparisonChartInstance = echarts.init(strategyComparisonChart.value)
          const strategies = similarStrategies.value.map(s => s.name)
          const returns = similarStrategies.value.map(s => s.return)
          const maxDrawdowns = similarStrategies.value.map(s => s.maxDrawdown * -1) // 转为正数显示
          
          strategyComparisonChartInstance.setOption({
            title: { 
              text: '同类策略表现对比', 
              left: 'center',
              subtext: '累计收益与最大回撤对比',
              subtextStyle: {
                color: '#909399',
                fontSize: 12
              }
            },
            tooltip: { 
              trigger: 'axis',
              axisPointer: { type: 'cross' },
              formatter: params => {
                const returnData = params[0]
                const drawdownData = params[1]
                return `
                  <div style="font-weight:bold;margin-bottom:5px">${returnData.axisValue}</div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${returnData.color};margin-right:5px"></span>
                    ${returnData.seriesName}: <strong>${returnData.value}%</strong>
                  </div>
                  <div style="display:flex;align-items:center">
                    <span style="display:inline-block;width:10px;height:10px;background:${drawdownData.color};margin-right:5px"></span>
                    ${drawdownData.seriesName}: <strong>${drawdownData.value}%</strong>
                  </div>
                `
              }
            },
            legend: { 
              data: ['累计收益', '最大回撤(正值)'],
              bottom: 0
            },
            grid: { 
              top: '20%', 
              right: '3%', 
              bottom: '15%', 
              left: '5%' 
            },
            xAxis: { 
              type: 'category', 
              data: strategies,
              axisLabel: { 
                rotate: 45
              }
            },
            yAxis: [
              {
                type: 'value',
                name: '累计收益(%)',
                axisLabel: { 
                  formatter: '{value}%'
                }
              },
              {
                type: 'value',
                name: '最大回撤(%)',
                axisLabel: { 
                  formatter: '{value}%'
                }
              }
            ],
            series: [
              {
                name: '累计收益',
                data: returns,
                type: 'bar',
                yAxisIndex: 0,
                itemStyle: {
                  color: params => {
                    return params.value >= 15 ? '#67C23A' : 
                           params.value >= 12 ? '#E6A23C' : '#F56C6C'
                  }
                }
              },
              {
                name: '最大回撤(正值)',
                data: maxDrawdowns,
                type: 'line',
                yAxisIndex: 1,
                symbolSize: 8,
                lineStyle: {
                  width: 3,
                  color: '#F56C6C'
                },
                itemStyle: {
                  color: '#F56C6C'
                }
              }
            ]
          })
        }
      })
    }
    
    onMounted(() => {
      initCharts()
      window.addEventListener('resize', initCharts)
    })
    
    return {
      activeMetricsTab,
      activeIndustryTab,
      activeTradeTab,
      activePositionTab,
      activeComparisonTab,
      navChart,
      drawdownChart,
      returnChart,
      monthlyReturnChart,
      marketComparisonChart,
      industryComparisonChart,
      industryPieChart,
      industryPerformanceChart,
      scenarioChart1,
      scenarioChart2,
      tradeReturnDistributionChart,
      tradeFrequencyChart,
      positionConcentrationChart,
      cashRatioChart,
      strategyComparisonChart,
      positionDetailVisible,
      currentPositionDetail,
      tradeFilterForm,
      reportData,
      returnMetrics,
      riskMetrics,
      attributionMetrics,
      scenarioMetrics,
      scenarioAnalysis,
      industryComparison,
      industryPerformance,
      tradesDetail,
      tradeSummary,
      industryTradeAnalysis,
      filteredTradesDetail,
      industryOptions,
      positionsHistory,
      positionSummary,
      similarStrategies,
      strategyComparison,
      strategyRank,
      strategyConclusion,
      getPerformanceType,
      getPerformanceText,
      getRelativeValue,
      getRiskPerformanceType,
      getRankType,
      getEvaluationClass,
      getMetricIconColor,
      getValueColorClass,
      getIndustryPerformanceType,
      getIndustryPerformanceText,
      getIndustryAllocationType,
      getIndustryAllocationText,
      filterTrades,
      resetTradeFilter,
      sortTrades,
      sortPositions,
      showPositionDetail,
      exportReport
    }
  }
}
</script>

<style scoped>
.report-container {
  padding: 20px;
  max-width: 1600px;
  margin: 0 auto;
  background-color: var(--background-color);
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 15px 20px;
  background-color: var(--card-background);
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.header h1 {
  margin: 0;
  color: var(--text-color);
  font-size: 24px;
  font-weight: 500;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.report-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.overview-card, 
.metrics-card, 
.scenario-metrics-card, 
.trades-card, 
.positions-card, 
.comparison-card,
.industry-card {
  background-color: var(--card-background);
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

:deep(.el-card__header) {
  background-color: var(--card-background);
  font-weight: bold;
  border-bottom: 1px solid var(--border-color);
  padding: 15px 20px;
  color: var(--text-color);
}

:deep(.el-card__body) {
  padding: 20px;
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 30px;
}

.overview-item {
  text-align: center;
  padding: 20px;
  background: var(--card-background);
  border-radius: 4px;
  transition: all 0.3s;
  border: 1px solid var(--border-color);
}

.overview-item:hover {
  transform: translateY(-3px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.item-title {
  color: var(--text-color);
  font-size: 14px;
  margin-bottom: 8px;
}

.item-value {
  font-size: 24px;
  font-weight: bold;
  color: var(--text-color);
  display: flex;
  flex-direction: column;
  align-items: center;
}

.benchmark {
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: normal;
  margin-top: 5px;
}

.item-value.positive {
  color: #67c23a;
}

.item-value.negative {
  color: #f56c6c;
}

.item-value.warning {
  color: #e6a23c;
}

.strategy-description {
  margin-top: 30px;
}

.strategy-description h4 {
  margin: 0 0 15px 0;
  color: var(--text-color);
  font-size: 16px;
  font-weight: bold;
}

.description-section {
  margin-bottom: 15px;
}

.description-section h5 {
  margin: 0 0 8px 0;
  color: var(--text-color);
  font-size: 14px;
}

.description-section p {
  color: var(--text-color);
  line-height: 1.6;
  margin: 0;
  font-size: 14px;
}

.charts-section {
  margin-bottom: 20px;
}

.chart-card {
  height: 420px;
}

.chart-container {
  height: 350px;
  width: 100%;
}

.chart-footer {
  display: flex;
  justify-content: space-between;
  margin-top: 10px;
  font-size: 14px;
}

.chart-stat {
  color: var(--text-color);
}

.chart-stat .benchmark {
  color: var(--text-secondary);
  margin-left: 5px;
}

.scenario-metrics {
  padding: 20px 0;
}

.scenario-intro {
  margin-bottom: 20px;
}

.scenario-intro h4 {
  margin: 0 0 10px 0;
  color: var(--text-color);
  font-size: 16px;
  font-weight: bold;
}

.scenario-intro p {
  color: var(--text-color);
  line-height: 1.6;
  margin: 0;
  font-size: 14px;
}

.scenario-metric {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px;
  background: var(--card-background);
  border-radius: 4px;
  height: 100%;
  transition: all 0.3s;
  border: 1px solid var(--border-color);
}

.highlight-metric {
  border-left: 4px solid #409EFF;
  background-color: rgba(64, 158, 255, 0.05);
}

.scenario-metric:hover {
  transform: translateY(-3px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.metric-icon {
  flex-shrink: 0;
}

.metric-content {
  flex: 1;
}

.metric-name {
  font-weight: bold;
  color: var(--text-color);
  margin-bottom: 8px;
  font-size: 16px;
}

.metric-value {
  font-size: 20px;
  color: #409eff;
  margin-bottom: 5px;
  font-weight: bold;
}

.metric-value.excellent {
  color: #67C23A;
}

.metric-value.good {
  color: #409EFF;
}

.metric-value.medium {
  color: #E6A23C;
}

.metric-value.poor {
  color: #F56C6C;
}

.metric-benchmark {
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: normal;
  margin-left: 5px;
}

.metric-description {
  color: var(--text-secondary);
  font-size: 12px;
  margin-bottom: 10px;
}

.metric-comparison {
  margin-top: 10px;
}

.comparison-text {
  font-size: 12px;
  color: var(--text-color);
  margin-top: 5px;
}

.scenario-charts {
  margin-top: 30px;
}

.scenario-chart {
  background-color: var(--card-background);
  padding: 15px;
  border-radius: 4px;
  height: 350px;
}

.scenario-chart h4 {
  margin: 0 0 15px 0;
  text-align: center;
  color: var(--text-color);
  font-size: 16px;
  font-weight: bold;
}

.scenario-conclusion {
  margin-top: 30px;
}

.scenario-conclusion h4 {
  margin: 0 0 15px 0;
  color: var(--text-color);
  font-size: 16px;
  font-weight: bold;
}

.conclusion-content {
  background-color: var(--card-background);
  padding: 15px;
  border-radius: 4px;
}

.improvement-suggestions {
  margin-top: 15px;
}

.improvement-suggestions h5 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 14px;
  font-weight: bold;
}

.improvement-suggestions ul {
  margin: 0;
  padding-left: 20px;
  color: #606266;
  font-size: 14px;
  line-height: 1.6;
}

.industry-chart {
  background-color: var(--card-background);
  padding: 20px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.industry-chart h4 {
  margin: 0 0 15px 0;
  text-align: center;
  color: #303133;
  font-size: 16px;
  font-weight: bold;
}

.industry-comparison {
  background-color: var(--card-background);
  padding: 15px;
  border-radius: 4px;
  height: 350px;
  overflow-y: auto;
}

.industry-comparison h4 {
  margin: 0 0 15px 0;
  text-align: center;
  color: #303133;
  font-size: 16px;
  font-weight: bold;
}

.industry-performance {
  margin-top: 20px;
  background-color: var(--card-background);
  padding: 20px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.industry-performance h4 {
  margin: 0 0 15px 0;
  text-align: center;
  color: #303133;
  font-size: 16px;
  font-weight: bold;
}

.industry-performance-chart-container {
  height: 400px;
  width: 100%;
}

.performance-table {
  margin-top: 20px;
}

.trade-filter {
  margin-bottom: 20px;
  background-color: var(--card-background);
  padding: 15px;
  border-radius: 4px;
}

.trade-summary {
  margin-top: 20px;
  background-color: var(--card-background);
  padding: 15px;
  border-radius: 4px;
}

.summary-item {
  text-align: center;
  padding: 15px;
  background: #fff;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}

.summary-title {
  color: #606266;
  font-size: 14px;
  margin-bottom: 8px;
}

.summary-value {
  font-size: 20px;
  font-weight: bold;
  color: #409EFF;
}

.summary-value.positive {
  color: #67C23A;
}

.summary-value.negative {
  color: #F56C6C;
}

.trade-analysis-chart {
  background-color: var(--card-background);
  padding: 20px;
  border-radius: 4px;
  margin-bottom: 20px;
}

.trade-analysis-chart h4 {
  margin: 0 0 15px 0;
  text-align: center;
  color: #303133;
  font-size: 16px;
  font-weight: bold;
}

.trade-analysis-chart-container {
  height: 350px;
  width: 100%;
}

.trade-analysis-table {
  margin-top: 20px;
  background-color: var(--card-background);
  padding: 15px;
  border-radius: 4px;
}

.trade-analysis-table h4 {
  margin: 0 0 15px 0;
  text-align: center;
  color: #303133;
  font-size: 16px;
  font-weight: bold;
}

.position-chart {
  background-color: var(--card-background);
  padding: 15px;
  border-radius: 4px;
  height: 350px;
}

.position-chart h4 {
  margin: 0 0 15px 0;
  text-align: center;
  color: #303133;
  font-size: 16px;
  font-weight: bold;
}

.position-summary {
  margin-top: 20px;
  background-color: var(--card-background);
  padding: 15px;
  border-radius: 4px;
}

.comparison-content {
  padding: 15px;
}

.comparison-content h4 {
  margin: 0 0 15px 0;
  color: #303133;
  font-size: 16px;
  font-weight: bold;
}

.comparison-content p {
  color: #606266;
  margin-bottom: 20px;
  font-size: 14px;
}

.comparison-content p strong {
  color: #303133;
  font-weight: bold;
}

.comparison-chart {
  height: 400px;
  width: 100%;
  margin-bottom: 20px;
}

.radar-chart-container {
  height: 500px;
  width: 100%;
  margin: 0 auto;
}

.comparison-metrics {
  margin-top: 20px;
}

.metric-card {
  text-align: center;
  padding: 15px;
  background: #f5f7fa;
  border-radius: 4px;
  height: 100%;
  border: 1px solid #ebeef5;
}

.metric-title {
  color: #606266;
  font-size: 14px;
  margin-bottom: 8px;
}

.metric-value {
  font-size: 24px;
  font-weight: bold;
  color: #409EFF;
  margin-bottom: 5px;
}

.metric-value.positive {
  color: #67C23A;
}

.metric-value.negative {
  color: #F56C6C;
}

.metric-description {
  color: #909399;
  font-size: 12px;
}

.industry-comparison-table {
  margin-top: 20px;
}

.strategy-comparison-chart {
  height: 400px;
  width: 100%;
  margin-bottom: 20px;
}

.strategy-comparison-chart-container {
  height: 450px;
  width: 100%;
}

.strategy-comparison-conclusion {
  margin-top: 20px;
}

.strategy-comparison-conclusion h5 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 16px;
  font-weight: bold;
}

.detail-item {
  margin-bottom: 10px;
}

.detail-label {
  color: #606266;
  font-size: 14px;
}

.detail-value {
  color: #303133;
  font-size: 14px;
  font-weight: bold;
}

.excellent {
  color: #67C23A;
  font-weight: bold;
}

.good {
  color: #409EFF;
  font-weight: bold;
}

.medium {
  color: #E6A23C;
  font-weight: bold;
}

.medium-good {
  color: #409EFF;
  font-weight: bold;
}

.poor {
  color: #F56C6C;
  font-weight: bold;
}

/* 调整行业分析卡片高度 */
.industry-card {
  min-height: 600px;
}

/* 调整交易分析卡片高度 */
.trades-card {
  min-height: 700px;
}

/* 调整专业对比分析卡片高度 */
.comparison-card {
  min-height: 700px;
}

/* 调整雷达图标题位置 */
.radar-chart-container .echarts-title {
  text-align: center;
  padding-top: 20px;
}

/* 调整图表响应式布局 */
@media (max-width: 1200px) {
  .trade-analysis-chart-container,
  .industry-performance-chart-container,
  .radar-chart-container,
  .strategy-comparison-chart-container {
    height: 350px;
  }
}

@media (max-width: 992px) {
  .trade-analysis-chart-container,
  .industry-performance-chart-container,
  .radar-chart-container,
  .strategy-comparison-chart-container {
    height: 300px;
  }
  
  .industry-card,
  .trades-card,
  .comparison-card {
    min-height: auto;
  }
}

@media (max-width: 768px) {
  .trade-analysis-chart-container,
  .industry-performance-chart-container,
  .radar-chart-container,
  .strategy-comparison-chart-container {
    height: 250px;
  }
  
  .overview-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 576px) {
  .overview-grid {
    grid-template-columns: 1fr;
  }
  
  .header {
    flex-direction: column;
    gap: 15px;
    align-items: flex-start;
  }
  
  .header-actions {
    width: 100%;
    justify-content: flex-end;
  }
}

:deep(.el-table) {
  font-size: 14px;
}

:deep(.el-table .positive) {
  color: #67c23a;
  font-weight: bold;
}

:deep(.el-table .negative) {
  color: #f56c6c;
  font-weight: bold;
}

:deep(.el-tabs__item) {
  font-weight: bold;
}

:deep(.el-tabs__nav-wrap::after) {
  height: 1px;
}

:deep(.el-progress-bar) {
  padding-right: 0;
}

:deep(.el-progress-bar__outer) {
  border-radius: 0;
}

:deep(.el-progress-bar__inner) {
  border-radius: 0;
}
</style>