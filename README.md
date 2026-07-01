# SmartRead AI

一个开源的 AI 阅读总结与问答助手，支持长文本摘要、关键要点提取、关键词生成和基于原文的问答。

## 项目亮点
- **开箱即演示**：未配置 API key 时自动进入 Demo 模式
- **可接入真实模型**：配置 `.env` 后切换到 API 模式
- **界面简洁**：单页应用，适合快速展示与截图
- **适合 GitHub 展示**：结构清晰、依赖少、便于二次开发

## 功能
- 粘贴长文本后生成摘要
- 自动提取 3-5 条关键要点
- 自动生成关键词标签
- 基于原文继续提问
- 支持通用版 / 学习版 / 演示版总结风格

## 技术栈
- HTML
- Tailwind CSS（CDN）
- 原生 JavaScript
- Node.js
- Express

## 项目结构
```bash
smartread-ai/
├─ public/
│  ├─ index.html
│  └─ app.js
├─ .env.example
├─ .gitignore
├─ package.json
├─ README.md
└─ server.js
```

## 本地运行
### 1. 安装依赖
```bash
npm install
```

### 2. 启动项目
```bash
npm run dev
```

或

```bash
npm start
```

### 3. 打开页面
访问：

```text
http://localhost:3000
```

## 环境变量
复制 `.env.example` 为 `.env` 后按需配置：

```env
API_KEY=your_api_key_here
API_BASE_URL=https://api.openai.com/v1/chat/completions
MODEL=gpt-4o-mini
PORT=3000
```

## 运行模式
### Demo 模式
当 `API_KEY` 为空时，后端会自动返回本地生成的模拟摘要、关键词和问答结果。

适合：
- 快速展示
- 截图上传 GitHub
- 申请免费 token 时提供项目说明

### API 模式
当 `.env` 中配置了 `API_KEY` 后，后端会将请求转发到你提供的模型接口地址。

> 注意：不要把真实 `.env` 提交到 GitHub。

## 适用场景
- 快速阅读长文章
- 整理会议纪要
- 提炼课程笔记
- 生成汇报前的内容摘要
- 做 AI 项目展示 Demo

## 后续计划
- [ ] 支持网页链接抓取正文
- [ ] 支持 Markdown 导出
- [ ] 支持历史记录
- [ ] 支持中英文切换
- [ ] 支持一键复制结果

## 许可证
MIT
