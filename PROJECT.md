# 📋 My Wealth · 项目文档

> 版本 v2.4 | 2026-06-17 | 3D 看板 · 全屏覆盖层 · 图表数据联动

---

## 一、项目概述

| 项目 | 说明 |
|------|------|
| **名称** | My Wealth — 个人财务看板 |
| **类型** | 纯前端 SPA（ES Modules） |
| **定位** | 基于微信支付账单流水的个人生活费监控看板 |
| **技术栈** | HTML5 + CSS3 + Vanilla JS (ES Modules) + ECharts 5 + echarts-gl + SheetJS + Three.js |
| **仓库** | https://github.com/caogaosheng/my-wealth |
| **部署** | Cloudflare Pages / Netlify（零服务器，纯静态） |
| **本地使用** | `python -m http.server 8080 --directory .` → `localhost:8080` 秒开 |

---

## 二、架构

```
my-wealth/
├── index.html          ← HTML 骨架 + 5 个 CDN 加载
├── css/
│   └── styles.css      ← 玻璃态 / 覆盖层 / Windows 按钮 / 3D 卡片 / 响应式
├── js/
│   ├── main.js         ← 入口：状态管理 + 编排 + 覆盖层交互
│   ├── parser.js       ← Excel 解析 + 自动分类引擎（11 类）
│   ├── charts.js       ← echarts-gl 3D 图表 + 2D 降级（bar3D/scatter3D）
│   ├── ui.js           ← 覆盖层/导航/Windows 按钮/KPI/表格
│   └── three-bg.js     ← Three.js 动态渐变背景（7 浮动几何体 + 150 粒子）
├── netlify.toml        ← 部署配置
├── .gitignore          ← 排除 *.xlsx 账单文件
└── PROJECT.md          ← 本文档
```

---

## 三、已实现功能

### 3.1 数据处理

| 功能 | 说明 |
|------|------|
| ✅ Excel 解析 | SheetJS 前端解析 `.xlsx`，拖拽 / 点击上传 |
| ✅ 字段过滤 | 11 → 7 字段：时间、类型、对方、商品、收支、金额、支付方式 |
| ✅ 自动分类 | 11 类：房租/餐饮/交通/购物/娱乐/数字服务/学习/公益/医疗/转账红包/收入 |
| ✅ 精确识别 | 30+ 餐饮关键词（猪脚饭、手撕鸭、干锅、冒菜…），学习关键词收窄避免误判 |
| ✅ 零嵌入数据 | 代码不含任何账单记录，用户每次上传 xlsx |
| ✅ 阅后即焚 | 数据仅存 JS 堆内存，关闭即清除 |

### 3.2 KPI 看板

| 功能 | 说明 |
|------|------|
| ✅ KPI 卡片 ×5 | 总支出/总收入/净收支/月均日支出/最高单日支出 |
| ✅ 3D 悬浮 | CSS `perspective` + JS 鼠标跟踪 rotateX/Y，径向光晕跟随 |
| ✅ 数字跳动 | 每次切换月份触发 `countUp` 动画 |
| ✅ 正负标识 | 净收支自动 `+¥xxx` / `-¥xxx`，其余 KPI 无符号 |

### 3.3 模块导航 + 全屏覆盖层

| 功能 | 说明 |
|------|------|
| ✅ 横向标签栏 | 4 模块：分类占比 / Top 15 / 日分布 / 明细 |
| ✅ 全屏覆盖层 | 点击标签弹出玻璃态覆盖层，`scale+translateY` 弹性进场 |
| ✅ 40/60 分栏 | 左 40% 图表 + 右 60% 数据表格 |
| ✅ Windows 按钮 | ─ 最小化 / □ 最大化 / ✕ 关闭，位于覆盖层右上角 |
| ✅ 背景/ESC 关闭 | 点击遮罩或按 Escape 退出覆盖层 |
| ✅ 图标联动 | 点击图表数据点 → 右侧表格即时筛选该分类/日期/对方 |

### 3.4 3D 图表（echarts-gl）

| 图表 | 3D 模式 | 2D 降级 |
|------|---------|----------|
| ✅ 月度趋势（预览） | — | 紧凑折线图 + 月均参考线，固定不动 |
| ✅ 分类占比 | scatter3D 立体气泡球 | 环形饼图 |
| ✅ Top 15 排行 | bar3D 立体柱 | 横向渐变柱状图 |
| ✅ 日分布 | bar3D 立体热力柱 | 渐变色柱状图 |
| ✅ 收入分类占比 | — | 环形饼图（与支出可切换） |

