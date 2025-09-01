<template>
  <div class="scenario-detail">
    <!-- 面包屑导航 -->
    <div class="breadcrumb-container">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item :to="{ path: '/' }">{{ t('breadcrumb.home') }}</el-breadcrumb-item>
        <el-breadcrumb-item :to="{ path: '/scenarios' }">{{ t('menu.scenarios') }}</el-breadcrumb-item>
        <el-breadcrumb-item :to="{ path: `/scenario/${scenarioId}` }">{{ t('breadcrumb.scenarioDetail') }}</el-breadcrumb-item>
        <el-breadcrumb-item>{{ getTabLabel(activeTab) }}</el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <!-- 标签页导航 -->
    <div class="tabs-container" v-if="openTabs.length > 0">
      <el-tabs v-model="activeTab" type="card" closable @tab-remove="(targetName) => removeTab(targetName)" @tab-click="(tab) => { console.log('标签点击事件:', tab); switchTab(tab.name) }">
        <el-tab-pane 
          v-for="tab in openTabs" 
          :key="tab.key" 
          :label="tab.label" 
          :name="tab.key"
          :closable="tab.key !== 'data'"
        >
          <!-- 标签页内容 -->
          <div class="tab-content">
            <section class="content-only">

        
        

          

        <!-- 数据上传/管理 -->
        <div v-show="activeTab==='data'" class="data-section panel">
          <!-- 数据池管理 -->
          <div class="section-header">
            <h3>数据池管理</h3>
            <el-button type="primary" @click="showUploadDialog = true">
              <el-icon><Upload /></el-icon>
              上传数据
            </el-button>
          </div>
         
          <!-- 平台默认数据（独立列表，无操作） -->
          <div class="platform-data-section">
            <h4>平台默认数据</h4>
            <p class="section-description">平台提供的标准数据集（只读）</p>
            <el-table :data="platformData" style="width: 100%">
              <el-table-column prop="name" label="数据集" min-width="220" />
              <el-table-column prop="type" label="类型" width="160" />
              <el-table-column prop="size" label="大小" width="120" />
            </el-table>
          </div>

          <!-- 用户自定义数据 -->
          <div class="custom-data-section">
            <h4>自定义数据</h4>
            <p class="section-description">用户上传的数据文件</p>
            
            <!-- 数据文件表格 -->
            <el-table :data="dataFiles" style="width: 100%">
              <el-table-column prop="name" label="文件名" width="200" />
              <el-table-column prop="type" label="数据类型" width="120" />
              <el-table-column prop="size" label="数据大小" width="120" />
              <el-table-column prop="uploadTime" label="上传时间" width="120" />
              <el-table-column prop="status" label="状态" width="100">
                <template #default="scope">
                  <el-tag :type="scope.row.status === 'valid' ? 'success' : 'danger'">
                    {{ scope.row.status === 'valid' ? '有效' : '需检查' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="200">
                <template #default="scope">
                  <el-button size="small" @click="viewData(scope.row)">查看</el-button>
                  <el-button size="small" type="primary" @click="editData(scope.row)">编辑</el-button>
                  <el-button size="small" type="danger" @click="deleteData(scope.row)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
          
          <!-- 数据预览 -->
          <div v-if="selectedData" class="data-preview">
            <h4>数据预览 - {{ selectedData?.name || '未知文件' }}</h4>
            <div class="preview-info">
              <el-tag type="info">共 {{ selectedData?.totalRows || selectedData?.preview?.length || 0 }} 行</el-tag>
              <el-tag type="success">{{ selectedData?.columns || '未知' }} 列</el-tag>
            </div>
            <el-table :data="selectedData?.preview || []" height="400" style="width: 100%">
              <el-table-column 
                v-for="col in getPreviewColumns(selectedData?.preview || [])" 
                :key="col.prop"
                :prop="col.prop" 
                :label="col.label"
                :width="col.width"
              />
            </el-table>
          </div>
        </div>

        <!-- 场景因子库 -->
         <div v-show="activeTab==='factors'" class="factors-section panel">
           <!-- 场景因子库导航栏 -->
           <div class="scenario-factor-nav">
             <div class="custom-tab-nav">
               <div class="tab-button active">场景因子库</div>
             </div>
             
             <!-- 场景因子库（合并视图） -->
             <div class="tab-content">
                 <div class="selected-factors-content">
                   <div class="section-header">
                     <h3>场景因子库</h3>
                     <div class="actions">
                       <el-button type="primary" @click="openCreateCombinationFactor">新建组合因子</el-button>
                     </div>
                   </div>
                   
                   <!-- 搜索和筛选 -->
                   <div class="search-filter-section">
                     <el-input
                       v-model="searchKeyword"
                       placeholder="请输入因子名称或公式"
                       style="width: 300px; margin-right: 16px;"
                       clearable
                     >
                       <template #prefix>
                         <el-icon><Search /></el-icon>
                       </template>
                     </el-input>
                     <el-select v-model="filterType" placeholder="因子类型" style="width: 150px; margin-right: 16px;" clearable>
                       <el-option label="全部" value=""></el-option>
                       <el-option label="技术因子" value="technical"></el-option>
                       <el-option label="财务因子" value="financial"></el-option>
                       <el-option label="量价因子" value="volume"></el-option>
                       <el-option label="基础因子" value="basic"></el-option>
                       <el-option label="组合因子" value="combination"></el-option>
                       <el-option label="自定义因子" value="custom"></el-option>
                     </el-select>
                     <el-select v-model="filterStatus" placeholder="状态" style="width: 120px; margin-right: 16px;" clearable>
                       <el-option label="全部" value=""></el-option>
                       <el-option label="已启用" value="active"></el-option>
                       <el-option label="未启用" value="inactive"></el-option>
                     </el-select>
                     <el-checkbox v-model="filterPreferred" style="margin-right: 16px;">偏好因子</el-checkbox>
                     <el-button type="primary" @click="handleSearch">
                       <el-icon><Search /></el-icon>
                       搜索
                     </el-button>
                     <el-button @click="handleReset">重置</el-button>
                   </div>
                   
                   <!-- 因子卡片列表 -->
                   <div class="factors-cards-container">
                     <div class="factors-grid">
                       <el-card
                         v-for="factor in paginatedSelectedFactors"
                         :key="factor.id"
                         class="factor-card selected-factor-card"
                         shadow="hover"
                       >
                         <div class="factor-header">
                           <div class="factor-title-row">
                             <h3>{{ factor.name }}</h3>
                             <div class="factor-icons">
                               <div 
                                 class="heart-icon"
                                 :class="{ 'heart-active': isPreferred(factor) }"
                                 @click.stop="togglePreference(factor)"
                                 title="偏好因子"
                               ></div>
                             </div>
                           </div>
                           <div class="factor-tags">
                             <el-tag :type="getFactorTypeColor(factor.type)" size="small">
                               {{ factor.type }}
                             </el-tag>
                             <el-tag v-if="factor.isCustom" size="small" type="success">自定义</el-tag>
                             <el-tag v-if="factor.type==='combination'" size="small" type="warning">组合</el-tag>
                             <el-tag v-if="isPreferred(factor)" size="small" type="danger">偏好</el-tag>
                           </div>
                         </div>
                         <p class="description">{{ factor.description }}</p>
                         <div class="factor-meta">
                           <el-tag size="small" type="info">{{ factor.frequency }}</el-tag>
                           <el-tag size="small" :type="factor.status === 'active' ? 'success' : 'danger'">
                             {{ factor.status === 'active' ? '已启用' : '未启用' }}
                           </el-tag>
                         </div>
                         <div class="factor-formula">
                           <el-tooltip effect="dark" :content="getFactorFormula(factor)" placement="top">
                             <span class="formula-text" v-if="!factor.formulaLatex">{{ truncateFormula(getFactorFormula(factor)) }}</span>
                           </el-tooltip>
                           <div v-if="factor.formulaLatex" class="formula-latex"><LatexFormula :latex="factor.formulaLatex" :display="false" /></div>
                         </div>
                         <div class="factor-actions">
                           <el-button type="danger" size="small" @click="removeScenarioFactor(factor.id)">
                             移除
                           </el-button>
                         </div>
                       </el-card>
                     </div>
                     
                     <!-- 分页 -->
                     <div class="pagination-container">
                       <el-pagination
                         v-model:current-page="currentPage"
                         v-model:page-size="pageSize"
                         :page-sizes="[8, 16, 24, 32]"
                         :total="filteredSelectedFactors.length"
                         layout="total, sizes, prev, pager, next, jumper"
                         @size-change="handleSizeChange"
                         @current-change="handleCurrentChange"
                       />
                     </div>
                   </div>
                 </div>
             </div>
           </div>
         </div>


            </section>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
    
    <!-- 数据上传对话框 -->
    <el-dialog v-model="showUploadDialog" title="上传数据文件" width="800px">
      <el-form :model="uploadForm" label-width="100px">
        <el-form-item label="数据文件">
          <el-upload
            class="upload-demo"
            drag
            action="#"
            :auto-upload="false"
            :on-change="handleFileChange"
            :file-list="fileList"
            accept=".xlsx,.csv"
            :before-upload="beforeUpload"
          >
            <el-icon class="el-icon--upload"><upload-filled /></el-icon>
            <div class="el-upload__text">
              拖拽文件到此处或 <em>点击上传</em>
            </div>
            <template #tip>
              <div class="el-upload__tip">
                支持Excel (.xlsx) 和 CSV (.csv) 格式，最大10MB
              </div>
            </template>
          </el-upload>
        </el-form-item>
        
        <el-form-item label="数据模板">
          <el-button @click="downloadTemplate('csv')">下载CSV模板</el-button>
          <el-button @click="downloadTemplate('xlsx')">下载Excel模板</el-button>
          <el-button @click="showTemplateInfo = true" type="info" size="small">查看字段要求</el-button>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showUploadDialog = false">取消</el-button>
          <el-button type="primary" @click="uploadData" :disabled="!uploadForm.file">上传数据</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 查看自定义因子对话框 -->
    <el-dialog v-model="showViewFactorDialog" title="查看自定义因子" width="600px">
      <div v-if="selectedFactor" class="factor-detail">
        <div class="factor-info">
          <h3>{{ selectedFactor.name }}</h3>
          <p class="description">{{ selectedFactor.description }}</p>
          <div class="factor-meta">
            <el-tag :type="getFactorTypeColor(selectedFactor.type)" size="small">
              {{ selectedFactor.type }}
            </el-tag>
            <el-tag size="small" type="info">{{ selectedFactor.frequency }}</el-tag>
            <el-tag size="small" :type="selectedFactor.status === 'active' ? 'success' : 'danger'">
              {{ selectedFactor.status === 'active' ? '已启用' : '未启用' }}
            </el-tag>
          </div>
        </div>
        
        <div class="factor-formula-section">
          <h4>因子公式</h4>
          <div class="formula-display">
            {{ selectedFactor.formula }}
          </div>
        </div>
        
        <div v-if="selectedFactor.isCombination" class="combination-factors">
          <h4>组合因子权重</h4>
          <div class="weight-list">
            <div v-for="factor in selectedFactor.combinationFactors" :key="factor.name" class="weight-item">
              <span>{{ factor.name }}</span>
              <span>{{ factor.weight }}%</span>
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showViewFactorDialog = false">关闭</el-button>
          <el-button type="primary" @click="editCustomFactor(selectedFactor); showViewFactorDialog = false">
            编辑因子
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 创建自定义因子对话框 -->
    <el-dialog v-model="showCreateFactorDialog" title="创建自定义因子" width="95%" :close-on-click-modal="false">
      <div class="factor-editor-container">
        <!-- 因子创建模式选择 -->
        <div class="factor-mode-tabs">
          <el-tabs v-model="factorCreationMode" class="factor-tabs">
            <el-tab-pane label="单因子自定义" name="single">
              <el-icon><TrendCharts /></el-icon>
            </el-tab-pane>
            <el-tab-pane label="组合因子自定义" name="combination">
              <el-icon><DataAnalysis /></el-icon>
            </el-tab-pane>
          </el-tabs>
        </div>

        <!-- 单因子自定义模式 -->
        <div v-if="factorCreationMode === 'single'" class="factor-editor-main">
          <!-- 左侧组件库 -->
          <div class="component-library">
            <div class="library-tabs">
              <el-tabs v-model="activeComponentTab">
                <el-tab-pane label="基础因子" name="baseFactors">
                  <div class="component-list">
                    <div
                      v-for="factor in baseFactors"
                      :key="factor.id"
                      class="component-item"
                      draggable="true"
                      @dragstart="handleDragStart($event, factor)"
                    >
                      <el-icon>
                        <component :is="factor.icon" />
                      </el-icon>
                      <span>{{ factor.name }}</span>
                    </div>
                  </div>
                </el-tab-pane>

                <el-tab-pane label="基础运算" name="operations">
                  <div class="component-list">
                    <div
                      v-for="component in basicOperations"
                      :key="component.id"
                      class="component-item"
                      draggable="true"
                      @dragstart="handleDragStart($event, component)"
                    >
                      <el-icon>
                        <component :is="component.icon" />
                      </el-icon>
                      <span>{{ component.name }}</span>
                    </div>
                  </div>
                </el-tab-pane>

                <el-tab-pane label="时间序列" name="timeSeries">
                  <div class="component-list">
                    <div
                      v-for="component in timeSeriesOperations"
                      :key="component.id"
                      class="component-item"
                      draggable="true"
                      @dragstart="handleDragStart($event, component)"
                    >
                      <el-icon>
                        <component :is="component.icon" />
                      </el-icon>
                      <span>{{ component.name }}</span>
                    </div>
                  </div>
                </el-tab-pane>

                <el-tab-pane label="条件判断" name="conditionals">
                  <div class="component-list">
                    <div
                      v-for="component in conditionalOperations"
                      :key="component.id"
                      class="component-item"
                      draggable="true"
                      @dragstart="handleDragStart($event, component)"
                    >
                      <el-icon>
                        <component :is="component.icon" />
                      </el-icon>
                      <span>{{ component.name }}</span>
                    </div>
                  </div>
                </el-tab-pane>
              </el-tabs>
            </div>
          </div>

          <!-- 中间编辑区域 -->
          <div class="factor-editing-area">
            <div class="editing-header">
              <h4>因子编辑区域</h4>
              <p>拖拽组件到此处构建因子逻辑</p>
            </div>

            <div
              class="editing-canvas"
              @dragover.prevent="handleDragOver"
              @drop.prevent="handleDrop"
            >
              <div v-if="factorComponents.length === 0" class="empty-canvas">
                <el-empty description="拖拽组件开始构建因子" />
              </div>

              <div
                v-for="(component, index) in factorComponents"
                :key="component.id"
                class="canvas-component"
                :class="{ 'selected': selectedComponentIndex === index }"
                @click="selectComponent(index)"
                draggable="true"
                @dragstart="handleCanvasDragStart($event, component)"
              >
                <div class="component-header">
                  <el-icon>
                    <component :is="component.icon" />
                  </el-icon>
                  <span>{{ component.name }}</span>
                  <el-button
                    size="small"
                    type="danger"
                    @click.stop="removeComponent(index)"
                    class="remove-btn"
                  >
                    <el-icon><Close /></el-icon>
                  </el-button>
                </div>

                <div class="component-config">
                  <!-- 单参数函数组件配置（abs/sqrt/cbrt/exp/log/log1p） -->
                  <div v-if="component.type === 'operation' && ['abs','sqrt','cbrt','exp','log','log1p'].includes(component.id)" class="unary-config">
                    <div
                      class="drop-zone"
                      @dragover.prevent="handleDropZoneOver"
                      @drop.prevent="handleDropZoneDrop($event, component, 'param1')"
                    >
                      <div v-if="component.param1" class="dropped-item">
                        {{ component.param1.name }}
                        <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'param1')"><Close /></el-icon>
                      </div>
                      <div v-else class="drop-placeholder">
                        拖拽输入表达式
                      </div>
                    </div>
                  </div>

                  <!-- 取余/幂配置（双参数） -->
                  <div v-if="component.type === 'operation' && ['mod','pow'].includes(component.id)" class="binary-config">
                    <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component, 'param1')">
                      <div v-if="component.param1" class="dropped-item">
                        {{ component.param1.name }}
                        <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'param1')"><Close /></el-icon>
                      </div>
                      <div v-else class="drop-placeholder">左参数</div>
                    </div>
                    <div class="operator">{{ component.id.toUpperCase() }}</div>
                    <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component, 'param2')">
                      <div v-if="component.param2" class="dropped-item">
                        {{ component.param2.name }}
                        <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'param2')"><Close /></el-icon>
                      </div>
                      <div v-else class="drop-placeholder">右参数</div>
                    </div>
                  </div>

                  <!-- 时间序列扩展配置 -->
                  <div v-if="component.type === 'timeSeries'" class="time-extended-config">
                    <div class="row">
                      <el-input-number v-model="component.window" :min="1" size="small" placeholder="窗口" />
                      <el-select v-model="component.method" size="small" placeholder="方法" style="margin-left:8px;">
                        <el-option v-for="m in ['lag','mean','median','std','sum','max_roll','min_roll','quantile','skew','kurt','diff','cumdiff','ema','wma','momentum','slope','r2']" :key="m" :label="m.toUpperCase()" :value="m" />
                      </el-select>
                    </div>
                    <div class="row" v-if="['quantile'].includes(component.method)">
                      <el-input-number v-model="component.quantile" :min="0" :max="1" :step="0.05" size="small" placeholder="分位(0-1)" />
                    </div>
                    <div class="row" v-if="['diff'].includes(component.method)">
                      <el-input-number v-model="component.order" :min="1" :max="5" size="small" placeholder="阶数" />
                    </div>
                    <div class="row" v-if="['ema'].includes(component.method)">
                      <el-input-number v-model="component.span" :min="1" :max="120" size="small" placeholder="SPAN" />
                    </div>
                  </div>

                  <!-- 分段函数配置 -->
                  <div v-if="component.type === 'piecewise'" class="piecewise-config">
                    <div class="branches">
                      <div v-for="(b, bi) in (component.branches || (component.branches = []))" :key="bi" class="branch-row">
                        <span>条件</span>
                        <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, b, 'condition')">
                          <div v-if="b.condition" class="dropped-item">{{ b.condition.name }}<el-icon class="remove-icon" @click.stop="b.condition=null"><Close /></el-icon></div>
                          <div v-else class="drop-placeholder">拖拽表达式</div>
                        </div>
                        <span>→ 值</span>
                        <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, b, 'value')">
                          <div v-if="b.value" class="dropped-item">{{ b.value.name }}<el-icon class="remove-icon" @click.stop="b.value=null"><Close /></el-icon></div>
                          <div v-else class="drop-placeholder">拖拽表达式</div>
                        </div>
                        <el-button size="small" type="danger" @click="component.branches.splice(bi,1)">删除</el-button>
                      </div>
                      <el-button size="small" @click="(component.branches.push({condition:null,value:null}))">新增分段</el-button>
                    </div>
                    <div class="otherwise">
                      <span>ELSE</span>
                      <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component, 'otherwise')">
                        <div v-if="component.otherwise" class="dropped-item">{{ component.otherwise.name }}<el-icon class="remove-icon" @click.stop="component.otherwise=null"><Close /></el-icon></div>
                        <div v-else class="drop-placeholder">拖拽默认值表达式</div>
                      </div>
                    </div>
                  </div>
                  <!-- 括号分组组件配置（一个输入） -->
                  <div v-if="component.type === 'group'" class="group-config">
                    <div
                      class="drop-zone"
                      @dragover.prevent="handleDropZoneOver"
                      @drop.prevent="handleDropZoneDrop($event, component, 'param1')"
                    >
                      <div v-if="component.param1" class="dropped-item">
                        {{ component.param1.name }}
                        <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'param1')"><Close /></el-icon>
                      </div>
                      <div v-else class="drop-placeholder">
                        将子表达式/因子拖到这里（会被括号包裹）
                      </div>
                    </div>

                    <!-- 若括号中承载的是一个运算组件，则展开其参数槽，便于就地填入 A/B 等因子 -->
                    <div v-if="component.param1 && component.param1.type === 'operation'" class="nested-op-config">
                      <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component.param1, 'param1')">
                        <div v-if="component.param1.param1" class="dropped-item">
                          {{ component.param1.param1.name }}
                          <el-icon class="remove-icon" @click.stop="clearDropZone(component.param1, 'param1')"><Close /></el-icon>
                        </div>
                        <div v-else class="drop-placeholder">左参数</div>
                      </div>
                      <div class="operator">{{ getOperatorSymbol(component.param1.id) }}</div>
                      <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component.param1, 'param2')">
                        <div v-if="component.param1.param2" class="dropped-item">
                          {{ component.param1.param2.name }}
                          <el-icon class="remove-icon" @click.stop="clearDropZone(component.param1, 'param2')"><Close /></el-icon>
                        </div>
                        <div v-else class="drop-placeholder">右参数</div>
                      </div>
                    </div>
                  </div>
                  <!-- 运算组件配置 -->
                  <div v-if="component.type === 'operation'" class="operation-config">
                    <div
                      class="drop-zone"
                      @dragover.prevent="handleDropZoneOver"
                      @drop.prevent="handleDropZoneDrop($event, component, 'param1')"
                    >
                      <div v-if="component.param1" class="dropped-item">
                        {{ component.param1.name }}
                        <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'param1')"><Close /></el-icon>
                      </div>
                      <div v-else class="drop-placeholder">
                        拖拽因子到这里
                      </div>
                    </div>

                    <!-- 若左参数是括号(group)，展开括号内部的配置槽位 -->
                    <div v-if="component.param1 && component.param1.type === 'group'" class="nested-group-config">
                      <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component.param1, 'param1')">
                        <div v-if="component.param1.param1" class="dropped-item">
                          {{ component.param1.param1.name }}
                          <el-icon class="remove-icon" @click.stop="clearDropZone(component.param1, 'param1')"><Close /></el-icon>
                        </div>
                        <div v-else class="drop-placeholder">括号内表达式</div>
                      </div>
                      <!-- 如果括号内承载的是一个运算组件，则继续展开其左右参数 -->
                      <div v-if="component.param1.param1 && component.param1.param1.type === 'operation'" class="nested-op-config">
                        <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component.param1.param1, 'param1')">
                          <div v-if="component.param1.param1.param1" class="dropped-item">
                            {{ component.param1.param1.param1.name }}
                            <el-icon class="remove-icon" @click.stop="clearDropZone(component.param1.param1, 'param1')"><Close /></el-icon>
                          </div>
                          <div v-else class="drop-placeholder">左参数</div>
                        </div>
                        <div class="operator">{{ getOperatorSymbol(component.param1.param1.id) }}</div>
                        <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component.param1.param1, 'param2')">
                          <div v-if="component.param1.param1.param2" class="dropped-item">
                            {{ component.param1.param1.param2.name }}
                            <el-icon class="remove-icon" @click.stop="clearDropZone(component.param1.param1, 'param2')"><Close /></el-icon>
                          </div>
                          <div v-else class="drop-placeholder">右参数</div>
                        </div>
                      </div>
                    </div>

                    <div class="operator">
                      {{ getOperatorSymbol(component.id) }}
                    </div>

                    <div
                      class="drop-zone"
                      @dragover.prevent="handleDropZoneOver"
                      @drop.prevent="handleDropZoneDrop($event, component, 'param2')"
                    >
                      <div v-if="component.param2" class="dropped-item">
                        {{ component.param2.name }}
                        <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'param2')"><Close /></el-icon>
                      </div>
                      <div v-else class="drop-placeholder">
                        拖拽因子到这里
                      </div>
                    </div>

                    <!-- 若右参数是括号(group)，展开括号内部的配置槽位 -->
                    <div v-if="component.param2 && component.param2.type === 'group'" class="nested-group-config">
                      <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component.param2, 'param1')">
                        <div v-if="component.param2.param1" class="dropped-item">
                          {{ component.param2.param1.name }}
                          <el-icon class="remove-icon" @click.stop="clearDropZone(component.param2, 'param1')"><Close /></el-icon>
                        </div>
                        <div v-else class="drop-placeholder">括号内表达式</div>
                      </div>
                      <!-- 如果括号内承载的是一个运算组件，则继续展开其左右参数 -->
                      <div v-if="component.param2.param1 && component.param2.param1.type === 'operation'" class="nested-op-config">
                        <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component.param2.param1, 'param1')">
                          <div v-if="component.param2.param1.param1" class="dropped-item">
                            {{ component.param2.param1.param1.name }}
                            <el-icon class="remove-icon" @click.stop="clearDropZone(component.param2.param1, 'param1')"><Close /></el-icon>
                          </div>
                          <div v-else class="drop-placeholder">左参数</div>
                        </div>
                        <div class="operator">{{ getOperatorSymbol(component.param2.param1.id) }}</div>
                        <div class="drop-zone" @dragover.prevent="handleDropZoneOver" @drop.prevent="handleDropZoneDrop($event, component.param2.param1, 'param2')">
                          <div v-if="component.param2.param1.param2" class="dropped-item">
                            {{ component.param2.param1.param2.name }}
                            <el-icon class="remove-icon" @click.stop="clearDropZone(component.param2.param1, 'param2')"><Close /></el-icon>
                          </div>
                          <div v-else class="drop-placeholder">右参数</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- 时间序列组件配置 -->
                  <div v-if="component.type === 'timeSeries'" class="time-config">
                    <div
                      class="drop-zone"
                      @dragover.prevent="handleDropZoneOver"
                      @drop.prevent="handleDropZoneDrop($event, component, 'target')"
                    >
                      <div v-if="component.target" class="dropped-item">
                        {{ component.target.name }}
                        <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'target')"><Close /></el-icon>
                      </div>
                      <div v-else class="drop-placeholder">
                        拖拽因子到这里
                      </div>
                    </div>

                    <el-input-number
                      v-model="component.window"
                      placeholder="窗口期"
                      size="small"
                      :min="1"
                    />
                    <el-select v-model="component.method" placeholder="计算方法" size="small">
                      <el-option label="均值" value="mean" />
                      <el-option label="标准差" value="std" />
                      <el-option label="最大值" value="max" />
                      <el-option label="最小值" value="min" />
                    </el-select>
                  </div>

                  <!-- 条件判断组件配置 -->
                  <div v-if="component.type === 'conditional'" class="conditional-config">
                    <div
                      class="drop-zone"
                      @dragover.prevent="handleDropZoneOver"
                      @drop.prevent="handleDropZoneDrop($event, component, 'condition')"
                    >
                      <div v-if="component.condition" class="dropped-item">
                        {{ component.condition.name }}
                        <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'condition')"><Close /></el-icon>
                      </div>
                      <div v-else class="drop-placeholder">
                        条件表达式
                      </div>
                    </div>

                    <div class="conditional-branches">
                      <div
                        class="drop-zone"
                        @dragover.prevent="handleDropZoneOver"
                        @drop.prevent="handleDropZoneDrop($event, component, 'trueValue')"
                      >
                        <div v-if="component.trueValue" class="dropped-item">
                          {{ component.trueValue.name }}
                          <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'trueValue')"><Close /></el-icon>
                        </div>
                        <div v-else class="drop-placeholder">
                          真值表达式
                        </div>
                      </div>

                      <div
                        class="drop-zone"
                        @dragover.prevent="handleDropZoneOver"
                        @drop.prevent="handleDropZoneDrop($event, component, 'falseValue')"
                      >
                        <div v-if="component.falseValue" class="dropped-item">
                          {{ component.falseValue.name }}
                          <el-icon class="remove-icon" @click.stop="clearDropZone(component, 'falseValue')"><Close /></el-icon>
                        </div>
                        <div v-else class="drop-placeholder">
                          假值表达式
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- 基础因子显示 -->
                  <div v-if="component.type === 'base'" class="base-factor-display">
                    <el-tag type="info">{{ component.name }}</el-tag>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 右侧因子属性配置 -->
          <div class="factor-attributes">
            <h4>因子属性配置</h4>

            <el-form :model="factorForm" label-width="120px" class="factor-form">
              <el-form-item label="因子名称 *" required>
                <el-input
                  v-model="factorForm.name"
                  placeholder="输入因子名称"
                  clearable
                />
              </el-form-item>

              <el-form-item label="因子描述">
                <el-input
                  v-model="factorForm.description"
                  type="textarea"
                  :rows="3"
                  placeholder="描述因子的用途和含义"
                />
              </el-form-item>

              <el-form-item label="因子类型">
                <el-select v-model="factorForm.type" placeholder="选择因子类型">
                  <el-option label="技术因子" value="technical" />
                  <el-option label="财务因子" value="financial" />
                  <el-option label="情绪因子" value="sentiment" />
                  <el-option label="宏观因子" value="macro" />
                </el-select>
              </el-form-item>

              <el-form-item label="计算频率">
                <el-select v-model="factorForm.computeFrequency" placeholder="选择计算频率">
                  <el-option label="实时(1分钟)" value="1m" />
                  <el-option label="15分钟" value="15m" />
                  <el-option label="日频" value="1d" />
                  <el-option label="延迟日频" value="1d_delay" />
                </el-select>
              </el-form-item>

              <el-form-item label="延迟时间(分钟)">
                <el-input-number
                  v-model="factorForm.delayMinutes"
                  :min="0"
                  :max="1440"
                  placeholder="延迟时间"
                />
                <span class="form-tip">从计算完成到可用的延迟时间</span>
              </el-form-item>

              <el-form-item label="适用股票池">
                <el-select v-model="factorForm.stockPool" placeholder="选择股票池">
                  <el-option label="全部" value="all" />
                  <el-option label="沪深300" value="hs300" />
                  <el-option label="中证500" value="zz500" />
                  <el-option label="创业板" value="cyb" />
                </el-select>
              </el-form-item>

              <el-form-item label="因子状态">
                <el-radio-group v-model="factorForm.status">
                  <el-radio label="active">启用</el-radio>
                  <el-radio label="inactive">停用</el-radio>
                </el-radio-group>
              </el-form-item>
            </el-form>

            <!-- 因子公式预览 -->
            <div class="formula-preview">
              <h4>因子公式</h4>
              <div class="formula-content">
                {{ generateFactorFormula() || '暂无公式' }}
              </div>
            </div>
          </div>
        </div>

        <!-- 组合因子自定义模式 -->
        <div v-if="factorCreationMode === 'combination'" class="combination-factor-main">
          <!-- 左侧组件库 -->
          <div class="component-library">
            <div class="library-tabs">
              <el-tabs v-model="activeComponentTab">
                <el-tab-pane label="基础因子" name="baseFactors">
                  <div class="component-list">
                    <div
                      v-for="factor in baseFactors"
                      :key="factor.id"
                      class="component-item"
                      draggable="true"
                      @dragstart="handleDragStart($event, factor)"
                    >
                      <el-icon>
                        <component :is="factor.icon" />
                      </el-icon>
                      <span>{{ factor.name }}</span>
                    </div>
                  </div>
                </el-tab-pane>

                <el-tab-pane label="基础运算" name="operations">
                  <div class="component-list">
                    <div
                      v-for="component in basicOperations"
                      :key="component.id"
                      class="component-item"
                      draggable="true"
                      @dragstart="handleDragStart($event, component)"
                    >
                      <el-icon>
                        <component :is="component.icon" />
                      </el-icon>
                      <span>{{ component.name }}</span>
                    </div>
                  </div>
                </el-tab-pane>

                <el-tab-pane label="时间序列" name="timeSeries">
                  <div class="component-list">
                    <div
                      v-for="component in timeSeriesOperations"
                      :key="component.id"
                      class="component-item"
                      draggable="true"
                      @dragstart="handleDragStart($event, component)"
                    >
                      <el-icon>
                        <component :is="component.icon" />
                      </el-icon>
                      <span>{{ component.name }}</span>
                    </div>
                  </div>
                </el-tab-pane>

                <el-tab-pane label="条件判断" name="conditionals">
                  <div class="component-list">
                    <div
                      v-for="component in conditionalOperations"
                      :key="component.id"
                      class="component-item"
                      draggable="true"
                      @dragstart="handleDragStart($event, component)"
                    >
                      <el-icon>
                        <component :is="component.icon" />
                      </el-icon>
                      <span>{{ component.name }}</span>
                    </div>
                  </div>
                </el-tab-pane>
              </el-tabs>
            </div>
          </div>

          <!-- 中间编辑区域 -->
          <div class="factor-editing-area">
            <div class="editing-header">
              <h4>组合因子编辑区域</h4>
              <p>拖拽组件到此处构建组合因子逻辑</p>
            </div>

            <div
              class="editing-canvas"
              @dragover.prevent="handleDragOver"
              @drop.prevent="handleDrop"
            >
              <div v-if="factorComponents.length === 0" class="empty-canvas">
                <el-empty description="拖拽组件开始构建组合因子" />
              </div>

              <div
                v-for="(component, index) in factorComponents"
                :key="component.id"
                class="canvas-component"
                :class="{ 'selected': selectedComponentIndex === index }"
                @click="selectComponent(index)"
              >
                <div class="component-header">
                  <el-icon>
                    <component :is="component.icon" />
                  </el-icon>
                  <span>{{ component.name }}</span>
                  <el-button
                    size="small"
                    type="danger"
                    @click.stop="removeComponent(index)"
                    class="remove-btn"
                  >
                    <el-icon><Close /></el-icon>
                  </el-button>
                </div>

                <div class="component-config">
                  <!-- 组合因子模式下显示权重 -->
                  <div class="weight-control">
                    <span>权重:</span>
                    <el-input-number
                      v-model="component.weight"
                      :min="0"
                      :max="100"
                      :precision="2"
                      size="small"
                      controls-position="right"
                    />
                    <span>%</span>
                  </div>

                  <!-- 因子方向 -->
                  <div class="direction-control">
                    <span>方向:</span>
                    <el-select v-model="component.direction" size="small" style="width:80px;">
                      <el-option label="+1" :value="1" />
                      <el-option label="-1" :value="-1" />
                    </el-select>
                  </div>

                  <!-- 筛选条件 -->
                  <div class="filter-control">
                    <span>筛选条件:</span>
                    <el-select v-model="component.filterOp" size="small" style="width:100px;">
                      <el-option label="无" value="none" />
                      <el-option label="大于" value=">" />
                      <el-option label="大于等于" value=">=" />
                      <el-option label="小于" value="<" />
                      <el-option label="小于等于" value="<=" />
                      <el-option label="等于" value="=" />
                      <el-option label="不等于" value="!=" />
                      <el-option label="介于" value="between" />
                    </el-select>
                  </div>

                  <!-- 取值区间 -->
                  <div v-if="component.filterOp === 'between'" class="value-range">
                    <el-input-number
                      v-model="component.rangeMin"
                      size="small"
                      placeholder="最小值"
                      style="width:90px;"
                    />
                    <span>~</span>
                    <el-input-number
                      v-model="component.rangeMax"
                      size="small"
                      placeholder="最大值"
                      style="width:90px;"
                    />
                  </div>
                  <div v-else-if="component.filterOp !== 'none'" class="value-single">
                    <el-input-number
                      v-model="component.filterValue"
                      size="small"
                      placeholder="阈值"
                      style="width:90px;"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div class="weight-strategies">
              <el-button size="small" @click="equalWeightStrategy">等权重分配</el-button>
              <el-button size="small" @click="riskParityStrategy">风险平价分配</el-button>
              <el-button size="small" @click="normalizeWeights">权重归一化</el-button>
            </div>
          </div>

          <!-- 右侧权重配置和属性 -->
          <div class="combination-factor-attributes">
            <h4>权重配置</h4>
            <div class="weight-config-content">
              <div v-if="factorComponents.length === 0" class="empty-selection">
                <el-empty description="请先添加因子组件" />
              </div>

              <div v-else class="weight-config-list">
                <div
                  v-for="(component, index) in factorComponents"
                  :key="component.id"
                  class="weight-config-item"
                >
                  <div class="component-info">
                    <span class="component-name">{{ component.name }}</span>
                    <span class="component-type">{{ component.type }}</span>
                  </div>

                  <div class="weight-controls">
                    <el-input-number
                      v-model="component.weight"
                      :min="0"
                      :max="100"
                      :precision="2"
                      placeholder="权重"
                      size="small"
                      style="width: 120px;"
                      @change="validateWeights"
                    />
                    <span class="weight-unit">%</span>
                    <el-button
                      size="small"
                      type="danger"
                      @click="removeComponent(index)"
                      class="remove-factor-btn"
                    >
                      <el-icon><Close /></el-icon>
                    </el-button>
                  </div>
                </div>

                <div class="weight-summary">
                  <el-alert
                    :title="weightValidation.title"
                    :type="weightValidation.type"
                    :description="weightValidation.description"
                    show-icon
                    :closable="false"
                  />
                </div>

                <div class="weight-strategies">
                  <el-button size="small" @click="equalWeightStrategy">
                    等权重分配
                  </el-button>
                  <el-button size="small" @click="riskParityStrategy">
                    风险平价分配
                  </el-button>
                </div>
              </div>
            </div>

            <h4 style="margin-top: 30px;">组合因子属性配置</h4>
            <el-form :model="combinationFactorForm" label-width="120px" class="combination-factor-form">
              <el-form-item label="因子名称 *" required>
                <el-input
                  v-model="combinationFactorForm.name"
                  placeholder="输入组合因子名称"
                  clearable
                />
              </el-form-item>

              <el-form-item label="因子描述">
                <el-input
                  v-model="combinationFactorForm.description"
                  type="textarea"
                  :rows="3"
                  placeholder="描述组合因子的用途和含义"
                />
              </el-form-item>

              <el-form-item label="因子类型">
                <el-select v-model="combinationFactorForm.type" placeholder="选择因子类型">
                  <el-option label="技术因子" value="technical" />
                  <el-option label="财务因子" value="financial" />
                  <el-option label="情绪因子" value="sentiment" />
                  <el-option label="宏观因子" value="macro" />
                </el-select>
              </el-form-item>

              <el-form-item label="计算频率">
                <el-select v-model="combinationFactorForm.computeFrequency" placeholder="选择计算频率">
                  <el-option label="实时(1分钟)" value="1m" />
                  <el-option label="15分钟" value="15m" />
                  <el-option label="日频" value="1d" />
                  <el-option label="延迟日频" value="1d_delay" />
                </el-select>
              </el-form-item>

              <el-form-item label="因子状态">
                <el-radio-group v-model="combinationFactorForm.status">
                  <el-radio label="active">启用</el-radio>
                  <el-radio label="inactive">停用</el-radio>
                </el-radio-group>
              </el-form-item>
            </el-form>

            <!-- 组合因子公式预览 -->
            <div class="formula-preview">
              <h4>组合因子公式</h4>
              <div class="formula-content">
                {{ generateCombinationFormula() || '暂无公式' }}
              </div>
            </div>
          </div>
        </div>

        <!-- 底部操作按钮 -->
        <div class="factor-actions">
          <el-button
            v-if="factorCreationMode === 'single'"
            @click="validateFactor"
            type="warning"
          >
            <el-icon><VideoPlay /></el-icon>
            校验
          </el-button>
          <el-button
            v-if="factorCreationMode === 'combination'"
            @click="validateCombinationFactor"
            type="warning"
          >
            <el-icon><VideoPlay /></el-icon>
            校验
          </el-button>

          <el-popover
            v-if="factorCreationMode === 'single'"
            placement="top"
            width="600"
            trigger="click"
          >
            <template #reference>
              <el-button type="primary">
                <el-icon><Check /></el-icon>
                保存
              </el-button>
            </template>
            <div class="formula-preview-popover">
              <h4>因子公式预览</h4>
              <div class="formula-content">
                {{ generateFactorFormula() || '暂无公式' }}
              </div>
              <div class="popover-actions">
                <el-button type="primary" @click="saveCustomFactor">确认保存</el-button>
                <el-button @click="showCreateFactorDialog = false">取消</el-button>
              </div>
            </div>
          </el-popover>

          <el-popover
            v-if="factorCreationMode === 'combination'"
            placement="top"
            width="600"
            trigger="click"
          >
            <template #reference>
              <el-button type="primary">
                <el-icon><Check /></el-icon>
                保存
              </el-button>
            </template>
            <div class="formula-preview-popover">
              <h4>组合因子公式预览</h4>
              <div class="formula-content">
                {{ generateCombinationFormula() || '暂无公式' }}
              </div>
              <div class="popover-actions">
                <el-button type="primary" @click="saveCombinationFactor">确认保存</el-button>
                <el-button @click="showCreateFactorDialog = false">取消</el-button>
              </div>
            </div>
          </el-popover>

          <el-button @click="showCreateFactorDialog = false">取消</el-button>
        </div>
      </div>
    </el-dialog>

    <!-- 数据模板信息对话框 -->
    <el-dialog v-model="showTemplateInfo" title="数据字段要求" width="700px">
      <div class="template-info">
        <h4>必填字段:</h4>
        <el-table :data="requiredFields" border style="width: 100%">
          <el-table-column prop="field" label="字段名" width="120" />
          <el-table-column prop="format" label="格式" width="150" />
          <el-table-column prop="description" label="描述" />
          <el-table-column prop="validation" label="验证规则" />
        </el-table>
        
        <div class="template-note">
          <h5>行业编码对应关系:</h5>
          <el-table :data="industryCodes" border style="width: 100%">
            <el-table-column prop="code" label="编码" width="100" />
            <el-table-column prop="name" label="行业名称" width="150" />
            <el-table-column prop="description" label="行业描述" />
          </el-table>
          
          <h5>数据验证规则:</h5>
          <ul>
            <li>日期必须为YYYY-MM-DD格式</li>
            <li>股票代码不能为空</li>
            <li>日期序列必须连续且唯一</li>
            <li>价格字段可以为负值（如期货、外汇等市场）</li>
            <li>收益率字段可以为负值</li>
            <li>成交量必须为正整数</li>
            <li>成交额可以为负值（如做空交易）</li>
            <li>市盈率可以为负值（亏损企业）</li>
            <li>市净率可以为负值（净资产为负的企业）</li>
            <li>市值可以为负值（特殊情况）</li>
            <li>使用行业编码而非名称</li>
          </ul>
        </div>
      </div>
    </el-dialog>

    <!-- 数据编辑对话框 -->
    <el-dialog v-model="showEditDialog" title="编辑数据" width="95%" :close-on-click-modal="false">
      <div v-if="editingData" class="data-edit-container">
        <div class="edit-header">
          <h4>{{ editingData?.name || '数据编辑' }} - 编辑中 ({{ editingData?.data?.length || 0 }} 行)</h4>
          <div class="edit-tools">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索关键词"
              style="width: 200px; margin-right: 10px;"
              clearable
            />
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              style="width: 250px; margin-right: 10px;"
              @change="filterDataByDate"
            />
            <el-button @click="importMoreData">导入更多</el-button>
            <el-button @click="resetDataChanges">重置</el-button>
            <el-button type="success" @click="showCreateFactorFromDataDialog = true">创建自定义因子</el-button>
            <el-button type="primary" @click="saveDataChanges">保存更改</el-button>
          </div>
        </div>
        
        <div class="validation-summary" v-if="validationErrors.length > 0">
          <el-alert
            title="数据验证问题"
            type="error"
            :closable="false"
            show-icon>
            <p>共发现 {{ validationErrors.length }} 个问题需要修复:</p>
            <ul>
              <li v-for="(error, idx) in validationErrors.slice(0, 5)" :key="idx">
                行{{ error.row }} - {{ error.field }}: {{ error.issue }} (值: {{ error.value }})
              </li>
              <li v-if="validationErrors.length > 5">...还有{{ validationErrors.length - 5 }}个问题未显示</li>
            </ul>
          </el-alert>
        </div>
        
        <div class="data-table-container">
          <el-table 
            :data="filteredData" 
            height="500" 
            style="width: 100%"
            border
            stripe
            :row-class-name="getRowClassName"
            @selection-change="handleSelectionChange"
          >
            <el-table-column type="selection" width="55" />
            <el-table-column 
              v-for="column in (editingData?.columns || [])" 
              :key="column.prop"
              :prop="column.prop" 
              :label="column.label"
              :width="column.width"
              :sortable="column.sortable"
            >
              <template #header>
                <div class="column-header">
                  <span>{{ column.label }}</span>
                  <el-tooltip 
                    v-if="getColumnErrors(column.prop).length > 0"
                    effect="dark" 
                    placement="top"
                  >
                    <template #content>
                      <div v-for="(error, idx) in getColumnErrors(column.prop)" :key="idx">
                        {{ error }}
                      </div>
                    </template>
                    <el-icon class="error-icon"><Warning /></el-icon>
                  </el-tooltip>
                </div>
              </template>
              <template #default="scope">
                <div 
                  class="cell-container"
                  :class="{ 
                    'error-cell': hasValidationError(scope.$index, column.prop),
                    'missing-cell': isMissingValue(scope.row[column.prop]),
                    'negative-value': isNegativeValue(scope.row[column.prop], column.prop),
                    'positive-value': isPositiveValue(scope.row[column.prop], column.prop)
                  }"
                  @click="startCellEdit(scope.$index, column.prop)"
                >
                  <el-input
                    v-if="editingCell === `${scope.$index}-${column.prop}`"
                    v-model="scope.row[column.prop]"
                    size="small"
                    @blur="saveCellEdit(scope.row, column.prop)"
                    @keyup.enter="saveCellEdit(scope.row, column.prop)"
                    autofocus
                  />
                  <span v-else>
                    {{ formatCellValue(scope.row[column.prop], column.prop) }}
                  </span>
                  <el-tooltip
                    v-if="hasValidationError(scope.$index, column.prop)"
                    effect="dark"
                    placement="top"
                  >
                    <template #content>
                      <div>{{ getCellError(scope.$index, column.prop) }}</div>
                      <div v-if="column.prop === 'low_price'">
                        注意: 最低价应 ≤ min(开盘价, 收盘价)
                      </div>
                      <div v-if="column.prop === 'high_price'">
                        注意: 最高价应 ≥ max(开盘价, 收盘价)
                      </div>
                    </template>
                    <el-icon class="cell-error-icon"><Warning /></el-icon>
                  </el-tooltip>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="scope">
                <el-button size="small" @click="deleteRow(scope.$index)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
        
        <div class="edit-info">
          <p>提示: 可以直接在表格中编辑数据。完成后点击"保存更改"。</p>
          <p>错误数据会以红色高亮显示。请在保存前修复所有问题。</p>
          <div v-if="selectedRows.length > 0" class="batch-actions">
            <el-button size="small" @click="batchDeleteRows">批量删除 ({{ selectedRows.length }} 行)</el-button>
            <el-button size="small" @click="batchFillValue">批量填充</el-button>
          </div>
        </div>
      </div>
      <div v-else class="loading-container">
        <el-empty description="加载数据中..." />
      </div>
    </el-dialog>
    
    <!-- 从数据创建自定义因子对话框 -->
    <el-dialog v-model="showCreateFactorFromDataDialog" title="从数据创建自定义因子" width="800px">
      <div v-if="editingData" class="create-factor-from-data">
        <el-form :model="factorFromDataForm" label-width="120px">
          <el-form-item label="选择数据列" required>
            <el-table 
              :data="editingData.columns" 
              style="width: 100%"
              @selection-change="handleColumnSelectionChange"
            >
              <el-table-column type="selection" width="55" />
              <el-table-column prop="label" label="列名" width="150" />
              <el-table-column prop="prop" label="字段名" width="150" />
              <el-table-column label="数据类型" width="120">
                <template #default="scope">
                  <el-tag type="info">{{ getColumnDataType(scope.row.prop) }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="数据预览" min-width="200">
                <template #default="scope">
                  <div class="data-preview">
                    <span v-for="(value, idx) in getColumnPreview(scope.row.prop).slice(0, 3)" :key="idx" class="preview-item">
                      {{ value }}
                    </span>
                    <span v-if="getColumnPreview(scope.row.prop).length > 3" class="preview-more">
                      ...等{{ getColumnPreview(scope.row.prop).length }}个值
                    </span>
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </el-form-item>
          
          <el-form-item label="因子名称" required>
            <el-input 
              v-model="factorFromDataForm.name" 
              placeholder="请输入自定义因子名称"
              :disabled="selectedColumns.length === 0"
            />
          </el-form-item>
          
          <el-form-item label="因子描述">
            <el-input 
              v-model="factorFromDataForm.description" 
              type="textarea" 
              :rows="3"
              placeholder="请描述该因子的含义和用途"
            />
          </el-form-item>
          
          <el-form-item label="因子类型">
            <el-select v-model="factorFromDataForm.type" placeholder="选择因子类型">
              <el-option label="技术因子" value="technical" />
              <el-option label="财务因子" value="financial" />
              <el-option label="情绪因子" value="sentiment" />
              <el-option label="宏观因子" value="macro" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="计算频率">
            <el-select v-model="factorFromDataForm.frequency" placeholder="选择计算频率">
              <el-option label="日频" value="1d" />
              <el-option label="15分钟" value="15m" />
              <el-option label="实时" value="realtime" />
            </el-select>
          </el-form-item>
          
          <el-form-item label="数据来源">
            <el-input 
              v-model="factorFromDataForm.dataSource" 
              placeholder="数据来源说明"
              readonly
            />
          </el-form-item>
        </el-form>
      </div>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="showCreateFactorFromDataDialog = false">取消</el-button>
          <el-button 
            type="primary" 
            @click="createFactorFromData"
            :disabled="!factorFromDataForm.name || selectedColumns.length === 0"
          >
            创建因子
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
  
  <!-- 自定义因子构建器对话框（挂在模板底部以避免嵌套冲突） -->
  <el-dialog v-model="showBuilder" title="自定义因子" width="900px">
    <el-form :model="builderForm" label-width="100px">
      <el-form-item label="名称"><el-input v-model="builderForm.name" placeholder="请输入因子名称" /></el-form-item>
      <el-form-item label="频率">
        <el-select v-model="builderForm.frequency" placeholder="选择频率" style="width:160px">
          <el-option label="日" value="日频" />
          <el-option label="周" value="周频" />
          <el-option label="月" value="月频" />
        </el-select>
      </el-form-item>
      <el-form-item label="构建">
        <div class="builder">
          <div class="palette">
            <div class="palette-title">基础因子</div>
            <el-scrollbar height="120">
              <el-tag v-for="f in commonFactors" :key="f.id" @click="appendToken({type:'factor', value:f.name})" style="margin:4px" effect="plain">{{ f.name }}</el-tag>
            </el-scrollbar>
            <div class="palette-title">操作符</div>
            <div class="ops">
              <el-button size="small" @click="appendToken({type:'op', value:'+'})">+</el-button>
              <el-button size="small" @click="appendToken({type:'op', value:'-'})">-</el-button>
              <el-button size="small" @click="appendToken({type:'op', value:'*'})">*</el-button>
              <el-button size="small" @click="appendToken({type:'op', value:'/'})">/</el-button>
              <el-button size="small" @click="appendFunction('SMA')">SMA( )</el-button>
              <el-button size="small" @click="appendFunction('EMA')">EMA( )</el-button>
              <el-button size="small" @click="appendFunction('REF')">REF( , )</el-button>
              <el-button size="small" @click="appendToken({type:'lp', value:'('})">(</el-button>
              <el-button size="small" @click="appendRightParen">)</el-button>
              <el-button size="small" type="danger" @click="popToken">退格</el-button>
              <el-button size="small" @click="clearTokens">清空</el-button>
            </div>
          </div>
          <div class="canvas">
            <div class="tokens">
              <span v-for="(t,idx) in builderTokens" :key="idx" class="token" :class="t.type">{{ t.display || t.value }}</span>
            </div>
            <div class="expr-preview">表达式: {{ expressionString }}</div>
            <el-alert v-if="!parenBalanced" type="warning" title="括号不匹配，请补全" show-icon :closable="false" />
          </div>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="showBuilder=false">取消</el-button>
      <el-button type="primary" :disabled="!canSaveFactor" @click="saveCustomFactor">保存因子</el-button>
    </template>
  </el-dialog>

  <!-- 收藏到其他场景对话框 -->
  <el-dialog v-model="favoriteScenesDialog" title="收藏因子到其他场景" width="520px">
    <div style="margin-bottom:10px;">因子：{{ pendingCommon?.name }}</div>
    <el-select v-model="favoriteScenesTarget" multiple filterable placeholder="选择目标场景" style="width:100%">
      <el-option :label="scenario?.name || scenarioId" :value="scenarioId" />
      <!-- 如有更多场景，可在此处渲染 -->
    </el-select>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="favoriteScenesDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmFavoriteScenes">确定</el-button>
      </span>
    </template>
  </el-dialog>

  <!-- 复用为因子对话框 -->
  <el-dialog v-model="reuseAsFactorDialog" title="复用上传数据为因子" width="640px">
    <el-form :model="reuseForm" label-width="100px">
      <el-form-item label="因子名称" required>
        <el-input v-model="reuseForm.name" placeholder="仅字母/数字/下划线" />
      </el-form-item>
      <el-form-item label="口径说明">
        <el-input v-model="reuseForm.description" type="textarea" :rows="3" />
      </el-form-item>
      <el-form-item label="单位">
        <el-input v-model="reuseForm.unit" placeholder="如：件/元/%" />
      </el-form-item>
      <el-form-item label="频率" required>
        <el-select v-model="reuseForm.frequency" placeholder="请选择">
          <el-option label="日" value="1d" />
          <el-option label="周" value="1w" />
          <el-option label="月" value="1m" />
        </el-select>
      </el-form-item>
      <el-form-item label="可见性" required>
        <el-select v-model="reuseForm.visibility" placeholder="请选择">
          <el-option label="私有" value="private" />
          <el-option label="团队" value="team" />
          <el-option label="公共" value="public" />
        </el-select>
      </el-form-item>
      <el-form-item label="版本备注">
        <el-input v-model="reuseForm.versionNote" />
      </el-form-item>
      <el-form-item label="选择列" required>
        <el-select v-model="reuseForm.columns" multiple placeholder="勾选为自定义因子的列">
          <el-option
            v-for="col in (selectedData?.columns || [])"
            :key="col.prop"
            :label="col.label || col.prop"
            :value="col.prop"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="reuseAsFactorDialog = false">取消</el-button>
        <el-button type="primary" @click="saveReuseAsFactor">保存</el-button>
      </span>
    </template>
  </el-dialog>
  
  <!-- 智能数据分析对话框 -->
  <el-dialog v-model="showDataAnalysisDialog" title="智能数据分析" width="90%" :close-on-click-modal="false">
    <div v-if="analyzingData" class="data-analysis-container">
      <div class="analysis-header">
        <h4>{{ analyzingData?.name || '数据分析' }}</h4>
        <div class="analysis-tools">
          <el-button @click="refreshAnalysis">刷新分析</el-button>
          <el-button @click="exportAnalysis">导出报告</el-button>
          <el-button type="primary" @click="saveAnalysisChanges">保存更改</el-button>
        </div>
      </div>
      
      <div class="analysis-content">
        <!-- 数据概览 -->
        <div class="analysis-section">
          <h5>数据概览</h5>
          <div class="overview-grid">
            <div class="overview-card">
              <div class="overview-number">{{ analyzingData?.data?.length || 0 }}</div>
              <div class="overview-label">总行数</div>
            </div>
            <div class="overview-card">
              <div class="overview-number">{{ analyzingData?.columns?.length || 0 }}</div>
              <div class="overview-label">总列数</div>
            </div>
            <div class="overview-card">
              <div class="overview-number">{{ numericColumns.length }}</div>
              <div class="overview-label">数值列</div>
            </div>
            <div class="overview-card">
              <div class="overview-number">{{ textColumns.length }}</div>
              <div class="overview-label">文本列</div>
            </div>
          </div>
        </div>
        
        <!-- 异常值检测 -->
        <div class="analysis-section">
          <h5>异常值检测</h5>
          <div class="outlier-analysis">
            <div v-if="outliers.length > 0" class="outlier-list">
              <div v-for="outlier in outliers" :key="outlier.column" class="outlier-item">
                <div class="outlier-info">
                  <span class="outlier-column">{{ outlier.column }}</span>
                  <span class="outlier-count">{{ outlier.count }}个异常值</span>
                  <span class="outlier-percentage">({{ outlier.percentage }}%)</span>
                </div>
                <div class="outlier-actions">
                  <el-button size="small" @click="highlightOutliers(outlier.column)">高亮显示</el-button>
                  <el-button size="small" type="warning" @click="removeOutliers(outlier.column)">移除异常值</el-button>
                </div>
              </div>
            </div>
            <div v-else class="no-outliers">
              <el-empty description="未发现异常值" />
            </div>
          </div>
        </div>
        
        <!-- 数据分布分析 -->
        <div class="analysis-section">
          <h5>数据分布分析</h5>
          <div class="distribution-grid">
            <div v-for="dist in dataDistribution" :key="dist.column" class="distribution-card">
              <div class="distribution-header">
                <span class="distribution-column">{{ dist.column }}</span>
                <el-tag :type="getDistributionTagType(dist.type)" size="small">{{ dist.type }}</el-tag>
              </div>
              <div class="distribution-stats">
                <div class="stat-item">
                  <span class="stat-label">均值:</span>
                  <span class="stat-value">{{ dist.mean.toFixed(2) }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">标准差:</span>
                  <span class="stat-value">{{ dist.stdDev.toFixed(2) }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">偏度:</span>
                  <span class="stat-value">{{ dist.skewness.toFixed(3) }}</span>
                </div>
              </div>
              <div class="distribution-bar">
                <div class="bar-fill" :style="{width: dist.percentage + '%'}"></div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 数据质量评估 -->
        <div class="analysis-section">
          <h5>数据质量评估</h5>
          <div class="quality-grid">
            <div v-for="quality in dataQuality" :key="quality.column" class="quality-card">
              <div class="quality-header">
                <span class="quality-column">{{ quality.column }}</span>
                <span class="quality-score">{{ quality.percentage }}%</span>
              </div>
              <el-progress :percentage="quality.percentage" :status="quality.status" />
              <div class="quality-details">
                <span>完整: {{ quality.completeCount }}</span>
                <span>缺失: {{ quality.missingCount }}</span>
                <span>重复: {{ quality.duplicateCount }}</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 数据表格 -->
        <div class="analysis-section">
          <h5>数据表格</h5>
          <el-table 
            :data="analyzingData?.data || []" 
            height="400" 
            style="width: 100%"
            border
            stripe
          >
            <el-table-column 
              v-for="column in (analyzingData?.columns || [])" 
              :key="column.prop"
              :prop="column.prop" 
              :label="column.label"
              :width="column.width"
            >
              <template #header>
                <div class="column-header">
                  <span>{{ column.label }}</span>
                </div>
              </template>
              <template #default="scope">
                <span :class="{ 
                  'outlier-highlight': isOutlier(scope.row[column.prop], column.prop),
                  'missing-highlight': isMissing(scope.row[column.prop])
                }">
                  {{ formatCellValue(scope.row[column.prop], column.prop) }}
                </span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import LatexFormula from '@/components/Formula.vue'
import * as XLSX from 'xlsx'
import { useTabManager } from '@/composables/useTabManager'
import {
  UploadFilled,
  Upload,
  Warning,
  Document,
  TrendCharts,
  DataAnalysis,
  Close,
  VideoPlay,
  Check,
  ArrowLeft
} from '@element-plus/icons-vue'


export default {
  name: 'ScenarioDetail',
  components: {
    UploadFilled,
    Upload,
    Warning,
    Document,
    TrendCharts,
    DataAnalysis,
    Close,
    VideoPlay,
    Check,
    ArrowLeft,
    LatexFormula
  },
  setup() {
    const route = useRoute()
    const router = useRouter()
    const scenarioId = route.params.id || 'unknown'
    const activeSection = ref((route.hash || '').replace('#','') || 'data')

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
          backtest: '回测',
          unknown: '未知'
        },
        data: {
          title: '数据池管理',
          upload: '上传数据',
          platformData: '平台默认数据',
          platformDataDesc: '平台提供的标准数据集（只读）',
          dataset: '数据集',
          type: '类型',
          size: '大小',
          customData: '自定义数据',
          customDataDesc: '用户上传的数据文件',
          fileName: '文件名',
          dataType: '数据类型',
          dataSize: '数据大小',
          uploadTime: '上传时间',
          status: '状态',
          valid: '有效',
          needCheck: '需检查',
          view: '查看',
          edit: '编辑',
          delete: '删除',
          dataPreview: '数据预览',
          totalRows: '共 {count} 行',
          totalColumns: '{count} 列',
          unknown: '未知'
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
          backtest: 'Backtest',
          unknown: 'Unknown'
        },
        data: {
          title: 'Data Pool Management',
          upload: 'Upload Data',
          platformData: 'Platform Default Data',
          platformDataDesc: 'Standard datasets provided by the platform (read-only)',
          dataset: 'Dataset',
          type: 'Type',
          size: 'Size',
          customData: 'Custom Data',
          customDataDesc: 'Data files uploaded by users',
          fileName: 'File Name',
          dataType: 'Data Type',
          dataSize: 'Data Size',
          uploadTime: 'Upload Time',
          status: 'Status',
          valid: 'Valid',
          needCheck: 'Need Check',
          view: 'View',
          edit: 'Edit',
          delete: 'Delete',
          dataPreview: 'Data Preview',
          totalRows: 'Total {count} rows',
          totalColumns: '{count} columns',
          unknown: 'Unknown'
        }
      }
    }
    
    const t = (key, params = {}) => {
      const parts = key.split('.')
      let obj = messages[currentLang.value]
      for (const p of parts) {
        if (!obj) break
        obj = obj[p]
      }
      if (typeof obj === 'string') {
        // 替换参数
        return obj.replace(/\{(\w+)\}/g, (match, param) => {
          return params[param] !== undefined ? params[param] : match
        })
      }
      return obj || key
    }

    // 获取标签页标签
    const getTabLabel = (tabKey) => {
      if (tabKey === 'data') return t('secondary.data')
      if (tabKey === 'factors') return t('secondary.factors')
      if (tabKey === 'strategy') return t('secondary.strategy')
      if (tabKey === 'backtest') return t('secondary.backtest')
      return t('secondary.unknown')
    }

    const showUploadDialog = ref(false)
    const showTemplateInfo = ref(false)
    const showEditDialog = ref(false)
    const selectedData = ref(null)
    const showBuilder = ref(false)
    const showCreateFactorFromDataDialog = ref(false)
    const selectedColumns = ref([])
    const showDataAnalysisDialog = ref(false)
    const analyzingData = ref(null)
    const showCreateFactorDialog = ref(false)
    const showViewFactorDialog = ref(false)
    const selectedFactor = ref(null)
    const editingData = ref(null)
    const originalData = ref(null)
    const validationResult = ref({})
    const searchKeyword = ref('')
    const filterType = ref('')
    const filterStatus = ref('')
    const filterPreferred = ref(false)
    const currentPage = ref(1)
    const pageSize = ref(20)
    const dateRange = ref([])
    const editingCell = ref(null)
    const selectedRows = ref([])
    const cellValidationErrors = ref({})
    const validationErrors = ref([])
    const resizeObserver = ref(null)
    const factorSearch = ref('')
    const commonFactors = ref([
      { id: 'cf1', name: 'PE_TTM', type: '财务因子', frequency: '日频' },
      { id: 'cf2', name: 'PB', type: '财务因子', frequency: '日频' },
      { id: 'cf3', name: 'RSI_14', type: '技术因子', frequency: '日频' },
      { id: 'cf4', name: 'VOL_5', type: '技术因子', frequency: '日频' },
      { id: 'cf5', name: 'MKT_CAP', type: '财务因子', frequency: '日频' }
    ])
    const filteredCommonFactors = computed(() => {
      const kw = (factorSearch.value || '').toLowerCase()
      if (!kw) return commonFactors.value
      return commonFactors.value.filter(f => f.name.toLowerCase().includes(kw) || f.type.toLowerCase().includes(kw))
    })
    
    const uploadForm = reactive({
      file: null
    })
    
    const fileList = ref([])
    
    // 因子编辑器相关变量
    const factorCreationMode = ref('single')
    const factorComponents = ref([])
    const selectedComponentIndex = ref(-1)
    const activeComponentTab = ref('baseFactors')
    const activeScenarioTab = ref('selectedFactors')
    
    // 标签页管理
    const {
      openTabs,
      activeTab,
      initTabs,
      addTab,
      removeTab,
      switchTab,
      updateTabsFromRoute,
      getCurrentScenarioId
    } = useTabManager()
    
    const factorForm = reactive({
      name: '',
      description: '',
      type: 'technical',
      computeFrequency: '1d',
      delayMinutes: 0,
      stockPool: 'all',
      status: 'active'
    })

    // 从数据创建自定义因子的表单
    const factorFromDataForm = reactive({
      name: '',
      description: '',
      type: 'technical',
      frequency: '1d',
      dataSource: ''
    })

    // 组合因子相关变量
    const combinationFactorForm = reactive({
      name: '',
      description: '',
      type: 'technical',
      computeFrequency: '1d',
      status: 'active'
    })

    // 组件库数据
    const basicOperations = ref([
      { id: 'add', name: '加法(+)', icon: 'Plus', type: 'operation' },
      { id: 'subtract', name: '减法(-)', icon: 'Minus', type: 'operation' },
      { id: 'multiply', name: '乘法(x)', icon: 'Multiply', type: 'operation' },
      { id: 'divide', name: '除法(÷)', icon: 'Divide', type: 'operation' },
      { id: 'mod', name: '取余(MOD)', icon: 'Document', type: 'operation' },
      { id: 'pow', name: '幂(POW)', icon: 'Document', type: 'operation' },
      { id: 'sqrt', name: '开方(√)', icon: 'Document', type: 'operation' },
      { id: 'cbrt', name: '三次方根(∛)', icon: 'Document', type: 'operation' },
      { id: 'max', name: 'MAX 最大值', icon: 'TrendCharts', type: 'operation' },
      { id: 'min', name: 'MIN 最小值', icon: 'TrendCharts', type: 'operation' },
      { id: 'abs', name: 'ABS 绝对值', icon: 'DataAnalysis', type: 'operation' },
      { id: 'log', name: 'LOG 对数', icon: 'Histogram', type: 'operation' },
      { id: 'log1p', name: 'LOG1P 对数(1+x)', icon: 'Histogram', type: 'operation' },
      { id: 'exp', name: 'EXP 指数', icon: 'Histogram', type: 'operation' },
      { id: 'piecewise', name: '分段函数', icon: 'Document', type: 'piecewise' },
      { id: 'group', name: '括号( )', icon: 'Document', type: 'group' }
    ])

    const timeSeriesOperations = ref([
      { id: 'lag', name: 'LAG 滞后', icon: 'Timer', type: 'timeSeries' },
      { id: 'mean', name: '滚动均值', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'median', name: '滚动中位数', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'std', name: '滚动标准差', icon: 'DataAnalysis', type: 'timeSeries' },
      { id: 'sum', name: '滚动求和', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'max_roll', name: '滚动最大值', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'min_roll', name: '滚动最小值', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'quantile', name: '滚动分位数', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'skew', name: '滚动偏度', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'kurt', name: '滚动峰度', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'diff', name: '高阶差分', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'cumdiff', name: '累计差分', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'ema', name: 'EMA 指数移动平均', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'wma', name: 'WMA 加权移动平均', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'momentum', name: '动量', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'slope', name: '回归斜率', icon: 'TrendCharts', type: 'timeSeries' },
      { id: 'r2', name: '回归R²', icon: 'TrendCharts', type: 'timeSeries' }
    ])

    const conditionalOperations = ref([
      { id: 'if', name: '条件判断', icon: 'DataAnalysis', type: 'conditional' },
      { id: 'switch', name: '多条件', icon: 'DataAnalysis', type: 'conditional' }
    ])

    // 基础因子数据
    const baseFactors = ref([
      // 价格因子
      { id: 'close', name: '收盘价', icon: 'TrendCharts', type: 'base' },
      { id: 'open', name: '开盘价', icon: 'TrendCharts', type: 'base' },
      { id: 'high', name: '最高价', icon: 'TrendCharts', type: 'base' },
      { id: 'low', name: '最低价', icon: 'TrendCharts', type: 'base' },
      { id: 'vwap', name: '成交量加权均价', icon: 'TrendCharts', type: 'base' },

      // 成交量因子
      { id: 'volume', name: '成交量', icon: 'Histogram', type: 'base' },
      { id: 'amount', name: '成交额', icon: 'Histogram', type: 'base' },
      { id: 'turnover', name: '换手率', icon: 'Histogram', type: 'base' },

      // 财务因子
      { id: 'pe', name: '市盈率(PE)', icon: 'DataAnalysis', type: 'base' },
      { id: 'pb', name: '市净率(PB)', icon: 'DataAnalysis', type: 'base' },
      { id: 'ps', name: '市销率(PS)', icon: 'DataAnalysis', type: 'base' },
      { id: 'pcf', name: '市现率(PCF)', icon: 'DataAnalysis', type: 'base' },
      { id: 'dividend_yield', name: '股息率', icon: 'DataAnalysis', type: 'base' },
      { id: 'roa', name: '资产收益率(ROA)', icon: 'DataAnalysis', type: 'base' },
      { id: 'roe', name: '净资产收益率(ROE)', icon: 'DataAnalysis', type: 'base' },
      { id: 'gross_margin', name: '毛利率', icon: 'DataAnalysis', type: 'base' },
      { id: 'operating_margin', name: '营业利润率', icon: 'DataAnalysis', type: 'base' },
      { id: 'net_margin', name: '净利润率', icon: 'DataAnalysis', type: 'base' },
      { id: 'debt_equity', name: '负债权益比', icon: 'DataAnalysis', type: 'base' },

      // 技术指标
      { id: 'ma5', name: '5日均线', icon: 'TrendCharts', type: 'base' },
      { id: 'ma10', name: '10日均线', icon: 'TrendCharts', type: 'base' },
      { id: 'ma20', name: '20日均线', icon: 'TrendCharts', type: 'base' },
      { id: 'ma60', name: '60日均线', icon: 'TrendCharts', type: 'base' },
      { id: 'boll_upper', name: '布林线上轨', icon: 'TrendCharts', type: 'base' },
      { id: 'boll_middle', name: '布林线中轨', icon: 'TrendCharts', type: 'base' },
      { id: 'boll_lower', name: '布林线下轨', icon: 'TrendCharts', type: 'base' },
      { id: 'macd', name: 'MACD', icon: 'TrendCharts', type: 'base' },
      { id: 'rsi', name: 'RSI', icon: 'TrendCharts', type: 'base' },
      { id: 'kdj_k', name: 'KDJ-K', icon: 'TrendCharts', type: 'base' },
      { id: 'kdj_d', name: 'KDJ-D', icon: 'TrendCharts', type: 'base' },
      { id: 'kdj_j', name: 'KDJ-J', icon: 'TrendCharts', type: 'base' }
    ])
    
    // 平台默认数据源
    const platformData = ref([
      {
        id: 'platform_001',
        name: '沪深300成分股',
        type: '指数成分股',
        size: '2.1MB',
        description: '沪深300指数全部成分股的历史行情数据，包含价格、成交量、市值等指标',
        source: '平台数据',
        fields: ['日期', '股票代码', '开盘价', '收盘价', '最高价', '最低价', '成交量', '行业代码', '1日收益率', '市值'],
        preview: [
          { 
            date: '2024-01-15', 
            stock_code: '000001', 
            open_price: 12.50,
            close_price: 12.75, 
            high_price: 12.85,
            low_price: 12.45,
            volume: 1250000,
            industry_code: '4010',
            return_1d: 0.02,
           
          },
          { 
            date: '2024-01-15', 
            stock_code: '000002', 
            
            open_price: 25.20,
            close_price: 25.50, 
            high_price: 25.80,
            low_price: 25.15,
            volume: 890000,
            industry_code: '6010',
            return_1d: 0.012,
           
          }
        ]
      },
      {
        id: 'platform_002',
        name: '中证500成分股',
        type: '指数成分股',
        size: '3.5MB',
        description: '中证500指数全部成分股的历史行情数据，覆盖A股市场中盘股票',
        source: '平台数据',
        fields: ['日期', '股票代码', '开盘价', '收盘价', '最高价', '最低价', '成交量', '行业代码', '1日收益率', '市值'],
        preview: [
          { 
            date: '2024-01-15', 
            stock_code: '600123', 
            
            open_price: 8.30,
            close_price: 8.45, 
            high_price: 8.50,
            low_price: 8.25,
            volume: 450000,
            industry_code: '1010',
            return_1d: 0.018,
          
          },
          { 
            date: '2024-01-15', 
            stock_code: '600456', 
            
            open_price: 32.40,
            close_price: 32.60, 
            high_price: 32.80,
            low_price: 32.35,
            volume: 320000,
            industry_code: '1510',
            return_1d: 0.006,
           
          }
        ]
      },
      {
        id: 'platform_003',
        name: '科技股数据',
        type: '行业数据',
        size: '1.8MB',
        description: '科技行业股票的历史数据，包含电子、计算机、通信等行业',
        source: '平台数据',
        fields: ['日期', '股票代码', '开盘价', '收盘价', '最高价', '最低价', '成交量', '行业代码', '1日收益率', '市值'],
        preview: [
          { 
            date: '2024-01-15', 
            stock_code: '000063', 
            
            open_price: 28.50,
            close_price: 28.75, 
            high_price: 28.90,
            low_price: 28.40,
            volume: 680000,
            industry_code: '4510',
            return_1d: 0.009,
           
          },
          { 
            date: '2024-01-15', 
            stock_code: '002415', 
           
            open_price: 35.00,
            close_price: 35.20, 
            high_price: 35.35,
            low_price: 34.95,
            volume: 420000,
            industry_code: '4510',
            return_1d: 0.006,
           
          }
        ]
      },
      {
        id: 'platform_004',
        name: '价值股数据',
        type: '风格数据',
        size: '2.3MB',
        description: '低估值价值型股票的历史数据，包含金融、地产等传统行业',
        source: '平台数据',
        fields: ['日期', '股票代码', '开盘价', '收盘价', '最高价', '最低价', '成交量', '行业代码', '1日收益率', '市值'],
        preview: [
          { 
            date: '2024-01-15', 
            stock_code: '601318', 
           
            open_price: 45.50,
            close_price: 45.80, 
            high_price: 45.95,
            low_price: 45.40,
            volume: 950000,
            industry_code: '4010',
            return_1d: 0.007,
           
          },
          { 
            date: '2024-01-15', 
            stock_code: '600036', 
           
            open_price: 32.00,
            close_price: 32.15, 
            high_price: 32.25,
            low_price: 31.95,
            volume: 780000,
            industry_code: '4010',
            return_1d: 0.005,
           
          }
        ]
      }
    ])
    
    // 行业编码映射
    const industryCodes = ref([
      { code: '1010', name: '能源', description: '石油、天然气、煤炭等能源开采及相关服务' },
      { code: '1510', name: '材料', description: '化学品、建筑材料、金属及采矿、纸制品和林产品' },
      { code: '2010', name: '工业', description: '航空航天、建筑产品、电气设备、机械、贸易公司和分销商等' },
      { code: '2510', name: '可选消费', description: '汽车、耐用消费品、服装、酒店、餐厅、休闲等' },
      { code: '3010', name: '必需消费', description: '食品、饮料、烟草、家居用品和个人用品' },
      { code: '3510', name: '医疗保健', description: '医疗设备、药品、生物技术和生命科学' },
      { code: '4010', name: '金融', description: '银行、保险、房地产投资信托和多元化金融' },
      { code: '4510', name: '信息技术', description: '软件、硬件、半导体、IT服务等' },
      { code: '5010', name: '通信服务', description: '电信、媒体和娱乐、互动媒体与服务' },
      { code: '5510', name: '公用事业', description: '电力、燃气、水务等公用事业公司' },
      { code: '6010', name: '房地产', description: '房地产开发、房地产服务和房地产投资信托' }
    ])
    
    // 必填字段及验证规则
    const requiredFields = ref([
      { 
        field: 'date', 
        format: 'YYYY-MM-DD', 
        description: '交易日期', 
        validation: '必须为有效日期，连续且无重复' 
      },
      { 
        field: 'stock_code', 
        format: '文本', 
        description: '股票代码', 
        validation: '不能为空，同一日期下必须唯一' 
      },
      { 
        field: 'open_price', 
        format: '数值', 
        description: '开盘价', 
        validation: '可以为正负值，≤最高价，≥最低价' 
      },
      { 
        field: 'close_price', 
        format: '数值', 
        description: '收盘价', 
        validation: '可以为正负值，≤最高价，≥最低价' 
      },
      { 
        field: 'high_price', 
        format: '数值', 
        description: '最高价', 
        validation: '可以为正负值，≥max(开盘价,收盘价)' 
      },
      { 
        field: 'low_price', 
        format: '数值', 
        description: '最低价', 
        validation: '可以为正负值，≤min(开盘价,收盘价)' 
      },
      { 
        field: 'volume', 
        format: '整数', 
        description: '成交量', 
        validation: '必须为正整数' 
      },
      { 
        field: 'turnover', 
        format: '数值', 
        description: '成交额', 
        validation: '可以为正负值' 
      },
      { 
        field: 'industry_code', 
        format: '编码', 
        description: '行业代码', 
        validation: '必须为有效行业代码' 
      },
      { 
        field: 'return_1d', 
        format: '数值', 
        description: '1日收益率', 
        validation: '可以为正负值' 
      },
      { 
        field: 'pe_ratio', 
        format: '数值', 
        description: '市盈率', 
        validation: '可以为正负值' 
      },
      { 
        field: 'pb_ratio', 
        format: '数值', 
        description: '市净率', 
        validation: '可以为正负值' 
      },
      { 
        field: 'market_cap', 
        format: '数值', 
        description: '市值', 
        validation: '可以为正负值' 
      }
    ])
    
    // 模拟场景数据
    const scenario = ref({
      id: scenarioId,
      name: '超跌反弹策略',
      description: '基于技术指标捕捉超跌机会的策略',
      type: '信号选择',
      createTime: new Date('2024-01-15')
    })
    
    // 模拟数据文件
    const dataFiles = ref([
      {
        id: 1,
        name: '股票价格_2024.xlsx',
        type: '股票价格数据',
        size: '2.5MB',
        uploadTime: '2024-01-15',
        status: 'valid',
        preview: [
          { date: '2024-01-15', stock_code: '000001', open_price: 12.50, close_price: 12.75, high_price: 12.80, low_price: 12.20, volume: 1000000, industry_code: '4010', return_1d: 0.02, market_cap: 5000000000 },
          { date: '2024-01-15', stock_code: '000002', open_price: 25.80, close_price: 25.50, high_price: 26.20, low_price: 25.30, volume: 800000, industry_code: '4510', return_1d: -0.012, market_cap: 3000000000 }
        ],
        totalRows: 2,
        columns: 9
      }
    ])
    
    // 平台数据与用户自定义数据分开展示：不自动合并
    
    // 模拟场景因子
    const scenarioFactors = ref([
      {
        id: 1,
        name: 'PE_TTM',
        type: '财务因子',
        frequency: '日频',
        computeFrequency: '1d',
        delayMinutes: 0,
        description: '市盈率(TTM)，衡量股票估值水平',
        status: 'active',
        formula: 'close_price / eps_ttm'
      },
      {
        id: 2,
        name: 'PB',
        type: '财务因子',
        frequency: '日频',
        computeFrequency: '1d',
        delayMinutes: 0,
        description: '市净率，衡量股票相对净资产的价值',
        status: 'active',
        formula: 'close_price / book_value'
      },
      {
        id: 3,
        name: 'RSI_14',
        type: '技术因子',
        frequency: '日频',
        computeFrequency: '1d',
        delayMinutes: 0,
        description: '相对强弱指数，用于判断超买超卖状态',
        status: 'active',
        formula: '100 - 100 / (1 + RS)'
      },
      {
        id: 4,
        name: 'VOL_5',
        type: '技术因子',
        frequency: '日频',
        computeFrequency: '1d',
        delayMinutes: 0,
        description: '5日成交量均值，反映市场活跃度',
        status: 'active',
        formula: 'MA(volume, 5)'
      },
      {
        id: 5,
        name: 'MKT_CAP',
        type: '财务因子',
        frequency: '日频',
        computeFrequency: '1d',
        delayMinutes: 0,
        description: '市值，反映公司规模',
        status: 'active',
        formula: 'close_price * total_shares'
      }
    ])
    


    const addScenarioFactor = (f) => {
      if (scenarioFactors.value.some(x => x.name === f.name)) return
      scenarioFactors.value.push({ id: Date.now(), name: f.name, type: f.type, frequency: f.frequency, computeFrequency: '1d', delayMinutes: 0, description: '', status: 'active' })
    }
    const removeScenarioFactor = (id) => {
      scenarioFactors.value = scenarioFactors.value.filter(f => f.id !== id)
    }
    
    // 分页相关计算属性
    const filteredSelectedFactors = computed(() => {
      let factors = scenarioFactors.value
      
      // 搜索过滤
      if (searchKeyword.value) {
        const keyword = searchKeyword.value.toLowerCase()
        factors = factors.filter(factor => 
          factor.name.toLowerCase().includes(keyword) ||
          factor.description.toLowerCase().includes(keyword) ||
          factor.formula.toLowerCase().includes(keyword)
        )
      }
      
      // 类型过滤
      if (filterType.value) {
        factors = factors.filter(factor => factor.type === filterType.value)
      }
      
      // 状态过滤
      if (filterStatus.value) {
        factors = factors.filter(factor => factor.status === filterStatus.value)
      }
      
      // 偏好因子过滤
      if (filterPreferred.value) {
        factors = factors.filter(factor => isPreferred(factor))
      }
      
      // 偏好因子优先排序
      factors.sort((a, b) => {
        const aPreferred = isPreferred(a)
        const bPreferred = isPreferred(b)
        if (aPreferred && !bPreferred) return -1
        if (!aPreferred && bPreferred) return 1
        return 0
      })
      
      return factors
    })
    
    const paginatedSelectedFactors = computed(() => {
      const start = (currentPage.value - 1) * pageSize.value
      const end = start + pageSize.value
      return filteredSelectedFactors.value.slice(start, end)
    })
    
    // 分页处理函数
    const handleSizeChange = (size) => {
      pageSize.value = size
      currentPage.value = 1
    }
    
    const handleCurrentChange = (page) => {
      currentPage.value = page
    }
    
    const handleSearch = () => {
      currentPage.value = 1
    }
    
    const handleReset = () => {
      searchKeyword.value = ''
      filterType.value = ''
      filterStatus.value = ''
      filterPreferred.value = false
      currentPage.value = 1
    }
    
    // 权重验证计算属性
    const weightValidation = computed(() => {
      const totalWeight = factorComponents.value.reduce((sum, f) => sum + (f.weight || 0), 0)
      const isValid = Math.abs(totalWeight - 100) < 0.01

      if (factorComponents.value.length === 0) {
        return {
          title: '未添加组件',
          type: 'info',
          description: '请从左侧添加组件并设置权重'
        }
      } else if (isValid) {
        return {
          title: '权重配置正确',
          type: 'success',
          description: `总权重: ${totalWeight.toFixed(2)}%`
        }
      } else {
        return {
          title: '权重配置错误',
          type: 'warning',
          description: `总权重: ${totalWeight.toFixed(2)}%，需要调整为100%`
        }
      }
    })

    // 工具函数
    const getOperatorSymbol = (operatorId) => {
      if (typeof operatorId === 'string' && operatorId.includes('_')) {
        operatorId = operatorId.split('_')[0]
      }
      const symbolMap = {
        'add': '+',
        'subtract': '-',
        'multiply': '×',
        'divide': '÷',
        'mod': 'MOD',
        'pow': 'POW',
        'sqrt': 'SQRT',
        'cbrt': 'CBRT',
        'max': 'MAX',
        'min': 'MIN',
        'abs': 'ABS',
        'log': 'LOG',
        'log1p': 'LOG1P'
      }
      return symbolMap[operatorId] || operatorId
    }

    // 保留：若将来需要根据组件对象取符号，可使用下方函数
    // const getOperatorSymbolForComponent = (comp) => {
    //   if (!comp) return ''
    //   const key = comp.op || comp.id
    //   const normalized = typeof key === 'string' ? key.split('_')[0] : key
    //   return getOperatorSymbol(normalized)
    // }

    // 规范化组件展示名称：运算/括号等使用固定英文名
    const getCanonicalName = (componentId, type, fallbackName) => {
      if (type === 'operation') {
        const opNameMap = {
          add: 'add',
          subtract: 'subtract',
          multiply: 'multify',
          divide: 'divide',
          mod: 'mod',
          pow: 'pow',
          sqrt: 'sqrt',
          cbrt: 'cbrt',
          max: 'max',
          min: 'min',
          abs: 'abs',
          log: 'log',
          log1p: 'log1p',
          exp: 'exp'
        }
        return opNameMap[componentId] || fallbackName || componentId || 'operation'
      }
      if (type === 'group') return 'group'
      if (type === 'timeSeries') return fallbackName || 'timeSeries'
      if (type === 'conditional') return fallbackName || 'conditional'
      if (type === 'piecewise') return fallbackName || 'piecewise'
      return fallbackName
    }

    // 从组件面板拖入参数槽时，创建全新节点，避免左右参数共享同一引用
    const createNodeFromPalette = (data) => {
      const uid = `${Date.now()}_${Math.random().toString(36).slice(2)}`
      const base = {
        _uid: uid,
        id: data.id,
        name: getCanonicalName(data.id, data.type, data.name),
        type: data.type,
        icon: data.icon || 'Document'
      }
      if (data.type === 'operation') {
        return { ...base, op: data.id, param1: null, param2: null }
      }
      if (data.type === 'group') {
        return { ...base, param1: null }
      }
      if (data.type === 'timeSeries') {
        return { ...base, target: null, window: 5, method: 'mean' }
      }
      if (data.type === 'conditional') {
        return { ...base, condition: null, trueValue: null, falseValue: null }
      }
      if (data.type === 'piecewise') {
        return { ...base, branches: [], otherwise: null }
      }
      // 默认基础因子或未知类型
      return { ...base }
    }

    // 拖到画布时创建带唯一 id 的组件，避免多个实例共享相同 id（如多个括号）
    const createCanvasComponent = (data) => {
      const uniqueId = `${data.id}_${Date.now()}_${Math.random().toString(36).slice(2)}`
      const comp = {
        id: uniqueId,
        name: getCanonicalName(data.id, data.type, data.name),
        type: data.type,
        icon: data.icon || 'Document',
        param1: null,
        param2: null,
        target: null,
        condition: null,
        trueValue: null,
        falseValue: null,
        window: 5,
        method: 'mean',
        weight: 0,
        direction: 1,
        filterOp: 'none',
        filterValue: null,
        rangeMin: null,
        rangeMax: null
      }
      if (data.type === 'operation') comp.op = data.id
      if (data.type === 'piecewise') comp.branches = []
      return comp
    }

    // 生成因子公式（递归）
    const generateFactorFormula = () => {
      // 递归生成组件公式
      const generateComponentFormula = (component) => {
        if (!component) return '[未设置]'
        
        // 基础因子
        if (component.type === 'base') {
          return component.name
        }

        // 括号分组：支持对 ref 子表达式的解析
        if (component.type === 'group') {
          const inner = (component.param1 && component.param1.type === 'ref')
            ? (() => {
                const n = factorComponents.value.find(c => c.id === component.param1.refId)
                return n ? generateComponentFormula(n) : '[无效引用]'
              })()
            : generateComponentFormula(component.param1)
          return `(${inner})`
        }
        
        // 运算操作
        if (component.type === 'operation') {
          const resolve = (node) => {
            if (!node) return '[未设置]'
            if (node.type === 'ref' && node.refId) {
              const refNode = factorComponents.value.find(c => c.id === node.refId)
              return refNode ? generateComponentFormula(refNode) : '[无效引用]'
            }
            return generateComponentFormula(node)
          }
          const p1 = resolve(component.param1)
          const p2 = resolve(component.param2)
          const op = getOperatorSymbol(component.id)
          
          // 特殊函数处理
          if (component.id === 'max' || component.id === 'min') {
            return `${op}(${p1}, ${p2})`
          }

          // 单参数函数
          if (component.id === 'abs' || component.id === 'sqrt' || component.id === 'cbrt' || component.id === 'exp' || component.id === 'log' || component.id === 'log1p') {
            const target = p1
            const fn = component.id.toUpperCase()
            return `${fn}(${target})`
          }

          // 取余、幂
          if (component.id === 'mod') {
            return `MOD(${p1}, ${p2})`
          }
          if (component.id === 'pow') {
            return `POW(${p1}, ${p2})`
          }
          
          // 普通运算，为嵌套操作添加括号
          const isOpLike = (node) => !!node && (node.type === 'operation' || node.type === 'group' || node.type === 'piecewise' || node.type === 'timeSeries' || node.type === 'conditional' || node.type === 'ref')
          const needsParens1 = isOpLike(component.param1)
          const needsParens2 = isOpLike(component.param2)
          const p1Formatted = needsParens1 ? `(${p1})` : p1
          const p2Formatted = needsParens2 ? `(${p2})` : p2
          
          return `${p1Formatted} ${op} ${p2Formatted}`
        }
        
        // 时间序列操作
        if (component.type === 'timeSeries') {
          const t = (component.target && component.target.type === 'ref')
            ? (() => {
                const n = factorComponents.value.find(c => c.id === component.target.refId)
                return n ? generateComponentFormula(n) : '[无效引用]'
              })()
            : generateComponentFormula(component.target)
          const method = (component.method || 'mean').toUpperCase()
          // 参数扩展：diff/cumdiff 允许阶数；quantile 允许分位；ema/wma 允许参数
          if (method === 'LAG') return `LAG(${t}, ${component.window || 1})`
          if (method === 'QUANTILE') return `QUANTILE(${t}, ${component.window || 20}, ${component.quantile || 0.5})`
          if (method === 'DIFF') return `DIFF(${t}, ${component.order || 1})`
          if (method === 'CUMDIFF') return `CUMDIFF(${t}, ${component.window || 5})`
          if (method === 'EMA') return `EMA(${t}, ${component.span || 12})`
          if (method === 'WMA') return `WMA(${t}, ${component.window || 5})`
          if (method === 'SLOPE') return `SLOPE(${t}, ${component.window || 20})`
          if (method === 'R2') return `R2(${t}, ${component.window || 20})`
          return `${method}(${t}, ${component.window || 20})`
        }
        
        // 条件判断
        if (component.type === 'conditional') {
          const cond = (component.condition && component.condition.type === 'ref') ? generateComponentFormula(factorComponents.value.find(c=>c.id===component.condition.refId)) : generateComponentFormula(component.condition)
          const tv = (component.trueValue && component.trueValue.type === 'ref') ? generateComponentFormula(factorComponents.value.find(c=>c.id===component.trueValue.refId)) : generateComponentFormula(component.trueValue)
          const fv = (component.falseValue && component.falseValue.type === 'ref') ? generateComponentFormula(factorComponents.value.find(c=>c.id===component.falseValue.refId)) : generateComponentFormula(component.falseValue)
          return `IF(${cond}, ${tv}, ${fv})`
        }

        // 分段函数
        if (component.type === 'piecewise') {
          const parts = (component.branches || []).map(b => {
            const cond = (b?.condition && b.condition.type === 'ref') ? generateComponentFormula(factorComponents.value.find(c=>c.id===b.condition.refId)) : generateComponentFormula(b?.condition)
            const val = (b?.value && b.value.type === 'ref') ? generateComponentFormula(factorComponents.value.find(c=>c.id===b.value.refId)) : generateComponentFormula(b?.value)
            return `[${cond} => ${val}]`
          }).join(', ')
          const otherwiseStr = component.otherwise
            ? ((component.otherwise.type === 'ref') ? generateComponentFormula(factorComponents.value.find(c=>c.id===component.otherwise.refId)) : generateComponentFormula(component.otherwise))
            : ''
          return `PIECEWISE(${parts}${component.otherwise ? ", ELSE => " + otherwiseStr : ''})`
        }
        
        return '[未知]'
      }

      if (factorComponents.value.length === 0) {
        return '请添加组件构建因子公式'
      }
      
      // 构建组件引用关系图（含 ref 引用）
      const componentRefs = new Map()
      factorComponents.value.forEach(comp => {
        componentRefs.set(comp.id, [])
      })
      
      // 记录每个组件被哪些组件引用
      factorComponents.value.forEach(comp => {
        if (comp.type === 'operation' || comp.type === 'group' || comp.type === 'piecewise' || comp.type === 'timeSeries' || comp.type === 'conditional') {
          if (comp.param1?.id && componentRefs.has(comp.param1.id)) {
            componentRefs.get(comp.param1.id).push(comp.id)
          }
          if (comp.param2?.id && componentRefs.has(comp.param2.id)) {
            componentRefs.get(comp.param2.id).push(comp.id)
          }
          if (comp.target?.id && componentRefs.has(comp.target.id)) {
            componentRefs.get(comp.target.id).push(comp.id)
          }
          if (comp.condition?.id && componentRefs.has(comp.condition.id)) {
            componentRefs.get(comp.condition.id).push(comp.id)
          }
          if (comp.trueValue?.id && componentRefs.has(comp.trueValue.id)) {
            componentRefs.get(comp.trueValue.id).push(comp.id)
          }
          if (comp.falseValue?.id && componentRefs.has(comp.falseValue.id)) {
            componentRefs.get(comp.falseValue.id).push(comp.id)
          }
          if (Array.isArray(comp.branches)) {
            comp.branches.forEach(b => {
              if (b?.condition?.id && componentRefs.has(b.condition.id)) componentRefs.get(b.condition.id).push(comp.id)
              if (b?.value?.id && componentRefs.has(b.value.id)) componentRefs.get(b.value.id).push(comp.id)
            })
          }
          if (comp.otherwise?.id && componentRefs.has(comp.otherwise.id)) componentRefs.get(comp.otherwise.id).push(comp.id)
        }
      })
      
      // 记录 ref 引用关系
      factorComponents.value.forEach(comp => {
        ['param1','param2','target','condition','trueValue','falseValue','otherwise'].forEach(k => {
          const v = comp[k]
          if (v && v.type === 'ref' && v.refId && componentRefs.has(v.refId)) {
            componentRefs.get(v.refId).push(comp.id)
          }
        })
        if (Array.isArray(comp.branches)) {
          comp.branches.forEach(b => {
            if (b?.condition?.type === 'ref' && b.condition.refId && componentRefs.has(b.condition.refId)) componentRefs.get(b.condition.refId).push(comp.id)
            if (b?.value?.type === 'ref' && b.value.refId && componentRefs.has(b.value.refId)) componentRefs.get(b.value.refId).push(comp.id)
          })
        }
      })

      // 查找根组件（没有被其他组件引用的组件）
      const rootComponents = factorComponents.value.filter(comp => {
        return componentRefs.get(comp.id).length === 0
      })
      
      if (rootComponents.length === 1) {
        return generateComponentFormula(rootComponents[0])
      } else if (rootComponents.length > 1) {
        return '[请使用运算组件将多个因子合并为一个公式]'
      } else {
        return '[公式结构错误，请检查组件连接]'
      }
    }

    const generateCombinationFormula = () => {
      if (factorComponents.value.length === 0) return ''
      return factorComponents.value
        .map(comp => `${comp.weight}% × ${comp.name}`)
        .join(' + ')
    }

    // 拖拽相关函数
    const handleDragStart = (event, component) => {
      event.dataTransfer.setData('component', JSON.stringify(component))
    }

    // 允许将画布上的已配置组件作为"可被其他组件引用的表达式"进行拖拽
    const handleCanvasDragStart = (event, component) => {
      const refPayload = {
        refId: component.id,
        name: component.name || '子表达式',
        type: 'ref',
        icon: component.icon || 'Document',
        isRef: true
      }
      event.dataTransfer.setData('component', JSON.stringify(refPayload))
    }

    const handleDragOver = (event) => {
      event.preventDefault()
    }

    const handleDrop = (event) => {
      event.preventDefault()
      try {
        const componentData = JSON.parse(event.dataTransfer.getData('component'))
        const newComponent = createCanvasComponent(componentData)
        factorComponents.value.push(newComponent)

        if (factorCreationMode.value === 'combination') {
          redistributeWeights()
        }
      } catch (error) {
        console.error('拖拽组件失败:', error)
      }
    }

    const handleDropZoneOver = (event) => {
      event.preventDefault()
      event.currentTarget.classList.add('drop-zone-active')
    }

    const handleDropZoneDrop = (event, component, zone) => {
      event.preventDefault()
      event.currentTarget.classList.remove('drop-zone-active')
      try {
        const droppedData = JSON.parse(event.dataTransfer.getData('component'))
        if (droppedData.id === component.id) {
          ElMessage.warning('不能将组件拖入自身参数中')
          return
        }
        // 若是对画布已有组件的引用，保持为引用对象(type: ref)
        if (droppedData.isRef || droppedData.type === 'ref') {
          component[zone] = { type: 'ref', refId: droppedData.refId || droppedData.id, name: droppedData.name }
        } else {
          // 从面板拖入的模板，创建一个全新节点，避免左右参数共享同一引用
          component[zone] = createNodeFromPalette(droppedData)
        }
      } catch (error) {
        console.error('拖拽参数失败:', error)
      }
    }

    const clearDropZone = (component, zone) => {
      component[zone] = null
    }

    const selectComponent = (index) => {
      selectedComponentIndex.value = index
    }

    const removeComponent = (index) => {
      factorComponents.value.splice(index, 1)
      if (selectedComponentIndex.value === index) {
        selectedComponentIndex.value = -1
      } else if (selectedComponentIndex.value > index) {
        selectedComponentIndex.value--
      }
      if (factorCreationMode.value === 'combination' && factorComponents.value.length > 0) {
        redistributeWeights()
      }
    }

    // 权重相关函数
    const validateWeights = () => {
      const total = factorComponents.value.reduce((s, c) => s + (c.weight || 0), 0)
      if (Math.abs(total - 100) > 0.01) ElMessage.warning('权重总和必须为100%')
    }

    const redistributeWeights = () => {
      const equal = 100 / factorComponents.value.length
      factorComponents.value.forEach(c => (c.weight = equal))
    }

    const normalizeWeights = () => {
      const total = factorComponents.value.reduce((s, c) => s + c.weight, 0)
      if (Math.abs(total - 100) < 0.01) return
      const ratio = 100 / total
      factorComponents.value.forEach(c => (c.weight *= ratio))
      const adjusted = factorComponents.value.reduce((s, c) => s + c.weight, 0)
      if (factorComponents.value.length > 0) {
        factorComponents.value[factorComponents.value.length - 1].weight += (100 - adjusted)
      }
    }

    const equalWeightStrategy = () => {
      const w = 100 / factorComponents.value.length
      factorComponents.value.forEach(c => (c.weight = w))
      normalizeWeights()
      ElMessage.success('已应用等权重分配策略')
    }

    const riskParityStrategy = () => {
      const weights = [40, 30, 20, 10].slice(0, factorComponents.value.length)
      const total = weights.reduce((s, w) => s + w, 0)
      factorComponents.value.forEach((c, i) => (c.weight = (weights[i] || (100 / factorComponents.value.length)) * (100 / total)))
      normalizeWeights()
      ElMessage.success('已应用风险平价分配策略')
    }

    // 验证和保存函数
    const validateFactor = () => {
      if (!factorForm.name.trim()) return ElMessage.warning('请输入因子名称')
      if (factorComponents.value.length === 0) return ElMessage.warning('请至少添加一个组件')

      const logic = generateFactorFormula()
      ElMessage.success(`因子验证通过！逻辑表达式: ${logic}`)
    }

    const validateCombinationFactor = () => {
      if (!combinationFactorForm.name.trim()) return ElMessage.warning('请输入组合因子名称')
      if (factorComponents.value.length === 0) return ElMessage.warning('请至少添加一个组件')

      const total = factorComponents.value.reduce((s, c) => s + (c.weight || 0), 0)
      if (Math.abs(total - 100) > 0.01) return ElMessage.warning('权重总和必须为100%')

      ElMessage.success('组合因子验证通过！')
    }

    const saveCustomFactor = () => {
      if (!factorForm.name.trim()) {
        ElMessage.warning('请输入因子名称')
        return
      }
      if (factorComponents.value.length === 0) {
        ElMessage.warning('请至少添加一个组件')
        return
      }
      
      const logic = generateFactorFormula()
      const newFactor = {
        id: Date.now(),
        name: factorForm.name,
        description: factorForm.description,
        type: factorForm.type === 'technical' ? '技术因子' :
              factorForm.type === 'financial' ? '财务因子' :
              factorForm.type === 'sentiment' ? '情绪因子' : '宏观因子',
        frequency: factorForm.computeFrequency === '1d' ? '日频' :
                 factorForm.computeFrequency === '15m' ? '15分钟' : '实时',
        scenario: 'stock_selection',
        stockPool: factorForm.stockPool,
        computeFrequency: factorForm.computeFrequency,
        delayMinutes: factorForm.delayMinutes,
        isCustom: true,
        status: factorForm.status,
        components: [...factorComponents.value],
        logic: logic,
        dataSource: '自定义计算',
        creator: '当前用户',
        createTime: new Date().toLocaleDateString('zh-CN'),
        preview: [
          { date: new Date().toLocaleDateString('zh-CN'), stock_code: '000001', factor_value: (Math.random() * 10).toFixed(2) },
          { date: new Date().toLocaleDateString('zh-CN'), stock_code: '000002', factor_value: (Math.random() * 10).toFixed(2) }
        ]
      }
      
      scenarioFactors.value.push(newFactor)
      
      // 重置表单
      resetFactorForm()
      showCreateFactorDialog.value = false
      ElMessage.success('自定义因子创建成功！')
    }

    const saveCombinationFactor = () => {
      if (!combinationFactorForm.name.trim()) {
        ElMessage.warning('请输入组合因子名称')
        return
      }
      if (factorComponents.value.length === 0) {
        ElMessage.warning('请至少添加一个组件')
        return
      }
      
      const total = factorComponents.value.reduce((s, c) => s + (c.weight || 0), 0)
      if (Math.abs(total - 100) > 0.01) {
        ElMessage.warning('权重总和必须为100%')
        return
      }
      
      const logic = generateCombinationFormula()
      const newFactor = {
        id: Date.now(),
        name: combinationFactorForm.name,
        description: combinationFactorForm.description,
        type: combinationFactorForm.type === 'technical' ? '技术因子' :
              combinationFactorForm.type === 'financial' ? '财务因子' :
              combinationFactorForm.type === 'sentiment' ? '情绪因子' : '宏观因子',
        frequency: combinationFactorForm.computeFrequency === '1d' ? '日频' :
                 combinationFactorForm.computeFrequency === '15m' ? '15分钟' : '实时',
        scenario: 'stock_selection',
        stockPool: 'all',
        computeFrequency: combinationFactorForm.computeFrequency,
        isCustom: true,
        isCombination: true,
        status: combinationFactorForm.status,
        combinationFactors: factorComponents.value.map(c => ({
          id: c.id,
          name: c.name,
          weight: c.weight,
          direction: c.direction,
          filterOp: c.filterOp,
          filterValue: c.filterValue,
          rangeMin: c.rangeMin,
          rangeMax: c.rangeMax
        })),
        logic: logic,
        dataSource: '组合计算',
        creator: '当前用户',
        createTime: new Date().toLocaleDateString('zh-CN'),
        preview: [
          { date: new Date().toLocaleDateString('zh-CN'), stock_code: '000001', factor_value: (Math.random() * 10).toFixed(2) },
          { date: new Date().toLocaleDateString('zh-CN'), stock_code: '000002', factor_value: (Math.random() * 10).toFixed(2) }
        ]
      }
      
      scenarioFactors.value.push(newFactor)
      
      // 重置表单
      resetFactorForm()
      showCreateFactorDialog.value = false
      ElMessage.success('组合因子创建成功！')
    }

    const resetFactorForm = () => {
      factorCreationMode.value = 'single'
      factorForm.name = ''
      factorForm.description = ''
      factorForm.type = 'technical'
      factorForm.computeFrequency = '1d'
      factorForm.delayMinutes = 0
      factorForm.stockPool = 'all'
      factorForm.status = 'active'
      factorComponents.value = []
      selectedComponentIndex.value = -1

      combinationFactorForm.name = ''
      combinationFactorForm.description = ''
      combinationFactorForm.type = 'technical'
      combinationFactorForm.computeFrequency = '1d'
      combinationFactorForm.status = 'active'
    }

    // 打开"新建组合因子"编辑器：使用当前场景因子作为可拖拽基础因子
    const openCreateCombinationFactor = () => {
      try {
        const scenarioBase = (scenarioFactors.value || []).map(f => ({
          id: String(f.name || f.id || Date.now()),
          name: f.name || '未命名因子',
          icon: 'TrendCharts',
          type: 'base'
        }))
        baseFactors.value = scenarioBase
      } catch {
        // 保底：不阻断打开
      }
      factorComponents.value = []
      selectedComponentIndex.value = -1
      factorCreationMode.value = 'combination'
      showCreateFactorDialog.value = true
    }

    // 自定义因子数据
    const customFactors = ref([
      {
        id: 'cf1',
        name: '价格动量因子',
        type: '技术面',
        frequency: '日频',
        description: '基于价格变化的动量指标',
        status: 'active',
        isCustom: true,
        isCombination: false,
        formula: '收盘价 / REF(收盘价, 5) - 1',
        components: [
          {
            id: 'momentum_1',
            type: 'operation',
            name: '除法',
            icon: 'Divide',
            param1: { id: 'close', name: '收盘价', type: 'base' },
            param2: { 
              id: 'ref_1', 
              type: 'timeSeries', 
              name: 'REF',
              method: 'REF',
              window: 5,
              target: { id: 'close', name: '收盘价', type: 'base' }
            }
          },
          {
            id: 'momentum_2',
            type: 'operation',
            name: '减法',
            icon: 'Minus',
            param1: { id: 'momentum_1', type: 'operation', name: '除法' },
            param2: { id: 'const_1', name: '1', type: 'base' }
          }
        ]
      },
      {
        id: 'cf2',
        name: '成交量价格组合因子',
        type: '技术面',
        frequency: '日频',
        description: '结合成交量和价格变化的综合指标',
        status: 'active',
        isCustom: true,
        isCombination: true,
        formula: '0.6 × 价格动量 + 0.4 × 成交量变化',
        combinationFactors: [
          { name: '价格动量', weight: 60, direction: 1 },
          { name: '成交量变化', weight: 40, direction: 1 }
        ]
      },
      {
        id: 'cf3',
        name: '波动率调整因子',
        type: '技术面',
        frequency: '日频',
        description: '基于价格波动率的调整因子',
        status: 'inactive',
        isCustom: true,
        isCombination: false,
        formula: '(最高价 - 最低价) / 收盘价',
        components: [
          {
            id: 'volatility_1',
            type: 'operation',
            name: '减法',
            icon: 'Minus',
            param1: { id: 'high', name: '最高价', type: 'base' },
            param2: { id: 'low', name: '最低价', type: 'base' }
          },
          {
            id: 'volatility_2',
            type: 'operation',
            name: '除法',
            icon: 'Divide',
            param1: { id: 'volatility_1', type: 'operation', name: '减法' },
            param2: { id: 'close', name: '收盘价', type: 'base' }
          }
        ]
      }
    ])

    const getCustomFactors = () => {
      return customFactors.value
    }

    // 因子相关工具函数
    const getFactorTypeColor = (type) => {
      const colorMap = {
        '技术因子': 'success',
        '财务因子': 'warning',
        '情绪因子': 'info',
        '宏观因子': '',
        '自定义因子': 'primary',
        '组合因子': 'danger',
        '基本面': 'warning',
        '技术面': 'success'
      }
      return colorMap[type] || 'primary'
    }

    const getFactorFormula = (factor) => {
      if (factor.isCombination) {
        return factor.combinationFactors
          ? factor.combinationFactors.map(f => `${f.weight}% × ${f.name}`).join(' + ')
          : factor.logic || '无公式'
      }
      return factor.formula || factor.logic || '无公式'
    }

    const truncateFormula = (formula) => {
      if (!formula) return ''
      return formula.length > 50 ? formula.substring(0, 50) + '...' : formula
    }

    const viewFactorDetail = (factor) => {
      // 查看因子详情的逻辑
      console.log('查看因子详情:', factor)
    }

    const viewCustomFactor = (factor) => {
      selectedFactor.value = factor
      showViewFactorDialog.value = true
    }

    const editCustomFactor = (factor) => {
      // 编辑自定义因子的逻辑
      console.log('编辑自定义因子:', factor)
      selectedFactor.value = factor
      // 加载因子组件到编辑器
      if (factor.components) {
        factorComponents.value = JSON.parse(JSON.stringify(factor.components))
      }
      // 加载因子表单数据
      factorForm.name = factor.name
      factorForm.description = factor.description
      factorForm.type = factor.type === '技术面' ? 'technical' : 'financial'
      factorForm.computeFrequency = factor.frequency === '日频' ? '1d' : '1m'
      factorForm.status = factor.status
      showCreateFactorDialog.value = true
    }

    const viewFactorCode = (factor) => {
      // 查看因子代码的逻辑
      console.log('查看因子代码:', factor)
    }

    const toggleFactorStatus = (factor) => {
      factor.status = factor.status === 'active' ? 'inactive' : 'active'
      ElMessage.success(`因子已${factor.status === 'active' ? '启用' : '停用'}`)
    }



    const getStrategyTypeColor = (type) => {
      const colorMap = {
        '信号驱动': 'success',
        '趋势跟踪': 'warning',
        '均值回归': 'info',
        '套利策略': 'danger',
        '多因子': 'primary'
      }
      return colorMap[type] || 'primary'
    }
    
    // 过滤后的数据
    const filteredData = computed(() => {
      let data = editingData.value?.data || []
      
      // 关键词搜索
      if (searchKeyword.value) {
        data = data.filter(row => 
          Object.values(row).some(value => 
            String(value).toLowerCase().includes(searchKeyword.value.toLowerCase())
        )
    )}
      
      // 日期范围过滤
      if (dateRange.value && dateRange.value.length === 2) {
        const startDate = dateRange.value[0]
        const endDate = dateRange.value[1]
        data = data.filter(row => {
          const rowDate = new Date(row.date)
          return rowDate >= startDate && rowDate <= endDate
        })
      }
      
      return data
    })
    
    const getScenarioTypeColor = (type) => {
      const colorMap = {
        '信号选择': 'success',
        '行业轮动': 'warning',
        '因子驱动': 'info'
      }
      return colorMap[type] || 'primary'
    }
    
    // 基于场景类型映射可用动作
    const normalizedSceneType = computed(() => {
      const t = scenario.value?.type || ''
      // 将已有类型名映射到八类标准名称
      if (t.includes('选') || t.includes('信号')) return '选股'
      if (t.includes('轮动')) return '行业轮动'
      if (t.includes('因子')) return '量化因子'
      return t || '选股'
    })

    const sceneActionMap = {
      '选股': ['买入', '卖出', '加仓', '减仓', '清仓'],
      '调仓': ['调仓', '清仓', '加仓', '减仓'],
      '买卖执行': ['买入', '卖出', '清仓', '加仓', '减仓'],
      '行业轮动': ['调仓', '清仓', '加仓', '减仓'],
      'ST交易': ['买入', '卖出', '清仓', '调仓'],
      '套利': ['调仓', '清仓', '买入', '卖出', '加仓', '减仓'],
      '量化因子': ['调仓', '清仓', '加仓', '减仓'],
      '宏观对冲': ['调仓', '清仓', '加仓', '减仓', '买入', '卖出']
    }

    const sceneActionList = computed(() => {
      return sceneActionMap[normalizedSceneType.value] || []
    })
    
    const formatDate = (date) => {
      if (!date) return '未知日期'
      return date.toLocaleDateString('zh-CN')
    }
    
    const viewData = (data) => {
      selectedData.value = data
    }

    const editData = (data) => {
      // 加载数据到编辑模式
      editingData.value = {
        name: data.name,
        type: data.type,
        columns: data.preview ? getPreviewColumns(data.preview) : [],
        data: data.preview || []
      }
      originalData.value = JSON.parse(JSON.stringify(editingData.value.data))
      showEditDialog.value = true
    }

    const analyzeData = (data) => {
      analyzingData.value = {
        name: data.name,
        type: data.type,
        columns: data.preview ? getPreviewColumns(data.preview) : [],
        data: data.preview || []
      }
      showDataAnalysisDialog.value = true
    }
    
    const deleteData = async (data) => {
      try {
        await ElMessageBox.confirm('确认删除此数据文件?', '警告', {
          confirmButtonText: '确认',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        const index = dataFiles.value.findIndex(item => item.id === data.id)
        if (index > -1) {
          dataFiles.value.splice(index, 1)
          if (selectedData.value?.id === data.id) {
            selectedData.value = null
          }
          ElMessage.success('删除成功')
        }
      } catch {
        // 用户取消
      }
    }
    
    // 已去除 usePlatformData：平台数据自动加载，无需手动选择
    
    const beforeUpload = (file) => {
      const isValidFormat = file.name.endsWith('.xlsx') || file.name.endsWith('.csv')
      
      if (!isValidFormat) {
        ElMessage.error('仅支持Excel (.xlsx) 和 CSV (.csv) 格式')
        return false
      }
      
      const isLt10M = file.size / 1024 / 1024 < 10
      if (!isLt10M) {
        ElMessage.error('文件大小不能超过10MB')
        return false
      }
      
      return true
    }
    
    const handleFileChange = (file) => {
      uploadForm.file = file.raw
    }
    
    const downloadTemplate = (format = 'csv') => {
      // 创建模板数据
      const templateData = [
        {
          date: '2024-01-15',
          stock_code: '000001',
          open_price: 12.30,
          close_price: 12.50,
          high_price: 12.80,
          low_price: 12.20,
          volume: 1000000,
          turnover: 12500000,
          industry_code: '4010',
          return_1d: 0.02,
          pe_ratio: 15.6,
          pb_ratio: 2.1,
          market_cap: 5000000000
        },
        {
          date: '2024-01-16',
          stock_code: '000001',
          open_price: 12.60,
          close_price: 12.75,
          high_price: 12.90,
          low_price: 12.40,
          volume: 950000,
          turnover: 12112500,
          industry_code: '4010',
          return_1d: 0.012,
          pe_ratio: 15.8,
          pb_ratio: 2.12,
          market_cap: 5100000000
        },
        {
          date: '2024-01-17',
          stock_code: '000002',
          open_price: 25.50,
          close_price: 25.80,
          high_price: 26.20,
          low_price: 25.30,
          volume: 500000,
          turnover: 12900000,
          industry_code: '4510',
          return_1d: -0.008,
          pe_ratio: 32.5,
          pb_ratio: 4.2,
          market_cap: 3000000000
        }
      ]
      
      if (format === 'csv') {
        // 创建CSV内容
        const headers = requiredFields.value.map(field => field.field).join(',')
        const csvContent = [headers, ...templateData.map(row => 
          Object.values(row).join(',')
        )].join('\n')
        
        // 添加BOM头解决Excel中文乱码问题
        const BOM = '\uFEFF'
        const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
        const link = document.createElement('a')
        const url = URL.createObjectURL(blob)
        link.setAttribute('href', url)
        link.setAttribute('download', '数据模板.csv')
        link.style.visibility = 'hidden'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        
        ElMessage.success('CSV模板下载成功! 请按照模板准备数据文件。')
      } else if (format === 'xlsx') {
        // 创建Excel文件
        const headers = requiredFields.value.map(field => field.field)
        const excelData = [headers, ...templateData.map(row => 
          Object.values(row)
        )]
        
        const worksheet = XLSX.utils.aoa_to_sheet(excelData)
        const workbook = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(workbook, worksheet, '数据模板')
        
        // 设置列宽
        const colWidths = headers.map(() => ({ width: 15 }))
        worksheet['!cols'] = colWidths
        
        // 下载Excel文件
        XLSX.writeFile(workbook, '数据模板.xlsx')
        
        ElMessage.success('Excel模板下载成功! 请按照模板准备数据文件。')
      }
    }
    
    const uploadData = async () => {
      if (!uploadForm.file) {
        ElMessage.warning('请选择要上传的文件')
        return
      }
      
      try {
        ElMessage.info('正在解析文件，请稍候...')
        
        const parsedData = await parseFileData(uploadForm.file)
        
        // 验证数据
        const validation = validateData(parsedData)
        validationResult.value = validation
        validationErrors.value = validation.errors
        
        if (validation.success) {
          editingData.value = parsedData
          originalData.value = JSON.parse(JSON.stringify(parsedData.data))
          showEditDialog.value = true
          showUploadDialog.value = false
          ElMessage.success('文件解析成功，数据验证通过!')
        } else {
          showEditDialog.value = true
          editingData.value = parsedData
          originalData.value = JSON.parse(JSON.stringify(parsedData.data))
          showUploadDialog.value = false
          ElMessage.warning(`数据验证发现 ${validation.errors.length} 个问题，请在编辑页面修复`)
        }
        
        uploadForm.file = null
        fileList.value = []
      } catch (error) {
        ElMessage.error('文件解析失败: ' + error.message)
        console.error('文件解析错误:', error)
      }
    }
    
    const parseFileData = async (file) => {
      return new Promise((resolve, reject) => {
        try {
          let data
          if (file.name.endsWith('.csv')) {
            const reader = new FileReader()
            reader.onload = (e) => {
              try {
                data = parseCSV(e.target.result)
                resolve(data)
              } catch (error) {
                reject(error)
              }
            }
            reader.onerror = () => reject(new Error('CSV文件读取失败'))
            reader.readAsText(file, 'UTF-8')
          } else if (file.name.endsWith('.xlsx')) {
            const reader = new FileReader()
            reader.onload = (e) => {
              try {
                data = parseExcel(e.target.result, file.name)
                resolve(data)
              } catch (error) {
                reject(error)
              }
            }
            reader.onerror = () => reject(new Error('Excel文件读取失败'))
            reader.readAsArrayBuffer(file)
          } else {
            reject(new Error('不支持的文件格式，请上传.csv或.xlsx文件'))
          }
        } catch (error) {
          reject(error)
        }
      })
    }
    
    const parseExcel = (arrayBuffer, fileName) => {
      try {
        const workbook = XLSX.read(arrayBuffer, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        
        if (!worksheet) {
          throw new Error('Excel文件中未找到工作表')
        }
        
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
        
        if (jsonData.length < 2) {
          throw new Error('Excel文件必须包含标题行和至少一行数据')
        }
        
        // 解析标题行
        const headers = jsonData[0].map(h => String(h).trim())
        
        // 检查必填字段
        const missingFields = []
        requiredFields.value.forEach(field => {
          if (!headers.some(h => h === field.field)) {
            missingFields.push(field.field)
          }
        })
        
        if (missingFields.length > 0) {
          throw new Error(`缺少必填字段: ${missingFields.join(', ')}`)
        }
        
        // 创建完整字段映射（包含所有列）
        const fieldMapping = {}
        headers.forEach((header, index) => {
          fieldMapping[header] = index
        })
        
        // 解析数据行
        const data = []
        for (let i = 1; i < jsonData.length; i++) {
          const values = jsonData[i]
          if (values && values.length > 0) {
            const row = {}
            headers.forEach((header, index) => {
              const value = values[index] !== undefined ? String(values[index]).trim() : ''
              row[header] = value
            })
            data.push(row)
          }
        }
        
        // 生成列配置（包含所有列）
        const columns = headers.map(header => {
          const requiredField = requiredFields.value.find(f => f.field === header)
          return {
            prop: header,
            label: requiredField ? getFieldLabel(header) : header, // 如果是必需字段使用中文标签，否则使用原列名
            width: getColumnWidth(header),
            sortable: true,
            isRequired: !!requiredField // 标记是否为必需字段
          }
        })
        
        return {
          name: fileName,
          type: '用户上传数据',
          columns: columns,
          data: data
        }
      } catch (error) {
        throw new Error(`Excel文件解析失败: ${error.message}`)
      }
    }
    
    const parseCSV = (csvText) => {
      const lines = csvText.trim().split('\n')
      if (lines.length < 2) {
        throw new Error('CSV文件必须包含标题行和至少一行数据')
      }
      
      // 解析标题行
      const headers = lines[0].split(',').map(h => h.trim())
      
      // 检查必填字段
      const missingFields = []
      requiredFields.value.forEach(field => {
        if (!headers.some(h => h === field.field)) {
          missingFields.push(field.field)
        }
      })
      
      if (missingFields.length > 0) {
        throw new Error(`缺少必填字段: ${missingFields.join(', ')}`)
      }
      
      // 创建完整字段映射（包含所有列）
      const fieldMapping = {}
      headers.forEach((header, index) => {
        fieldMapping[header] = index
      })
      
      // 解析数据行
      const data = []
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim())
        if (values.length === headers.length) {
          const row = {}
          headers.forEach((header, index) => {
            row[header] = values[index]
          })
          data.push(row)
        }
      }
      
      // 生成列配置（包含所有列）
      const columns = headers.map(header => {
        const requiredField = requiredFields.value.find(f => f.field === header)
        return {
          prop: header,
          label: requiredField ? getFieldLabel(header) : header, // 如果是必需字段使用中文标签，否则使用原列名
          width: getColumnWidth(header),
          sortable: true,
          isRequired: !!requiredField // 标记是否为必需字段
        }
      })
      
      return {
        name: '上传的CSV数据',
        type: '用户上传数据',
        columns: columns,
        data: data
      }
    }
    
    const getFieldLabel = (field) => {
      const fieldMap = {
        'date': '日期',
        'stock_code': '股票代码',
        'open_price': '开盘价',
        'close_price': '收盘价',
        'high_price': '最高价',
        'low_price': '最低价',
        'volume': '成交量',
        'turnover': '成交额',
        'industry_code': '行业代码',
        'return_1d': '1日收益率',
        'pe_ratio': '市盈率',
        'pb_ratio': '市净率',
        'market_cap': '市值'
      }
      return fieldMap[field] || field
    }
    
    const getColumnWidth = (field) => {
      const widthMap = {
        'date': 120,
        'stock_code': 100,
        'open_price': 100,
        'close_price': 100,
        'high_price': 100,
        'low_price': 100,
        'volume': 100,
        'turnover': 120,
        'industry_code': 120,
        'return_1d': 120,
        'pe_ratio': 100,
        'pb_ratio': 100,
        'market_cap': 140
      }
      return widthMap[field] || 120
    }
    
    const getPreviewColumns = (previewData) => {
      if (!previewData || previewData.length === 0) return []
      
      const firstRow = previewData[0]
      if (!firstRow) return []
      
      return Object.keys(firstRow).map(field => ({
        prop: field,
        label: getFieldLabel(field),
        width: getColumnWidth(field)
      }))
    }
    
    const validateData = (data) => {
      const errors = []
      cellValidationErrors.value = {} 
      validationErrors.value = []
      
      // 检查数据结构
      if (!data || !data.columns || !data.data) {
        errors.push({
          row: 0,
          field: '数据',
          issue: '无效的数据结构或空数据',
          value: '-'
        })
        validationErrors.value = errors
        return { success: false, errors }
      }
      
      // 检查必填字段
      const missingFields = []
      requiredFields.value.forEach(field => {
        if (!data.columns.some(col => col.prop === field.field)) {
          missingFields.push(field.field)
        }
      })
      
      if (missingFields.length > 0) {
        errors.push({
          row: 0,
          field: '标题行',
          issue: `缺少必填字段: ${missingFields.join(', ')}`,
          value: '-'
        })
      }
      
      // 检查每行数据
      if (Array.isArray(data.data)) {
        const stockDateMap = {} // 用于跟踪每个日期的股票代码唯一性
        const dateFormatRegex = /^\d{4}-\d{2}-\d{2}$/
        
        data.data.forEach((row, index) => {
          const rowNum = index + 1
          
          // 检查日期格式和有效性
          if (row.date) {
            if (!dateFormatRegex.test(row.date)) {
              errors.push({
                row: rowNum,
                field: 'date',
                issue: '无效的日期格式，应为YYYY-MM-DD',
                value: row.date
              })
            } else {
              const dateObj = new Date(row.date)
              if (isNaN(dateObj.getTime())) {
                errors.push({
                  row: rowNum,
                  field: 'date',
                  issue: '无效的日期值',
                  value: row.date
                })
              }
            }
          } else {
            errors.push({
              row: rowNum,
              field: 'date',
              issue: '日期为必填项',
              value: '(空)'
            })
          }
          
          // 检查股票代码
          if (!row.stock_code || row.stock_code.trim() === '') {
            errors.push({
              row: rowNum,
              field: 'stock_code',
              issue: '股票代码不能为空',
              value: row.stock_code || '(空)'
            })
          } else if (row.date) {
            // 检查同一日期下股票代码的唯一性
            const dateStockKey = `${row.date}_${row.stock_code}`
            if (stockDateMap[dateStockKey]) {
              errors.push({
                row: rowNum,
                field: 'stock_code',
                issue: `股票代码 ${row.stock_code} 在日期 ${row.date} 重复`,
                value: row.stock_code
              })
            } else {
              stockDateMap[dateStockKey] = true
            }
          }
          
          // 检查行业代码有效性
          if (row.industry_code) {
            const validCodes = industryCodes.value.map(c => c.code)
            if (!validCodes.includes(row.industry_code)) {
              errors.push({
                row: rowNum,
                field: 'industry_code',
                issue: '无效的行业代码',
                value: row.industry_code
              })
            }
          }
          
          // 检查数值字段
          const numericFields = ['open_price', 'close_price', 'high_price', 'low_price', 
                               'volume', 'turnover', 'pe_ratio', 'pb_ratio', 'market_cap', 'return_1d']
          numericFields.forEach(field => {
            if (row[field] !== undefined && row[field] !== '' && isNaN(Number(row[field]))) {
              errors.push({
                row: rowNum,
                field: field,
                issue: '必须为有效数值',
                value: row[field]
              })
            }
          })
          
          // 检查成交量（必须为正整数）
          if (row.volume && (Number(row.volume) <= 0 || !Number.isInteger(Number(row.volume)))) {
            errors.push({
              row: rowNum,
              field: 'volume',
              issue: '成交量必须为正整数',
              value: row.volume
            })
          }
          
          // 检查价格关系（考虑负值情况）
          if (row.high_price && row.low_price && row.open_price && row.close_price) {
            const high = parseFloat(row.high_price)
            const low = parseFloat(row.low_price)
            const open = parseFloat(row.open_price)
            const close = parseFloat(row.close_price)
            
            if (!isNaN(high) && !isNaN(low) && !isNaN(open) && !isNaN(close)) {
              // 最高价不能低于最低价（适用于所有情况）
              if (high < low) {
                errors.push({
                  row: rowNum,
                  field: 'high_price/low_price',
                  issue: '最高价不能低于最低价',
                  value: `最高:${high}, 最低:${low}`
                })
              }
              
              // 最高价应 ≥ max(开盘价, 收盘价)（考虑负值情况）
              const maxPrice = Math.max(open, close)
              if (high < maxPrice) {
                errors.push({
                  row: rowNum,
                  field: 'high_price',
                  issue: '最高价应 ≥ max(开盘价, 收盘价)',
                  value: `最高:${high}, 开盘:${open}, 收盘:${close}`
                })
              }
              
              // 最低价应 ≤ min(开盘价, 收盘价)（考虑负值情况）
              const minPrice = Math.min(open, close)
              if (low > minPrice) {
                errors.push({
                  row: rowNum,
                  field: 'low_price',
                  issue: '最低价应 ≤ min(开盘价, 收盘价)',
                  value: `最低:${low}, 开盘:${open}, 收盘:${close}`
                })
              }
            }
          }
        })
      }
      
      // 检查日期连续性（对每只股票）
      const stockDates = {}
      data.data?.forEach(row => {
        if (row.stock_code && row.date && /^\d{4}-\d{2}-\d{2}$/.test(row.date)) {
          if (!stockDates[row.stock_code]) {
            stockDates[row.stock_code] = []
          }
          stockDates[row.stock_code].push({
            date: row.date,
            index: data.data.indexOf(row)
          })
        }
      })
      
      // 对每只股票的日期排序并检查连续性
      Object.keys(stockDates).forEach(stock => {
        const dates = stockDates[stock]
          .map(item => ({ ...item, dateObj: new Date(item.date) }))
          .sort((a, b) => a.dateObj - b.dateObj)
        
        for (let i = 1; i < dates.length; i++) {
          const prevDate = dates[i - 1].dateObj
          const currDate = dates[i].dateObj
          const diffDays = (currDate - prevDate) / (1000 * 60 * 60 * 24)
          
          if (diffDays > 1) {
            errors.push({
              row: dates[i].index + 1,
              field: 'date',
              issue: `股票 ${stock} 日期不连续: ${dates[i-1].date} 到 ${dates[i].date} (间隔 ${diffDays} 天)`,
              value: `${dates[i-1].date} - ${dates[i].date}`
            })
          }
        }
      })
      
      // 记录单元格错误
      errors.forEach(error => {
        if (!cellValidationErrors.value[error.row]) {
          cellValidationErrors.value[error.row] = {}
        }
        cellValidationErrors.value[error.row][error.field] = error.issue
      })
      
      validationErrors.value = errors
      
      return {
        success: errors.length === 0,
        message: errors.length === 0 ? '数据验证通过' : `发现 ${errors.length} 个问题`,
        errors: errors
      }
    }

    const validateCell = (row, field) => {
      const rowIndex = editingData.value.data.indexOf(row)
      
      // 清除此单元格之前的错误
      if (cellValidationErrors.value[rowIndex]) {
        delete cellValidationErrors.value[rowIndex][field]
      }
      
      // 日期验证
      if (field === 'date' && row[field] && !/^\d{4}-\d{2}-\d{2}$/.test(row[field])) {
        if (!cellValidationErrors.value[rowIndex]) {
          cellValidationErrors.value[rowIndex] = {}
        }
        cellValidationErrors.value[rowIndex][field] = '日期必须为YYYY-MM-DD格式'
      }
      
      // 股票代码验证
      if (field === 'stock_code' && (!row[field] || row[field].trim() === '')) {
        if (!cellValidationErrors.value[rowIndex]) {
          cellValidationErrors.value[rowIndex] = {}
        }
        cellValidationErrors.value[rowIndex][field] = '股票代码不能为空'
      }
      
      // 行业代码验证
      if (field === 'industry_code' && row[field]) {
        const validCodes = industryCodes.value.map(c => c.code)
        if (!validCodes.includes(row[field])) {
          if (!cellValidationErrors.value[rowIndex]) {
            cellValidationErrors.value[rowIndex] = {}
          }
          cellValidationErrors.value[rowIndex][field] = '无效的行业代码'
        }
      }
      
      // 数值字段验证
      const numericFields = ['open_price', 'close_price', 'high_price', 'low_price', 
                           'volume', 'turnover', 'pe_ratio', 'pb_ratio', 'market_cap', 'return_1d']
      if (numericFields.includes(field) && row[field] !== undefined && row[field] !== '' && isNaN(Number(row[field]))) {
        if (!cellValidationErrors.value[rowIndex]) {
          cellValidationErrors.value[rowIndex] = {}
        }
        cellValidationErrors.value[rowIndex][field] = '必须为有效数值'
      }
      
      // 成交量（必须为正整数）
      if (field === 'volume' && row[field] && (Number(row[field]) <= 0 || !Number.isInteger(Number(row[field])))) {
        if (!cellValidationErrors.value[rowIndex]) {
          cellValidationErrors.value[rowIndex] = {}
        }
        cellValidationErrors.value[rowIndex][field] = '成交量必须为正整数'
      }
      
      // 价格关系验证
      const priceFields = ['open_price', 'close_price', 'high_price', 'low_price']
      if (priceFields.includes(field) && row.high_price && row.low_price && row.open_price && row.close_price) {
        const high = parseFloat(row.high_price)
        const low = parseFloat(row.low_price)
        const open = parseFloat(row.open_price)
        const close = parseFloat(row.close_price)
        
        if (!isNaN(high) && !isNaN(low) && !isNaN(open) && !isNaN(close)) {
          if (field === 'high_price' && high < Math.max(open, close)) {
            if (!cellValidationErrors.value[rowIndex]) {
              cellValidationErrors.value[rowIndex] = {}
            }
            cellValidationErrors.value[rowIndex][field] = 
              '最高价应 ≥ max(开盘价, 收盘价)'
          }
          
          if (field === 'low_price' && low > Math.min(open, close)) {
            if (!cellValidationErrors.value[rowIndex]) {
              cellValidationErrors.value[rowIndex] = {}
            }
            cellValidationErrors.value[rowIndex][field] = 
              '最低价应 ≤ min(开盘价, 收盘价)'
          }
          
          if (field === 'high_price' && high < low) {
            if (!cellValidationErrors.value[rowIndex]) {
              cellValidationErrors.value[rowIndex] = {}
            }
            cellValidationErrors.value[rowIndex][field] = '最高价不能低于最低价'
          }
          
          if (field === 'low_price' && low > high) {
            if (!cellValidationErrors.value[rowIndex]) {
              cellValidationErrors.value[rowIndex] = {}
            }
            cellValidationErrors.value[rowIndex][field] = '最低价不能高于最高价'
          }
        }
      }
    }

    const startCellEdit = (rowIndex, field) => {
      editingCell.value = `${rowIndex}-${field}`
    }
    
    const saveCellEdit = (row, field) => {
      editingCell.value = null
      validateCell(row, field)
      // 重新验证整个数据集
      validationResult.value = validateData(editingData.value)
      validationErrors.value = validationResult.value.errors
    }
    
    const handleSelectionChange = (selection) => {
      selectedRows.value = selection
    }
    
    const batchDeleteRows = () => {
      if (selectedRows.value.length === 0) {
        ElMessage.warning('请选择要删除的行')
        return
      }
      
      ElMessageBox.confirm(`确认删除选中的 ${selectedRows.value.length} 行数据?`, '警告', {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        const indexes = selectedRows.value.map(row => 
          editingData.value.data.findIndex(item => item === row)
        ).filter(i => i !== -1).sort((a, b) => b - a)
        
        indexes.forEach(i => {
          editingData.value.data.splice(i, 1)
        })
        
        selectedRows.value = []
        ElMessage.success(`已删除 ${indexes.length} 行`)
      }).catch(() => {
        // 取消
      })
    }
    
    const batchFillValue = () => {
      if (selectedRows.value.length === 0) {
        ElMessage.warning('请选择要填充的行')
        return
      }
      
      ElMessageBox.prompt('请输入要填充的值', '批量填充', {
        confirmButtonText: '确认',
        cancelButtonText: '取消'
      }).then(({ value }) => {
        const field = prompt('请输入要填充的字段名')
        if (field && editingData.value.columns.some(col => col.prop === field)) {
          selectedRows.value.forEach(row => {
            row[field] = value
            validateCell(row, field)
          })
          ElMessage.success(`已填充 ${selectedRows.value.length} 行`)
          // 重新验证
          validationResult.value = validateData(editingData.value)
          validationErrors.value = validationResult.value.errors
        }
      }).catch(() => {
        // 取消
      })
    }
    
    const importMoreData = () => {
      ElMessageBox.confirm('要向当前数据集导入更多数据吗?', '导入数据', {
        confirmButtonText: '确认',
        cancelButtonText: '取消'
      }).then(() => {
        showUploadDialog.value = true
      }).catch(() => {
        // 取消
      })
    }
    
    const hasValidationError = (rowIndex, field) => {
      return cellValidationErrors.value[rowIndex]?.[field] !== undefined
    }
    
    const getCellError = (rowIndex, field) => {
      return cellValidationErrors.value[rowIndex]?.[field] || ''
    }
    
    const getColumnErrors = (field) => {
      const errors = []
      for (const row in cellValidationErrors.value) {
        if (cellValidationErrors.value[row][field]) {
          errors.push(`行${Number(row)+1}: ${cellValidationErrors.value[row][field]}`)
        }
      }
      return errors
    }
    
    const isMissingValue = (value) => {
      return value === undefined || value === null || value === ''
    }
    
    const isNegativeValue = (value, field) => {
      // 允许为负的字段列表
      const allowNegativeFields = [
        'return_1d',
        'pe_ratio',
        'pb_ratio',
        'open_price',
        'close_price',
        'high_price',
        'low_price',
        'turnover',
        'market_cap'
      ]

      // 只有在不允许为负的字段中才标记负值
      if (!allowNegativeFields.includes(field)) {
        const num = Number(value)
        return !isNaN(num) && num < 0
      }

      return false
    }
    
    const isPositiveValue = (value, field) => {
      const positiveFields = ['volume']
      if (positiveFields.includes(field) && value !== undefined && value !== null && value !== '') {
        return Number(value) > 0
      }
      return false
    }
    
    const formatCellValue = (value, field) => {
      if (value === undefined || value === null) return '(空)'
      if (['open_price', 'close_price', 'high_price', 'low_price', 'return_1d', 'pe_ratio', 'pb_ratio'].includes(field)) {
        return Number(value).toFixed(2)
      }
      if (['volume'].includes(field)) {
        return Number(value).toLocaleString()
      }
      if (['turnover', 'market_cap'].includes(field)) {
        return (Number(value) / 10000).toFixed(2) + 'w'
      }
      return value
    }
    
    const getRowClassName = ({ row, rowIndex }) => {
      const hasError = Object.keys(row).some(field => 
        cellValidationErrors.value[rowIndex]?.[field] !== undefined
      )
      return hasError ? 'error-row' : ''
    }
    
    const filterDataByDate = () => {
      // 日期范围过滤在计算属性中处理
    }
    
    const deleteRow = (index) => {
      if (editingData.value?.data) {
        editingData.value.data.splice(index, 1)
        ElMessage.success('行已删除')
        // 重新验证
        validationResult.value = validateData(editingData.value)
        validationErrors.value = validationResult.value.errors
      }
    }
    
    const resetDataChanges = () => {
      if (editingData.value?.data && originalData.value) {
        editingData.value.data = JSON.parse(JSON.stringify(originalData.value))
        cellValidationErrors.value = {}
        validationErrors.value = []
        ElMessage.info('数据已重置为原始状态')
      }
    }
    
    // 处理列选择变化
    const handleColumnSelectionChange = (selection) => {
      selectedColumns.value = selection
      if (selection.length === 1) {
        const column = selection[0]
        factorFromDataForm.name = `${column.label}_因子`
        factorFromDataForm.description = `基于${column.label}数据的自定义因子`
        factorFromDataForm.dataSource = `来自数据文件: ${editingData.value?.name || '未知文件'}`
      } else if (selection.length > 1) {
        factorFromDataForm.name = `多列组合因子`
        factorFromDataForm.description = `基于${selection.map(c => c.label).join('、')}数据的组合因子`
        factorFromDataForm.dataSource = `来自数据文件: ${editingData.value?.name || '未知文件'}`
      } else {
        factorFromDataForm.name = ''
        factorFromDataForm.description = ''
        factorFromDataForm.dataSource = ''
      }
    }

    // 获取列的数据类型
    const getColumnDataType = (prop) => {
      if (!editingData.value?.data || editingData.value.data.length === 0) return '未知'
      
      const sampleValue = editingData.value.data[0][prop]
      if (sampleValue === undefined || sampleValue === null) return '空值'
      
      if (!isNaN(sampleValue) && sampleValue !== '') {
        return '数值'
      } else if (typeof sampleValue === 'string') {
        // 检查是否为日期格式
        if (/^\d{4}-\d{2}-\d{2}$/.test(sampleValue)) {
          return '日期'
        }
        return '文本'
      }
      return '其他'
    }

    // 获取列的数据预览
    const getColumnPreview = (prop) => {
      if (!editingData.value?.data) return []
      
      const values = editingData.value.data
        .map(row => row[prop])
        .filter(val => val !== undefined && val !== null && val !== '')
        .slice(0, 5)
      
      return [...new Set(values)] // 去重
    }

    // 从数据创建自定义因子
    // 智能数据分析相关计算属性
    const numericColumns = computed(() => {
      if (!analyzingData.value?.columns) return []
      return analyzingData.value.columns.filter(col => {
        const sampleData = analyzingData.value.data.find(row => row[col.prop])
        return sampleData && !isNaN(parseFloat(sampleData[col.prop]))
      })
    })

    const textColumns = computed(() => {
      if (!analyzingData.value?.columns) return []
      return analyzingData.value.columns.filter(col => {
        const sampleData = analyzingData.value.data.find(row => row[col.prop])
        return sampleData && isNaN(parseFloat(sampleData[col.prop]))
      })
    })

    const outliers = computed(() => {
      if (!analyzingData.value?.data || !numericColumns.value.length) return []
      
      const outlierResults = []
      numericColumns.value.forEach(col => {
        const values = analyzingData.value.data
          .map(row => parseFloat(row[col.prop]))
          .filter(val => !isNaN(val))
        
        if (values.length > 0) {
          const sorted = values.sort((a, b) => a - b)
          const q1 = sorted[Math.floor(sorted.length * 0.25)]
          const q3 = sorted[Math.floor(sorted.length * 0.75)]
          const iqr = q3 - q1
          const lowerBound = q1 - 1.5 * iqr
          const upperBound = q3 + 1.5 * iqr
          
          const outlierValues = values.filter(val => val < lowerBound || val > upperBound)
          const outlierCount = outlierValues.length
          if (outlierCount > 0) {
            outlierResults.push({
              column: col.label,
              count: outlierCount,
              percentage: Math.round((outlierCount / values.length) * 100),
              prop: col.prop,
              values: outlierValues
            })
          }
        }
      })
      return outlierResults
    })

    const dataDistribution = computed(() => {
      if (!analyzingData.value?.data || !numericColumns.value.length) return []
      
      return numericColumns.value.map(col => {
        const values = analyzingData.value.data
          .map(row => parseFloat(row[col.prop]))
          .filter(val => !isNaN(val))
        
        if (values.length === 0) return { 
          column: col.label, 
          type: '无数据', 
          percentage: 0,
          mean: 0,
          stdDev: 0,
          skewness: 0
        }
        
        const mean = values.reduce((sum, val) => sum + val, 0) / values.length
        const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length
        const stdDev = Math.sqrt(variance)
        const skewness = values.reduce((sum, val) => sum + Math.pow((val - mean) / stdDev, 3), 0) / values.length
        
        let type = '正态分布'
        if (Math.abs(skewness) > 0.5) {
          type = skewness > 0 ? '右偏分布' : '左偏分布'
        }
        
        return {
          column: col.label,
          type: type,
          percentage: Math.min(100, Math.abs(skewness) * 50),
          mean: mean,
          stdDev: stdDev,
          skewness: skewness
        }
      })
    })

    const dataQuality = computed(() => {
      if (!analyzingData.value?.columns) return []
      
      return analyzingData.value.columns.map(col => {
        const totalRows = analyzingData.value.data.length
        const values = analyzingData.value.data.map(row => row[col.prop])
        const nonEmptyValues = values.filter(val => 
          val !== undefined && val !== null && val !== ''
        )
        const completeCount = nonEmptyValues.length
        const missingCount = totalRows - completeCount
        
        // 计算重复值
        const uniqueValues = [...new Set(nonEmptyValues)]
        const duplicateCount = completeCount - uniqueValues.length
        
        const percentage = Math.round((completeCount / totalRows) * 100)
        let status = 'success'
        if (percentage < 80) status = 'warning'
        if (percentage < 50) status = 'exception'
        
        return {
          column: col.label,
          percentage: percentage,
          status: status,
          completeCount: completeCount,
          missingCount: missingCount,
          duplicateCount: duplicateCount
        }
      })
    })

    // 数据分析相关函数
    const refreshAnalysis = () => {
      ElMessage.success('数据分析已刷新')
    }

    const exportAnalysis = () => {
      ElMessage.info('分析报告导出功能开发中...')
    }

    const saveAnalysisChanges = () => {
      ElMessage.success('分析更改已保存')
      showDataAnalysisDialog.value = false
    }

    const highlightOutliers = (columnProp) => {
      ElMessage.info(`已高亮显示 ${columnProp} 列的异常值`)
    }

    const removeOutliers = (columnProp) => {
      if (!analyzingData.value?.data) return
      
      const outlier = outliers.value.find(o => o.column === columnProp)
      if (!outlier) return
      
      const values = analyzingData.value.data
        .map(row => parseFloat(row[outlier.prop]))
        .filter(val => !isNaN(val))
      
      const sorted = values.sort((a, b) => a - b)
      const q1 = sorted[Math.floor(sorted.length * 0.25)]
      const q3 = sorted[Math.floor(sorted.length * 0.75)]
      const iqr = q3 - q1
      const lowerBound = q1 - 1.5 * iqr
      const upperBound = q3 + 1.5 * iqr
      
      // 移除异常值
      analyzingData.value.data = analyzingData.value.data.filter(row => {
        const value = parseFloat(row[outlier.prop])
        return isNaN(value) || (value >= lowerBound && value <= upperBound)
      })
      
      ElMessage.success(`已移除 ${outlier.count} 个异常值`)
    }

    const getDistributionTagType = (type) => {
      switch (type) {
        case '正态分布': return 'success'
        case '右偏分布': return 'warning'
        case '左偏分布': return 'warning'
        default: return 'info'
      }
    }

    const isOutlier = (value, columnProp) => {
      if (!analyzingData.value?.data || isNaN(parseFloat(value))) return false
      
      const values = analyzingData.value.data
        .map(row => parseFloat(row[columnProp]))
        .filter(val => !isNaN(val))
      
      if (values.length === 0) return false
      
      const sorted = values.sort((a, b) => a - b)
      const q1 = sorted[Math.floor(sorted.length * 0.25)]
      const q3 = sorted[Math.floor(sorted.length * 0.75)]
      const iqr = q3 - q1
      const lowerBound = q1 - 1.5 * iqr
      const upperBound = q3 + 1.5 * iqr
      
      const numValue = parseFloat(value)
      return numValue < lowerBound || numValue > upperBound
    }

    const isMissing = (value) => {
      return value === undefined || value === null || value === ''
    }

    const createFactorFromData = () => {
      if (!factorFromDataForm.name || selectedColumns.value.length === 0) {
        ElMessage.warning('请选择数据列并输入因子名称')
        return
      }

      try {
        const newFactor = {
          id: Date.now(),
          name: factorFromDataForm.name,
          description: factorFromDataForm.description,
          type: factorFromDataForm.type === 'technical' ? '技术因子' :
                factorFromDataForm.type === 'financial' ? '财务因子' :
                factorFromDataForm.type === 'sentiment' ? '情绪因子' : '宏观因子',
          frequency: factorFromDataForm.frequency === '1d' ? '日频' :
                   factorFromDataForm.frequency === '15m' ? '15分钟' : '实时',
          scenario: 'stock_selection',
          stockPool: 'all',
          computeFrequency: factorFromDataForm.frequency,
          isCustom: true,
          isCombination: false,
          status: 'active',
          columnKeys: selectedColumns.value.map(col => col.prop),
          columnLabels: selectedColumns.value.map(col => col.label),
          dataSource: factorFromDataForm.dataSource,
          creator: '当前用户',
          createTime: new Date().toLocaleDateString('zh-CN'),
          preview: editingData.value.data.slice(0, 3).map(row => {
            const previewData = { date: row.date || new Date().toLocaleDateString('zh-CN'), stock_code: row.stock_code || '000001' }
            selectedColumns.value.forEach(col => {
              previewData[col.prop] = row[col.prop]
            })
            return previewData
          })
        }

        // 添加到场景因子库
        scenarioFactors.value.push(newFactor)
        
        // 保存到本地存储
        const key = sceneKey.value
        if (!customFactorsMap.value[key]) {
          customFactorsMap.value[key] = []
        }
        customFactorsMap.value[key].push({
          name: newFactor.name,
          columnKey: selectedColumns.value.map(col => col.prop).join(','),
          unit: '',
          frequency: factorFromDataForm.frequency,
          visibility: 'public',
          versionNote: '',
          description: factorFromDataForm.description
        })
        saveLocal()

        showCreateFactorFromDataDialog.value = false
        ElMessage.success(`自定义因子"${factorFromDataForm.name}"创建成功！`)
        
        // 重置表单
        factorFromDataForm.name = ''
        factorFromDataForm.description = ''
        factorFromDataForm.type = 'technical'
        factorFromDataForm.frequency = '1d'
        factorFromDataForm.dataSource = ''
        selectedColumns.value = []
        
      } catch (error) {
        ElMessage.error('创建因子失败: ' + error.message)
        console.error('创建因子错误:', error)
      }
    }

    const saveDataChanges = () => {
      if (!editingData.value) {
        ElMessage.error('没有数据可保存')
        return
      }
      
      const validation = validateData(editingData.value)
      if (!validation.success) {
        ElMessage.error('数据仍有问题，请在保存前修复')
        return
      }
      
      try {
        // 这里应该调用API将数据保存到后端
        console.log('保存数据:', editingData.value.data)
        
        // 添加到数据文件列表
        const newData = {
          id: Date.now(),
          name: editingData.value.name || '未命名数据',
          type: editingData.value.type || '未知类型',
          size: `${editingData.value.data?.length || 0} 行`,
          uploadTime: new Date().toLocaleDateString('zh-CN'),
          status: 'valid',
          preview: editingData.value.data?.slice(0, 5) || [],
          totalRows: editingData.value.data?.length || 0,
          columns: editingData.value.columns?.length || 0
        }
        
        dataFiles.value.unshift(newData)
        
        showEditDialog.value = false
        ElMessage.success(`数据保存成功! 共保存 ${editingData.value.data?.length || 0} 行数据`)
        
        // 清理
        editingData.value = null
        originalData.value = null
        searchKeyword.value = ''
        dateRange.value = []
        selectedRows.value = []
        cellValidationErrors.value = {}
        validationErrors.value = []
      } catch (error) {
        ElMessage.error('保存失败，请重试')
        console.error('保存数据错误:', error)
      }
    }
    
    const setupResizeObserver = () => {
      resizeObserver.value = new ResizeObserver((entries) => {
        requestAnimationFrame(() => {
          if (!Array.isArray(entries)) return
          entries.forEach(() => {
            // 处理尺寸变化
          })
        })
      })
      
      const tableContainer = document.querySelector('.data-table-container')
      if (tableContainer) {
        resizeObserver.value.observe(tableContainer)
      }
    }
    
    onMounted(() => {
      // 初始化标签页
      initTabs()
      updateTabsFromRoute()
      
      // 同步来自外部路由hash的section
      const syncFromRoute = () => {
        const sec = (route.hash || '').replace('#','')
        activeSection.value = sec || 'data'
      }
      syncFromRoute()
      if (!scenarioId) {
        ElMessage.error('场景ID不能为空')
        return
      }
      
      setupResizeObserver()
      
      // 添加快捷键监听
      const handleKeydown = (event) => {
        if (event.ctrlKey && event.key === 'b') {
          event.preventDefault()
          router.push('/scenarios')
        }
      }
      
      document.addEventListener('keydown', handleKeydown)
      
      // 模拟加载场景详情
      setTimeout(() => {
        console.log('加载场景详情:', scenarioId)
      }, 300)
      
      // 清理事件监听器
      onBeforeUnmount(() => {
        document.removeEventListener('keydown', handleKeydown)
      })
    })

    // 监听路由hash变化，响应全局侧栏点击
    watch(() => route.hash, (newHash) => {
      console.log('Hash变化检测到:', newHash)
      const sec = (newHash || '').replace('#','')
      console.log('解析后的section:', sec)
      activeSection.value = sec || 'data'
      console.log('设置activeSection为:', activeSection.value)
      // 同步更新标签页和activeTab
      updateTabsFromRoute()
      // 确保activeTab与hash同步
      if (sec) {
        activeTab.value = sec
        console.log('设置activeTab为:', activeTab.value)
      }
    }, { immediate: true })

    // 监听语言变化
    watch(() => currentLang.value, (newLang) => {
      console.log('语言变化检测到:', newLang)
    })

    // 监听全局语言变化事件
    const handleLangChange = (event) => {
      const newLang = event.detail.lang
      console.log('接收到全局语言变化事件:', newLang)
      currentLang.value = newLang
    }
    
    onMounted(() => {
      window.addEventListener('lang-change', handleLangChange)
    })
    
    onBeforeUnmount(() => {
      window.removeEventListener('lang-change', handleLangChange)
    })
    
    onBeforeUnmount(() => {
      if (resizeObserver.value) {
        resizeObserver.value.disconnect()
      }
    })
    

    
    // 获取部分名称
    const getSectionName = (section) => {
      const sectionMap = {
        'data': '数据上传',
        'factors': '场景因子库',
        'strategy': '策略',
        'backtest': '回测'
      }
      return sectionMap[section] || section
    }
    


    // 本地收藏/自定义/组合 因子存储（纯前端）
    const FAVORITES_KEY = 'sceneFavorites'
    const CUSTOM_KEY = 'customFactors'
    const DERIVED_KEY = 'derivedFactors'
    const sceneFavorites = ref({}) // { [sceneId]: string[] }
    const customFactorsMap = ref({}) // { [sceneId]: Array<{name,columnKey,unit,frequency,visibility,versionNote,description}> }
    const derivedFactorsMap = ref({}) // { [sceneId]: Array<{name,expression,depends:string[]}> }

    const loadLocal = () => {
      try { sceneFavorites.value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '{}') } catch { sceneFavorites.value = {} }
      try { customFactorsMap.value = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}') } catch { customFactorsMap.value = {} }
      try { derivedFactorsMap.value = JSON.parse(localStorage.getItem(DERIVED_KEY) || '{}') } catch { derivedFactorsMap.value = {} }
    }
    const saveLocal = () => {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(sceneFavorites.value))
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(customFactorsMap.value))
      localStorage.setItem(DERIVED_KEY, JSON.stringify(derivedFactorsMap.value))
    }
    const ensureArr = (obj, key) => { if (!obj[key]) obj[key] = [] }

    // 补全LaTeX公式（用于老数据迁移或未带公式的收藏项）
    const getLatexByName = (name) => {
      const dict = {
        '市盈率': '\\text{PE} = \\frac{\\text{股价}}{\\text{每股收益(EPS)}}',
        '市净率': '\\text{PB} = \\frac{\\text{股价}}{\\text{每股净资产(BVPS)}}',
        'ROE': '\\text{ROE} = \\frac{\\text{净利润}}{\\text{股东权益}}',
        'MACD': '\\text{MACD} = \\text{EMA}_{12}(P) - \\text{EMA}_{26}(P)',
        'RSI': '\\text{RSI}_{14} = 100 - \\frac{100}{1 + RS}',
        '布林带': '\\text{BOLL} = MA_n \\pm k\\cdot \\sigma_n',
        '市净值': '\\text{PB} = \\frac{P}{BVPS}',
        'PE_TTM': '\\text{PE}_{TTM} = \\frac{P}{EPS_{TTM}}',
        'PB': '\\text{PB} = \\frac{P}{BVPS}'
      }
      return dict[name] || `\\text{${name || ''}}`
    }

    // 通用因子库 - 过滤和收藏
    const onlyShowFavoritedCommon = ref(false)
    const sceneKey = computed(() => (scenario.value?.name || '').trim() || String(scenarioId))
    const isFavoritedCommon = (factorName) => {
      const key = sceneKey.value
      ensureArr(sceneFavorites.value, key)
      return sceneFavorites.value[key].includes(factorName)
    }
    const favoriteCommonToCurrent = (f) => {
      const key = sceneKey.value
      ensureArr(sceneFavorites.value, key)
      if (!sceneFavorites.value[key].includes(f.name)) {
        sceneFavorites.value[key].push(f.name)
        saveLocal()
        refreshScenarioSelected()
        ElMessage.success('已收藏到当前场景')
      }
    }
    const favoriteScenesDialog = ref(false)
    const favoriteScenesTarget = ref([])
    const pendingCommon = ref(null)
    const openFavoriteScenesDialog = (f) => { pendingCommon.value = f; favoriteScenesTarget.value = []; favoriteScenesDialog.value = true }
    const confirmFavoriteScenes = () => {
      favoriteScenesTarget.value.forEach(sc => {
        ensureArr(sceneFavorites.value, sc)
        if (!sceneFavorites.value[sc].includes(pendingCommon.value.name)) {
          sceneFavorites.value[sc].push(pendingCommon.value.name)
        }
      })
      saveLocal(); favoriteScenesDialog.value = false
      if (favoriteScenesTarget.value.includes(sceneKey.value)) refreshScenarioSelected()
      ElMessage.success('收藏成功')
    }
    const displayCommonFactors = (factors) => {
      if (!onlyShowFavoritedCommon.value) return factors
      const key = sceneKey.value
      ensureArr(sceneFavorites.value, key)
      const set = new Set(sceneFavorites.value[key])
      return factors.filter(x => set.has(x.name))
    }

    // 合并到"场景已选因子"视图
    const refreshScenarioSelected = () => {
      const key = sceneKey.value
      // 迁移：将字符串收藏升级为对象并补全公式
      const rawList = sceneFavorites.value[key] || []
      let changed = false
      const upgraded = rawList.map(item => {
        if (typeof item === 'string') {
          changed = true
          return { name: item, formula: getLatexByName(item) }
        }
        if (item && !item.formula) {
          changed = true
          return { ...item, formula: getLatexByName(item.name) }
        }
        return item
      })
      if (changed) {
        sceneFavorites.value[key] = upgraded
        saveLocal()
      }

      const fav = upgraded.map(obj => ({ id: `fav_${obj.name}`, name: obj.name, type: 'basic', status: 'active', formulaLatex: obj.formula }))
      const customs = (customFactorsMap.value[key] || []).map(c => ({ id: `cus_${c.name}`, name: c.name, type: 'custom', status: 'active', description: c.description || '', formula: c.columnKey }))
      const derived = (derivedFactorsMap.value[key] || []).map(d => ({ id: `drv_${d.name}`, name: d.name, type: 'combination', status: 'active', formula: d.expression }))
      
      // 合并所有因子，如果没有localStorage数据则保留默认因子
      const allFactors = [...fav, ...customs, ...derived]
      if (allFactors.length === 0) {
        // 如果没有localStorage数据，保留默认的scenarioFactors
        return
      }
      
      scenarioFactors.value = allFactors
      
    }

    onMounted(() => { 
      loadLocal(); 
      refreshScenarioSelected();
      initTabs(); // 初始化标签页
      
      // 根据当前路由hash添加对应的标签
      const hash = route.hash?.replace('#', '') || 'data'
      if (hash !== 'data') {
        addTab(hash)
      }
    })
    
    // 监听路由hash变化，自动添加标签
    watch(() => route.hash, (newHash) => {
      if (newHash) {
        const key = newHash.replace('#', '')
        if (key && key !== 'data') {
          addTab(key)
        }
      }
    })

    // 校验工具（复用为因子）
    const isValidName = (s) => /^[A-Za-z0-9_]+$/.test(s)
    const isNonEmptyArray = (a) => Array.isArray(a) && a.length > 0

    // 复用为因子表单模型
    const reuseAsFactorDialog = ref(false)
    const reuseForm = reactive({
      name: '',
      description: '',
      unit: '',
      frequency: '',
      visibility: '',
      versionNote: '',
      columns: []
    })
    
    // 偏好因子相关
    const PREFERENCES_KEY = 'factorPreferences'
    const preferencesMap = ref({})
    
    const loadPreferences = () => {
      try { 
        preferencesMap.value = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}') 
      } catch { 
        preferencesMap.value = {} 
      }
    }
    
    const savePreferences = () => {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferencesMap.value))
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
    
    // 初始化偏好数据
    loadPreferences()

    // 打开复用对话框（传入选中的上传数据行）
    const openReuseAsFactor = (row) => {
      selectedData.value = row
      reuseForm.name = ''
      reuseForm.description = ''
      reuseForm.unit = ''
      reuseForm.frequency = ''
      reuseForm.visibility = ''
      reuseForm.versionNote = ''
      // 默认勾选"自定义因子列"（非必填列）
      const requiredSet = new Set(requiredFields.value.map(f => f.field))
      reuseForm.columns = (row?.columns || [])
        .filter(c => !requiredSet.has(c.prop))
        .map(c => c.prop)
      reuseAsFactorDialog.value = true
    }

    // 保存复用 ⇒ 写入 localStorage 的 customFactors[sceneId]
    const saveReuseAsFactor = () => {
      if (!reuseForm.name.trim()) return ElMessage.error('请填写因子名称')
      if (!isValidName(reuseForm.name)) return ElMessage.error('名称仅允许字母、数字、下划线')
      if (!isNonEmptyArray(reuseForm.columns)) return ElMessage.error('请选择至少一个列')
      if (!reuseForm.columns.every(isValidName)) return ElMessage.error('列名仅允许字母、数字、下划线')
      if (!reuseForm.frequency) return ElMessage.error('请选择频率')
      if (!reuseForm.visibility) return ElMessage.error('请选择可见性')

      const CUSTOM_KEY = 'customFactors'
      let map = {}
      try { map = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}') } catch { map = {} }
      if (!map[scenarioId]) map[scenarioId] = []

      const idx = map[scenarioId].findIndex(x => x.name === reuseForm.name)
      const payload = {
        name: reuseForm.name,
        columnKey: reuseForm.columns.join(','),
        unit: reuseForm.unit || '',
        frequency: reuseForm.frequency,
        visibility: reuseForm.visibility,
        versionNote: reuseForm.versionNote || '',
        description: reuseForm.description || ''
      }
      if (idx >= 0) map[scenarioId][idx] = payload
      else map[scenarioId].push(payload)

      localStorage.setItem(CUSTOM_KEY, JSON.stringify(map))
      customFactorsMap.value = map
      refreshScenarioSelected()

      reuseAsFactorDialog.value = false
      ElMessage.success('已复用为因子并加入当前场景')
    }
    

    
    return {
      scenarioId,
      activeSection,
      scenario,
      dataFiles,
      platformData,
      scenarioFactors,
      showUploadDialog,
      showTemplateInfo,
      showEditDialog,
      showBuilder,
      showCreateFactorDialog,
      showCreateFactorFromDataDialog,
      showDataAnalysisDialog,
      selectedData,
      selectedColumns,
      factorFromDataForm,
      analyzingData,
      editingData,
      // 因子编辑器相关变量
      factorCreationMode,
      factorComponents,
      selectedComponentIndex,
      activeComponentTab,
      activeScenarioTab,
      factorForm,
      combinationFactorForm,
      basicOperations,
      timeSeriesOperations,
      conditionalOperations,
      baseFactors,
      weightValidation,
      // 因子编辑器相关函数
      getOperatorSymbol,
      generateFactorFormula,
      generateCombinationFormula,
      handleDragStart,
      handleCanvasDragStart,
      handleDragOver,
      handleDrop,
      handleDropZoneOver,
      handleDropZoneDrop,
      clearDropZone,
      selectComponent,
      removeComponent,
      validateWeights,
      redistributeWeights,
      normalizeWeights,
      equalWeightStrategy,
      riskParityStrategy,
      validateFactor,
      validateCombinationFactor,
      saveCustomFactor,
      saveCombinationFactor,
      resetFactorForm,
      getCustomFactors,
      getFactorTypeColor,
      getFactorFormula,
      truncateFormula,
      viewFactorDetail,
      viewFactorCode,
      toggleFactorStatus,
      editCustomFactor,
      getStrategyTypeColor,
      showViewFactorDialog,
      selectedFactor,
      viewCustomFactor,
      validationResult,
      validationErrors,
      requiredFields,
      industryCodes,
      searchKeyword,
      filterType,
      filterStatus,
      currentPage,
      pageSize,
      filteredSelectedFactors,
      paginatedSelectedFactors,
      handleSizeChange,
      handleCurrentChange,
      handleSearch,
      handleReset,
      dateRange,
      editingCell,
      selectedRows,
      filteredData,
      uploadForm,
      fileList,
      getScenarioTypeColor,
      formatDate,
      viewData,
      deleteData,
      beforeUpload,
      handleFileChange,
      downloadTemplate,
      uploadData,
      startCellEdit,
      saveCellEdit,
      handleSelectionChange,
      batchDeleteRows,
      batchFillValue,
      importMoreData,
      hasValidationError,
      getRowClassName,
      filterDataByDate,
      deleteRow,
      resetDataChanges,
      handleColumnSelectionChange,
      getColumnDataType,
      getColumnPreview,
      createFactorFromData,
      editData,
      analyzeData,
      numericColumns,
      textColumns,
      outliers,
      dataDistribution,
      dataQuality,
      refreshAnalysis,
      exportAnalysis,
      saveAnalysisChanges,
      highlightOutliers,
      removeOutliers,
      getDistributionTagType,
      isOutlier,
      isMissing,
      saveDataChanges,
      getPreviewColumns,
      getCellError,
      getColumnErrors,
      isMissingValue,
      isNegativeValue,
      isPositiveValue,
      formatCellValue,
      normalizedSceneType,
      sceneActionList,
      commonFactors,
      filteredCommonFactors,
      factorSearch,
      addScenarioFactor,
      removeScenarioFactor,
      getSectionName,
      // 通用因子库收藏相关
      onlyShowFavoritedCommon,
      isFavoritedCommon,
      displayCommonFactors,
      favoriteCommonToCurrent,
      favoriteScenesDialog,
      favoriteScenesTarget,
      openFavoriteScenesDialog,
      confirmFavoriteScenes,
      reuseAsFactorDialog,
      reuseForm,
      openReuseAsFactor,
      saveReuseAsFactor,
      // 偏好因子相关
      isPreferred,
      togglePreference,
      // 打开组合因子编辑器
      openCreateCombinationFactor,
      // 国际化相关函数
      t,
      getTabLabel,
      // 标签导航相关函数
      openTabs,
      activeTab,
      addTab,
      removeTab,
      switchTab,
      updateTabsFromRoute,
      getCurrentScenarioId
    }
  }
}
</script>

