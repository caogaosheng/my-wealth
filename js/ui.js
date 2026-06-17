/* ============================================================
   My Wealth · ui.js — 覆盖层/模块导航/Windows按钮/侧边栏/KPI/表格
   ============================================================ */

import { CAT_COLORS, fmtMoney } from './parser.js';
import { resizeAll } from './charts.js';

// ----- 全局状态 -----
let currentTab = 'out';
export function getCurrentTab() { return currentTab; }

// ============================================================
// 覆盖层
// ============================================================
let isMaximized = false;

export function openOverlay(title) {
  const overlay = document.getElementById('overlay');
  const titleEl = document.getElementById('overlayTitle');
  if (!overlay) return;
  titleEl.textContent = title;
  overlay.classList.add('open');
  isMaximized = false;
  const panel = overlay.querySelector('.overlay-panel');
  if (panel) panel.classList.remove('maximized');
}

export function closeOverlay() {
  const overlay = document.getElementById('overlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  isMaximized = false;
  const panel = overlay.querySelector('.overlay-panel');
  if (panel) panel.classList.remove('maximized');
  // 清理图表
  import('./charts.js').then(m => m.disposeAll());
  import('./effects.js').then(m => m.hide3DBallChart());
}

export function toggleMaximize() {
  const panel = document.querySelector('.overlay-panel');
  if (!panel) return;
  isMaximized = !isMaximized;
  panel.classList.toggle('maximized', isMaximized);
  setTimeout(() => import('./charts.js').then(m => m.resizeAll()), 500);
}

export function initOverlayButtons() {
  document.getElementById('btnClose')?.addEventListener('click', closeOverlay);
  document.getElementById('btnMin')?.addEventListener('click', closeOverlay);
  document.getElementById('btnMax')?.addEventListener('click', toggleMaximize);

  // 点击背景关闭
  document.querySelector('.overlay-bg')?.addEventListener('click', closeOverlay);

  // Escape 关闭
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeOverlay(); });
}

// ============================================================
// 模块导航
// ============================================================
export function initModuleNav(onSelect) {
  document.querySelectorAll('.module-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.module-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onSelect(btn.dataset.module);
    });
  });
}

// ============================================================
// 右侧明细表格
// ============================================================
export function renderOverlayTable(data) {
  let rows;
  if (currentTab === 'out') rows = data.filter(d => d.ie === '支出');
  else if (currentTab === 'in') rows = data.filter(d => d.ie === '收入');
  else rows = [...data];
  rows.sort((a, b) => b.amount - a.amount);

  setText('tabOutCount', '(' + data.filter(d => d.ie === '支出').length + ')');
  setText('tabInCount', '(' + data.filter(d => d.ie === '收入').length + ')');

  const tbody = document.getElementById('overlayTable');
  if (!tbody) return;
  tbody.innerHTML = rows.map(d => `
    <tr>
      <td>${d.date}</td>
      <td><span class="cat-badge" style="background:${hexToRgba(CAT_COLORS[d.category]||'#8e8e93',.12)};color:${CAT_COLORS[d.category]||'#8e8e93'}">${d.category}</span></td>
      <td>${escHtml(d.counterparty)}</td>
      <td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escHtml(d.product)}">${escHtml(d.product)}</td>
      <td class="${d.ie==='支出'?'amount-out':'amount-in'}" style="text-align:right">${d.ie==='支出'?'-':'+'}¥${d.amount.toFixed(2)}</td>
    </tr>
  `).join('');
}

export function initDetailTabs(onChange) {
  document.querySelectorAll('#detailTabs .detail-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#detailTabs .detail-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentTab = btn.dataset.tab;
      onChange();
    });
  });
}

