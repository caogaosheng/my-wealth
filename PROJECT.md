# 📋 My Wealth · 项目文档

> 版本 v2.0 | 2026-06-17 | 模块化重构

---

## 一、项目概述

| 项目 | 说明 |
|------|------|
| **名称** | My Wealth — 个人财务看板 |
| **类型** | 纯前端 SPA（ES Modules） |
| **定位** | 基于微信支付账单流水的个人生活费监控看板 |
| **技术栈** | HTML5 + CSS3 + Vanilla JS (ES Modules) + ECharts 5 + SheetJS + Three.js |
| **部署** | Netlify / GitHub Pages（零服务器，纯静态） |

---

## 二、架构

```
my-wealth/
├── index.html          ← HTML 骨架 + CDN 加载
├── css/
│   └── styles.css      ← 玻璃态 / 手风琴 / 3D 卡片 / 动画 / 响应式
├── js/
│   ├── main.js         ← 应用入口：状态管理 + 编排调度
│   ├── parser.js       ← Excel 解析 + 自动分类引擎
│   ├── charts.js       ← ECharts 图表（趋势/饼图/排行/日分布）
│   ├── ui.js           ← UI 交互（手风琴/3D卡片/表格/上传）
│   └── three-bg.js     ← Three.js 动态渐变背景
├── netlify.toml        ← Netlify 部署配置
├── .gitignore          ← 排除 xlsx 账单文件
└── PROJECT.md          ← 本文档
```

---

## 三、视觉特性

| 特性 | 技术 |
|------|------|
| 🧊 玻璃态 | `backdrop-filter: blur()` + 半透明背景 + 柔光边框 |
| 🎯 3D 卡片 | `perspective` + JS 鼠标跟踪 rotateX/Y + 径向光晕 |
| 📂 手风琴导航 | JS 驱动开关动画，仅一个面板展开，`max-height` 弹性过渡 |
| 🌊 动态背景 | Three.js 浮动半透明几何体 + 粒子系统 + CSS 渐变降级 |
| ✨ 微交互 | 数字跳动动画、卡片上浮阴影、按钮悬停缩放 |
| 📱 响应式 | 1400px→1100px→640px 三级断点 |

---

## 四、数据安全

| 措施 | 说明 |
|------|------|
| 🔒 零嵌入数据 | 代码中不含任何账单记录，用户每次手动上传 xlsx |
| 🔥 阅后即焚 | 数据仅存 JS 堆内存，关闭页面即消失，无 localStorage |
| 🌐 零网络请求 | 所有处理在浏览器本地完成，不发送任何 HTTP |
| 🗂️ .gitignore | xlsx 文件被 Git 排除，不会意外提交到公开仓库 |

---

## 五、部署

### GitHub
```bash
git remote add origin https://github.com/你的用户名/my-wealth.git
git push -u origin master
```

### Netlify
1. 登录 [netlify.com](https://netlify.com) → **Add new site** → **Import an existing project**
2. 连接 GitHub → 选择 `my-wealth` 仓库
3. 发布目录留空（根目录），点击 **Deploy**
4. 自动分配 `xxx.netlify.app` 域名，支持自定义域名

---

## 六、技术细节

### 手风琴工作原理
1. 所有面板默认 `max-height: 0`（折叠）
2. 点击标题 → JS 计算 `body.scrollHeight` → 设置 `max-height` → CSS `transition` 动画展开
3. 展开时关闭其他面板，通过 `transition: max-height .5s` 实现平滑过渡
4. 过渡完成后自动 `resizeAllCharts()` 适配图表尺寸

### Three.js 背景
- 8 个半透明几何体（正二十面体、环形、球体等）浮动旋转
- 120 个粒子点形成星空效果
- 柔和灯光：环境光 + 平行光
- 加载失败自动降级为 CSS `linear-gradient`

### ES Modules
- 所有 JS 使用 `import`/`export`，无需打包
- 依赖 CDN 全局变量：`THREE`、`echarts`、`XLSX`
- 模块职责清晰，可独立测试和修改