### 3.5 数据联动

| 交互 | 效果 |
|------|------|
| ✅ 月份标签 | 点击 → 标签蓝色跟随 + KPI 刷新 + 预览趋势刷新 |
| ✅ 饼图扇区 | 点击分类 → 右侧明细筛选该分类 |
| ✅ Top15 柱图 | 点击对方 → 右侧明细筛选该对方 |
| ✅ 日分布柱图 | 点击日期 → 右侧明细筛选该日 |
| ✅ 支出/收入切换 | 分类占比顶部按钮切换饼图 |
| ✅ 明细标签 | 支出 / 收入 / 全部 三标签筛选 |

### 3.6 视觉与动效

| 特性 | 实现 |
|------|------|
| ✅ 玻璃态 | `backdrop-filter: blur()` + 半透明背景 |
| ✅ 3D KPI 卡片 | `perspective` + `rotateX/Y` 鼠标跟踪 |
| ✅ Three.js 背景 | 7 个半透明几何体浮动 + 150 粒子 |
| ✅ 覆盖层弹性 | `cubic-bezier(.16,1,.3,1)` 弹簧进场 |
| ✅ 响应式 | 1100px / 640px 两级断点 |
| ❌ 公网加载慢 | 推荐本地 `localhost:8080` 毫秒级 |

---

## 四、数据安全

| 措施 | 说明 |
|------|------|
| 🔒 零嵌入数据 | 代码中不含任何账单记录 |
| 🔥 阅后即焚 | 数据仅存 JS 堆内存，关闭页面即消失，无 localStorage |
| 🌐 零网络请求 | 所有处理在浏览器本地完成 |
| 🗂️ .gitignore | `*.xlsx` 被 Git 排除，不会提交到仓库 |

---

## 五、部署

### 本地（推荐，秒开）
```bash
python -m http.server 8080 --directory "d:\project\my wealth"
# 打开 http://localhost:8080
```

### GitHub
```bash
git remote add origin git@github.com:caogaosheng/my-wealth.git
git push -u origin master
```

### Cloudflare Pages（比 Netlify 快）
1. dash.cloudflare.com → Workers & Pages → Pages → 连接 GitHub
2. 选 `my-wealth` → Build command 留空 → Output directory 留空 → Deploy

---

## 六、Bug 修复记录（v2.0 → v2.4）

| 版本 | 修复 |
|------|------|
| v2.1 | 月份筛选图表不更新 + 标签 active 不跟随 |
| v2.2 | 明细→图表模块切换时左侧图表丢失（restoreChartLayout） |
| v2.2 | 侧边栏 5 方案删除，改用 echarts-gl 原生 3D |
| v2.3 | Top15 点击索引映射错误（params.dataIndex 双向兼容 3D/2D） |
| v2.3 | 新增收入分类占比（pieToggle 支出/收入切换） |
| v2.4 | 覆盖层关闭误杀预览趋势图（disposeAll → disposeOverlayCharts） |
| v2.4 | 分类引擎修复（猪脚饭→学习 → 餐饮，添加 30+ 关键词） |
| v2.4 | KPI 符号修正（仅净收支保留 +/-） |

---

## 七、技术细节

### echarts-gl 3D 图表
- `bar3D` + `shading: 'lambert'` 立体柱状渲染
- `scatter3D` 立体气泡分类展示
- `viewControl.autoRotate` 自动旋转（alpha/beta/distance 可调）
- echarts-gl CDN 失败时自动降级 2D ECharts

### 覆盖层生命周期
1. `openOverlay()` → 设置标题，恢复布局，添加 CSS `open` 类
2. 弹入动画：`scale(.92) → scale(1)` + `translateY(24px) → 0`
3. 关闭：`closeOverlay()` → 移除 `open` 类 → `disposeOverlayCharts()`（不动 previewChart）
4. 最大化：切换 `maximized` 类 → `border-radius:0; 100vw/vh`

### 分类引擎
- 规则按优先级排列：房租 → 餐饮 → 交通 → 购物 → 娱乐 → 数字服务 → 学习 → 公益 → 医疗
- 未匹配 → 检查交易类型（转账/红包/扫码）→ 仍不匹配 → 其他
- 收入/退款独立处理，不经过分类规则