<style scoped>
.scenario-detail {
  padding: 24px;
  background: var(--background-color);
  min-height: 100vh;
}

/* 面包屑导航样式 */
.breadcrumb-container {
  margin-bottom: 20px;
  padding: 16px 20px;
  background: var(--el-bg-color);
  border-radius: var(--el-border-radius-base);
  border: 1px solid var(--el-border-color-light);
}

.breadcrumb-container .el-breadcrumb {
  font-size: 14px;
  line-height: 1.5;
}

.breadcrumb-container .el-breadcrumb__item {
  color: var(--el-text-color-primary);
}

.breadcrumb-container .el-breadcrumb__item:last-child {
  color: var(--el-text-color-primary);
  font-weight: 500;
}

.breadcrumb-container .el-breadcrumb__separator {
  color: var(--el-text-color-regular);
  margin: 0 8px;
}

/* 标签页容器样式 */
.tabs-container {
  margin-bottom: 20px;
  background: var(--card-background);
  border-radius: 8px;
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.tabs-container .el-tabs__header {
  margin-bottom: 0;
  background: var(--card-background);
  border-bottom: 1px solid var(--border-color);
}

.tabs-container .el-tabs__nav-wrap {
  padding: 0 16px;
}

.tabs-container .el-tabs__item {
  height: 40px;
  line-height: 40px;
  padding: 0 20px;
  font-size: 14px;
  font-weight: 500;
  color: var(--el-text-color-primary);
  border: none;
  background: transparent;
  transition: all 0.3s ease;
  position: relative;
}

.tabs-container .el-tabs__item.is-active {
  background: var(--menu-bar-active-bg);
  color: var(--menu-bar-active-color);
  font-weight: 600;
  border-bottom: 2px solid var(--primary-color);
}

.tabs-container .el-tabs__item:hover {
  color: var(--primary-color);
  background: var(--menu-bar-hover-bg);
}

.tabs-container .el-tabs__item.is-active:hover {
  color: var(--menu-bar-active-color);
  background: var(--menu-bar-active-bg);
}

.tabs-container .el-tabs__content {
  padding: 24px;
  background: var(--card-background);
  border: none;
}

/* 标签页内容样式 */
.tab-content {
  min-height: 400px;
}

/* Element Plus 风格 */
.header {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 30px;
  background: var(--el-bg-color);
  padding: 20px;
  border-radius: var(--el-border-radius-base);
}

.header h1 {
  margin: 0;
  color: #303133;
  font-size: 24px;
  font-weight: 600;
}





.content-only { 
  display: flex; 
  flex-direction: column; 
  gap: 16px; 
  margin-top: 8px; 
  background: var(--el-bg-color);
}

.subnav { 
  display: flex; 
  gap: 8px; 
  background: var(--el-bg-color); 
  border: 1px solid var(--el-border-color-light); 
  border-radius: var(--el-border-radius-base); 
  padding: 12px; 
}

.content { 
  display: flex;                                                
  flex-direction: column; 
  gap: 16px; 
  background: var(--background-color);
}

.panel { 
  background: var(--el-bg-color); 
  border: 1px solid var(--el-border-color-light); 
  border-radius: var(--el-border-radius-base); 
  padding: 20px; 
}
.quick-tools { margin-top: 16px; display: flex; gap: 8px; }
.builder { display: grid; grid-template-columns: 280px 1fr; gap: 12px; }
.palette-title { font-size: 12px; color: #606266; margin: 8px 0; }
.ops { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.tokens { min-height: 80px; border: 1px dashed #dcdfe6; padding: 8px; border-radius: 4px; }
.token { display: inline-block; margin: 2px 3px; padding: 2px 6px; border-radius: 3px; background: var(--card-background); }
.token.func { background: #ecf5ff; color: #409eff; }
.token.op { background: #fff7e6; color: #e6a23c; }
.token.lp, .token.rp { background: var(--card-background); color: var(--primary-color); }
.expr-preview { margin-top: 8px; font-size: 12px; color: #606266; }

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.section-header h3 {
  margin: 0;
  color: var(--el-text-color-primary);
}

.platform-data-section,
.custom-data-section {
  margin-bottom: 30px;
}

.platform-data-section h4,
.custom-data-section h4 {
  margin: 0 0 10px 0;
  color: var(--el-text-color-primary);
  font-size: 18px;
  font-weight: 500;
}

.section-description {
  margin: 0 0 15px 0;
  color: var(--el-text-color-primary);
  font-size: 14px;
}

.data-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.data-card {
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-small);
  padding: 16px;
  background-color: var(--el-bg-color);
}

.data-card:hover {
  /* 移除悬停时的阴影效果 */
}

.data-card-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.data-icon {
  margin-right: 8px;
  color: #409eff;
}

.data-name {
  flex: 1;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.data-card-content {
  margin-bottom: 16px;
}

.data-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 12px;
  color: #909399;
}

.data-description {
  font-size: 13px;
  color: #606266;
  line-height: 1.4;
  display: -webkit-box;
  line-clamp: 2;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.data-fields {
  margin-top: 12px;
}

.fields-label {
  display: block;
  color: var(--text-secondary);
  font-size: 12px;
  margin-bottom: 8px;
}

.fields-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.field-tag {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 3px;
}

.data-card-actions {
  display: flex;
  justify-content: flex-end;
}

.data-preview {
  margin-top: 20px;
  padding: 20px;
  background: var(--card-background);
  border-radius: 4px;
}

.data-preview h4 {
  margin: 0 0 15px 0;
  color: var(--text-color);
}

.preview-info {
  margin-bottom: 15px;
  display: flex;
  gap: 10px;
}

.strategy-card, .backtest-card {
  margin-top: 20px;
}

.upload-demo {
  width: 100%;
}

.template-info {
  padding: 20px 0;
}

.template-info h4 {
  margin: 0 0 15px 0;
  color: var(--text-color);
}

.template-note {
  margin-top: 20px;
  padding: 15px;
  background: var(--card-background);
  border-radius: 4px;
  border-left: 4px solid #e6a23c;
}

.template-note h5 {
  margin: 0 0 10px 0;
  color: var(--text-color);
}

.template-note ul {
  margin: 0;
  padding-left: 20px;
}

.template-note li {
  margin-bottom: 5px;
  color: var(--text-secondary);
}

.data-edit-container {
  padding: 20px 0;
}

.edit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid var(--border-color);
}

.edit-header h4 {
  margin: 0;
  color: var(--text-color);
}

.edit-tools {
  display: flex;
  align-items: center;
  gap: 10px;
}

.validation-summary {
  margin-bottom: 20px;
}

.data-table-container {
  margin-bottom: 20px;
}

.edit-info {
  padding: 15px;
  background: var(--card-background);
  border-radius: 4px;
  border-left: 4px solid #409eff;
}

.edit-info p {
  margin: 0 0 10px 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.edit-info p:last-child {
  margin-bottom: 0;
}

.batch-actions {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid var(--border-color);
  display: flex;
  gap: 10px;
}

/* 错误样式 */
.error-cell {
  background-color: #fef0f0 !important;
  border-color: #f56c6c !important;
}

.error-row {
  background-color: #fef0f0 !important;
}

.error-row:hover {
  background-color: #fde2e2 !important;
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
}

.column-header {
  display: flex;
  align-items: center;
  gap: 5px;
}

.error-icon {
  color: #f56c6c;
}

.cell-container {
  position: relative;
  padding: 8px;
  height: 100%;
}

.cell-error-icon {
  position: absolute;
  right: 5px;
  top: 5px;
  color: #f56c6c;
  font-size: 12px;
}

.missing-cell {
  background-color: var(--card-background);
  color: var(--text-secondary);
}

.negative-value {
  background-color: #fff0f0 !important;
  color: #f56c6c;
}

.positive-value {
  background-color: var(--card-background) !important;
  color: var(--primary-color);
}

/* 修复ResizeObserver问题 */
.data-table-container {
  overflow: hidden;
}

/* 表格样式 */
.el-table {
  width: 100% !important;
  border-radius: 4px;
  overflow: hidden;
}

.el-table th {
  background: var(--card-background) !important;
  color: var(--text-color) !important;
  font-weight: 600 !important;
  font-size: 13px !important;
  border-bottom: 1px solid var(--border-color) !important;
}

.el-table td {
  color: var(--text-color) !important;
  font-size: 13px !important;
  border-bottom: 1px solid var(--border-color) !important;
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

/* 因子编辑器样式 */
.factor-editor-container {
  padding: 24px;
  background: var(--card-background);
  border-radius: 6px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--border-color);
}

.factor-mode-tabs {
  margin-bottom: 20px;
  border-bottom: 1px solid var(--border-color);
}

.factor-editor-main,
.combination-factor-main {
  display: flex;
  gap: 20px;
  min-height: 600px;
}

.component-library {
  width: 280px;
  background: var(--card-background);
  border-radius: 4px;
  padding: 16px;
  border: 1px solid var(--border-color);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.library-tabs {
  height: 100%;
}

.library-tabs .el-tabs__content {
  padding: 15px 0;
  height: calc(100% - 55px);
  overflow-y: auto;
}

.component-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.component-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-small);
  cursor: grab;
  transition: all 0.2s ease;
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 6px;
  color: var(--el-text-color-primary);
}

.component-item:hover {
  border-color: var(--el-color-primary);
  transform: translateY(-1px);
  background: var(--el-fill-color-light);
}

.component-item .el-icon {
  color: #1890ff;
  font-size: 14px;
}

.component-item:active {
  cursor: grabbing;
}

.component-item .el-icon {
  color: #409eff;
  font-size: 16px;
}

.factor-editing-area {
  flex: 1;
  background: var(--el-bg-color);
  border-radius: var(--el-border-radius-small);
  border: 2px dashed var(--el-border-color-light);
  padding: 20px;
  min-height: 600px;
  transition: all 0.2s ease;
}

.factor-editing-area:hover {
  border-color: var(--el-color-primary);
}

.editing-header {
  text-align: center;
  margin-bottom: 20px;
}

.editing-header h4 {
  margin: 0 0 10px 0;
  color: var(--text-color);
}

.editing-header p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.empty-canvas {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 500px;
}

.editing-canvas {
  min-height: 500px;
}

.canvas-component {
  background: var(--card-background);
  border: 2px solid var(--border-color);
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 15px;
  cursor: pointer;
  transition: all 0.3s;
}

.canvas-component:hover {
  border-color: var(--primary-color);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
}

.canvas-component.selected {
  border-color: var(--primary-color);
  background: var(--menu-bar-active-bg);
}

.component-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 15px;
}

.component-header .el-icon {
  color: #409eff;
  font-size: 18px;
}

.component-header span {
  flex: 1;
  font-weight: 600;
  color: #303133;
}

.remove-btn {
  padding: 4px;
  min-height: auto;
}

.component-config {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.operation-config {
  display: flex;
  align-items: center;
  gap: 10px;
}

.operator {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 10px;
  font-weight: bold;
  color: #409eff;
}

.time-config,
.conditional-config {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.drop-zone {
  border: 2px dashed var(--border-color);
  border-radius: 6px;
  padding: 10px;
  margin-bottom: 10px;
  min-height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  background-color: var(--card-background);
}

.drop-zone-active {
  border-color: var(--primary-color);
  background-color: var(--menu-bar-hover-bg);
}

.drop-placeholder {
  color: #909399;
  font-size: 14px;
}

.dropped-item {
  position: relative;
  background-color: white;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 8px 12px;
  width: 100%;
  text-align: center;
}

.dropped-item .remove-icon {
  position: absolute;
  right: 5px;
  top: 50%;
  transform: translateY(-50%);
  cursor: pointer;
  color: #f56c6c;
  font-size: 12px;
}

.weight-control {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}

.base-factor-display {
  padding: 10px;
  text-align: center;
}

.factor-attributes {
  width: 300px;
  background: var(--card-background);
  border-radius: 8px;
  padding: 20px;
  border: 1px solid var(--border-color);
}

.factor-attributes h4 {
  margin: 0 0 20px 0;
  color: var(--text-color);
  font-size: 16px;
}

.factor-form .el-form-item {
  margin-bottom: 18px;
}

.form-tip {
  font-size: 12px;
  color: var(--text-secondary);
  margin-left: 10px;
}

.formula-preview {
  margin-top: 20px;
  padding: 15px;
  background-color: var(--card-background);
  border-radius: 8px;
}

.formula-preview h4 {
  margin-top: 0;
  margin-bottom: 10px;
  color: var(--text-color);
}

.formula-content {
  padding: 10px;
  background-color: var(--card-background);
  border-radius: 4px;
  border: 1px solid var(--border-color);
  font-family: monospace;
  white-space: pre-wrap;
  min-height: 60px;
  max-height: 200px;
  overflow-y: auto;
}

.combination-factor-attributes {
  width: 300px;
  background: var(--card-background);
  border-radius: 8px;
  padding: 20px;
  border: 1px solid var(--border-color);
}

.weight-config-content {
  margin-top: 20px;
}

.empty-selection {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 400px;
}

.weight-config-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.weight-config-item {
  background: var(--card-background);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.component-info {
  flex: 1;
}

.component-name {
  font-weight: 600;
  color: var(--text-color);
  display: block;
  margin-bottom: 5px;
}

.component-type {
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--menu-bar-hover-bg);
  padding: 2px 6px;
  border-radius: 4px;
}

.weight-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.weight-unit {
  color: var(--text-secondary);
  font-size: 14px;
}

.remove-factor-btn {
  padding: 4px;
  min-height: auto;
}

.weight-summary {
  margin-top: 20px;
}

.weight-strategies {
  margin-top: 15px;
  display: flex;
  gap: 10px;
  justify-content: center;
}

.combination-factor-form .el-form-item {
  margin-bottom: 18px;
}

.factor-actions {
  display: flex;
  justify-content: center;
  gap: 15px;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.formula-preview-popover {
  padding: 15px;
}

.formula-preview-popover h4 {
  margin-top: 0;
  margin-bottom: 10px;
  color: var(--text-color);
}

.popover-actions {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.conditional-branches {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.direction-control,
.filter-control {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}

.value-range,
.value-single {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 10px;
}

@media (max-width: 1200px) {
  .factor-editor-main,
  .combination-factor-main {
    flex-direction: column;
  }
  
  .component-library,
  .factor-attributes,
  .combination-factor-attributes {
    width: 100%;
  }
}

/* 场景因子库样式 */
.scenario-factor-nav {
  margin-bottom: 24px;
  background: var(--card-background);
  border-radius: 6px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid var(--border-color);
}

.custom-tab-nav {
  display: flex;
  background: var(--menu-bar-hover-bg);
  border-radius: 25px;
  padding: 4px;
  margin-bottom: 24px;
  width: fit-content;
  border: 1px solid var(--border-color);
}

.tab-button {
  padding: 8px 20px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  background: transparent;
  border: none;
  outline: none;
}

.tab-button:hover {
  color: var(--text-color);
}

.tab-button.active {
  background: var(--menu-bar-active-bg);
  color: var(--menu-bar-active-color);
  font-weight: 600;
}

.tab-content {
  width: 100%;
}

/* 面包屑导航样式 */


/* 搜索和筛选区域样式 */
.search-filter-section {
  margin-bottom: 20px;
  padding: 16px;
  background: var(--el-bg-color);
  border-radius: var(--el-border-radius-small);
  border: 1px solid var(--el-border-color-light);
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.search-filter-section .el-input {
  flex-shrink: 0;
}

.search-filter-section .el-select {
  flex-shrink: 0;
}

.search-filter-section .el-button {
  flex-shrink: 0;
}

/* 表格容器样式 */
.factors-table-container {
  background: var(--el-bg-color);
  border-radius: var(--el-border-radius-small);
  border: 1px solid var(--el-border-color-light);
  overflow: hidden;
}

/* 分页容器样式 */
.pagination-container {
  padding: 16px;
  display: flex;
  justify-content: center;
  background: var(--el-bg-color);
  border-top: 1px solid var(--el-border-color-light);
}

/* 因子名称单元格样式 */
.factor-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.factor-name-text {
  font-weight: 500;
  color: var(--el-text-color-primary);
}

.factor-description {
  color: var(--el-text-color-regular);
  font-size: 13px;
  line-height: 1.4;
}

.factor-formula-cell {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 12px;
  color: var(--el-text-color-primary);
  background: var(--el-bg-color);
  padding: 4px 8px;
  border-radius: 3px;
  border: 1px solid var(--el-border-color-light);
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}





.strategy-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.strategy-header h4 {
  margin: 0;
  color: var(--text-color);
  font-size: 16px;
  font-weight: 600;
}

.strategy-description {
  color: var(--text-secondary);
  font-size: 14px;
  margin: 0 0 20px 0;
  line-height: 1.5;
}

.performance-metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.metric-item {
  text-align: center;
  padding: 12px;
  background: var(--card-background);
  border-radius: 6px;
}

.metric-label {
  font-size: 12px;
  color: #8c8c8c;
  margin-bottom: 4px;
}

.metric-value {
  font-size: 18px;
  font-weight: 600;
  color: #262626;
}

.metric-value.positive {
  color: #22c55e;
}

.metric-value.negative {
  color: #ef4444;
}

.performance-chart-card {
  background: #ffffff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  padding: 24px;
  margin-top: 24px;
}

.performance-chart-card h3 {
  margin: 0 0 20px 0;
  color: #262626;
  font-size: 18px;
  font-weight: 600;
}

.chart-container {
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--card-background);
  border-radius: 6px;
  border: 1px dashed var(--border-color);
}

.chart-placeholder {
  text-align: center;
  color: #8c8c8c;
}

.chart-icon {
  font-size: 48px;
  color: #d9d9d9;
  margin-bottom: 12px;
}

.chart-description {
  font-size: 12px;
  margin-top: 8px;
}

.scenario-tags {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 16px;
}

/* 从数据创建自定义因子对话框样式 */
.create-factor-from-data {
  .data-preview {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    
    .preview-item {
      background: #f0f0f0;
      padding: 2px 6px;
      border-radius: 3px;
      font-size: 12px;
      color: #666;
    }
    
    .preview-more {
      color: #999;
      font-size: 12px;
      font-style: italic;
    }
  }
}

/* 智能数据分析样式 */
.data-analysis-container {
  .analysis-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding-bottom: 15px;
    border-bottom: 1px solid #eee;
    
    h4 {
      margin: 0;
      color: #333;
    }
    
    .analysis-tools {
      display: flex;
      align-items: center;
      gap: 10px;
    }
  }
  
  .analysis-content {
    .analysis-section {
      margin-bottom: 30px;
      
      h5 {
        margin: 0 0 15px 0;
        color: #333;
        font-size: 16px;
        border-left: 4px solid #409eff;
        padding-left: 10px;
      }
      
      .overview-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 15px;
        
        .overview-card {
  text-align: center;
  padding: 20px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--card-background);
          
          .overview-number {
            font-size: 24px;
            font-weight: bold;
            color: #409eff;
            margin-bottom: 5px;
          }
          
          .overview-label {
            color: #666;
            font-size: 14px;
          }
        }
      }
      
      .outlier-analysis {
        .outlier-list {
          .outlier-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 15px;
            border: 1px solid #eee;
            border-radius: 8px;
            margin-bottom: 10px;
            background: #fff;
            
            .outlier-info {
              .outlier-column {
                font-weight: bold;
                color: #333;
                margin-right: 10px;
              }
              
              .outlier-count {
                color: #e6a23c;
                margin-right: 5px;
              }
              
              .outlier-percentage {
                color: #999;
                font-size: 12px;
              }
            }
            
            .outlier-actions {
              display: flex;
              gap: 10px;
            }
          }
        }
        
        .no-outliers {
          text-align: center;
          padding: 40px;
          color: #999;
        }
      }
      
      .distribution-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 15px;
        
        .distribution-card {
          border: 1px solid #eee;
          border-radius: 8px;
          padding: 15px;
          background: #fff;
          
          .distribution-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
            
            .distribution-column {
              font-weight: bold;
              color: #333;
            }
          }
          
          .distribution-stats {
            margin-bottom: 10px;
            
            .stat-item {
              display: flex;
              justify-content: space-between;
              margin: 5px 0;
              
              .stat-label {
                color: #666;
                font-size: 13px;
              }
              
              .stat-value {
                font-weight: bold;
                color: #333;
              }
            }
          }
          
          .distribution-bar {
            width: 100%;
            height: 8px;
            background: #eee;
            border-radius: 4px;
            overflow: hidden;
            
            .bar-fill {
              height: 100%;
              background: #409eff;
              transition: width 0.3s ease;
            }
          }
        }
      }
      
      .quality-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 15px;
        
        .quality-card {
          border: 1px solid #eee;
          border-radius: 8px;
          padding: 15px;
          background: #fff;
          
          .quality-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
            
            .quality-column {
              font-weight: bold;
              color: #333;
            }
            
            .quality-score {
              font-weight: bold;
              color: #409eff;
            }
          }
          
          .quality-details {
            display: flex;
            justify-content: space-between;
            margin-top: 10px;
            font-size: 12px;
            color: #666;
          }
        }
      }
    }
  }
  
  .outlier-highlight {
    background: #ffebee;
    color: #d32f2f;
    padding: 2px 4px;
    border-radius: 3px;
  }
  
  .missing-highlight {
    background: #fff3e0;
    color: #f57c00;
    padding: 2px 4px;
    border-radius: 3px;
  }
}

/* 列头部样式 */
.column-header {
  display: flex;
  align-items: center;
  gap: 8px;
  
  span {
    flex: 1;
  }
  
  .el-tag {
    flex-shrink: 0;
  }
  
  .error-icon {
    color: #f56c6c;
    margin-left: 4px;
  }
}

/* 查看自定义因子对话框样式 */
.factor-detail {
  padding: 20px 0;
}

.factor-info h3 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 20px;
}

.factor-info .description {
  color: #606266;
  margin-bottom: 15px;
  line-height: 1.5;
}

.factor-info .factor-meta {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
}

.factor-formula-section {
  margin: 20px 0;
}

.factor-formula-section h4 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 16px;
}