// ============================================================
// KPI 卡片
// ============================================================
export function renderKPIs(filtered) {
  const expenses = filtered.filter(d => d.ie === '支出');
  const incomes = filtered.filter(d => d.ie === '收入');
  const totalOut = expenses.reduce((s, d) => s + d.amount, 0);
  const totalIn = incomes.reduce((s, d) => s + d.amount, 0);
  const dates = [...new Set(expenses.map(d => d.date))];

  setText('kpiOut', '¥' + fmtMoney(totalOut));
  setText('kpiOutSub', expenses.length + ' 笔支出');
  setText('kpiIn', '¥' + fmtMoney(totalIn));
  setText('kpiInSub', incomes.length + ' 笔收入');
  setText('kpiNet', (totalIn - totalOut >= 0 ? '+' : '') + '¥' + fmtMoney(totalIn - totalOut));
  setText('kpiAvg', dates.length ? '¥' + fmtMoney(totalOut / dates.length) : '--');
  setText('kpiAvgSub', dates.length + ' 个支出日');

  const dailyMap = {};
  expenses.forEach(d => { dailyMap[d.date] = (dailyMap[d.date] || 0) + d.amount; });
  const maxEntry = Object.entries(dailyMap).sort((a, b) => b[1] - a[1])[0];
  if (maxEntry) { setText('kpiMax', '¥' + fmtMoney(maxEntry[1])); setText('kpiMaxSub', maxEntry[0]); }

  document.querySelectorAll('.kpi-card').forEach(c => { c.classList.remove('count-anim'); void c.offsetWidth; c.classList.add('count-anim'); });
}

export function initKPICards() {
  document.querySelectorAll('.kpi-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const cx = r.width / 2, cy = r.height / 2;
      const rx = ((e.clientY - r.top - cy) / cy) * -10;
      const ry = ((e.clientX - r.left - cx) / cx) * 10;
      card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

// ============================================================
// 月份筛选
// ============================================================
export function renderMonthTabs(allData, currentMonth, onChange) {
  const months = [...new Set(allData.map(d => d.month))].sort();
  const container = document.getElementById('monthTabs');
  if (!container) return;
  container.innerHTML = '';
  [{ val: 'all', label: '📆 全部' }, ...months.map(m => ({ val: m, label: m }))]
    .forEach(({ val, label }) => {
      const btn = document.createElement('button');
      btn.className = 'month-tab' + (currentMonth === val ? ' active' : '');
      btn.textContent = label;
      btn.addEventListener('click', () => {
        container.querySelectorAll('.month-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        onChange(val);
      });
      container.appendChild(btn);
    });
}

// ============================================================
// 上传区
// ============================================================
export function initUpload(onFile) {
  const hero = document.getElementById('uploadHero');
  const input = document.getElementById('fileInput');
  if (!hero || !input) return;
  hero.addEventListener('dragover', e => { e.preventDefault(); hero.classList.add('dragover'); });
  hero.addEventListener('dragleave', () => hero.classList.remove('dragover'));
  hero.addEventListener('drop', e => { e.preventDefault(); hero.classList.remove('dragover'); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); });
  input.addEventListener('change', () => { if (input.files[0]) onFile(input.files[0]); });
  document.getElementById('btnUpload')?.addEventListener('click', () => input.click());
}

export function showUploadHero() {
  setDisplay('uploadHero', '');
  setDisplay('dashboard', 'none');
}

export function hideUploadHero() {
  setDisplay('uploadHero', 'none');
  setDisplay('dashboard', '');
}

// ============================================================
// 侧边栏
// ============================================================
export function initSidebar() {
  const toggle = document.getElementById('fxToggle');
  const panel = document.getElementById('fxPanel');
  if (!toggle || !panel) return;
  toggle.addEventListener('click', () => panel.classList.toggle('open'));
  document.addEventListener('click', e => {
    if (!e.target.closest('#fxSidebar')) panel.classList.remove('open');
  });
}

// ============================================================
// 工具函数
// ============================================================
function setText(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }
function setDisplay(id, v) { const el = document.getElementById(id); if (el) el.style.display = v; }
function hexToRgba(hex, a) { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return `rgba(${r},${g},${b},${a})`; }
function escHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
