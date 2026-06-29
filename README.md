<p align="center">
  <a href="#english">English</a> ·
  <a href="#中文">中文</a>
</p>

<h1 align="center">AgentLoop</h1>

<p align="center">
  AgentLoop is a local AI workspace for stress-testing claims, arguments, and debate positions through clarify, attack, patch, and judge loops.
</p>

<p align="center">
  <strong>Local-first · OpenAI-compatible · Streaming Web UI · No API key persistence</strong>
</p>

---

## English

### What It Does

AgentLoop turns a rough claim into a stronger, pressure-tested argument package. It first clarifies the user’s real position, then maps the argument, runs red-team attacks, patches weak points, and produces a judge-ready Markdown report.

It is designed for debate preparation first, but the core workflow is broader: any claim, strategy, product thesis, or theory can be stress-tested through the same loop.

### Key Features

- Local Web UI for non-technical users.
- OpenAI-compatible Chat Completions endpoint support.
- Browser-session model configuration: API key, model, and base URL are not persisted.
- NDJSON streaming events for visible stage-by-stage progress.
- SQLite local case storage.
- Multilingual UI: Chinese, English, Japanese, Korean, Spanish.
- Light and dark mode.
- CLI retained for development and automation.

### Privacy Notes

AgentLoop is designed to avoid committing or persisting local secrets:

- API keys are never saved to SQLite, reports, logs, or local config files.
- The Web UI keeps model settings in browser memory only.
- `.env`, local databases, reports, traces, build output, browser verification files, and Codex local skill files are ignored by Git.

### Install

```bash
npm install
```

### Run The Web UI

```bash
npm run dev:web
```

Open the printed localhost URL, usually:

```text
http://127.0.0.1:5173
```

In the Web UI, enter:

- API key
- Model name
- Base URL, for example `https://api.openai.com/v1`

These values are used only for the current browser session.

### CLI Usage

```bash
npm run dev -- start --claim "AI education tools should replace most homework" --scenario "debate"
npm run dev -- answer <caseId> "This is for a classroom debate judged by teachers."
npm run dev -- advance <caseId>
npm run dev -- report <caseId> --out reports/<caseId>.md
npm run dev -- cases
```

### Validation

```bash
node --check web/app.js
npm run typecheck
npm test
npm run build
```

Live endpoint tests are opt-in:

```bash
AGENTLOOP_RUN_LIVE=1 npm test
```

### Tech Stack

- TypeScript
- Node.js local HTTP server
- SQLite via `better-sqlite3`
- OpenAI-compatible Chat Completions
- Zod validation
- Static HTML/CSS/JS Web UI

---

## 中文

### 项目介绍

AgentLoop 是一个本地优先的 AI 工作台，用于对主张、论点、辩论立场进行压力测试。它会先澄清用户真实立场，再生成论证地图，进行红队攻击，修补漏洞，最后输出可用于复盘或上场准备的 Markdown 报告。

当前优先服务于辩论准备，但它并不只适用于辩论。任何观点、策略、产品判断、理论主张，都可以通过同样的循环进行压力测试。

### 核心能力

- 面向非技术用户的本地 Web UI。
- 支持 OpenAI-compatible Chat Completions 接口。
- API key、模型名、Base URL 仅在浏览器当前会话中使用，不持久化。
- 使用 NDJSON 流式事件展示每个阶段的运行进度。
- 使用 SQLite 保存本地案例状态。
- 支持中文、英文、日文、韩文、西班牙文界面。
- 支持亮色和暗色模式。
- 保留 CLI，便于开发、测试和自动化。

### 隐私说明

本项目默认避免提交或保存本机隐私信息：

- API key 不会写入 SQLite、报告、日志或本地配置文件。
- Web UI 中填写的模型配置只保存在浏览器内存。
- `.env`、本地数据库、报告、trace、构建产物、浏览器验证产物、Codex 本地 skill 文件都已加入 Git 忽略规则。

### 安装

```bash
npm install
```

### 启动 Web UI

```bash
npm run dev:web
```

打开终端输出的本地地址，通常是：

```text
http://127.0.0.1:5173
```

在页面中填写：

- API key
- 模型名称
- Base URL，例如 `https://api.openai.com/v1`

这些信息只用于当前浏览器会话。

### CLI 用法

```bash
npm run dev -- start --claim "AI education tools should replace most homework" --scenario "debate"
npm run dev -- answer <caseId> "This is for a classroom debate judged by teachers."
npm run dev -- advance <caseId>
npm run dev -- report <caseId> --out reports/<caseId>.md
npm run dev -- cases
```

### 验证

```bash
node --check web/app.js
npm run typecheck
npm test
npm run build
```

真实接口测试默认跳过，如需手动运行：

```bash
AGENTLOOP_RUN_LIVE=1 npm test
```

### 技术栈

- TypeScript
- Node.js 本地 HTTP server
- SQLite / `better-sqlite3`
- OpenAI-compatible Chat Completions
- Zod 校验
- 静态 HTML/CSS/JS Web UI