.formula-display {
  background: var(--card-background);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 12px;
  font-family: 'Courier New', monospace;
  color: var(--text-color);
  font-size: 14px;
  line-height: 1.4;
}

.combination-factors {
  margin: 20px 0;
}

.combination-factors h4 {
  margin: 0 0 10px 0;
  color: #303133;
  font-size: 16px;
}

.weight-list {
  background: var(--card-background);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  padding: 10px;
}

.weight-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid var(--border-color);
}

.weight-item:last-child {
  border-bottom: none;
}

.weight-item span:first-child {
  color: var(--text-color);
  font-weight: 500;
}

.weight-item span:last-child {
  color: var(--primary-color);
  font-weight: 600;
}

.scenario-factors-content,
.custom-factors-content {
  padding: 20px 0;
}

.factors-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px;
  margin-top: 20px;
  background: var(--el-bg-color);
  padding: 12px;
  border-radius: var(--el-border-radius-base);
  border: 1px solid var(--el-border-color-light);
}

.factor-card {
  cursor: pointer;
  transition: all 0.2s ease;
  height: 100%;
  border-radius: var(--el-border-radius-base);
  border: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color);
  overflow: hidden;
  position: relative;
  padding: 12px;
}

.factor-card:hover {
  transform: translateY(-1px);
  border-color: var(--el-color-primary);
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
}

