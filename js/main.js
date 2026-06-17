/* ============================================================
   My Wealth · main.js — 应用入口：状态 + 编排 + 覆盖层交互
   ============================================================ */

import { parseExcel } from './parser.js';
import { renderTrend, renderPie, renderBar, renderDaily, resizeAll, disposeAll } from './charts.js';
import {
  openOverlay, closeOverlay, initOverlayButtons,
  initModuleNav, initDetailTabs,
  renderKPIs, renderMonthTabs, renderOverlayTable,
  initKPICards, initUpload, showUploadHero, hideUploadHero, initSidebar,
} from './ui.js';
import { initThreeBackground } from './three-bg.js';
import { initEffects, getCurrentEffect, playParticleTransition, render3DBall, hide3DBallChart } from './effects.js';

// ============================================================
// 状态
// ============================================================
let allData = [];
let currentMonth = 'all';
let currentModule = null;       // 'trend'|'pie'|'bar'|'daily'|'table'
let overlayFilter = null;       // {type, value} | null

// ============================================================
// 调试
// ============================================================
window.__DEPS = { three: false, echarts: false, xlsx: false };
window.__dbg = (tag, msg) => console.log(`[${tag}] ${msg}`);

// ============================================================
// 上传
// ============================================================
function handleFile(file) {
  if (!file) return;
  __dbg('UPLOAD', `${file.name} (${(file.size / 1024).toFixed(1)}KB)`);
  const reader = new FileReader();
  reader.onerror = () => alert('文件读取失败');
  reader.onload = e => {
    try {
      if (typeof XLSX === 'undefined') throw new Error('SheetJS 未加载');
      allData = parseExcel(e.target.result);
      __dbg('UPLOAD', `解析 ${allData.length} 条`);
      currentMonth = 'all';
      document.getElementById('fileStatus').textContent = `✅ ${allData.length} 条`;
      document.getElementById('dataRange').textContent =
        `${allData[0]?.date} ~ ${allData[allData.length - 1]?.date}`;
      renderDashboard();
    } catch (err) {
      __dbg('ERROR', err.message);
      console.error(err);
      alert('解析失败：' + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

// ============================================================
// 仪表盘渲染
// ============================================================
function renderDashboard() {
  if (!allData.length) return;
  hideUploadHero();

  // 月份筛选（带 active 状态更新）
  renderMonthTabs(allData, currentMonth, month => {
    currentMonth = month;
    applyMainFilters();
  });

  applyMainFilters();
}

function applyMainFilters() {
  const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
  renderKPIs(filtered);
}

// ============================================================
// 模块选择 → 打开覆盖层
// ============================================================
function openModule(moduleId) {
  currentModule = moduleId;
  overlayFilter = null;

  const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
  const titles = { trend: '月度支出趋势', pie: '支出分类占比', bar: '消费对方 Top 15', daily: '每日支出分布', table: '交易明细' };
  openOverlay(titles[moduleId]);

  // 隐藏 3D 球体（如果之前开启）
  hide3DBallChart();

  // 重置右侧表格
  renderOverlayTable(filtered);

  // 粒子过渡动画
  const eff = getCurrentEffect();
  if (eff === 1) {
    playParticleTransition(() => renderModuleChart(moduleId, filtered));
  } else {
    renderModuleChart(moduleId, filtered);
  }
}

function renderModuleChart(moduleId, filtered) {
  const filterFn = mkFilterFn(overlayFilter);
  const filteredRight = overlayFilter ? filtered.filter(filterFn) : filtered;

  switch (moduleId) {
    case 'trend':
      renderTrend(allData, filter => {
        overlayFilter = filter;
        renderOverlayTable(filtered.filter(mkFilterFn(filter)));
      });
      break;
    case 'pie': {
      const catMap = renderPie(filtered, filter => {
        overlayFilter = filter;
        renderOverlayTable(filtered.filter(mkFilterFn(filter)));
      });
      // 特效 2：3D 球体
      if (getCurrentEffect() === 2 && catMap) render3DBall(catMap);
      break;
    }
    case 'bar':
      renderBar(filtered, filter => {
        overlayFilter = filter;
        renderOverlayTable(filtered.filter(mkFilterFn(filter)));
      });
      break;
    case 'daily':
      renderDaily(filtered, filter => {
        overlayFilter = filter;
        renderOverlayTable(filtered.filter(mkFilterFn(filter)));
      });
      break;
    case 'table':
      // 纯表格模式：左侧也显示表格
      document.getElementById('overlayChart').innerHTML = '';
      document.getElementById('overlayChart').style.display = 'none';
      document.getElementById('overlayRight').style.width = '100%';
      document.getElementById('overlayRight').style.borderLeft = 'none';
      renderOverlayTable(filtered);
      break;
  }

  renderOverlayTable(filteredRight);
}

function mkFilterFn(filter) {
  if (!filter) return () => true;
  const { type, value } = filter;
  switch (type) {
    case 'month': return d => d.month === value;
    case 'category': return d => d.category === value;
    case 'counterparty': return d => d.counterparty === value;
    case 'date': return d => d.date === value;
    default: return () => true;
  }
}

// ============================================================
// 初始化
// ============================================================
function init() {
  __dbg('INIT', '启动');

  // Three.js 背景
  if (window.__DEPS.three) initThreeBackground();

  // UI
  initOverlayButtons();
  initModuleNav(openModule);
  initDetailTabs(() => {
    const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
    const right = overlayFilter ? filtered.filter(mkFilterFn(overlayFilter)) : filtered;
    renderOverlayTable(right);
  });
  initKPICards();
  initSidebar();
  initUpload(handleFile);

  // 特效侧边栏
  initEffects();

  // 默认显示上传页
  showUploadHero();

  window.addEventListener('resize', resizeAll);
  __dbg('INIT', '就绪 ✅');
}

// 启动
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
