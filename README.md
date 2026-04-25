# WordReview Engine - 个人单词复习引擎

> 你的私人间隔重复记忆系统。不是背单词 App，而是你的私人单词复习引擎。你负责整理词汇，它负责帮你在最佳时机复习。

## 设计风格

- **杂志排版风** — Playfair Display 衬线字体、大字标题、强烈版式节奏感
- **配色方案** — 米白 (#FAF8F5) + 深棕黑 (#2D2926) + 橙红 (#E85A4F)
- **布局** — 大量留白、网格布局、视觉层次分明

## 交互特效

- **自定义光标** — 橙色小圆点 + 跟随大圆环，悬停时放大效果
- **项目列表** — 悬停时整行反色填充（黑色背景 + 白色文字）
- **滚动跑马灯** — 技术栈横向无限滚动展示，悬浮显示释义和例句

## 核心功能

### 第一期（已实现）
- 单词录入（手动添加：词 + 释义 + 例句 + 备注，全部可选填）
- 批量导入（粘贴文本 / 上传 CSV / JSON 一键导入）
- 分组管理（自建词书，如「托福阅读」「工作英语」「日语N2」）
- 闪卡复习（看词→回忆→翻面→自评三档：不会/模糊/掌握/很熟）
- 遗忘曲线（SM-2 算法自动调度，每天只复习该复习的词）
- 每日任务（首页显示今日待复习数量，完成即结束）

### 第二期（已实现）
- 练习模式（选择题 / 拼写 / 例句填空，基于自己录入的内容）
- 统计看板（打卡热力图、掌握分布、薄弱词列表）
- 单词状态（每个词显示学习次数、下次复习时间、熟悉度）
- 搜索筛选（按词书/掌握程度/添加时间筛选单词）
- 数据导出（导出为 CSV / JSON，数据永远属于自己）

## 技术栈

- **桌面框架**: Electron 28 + Vite
- **UI 框架**: React 18 + TypeScript
- **样式**: Tailwind CSS
- **路由**: React Router (HashRouter)
- **数据库**: better-sqlite3 (本地 SQLite)
- **图表**: Chart.js + react-chartjs-2
- **CSV 解析**: PapaParse
- **构建**: electron-vite + electron-builder

## 项目结构

```
project/
├── electron/
│   ├── main.ts          # 主进程入口
│   ├── preload.ts       # Preload 脚本（暴露 IPC API）
│   └── db.ts            # SQLite 数据库管理
├── src/
│   ├── main.tsx         # 渲染进程入口
│   ├── App.tsx          # 路由 + 布局
│   ├── index.html       # HTML 模板
│   ├── index.css        # 全局样式 + 字体 + 设计令牌
│   ├── types.ts         # 共享类型定义
│   ├── global.d.ts      # Window API 类型声明
│   ├── components/
│   │   ├── Layout.tsx       # 侧边栏 + 主内容区
│   │   ├── CustomCursor.tsx # 自定义光标组件
│   │   └── Marquee.tsx      # 跑马灯组件
│   ├── pages/
│   │   ├── HomePage.tsx         # 首页仪表盘
│   │   ├── ReviewPage.tsx       # 复习页（闪卡/选择/拼写）
│   │   ├── ReviewResultPage.tsx # 复习结算页
│   │   ├── WordbookPage.tsx     # 词书列表
│   │   ├── WordListPage.tsx     # 单词列表
│   │   ├── WordDetailPage.tsx   # 单词详情
│   │   ├── AddWordPage.tsx      # 添加单词
│   │   ├── ImportPage.tsx       # 批量导入
│   │   ├── StatsPage.tsx        # 统计看板
│   │   └── SettingsPage.tsx     # 设置页
│   └── utils/
│       ├── sm2.ts       # SM-2 间隔重复算法
│       ├── date.ts      # 日期工具函数
│       └── parsers.ts   # CSV/JSON/文本解析
├── electron.vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建应用
npm run build

# 打包为 Windows 安装程序
npm run dist
```

## 词典导入

应用支持导入牛津高阶第10版词典（或任何兼容格式的 SQL 文件）：

1. 在「设置」页面找到「牛津词典」区域
2. 点击「导入词典」按钮
3. 选择本地词典 SQL 文件（格式：包含 INSERT INTO dictionary 语句的 .sql 文件）

导入后，在添加单词时输入单词即可自动查询释义。

## 批量导入格式

支持三种导入格式：

**格式一（每行一词）**：
```
apple, 苹果, I eat an apple every day., 水果类
book, 书, I read a book., 学习
```

**格式二（CSV）**：
```csv
word,meaning,example,note
apple,苹果,I eat an apple.,水果类
```

**格式三（JSON）**：
```json
[{"word":"apple","meaning":"苹果","example":"I eat an apple.","note":"水果类"}]
```

## SM-2 算法

本应用使用经典的 SM-2 间隔重复算法：

| 评级 | 含义 | 间隔 |
|------|------|------|
| 1 - 不会 | 完全没印象 | 1天后 |
| 2 - 模糊 | 有点印象但不清晰 | 3天后 |
| 3 - 掌握 | 能回忆起来 | 按 SM-2 递增 |
| 4 - 很熟 | 非常熟练 | 大幅延长间隔 |

## 配色方案

| 用途 | 色值 |
|------|------|
| 主背景 | #FAF8F5 (cream) |
| 深色/文字 | #2D2926 (ink) |
| 强调色 | #E85A4F (accent) |
| 成功 | #4CAF50 |
| 警告 | #FF9800 |
| 危险 | #F44336 |

## 字体

- **标题**: Playfair Display (衬线)
- **正文**: Inter (无衬线)

## 窗口配置

- 默认尺寸: 1400 x 900
- 最小尺寸: 1100 x 700
- 自定义标题栏（隐藏原生标题栏）
- 背景色: #FAF8F5

## License

MIT
