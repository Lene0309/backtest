# 偏好因子功能实现总结

## 功能概述
实现了偏好因子功能，允许用户将因子标记为偏好因子，并在场景因子库中优先显示。

## 主要特性

### 1. 视觉设计
- **红边空心心形图标**：未设置为偏好因子时显示
- **红色实心心形图标**：设置为偏好因子后显示
- **悬停效果**：鼠标悬停时图标会放大并改变边框颜色

### 2. 功能实现
- **全局偏好设置**：偏好因子设置在通用因子库和场景因子库之间共享
- **优先显示**：在场景因子库中，偏好因子会自动排在前面
- **筛选功能**：可以单独筛选显示偏好因子
- **视觉标识**：偏好因子会显示"偏好"标签

### 3. 存储机制
- 使用 `localStorage` 存储偏好因子设置
- 存储键：`factorPreferences`
- 数据格式：`{ "因子名称": true/false }`

## 修改的文件

### 1. `src/views/FactorSetting.vue`
- 修改心形图标样式为红边空心/红色实心
- 保持现有的偏好因子功能

### 2. `src/views/ScenarioDetail.vue`
- 修改心形图标样式为红边空心/红色实心
- 添加偏好因子优先排序逻辑
- 添加偏好因子筛选功能
- 添加偏好因子标签显示
- 添加 `filterPreferred` 响应式变量

## 样式修改

### 心形图标样式
使用CSS伪元素创建真正的心形图标：

```css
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
```

## 使用说明

### 设置偏好因子
1. 在通用因子库或场景因子库中，点击因子名称旁边的心形图标
2. 心形图标会从红边空心变为红色实心
3. 系统会显示"已设为偏好因子"的提示

### 取消偏好因子
1. 点击已设置为偏好因子的红色实心心形图标
2. 心形图标会变回红边空心
3. 系统会显示"已取消偏好"的提示

### 筛选偏好因子
1. 在场景因子库的筛选区域，勾选"偏好因子"复选框
2. 列表将只显示偏好因子

### 优先显示
- 在场景因子库中，偏好因子会自动排在列表前面
- 无需手动筛选即可看到偏好因子优先显示

## 技术细节

### 响应式数据
- `preferencesMap`: 存储偏好因子设置的响应式对象
- `filterPreferred`: 控制偏好因子筛选的响应式变量

### 计算属性
- `filteredSelectedFactors`: 包含偏好因子优先排序和筛选逻辑
- `isPreferred`: 检查因子是否为偏好因子的函数

### 持久化存储
- `loadPreferences()`: 从 localStorage 加载偏好设置
- `savePreferences()`: 将偏好设置保存到 localStorage

## 兼容性
- 偏好因子设置在所有场景之间共享
- 在通用因子库和场景因子库中保持一致
- 支持现有的因子收藏功能，两者互不冲突