.custom-factor-card {
  border: 1px solid var(--border-color);
}

.selected-factor-card {
  border: 1px solid var(--border-color);
}

.factor-tags {
  display: flex;
  gap: 3px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.factors-cards-container {
  background: var(--el-bg-color);
  border-radius: var(--el-border-radius-base);
  border: 1px solid var(--el-border-color-light);
  overflow: hidden; /* 抑制表格/卡片重绘引起的观察器抖动 */
}

.factor-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 6px;
  gap: 6px;
  flex-wrap: wrap;
}

.factor-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  gap: 6px;
}

.factor-title-row h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  flex: 1;
  min-width: 60%;
  color: var(--el-text-color-primary);
}

.factor-icons {
  display: flex;
  align-items: center;
  gap: 6px;
}

.heart-icon {
  cursor: pointer;
  transition: all 0.3s ease;
  margin-left: 4px;
  width: 10px;
  height: 10px;
  position: relative;
  display: inline-block;
}

.heart-icon::before {
  content: '';
  position: absolute;
  width: 5px;
  height: 5px;
  background: transparent;
  border: 1px solid #ff4757;
  border-radius: 50%;
  top: 1px;
  left: 1px;
}

.heart-icon::after {
  content: '';
  position: absolute;
  width: 5px;
  height: 5px;
  background: transparent;
  border: 1px solid #ff4757;
  border-radius: 50%;
  top: 1px;
  right: 1px;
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

.description {
  color: var(--el-text-color-regular);
  font-size: 12px;
  margin: 6px 0;
  line-height: 1.3;
  min-height: 40px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.factor-meta {
  display: flex;
  gap: 4px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.factor-formula {
  margin: 6px 0;
  padding: 4px 8px;
  background: var(--el-fill-color-light);
  border-radius: var(--el-border-radius-small);
  font-size: 11px;
  color: var(--el-text-color-regular);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border: 1px solid var(--el-border-color-lighter);
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  line-height: 1.2;
}

.formula-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.factor-actions {
  margin-top: 8px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.selected-factors-section {
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.section-description {
  margin: 0 0 15px 0;
  color: var(--text-color);
  font-size: 14px;
}

/* 策略和回测部分样式 */
.strategy-section,
.backtest-section {
  background: var(--el-bg-color);
  border-radius: var(--el-border-radius-base);
  border: 1px solid var(--el-border-color-light);
  padding: 24px;
  margin-bottom: 24px;
}

.strategy-section .section-header,
.backtest-section .section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 15px;
  border-bottom: 1px solid var(--border-color);
}

.strategy-section .section-header h3,
.backtest-section .section-header h3 {
  margin: 0;
  color: var(--el-text-color-primary);
  font-size: 18px;
  font-weight: 600;
}

.strategy-card,
.backtest-card {
  margin-top: 20px;
  border-radius: 4px;
}

.backtest-form {
  background: var(--el-bg-color);
  padding: 20px;
  border-radius: var(--el-border-radius-small);
  border: 1px solid var(--el-border-color-light);
  margin-bottom: 20px;
}

.backtest-form .el-form-item {
  margin-bottom: 18px;
}

.backtest-form .el-form-item:last-child {
  margin-bottom: 0;
}

.only-favorited-common {
  margin-top: 20px;
  padding: 15px;
  background: var(--el-bg-color);
  border-radius: var(--el-border-radius-small);
  border-left: 4px solid #e6a23c;
}

.only-favorited-common h5 {
  margin: 0 0 10px 0;
  color: var(--text-color);
}

.only-favorited-common ul {
  margin: 0;
  padding-left: 20px;
}

.only-favorited-common li {
  margin-bottom: 5px;
  color: var(--text-color);
}

/* 强制隐藏表格 body 包裹层溢出，减少 ResizeObserver 重复通知 */
.el-table__body-wrapper {
  overflow: hidden !important;
}
</style>