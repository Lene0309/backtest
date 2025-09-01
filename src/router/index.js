import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/scenarios'
  },
  {
    path: '/scenarios',
    name: 'Scenarios',
    component: () => import('../views/ScenariosCreate.vue'),
    meta: { title: '场景管理' }
  },
  {
    path: '/scenario/:id',
    name: 'ScenarioDetail',
    component: () => import('../views/ScenarioDetail.vue'),
    meta: { title: '场景详情' }
  },
  {
    path: '/factors',
    name: 'Factors',
    component: () => import('../views/FactorSetting.vue'),
    meta: { title: '因子库' }
  },
  {
    path: '/strategy',
    name: 'Strategy',
    component: () => import('../views/StrategyEdit.vue'),
    meta: { title: '策略编辑' }
  },
  {
    path: '/backtest',
    name: 'Backtest',
    component: () => import('../views/BackTest.vue'),
    meta: { title: '回测记录' }
  },
  {
    path: '/backtest/execute',
    name: 'BacktestExecute',
    component: () => import('../views/BacktestExecute.vue'),
    meta: { title: '回测执行' }
  },
  {
    path: '/report',
    name: 'Report',
    component: () => import('../views/BackTestReport.vue'),
    meta: { title: '回测报告' }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('../views/Settings.vue'),
    meta: { title: '设置' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
