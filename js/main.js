/* ============================================================
   My Wealth · main.js — 应用入口：状态管理 + 编排调度
   ============================================================ */

import { parseExcel } from './parser.js';
import { initCharts, disposeAll, renderTrend, renderPie, renderBar, renderDaily, resizeAllCharts } from './charts.js';
import {
  initAccordion, initKPICards, renderKPIs, renderMonthTabs,
  renderTable, switchTableTab, getCurrentTab,
  initUpload, showUploadHero, hideUploadHero,
} from './ui.js';
import { initThreeBackground } from './three-bg.js';

// ============================================================
// 全局状态
// ============================================================
let allData = [];
let currentMonth = 'all';

// ============================================================
// 调试日志
// ============================================================
window.__DEPS = { three: false, echarts: false, xlsx: false };
const __LOG = [];
window.__dbg = function (tag, msg) {
  console.log(`[${tag}] ${msg}`);
  __LOG.push({ tag, msg, ts: new Date().toISOString() });
};

// ============================================================
// 上传处理
// ============================================================
function handleFile(file) {
  if (!file) return;
  __dbg('UPLOAD', `处理: ${file.name} (${(file.size / 1024).toFixed(1)}KB)`);

  const reader = new FileReader();
  reader.onerror = () => alert('文件读取失败，请重试');
  reader.onload = e => {
    try {
      if (typeof XLSX === 'undefined') throw new Error('SheetJS 库未加载，请检查网络后刷新');
      allData = parseExcel(e.target.result);
      __dbg('UPLOAD', `解析成功: ${allData.length} 条`);
      currentMonth = 'all';
      document.getElementById('fileStatus').textContent = `✅ ${allData.length} 条`;
      document.getElementById('dataRange').textContent =
        `${allData[0]?.date} ~ ${allData[allData.length - 1]?.date}`;
      renderAll();
    } catch (err) {
      __dbg('ERROR', err.message);
      console.error(err);
      alert('解析失败：' + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

// ============================================================
// 渲染调度
// ============================================================
function renderAll() {
  if (!allData.length) return;
  hideUploadHero();

  renderMonthTabs(allData, currentMonth, month => {
    currentMonth = month;
    applyFilters();
  });

  // 详情 Tab 切换
  document.querySelectorAll('.detail-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTableTab(btn.dataset.tab);
      const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
      renderTable(filtered);
    });
  });

  // 首次渲染：打开第一个手风琴面板
  const firstItem = document.querySelector('.accordion-item');
  if (firstItem) {
    firstItem.classList.add('open');
    const body = firstItem.querySelector('.accordion-body');
    body.style.maxHeight = body.scrollHeight + 'px';
  }

  applyFilters();
}

function applyFilters() {
  const filtered = currentMonth === 'all' ? [...allData] : allData.filter(d => d.month === currentMonth);
  __dbg('FILTER', `月份=${currentMonth}, ${filtered.length}条`);

  // KPI 卡
  renderKPIs(filtered);

  // 初始化图表实例
  initCharts();

  // 渲染所有图表（打开的渲染正确，折叠的后续展开时 resize 即可）
  renderTrend(allData);
  renderPie(filtered);
  renderBar(filtered);
  renderDaily(filtered);

  // 明细表
  renderTable(filtered);
}

// ============================================================
// 启动
// ============================================================
function init() {
  __dbg('INIT', '应用启动');

  // Three.js 背景（CDN onload 已触发，或降级为 CSS 渐变）
  if (window.__DEPS.three) {
    initThreeBackground();
  }

  // UI 交互
  initAccordion();
  initKPICards();
  initUpload(handleFile);

  // 默认：显示上传引导
  showUploadHero();

  // 响应式
  window.addEventListener('resize', resizeAllCharts);

  __dbg('INIT', '就绪 ✅ 等待上传账单');
}

// DOM 就绪
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
