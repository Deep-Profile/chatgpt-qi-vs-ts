# 英文标识符版 · ChatGPT 风格 AI 对话

对照组里的「普通编程」一极。中文版（奇语 Qi）见同级 `../中文版/`。

## 跑起来

```bash
npm install
cp .env.example .env      # 可选：填 DEEPSEEK_API_KEY
npm run dev               # → http://localhost:8788
```

没有 API Key 也能跑：自动进入**离线演示模式**，逐字吐一段本地生成的回答，
SSE 格式、打字机效果、usage 统计和真调用完全一致，只有内容是假的。

## 技术栈

| 层 | 选型 | 说明 |
|---|---|---|
| 前端 | 原生 HTML / CSS / JS | 零构建、无框架、无 CDN |
| 后端 | Node 22 + TypeScript + Express | |
| 模型 | DeepSeek `deepseek-flash` | OpenAI 兼容，`fetch` 直调，不引 SDK |
| 存储 | `localStorage` | 会话存在浏览器 |

## 已经做到的功能

- 流式输出（逐字打字机效果 + 光标）
- 停止生成（中断上游请求，不继续烧 token）
- 重新生成
- 多轮对话，自动带上下文
- 会话列表：新建 / 重命名 / 删除 / 切换，刷新不丢
- Markdown 渲染：标题、列表、表格、引用、代码块（带语言标签和复制按钮）、行内代码、加粗、链接
- 代码块一键复制
- 消息悬停操作：复制 / 重新生成
- 模型切换（`deepseek-flash` / `deepseek-v4-pro`）
- 深色 / 浅色 / 跟随系统
- 侧栏折叠；移动端抽屉式
- 输入框自动增高，`Enter` 发送、`Shift+Enter` 换行
- 错误分类文案（401 / 402 / 429 / 503 / 超时分开写）
- 上下文长度限制（40 条 / 单条 8000 字 / 总 32000 字）

## 目录

```
server/
├── index.ts      启动 / 静态托管 / 错误处理
├── config.ts     .env 读取（手写，不引 dotenv）
├── routes.ts     /api 路由 + 请求校验
├── deepseek.ts   调 DeepSeek + 离线假流
├── sse.ts        SSE 解析与写入
├── metrics.ts    代码指标纯函数（给裁判台用）
└── types.ts

public/
├── index.html
├── app.js        全部前端逻辑（约 1000 行）
└── style.css
```

## API

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | `/api/health` | 健康检查（含 `mock`、`hasKey`、`model`） |
| POST | `/api/chat` | 流式对话，返回 `text/event-stream` |
| POST | `/api/metrics` | 纯文本统计，不执行代码 |

SSE 事件格式：

```
event: delta
data: {"text":"SSE"}

event: usage
data: {"prompt_tokens":18,"completion_tokens":240,"total_tokens":258}

event: done
data: {"finish_reason":"stop","chars":240}

event: error
data: {"code":"RATE_LIMITED","message":"请求太频繁，稍后再试"}
```

## 几个必须写对的细节

**1. 模型 id 只能用 `deepseek-flash` / `deepseek-v4-pro`**

`deepseek-chat` 和 `deepseek-reasoner` 已于 2026-07-24 下架。虽然请求仍会返回 200，
但只是别名，不能写进代码。

**2. 必须显式关掉思考模式**

```ts
thinking: { type: 'disabled' }
```

思考模式现在**默认开启**。不关的话，流里会先来一大段 `reasoning_content`，
前端会先显示一堆「思考过程」再显示正文。

**3. 必须开 `stream_options.include_usage`**

```ts
stream_options: { include_usage: true }
```

否则拿不到真实 token 数。指标页要用的数字来自这里，不能自己估。

**4. SSE 解析要处理跨 chunk 断字**

`TextDecoder` 必须用 `stream: true`，否则多字节 UTF-8 字符跨 chunk 时会被截成乱码。
中文场景下这个 bug 特别容易出现。

**5. 流式期间不要每帧重排 Markdown**

每收到一个字符就重新解析整段 Markdown 会闪，中文光标位置也会跳。
本项目的做法：流式期间用 `white-space: pre-wrap` 纯文本 + 光标，
收到 `done` 之后再整体渲染 Markdown。

## 验收状态

| 项 | 状态 |
|---|---|
| `npm run typecheck` | ✅ 通过 |
| 服务启动 | ✅ 8788 |
| 流式输出 | ✅ 实测逐字返回 |
| 停止生成 | ✅ 实测中断 |
| Markdown 渲染 | ✅ 代码块、表格、列表、加粗全部正确 |
| 会话持久化 | ✅ 刷新后完整恢复 |
| 离线演示模式 | ✅ 无 Key 可跑全流程 |
| 真实 DeepSeek 调用 | ⏸ 待填 Key 后验证 |

## 已知限制

- 真实 DeepSeek 调用尚未实测（没有 API Key）。代码路径已按官方文档写对，
  但未经真实网络验证。
- 浏览器自动化工具无法派发 DOM click 事件，所以「建议卡片点击」这一项
  是用真实鼠标点击 + 直接调用处理函数两条路分别验证的，逻辑本身正确。
