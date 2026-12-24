'use strict';

/* ==================================================================
 * 英文标识符版 · 前端
 * 与「中文版」逐行对照：同一套结构，标识符换成中文。
 * ================================================================== */

// ---------- 常量 ----------
const 存储会话 = 'chatgpt-zh:sessions';
const 存储主题 = 'chatgpt-zh:theme';
const 存储侧栏 = 'chatgpt-zh:sidebar';

const 限制 = {
  最大消息数: 40,
  单条最大字数: 8000,
  总字数上限: 32000,
};

const 建议列表 = [
  { 标题: '解释一个概念', 文本: '用通俗的话解释一下 SSE 是什么，它和 WebSocket 有什么区别？' },
  { 标题: '写段代码', 文本: '用奇语写一个带超时的 HTTP 请求封装。' },
  { 标题: '帮我改改', 文本: '这段话读起来很啰嗦，帮我改简洁一点：由于目前的情况……' },
  { 标题: '做个对比', 文本: '对比一下奇语和 TypeScript 写 Web 服务的差别，列个表。' },
];

// ---------- 状态 ----------
const 状态 = {
  会话列表: [],
  当前编号: null,
  模型: 'deepseek-flash',
  生成中: false,
  控制器: null,
  离线: true,
};

// ---------- DOM ----------
const $ = (编号) => document.getElementById(编号);

const 元素 = {
  侧栏: $('侧栏'),
  会话列表节点: $('会话列表'),
  遮罩: $('遮罩'),
  顶栏: $('顶栏'),
  消息流: $('消息流'),
  滚动区: $('滚动区'),
  输入框: $('输入框'),
  输入: $('输入'),
  发送钮: $('发送钮'),
  新建钮: $('新建钮'),
  收起钮: $('收起钮'),
  展开钮: $('展开钮'),
  主题钮: $('主题钮'),
  模型选: $('模型选'),
  提示槽: $('提示槽'),
  模式点: $('模式点'),
  模式文字: $('模式文字'),
};

// ==================================================================
// 存储
// ==================================================================
function 读会话() {
  try {
    const 原始 = localStorage.getItem(存储会话);
    const parsed = 原始 ? JSON.parse(原始) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function 存会话() {
  try {
    localStorage.setItem(存储会话, JSON.stringify(状态.会话列表));
  } catch (错误) {
    console.warn('保存会话失败', 错误);
  }
}

function 当前会话() {
  return 状态.会话列表.find((s) => s.编号 === 状态.当前编号) ?? null;
}

// ==================================================================
// 会话
// ==================================================================
function 建会话() {
  const 会话 = {
    编号: 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    标题: '新对话',
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  状态.会话列表.unshift(会话);
  状态.当前编号 = 会话.编号;

  存会话();
  渲染会话列表();
  渲染消息流();
  元素.输入.focus();

  return 会话;
}

function 选会话(编号) {
  if (状态.生成中) 停止生成();

  状态.当前编号 = 编号;
  渲染会话列表();
  渲染消息流();
  关移动侧栏();
}

function 删会话(编号) {
  const 下标 = 状态.会话列表.findIndex((s) => s.编号 === 编号);
  if (下标 < 0) return;

  状态.会话列表.splice(下标, 1);

  if (状态.当前编号 === 编号) {
    状态.当前编号 = 状态.会话列表[0]?.编号 ?? null;
  }

  存会话();
  渲染会话列表();
  渲染消息流();
}

function 重命名会话(编号) {
  const 会话 = 状态.会话列表.find((s) => s.编号 === 编号);
  if (!会话) return;

  const 下一个 = prompt('重命名会话', 会话.标题);
  if (下一个 === null) return;

  const 标题 = 下一个.trim();
  if (!标题) return;

  会话.标题 = 标题;
  存会话();
  渲染会话列表();
}

/** 用第一条用户消息自动起标题 */
function 自动标题(会话) {
  if (会话.标题 !== '新对话') return;

  const 第一条 = 会话.messages.find((m) => m.role === 'user');
  if (!第一条) return;

  const 文本 = 第一条.content.replace(/\s+/g, ' ').trim();
  会话.标题 = 文本.length > 24 ? 文本.slice(0, 24) + '…' : 文本 || '新对话';
}

// ==================================================================
// 渲染：会话列表
// ==================================================================
function 渲染会话列表() {
  元素.会话列表节点.innerHTML = '';

  if (状态.会话列表.length === 0) {
    const 空态 = document.createElement('div');
    空态.className = '分组标签';
    空态.textContent = '还没有对话';
    元素.会话列表节点.appendChild(空态);
    return;
  }

  const 标签 = document.createElement('div');
  标签.className = '分组标签';
  标签.textContent = '最近';
  元素.会话列表节点.appendChild(标签);

  for (const 会话 of 状态.会话列表) {
    const 条目 = document.createElement('div');
    条目.className = '会话项' + (会话.编号 === 状态.当前编号 ? ' active' : '');

    const 标题 = document.createElement('span');
    标题.className = '会话名';
    标题.textContent = 会话.标题;

    const 操作区 = document.createElement('div');
    操作区.className = '会话操作';

    const 重命名钮 = document.createElement('button');
    重命名钮.标题 = '重命名';
    重命名钮.textContent = '✎';
    重命名钮.addEventListener('click', (e) => {
      e.stopPropagation();
      重命名会话(会话.编号);
    });

    const 删除钮 = document.createElement('button');
    删除钮.标题 = '删除';
    删除钮.textContent = '✕';
    删除钮.addEventListener('click', (e) => {
      e.stopPropagation();
      删会话(会话.编号);
    });

    操作区.append(重命名钮, 删除钮);
    条目.append(标题, 操作区);
    条目.addEventListener('click', () => 选会话(会话.编号));

    元素.会话列表节点.appendChild(条目);
  }
}

// ==================================================================
// 渲染：消息区
// ==================================================================
function 渲染消息流() {
  const 会话 = 当前会话();
  元素.消息流.innerHTML = '';

  if (!会话 || 会话.messages.length === 0) {
    渲染欢迎();
    return;
  }

  for (const 消息 of 会话.messages) {
    追加消息(消息, { 动画: false });
  }

  滚到底();
}

function 渲染欢迎() {
  const 包裹 = document.createElement('div');
  包裹.className = '欢迎';

  const h1 = document.createElement('h1');
  h1.textContent = '今天想聊点什么？';

  const p = document.createElement('p');
  p.textContent = '问问题、写代码、改文案，都可以。';

  const 网格 = document.createElement('div');
  网格.className = '建议组';

  for (const s of 建议列表) {
    const 按钮 = document.createElement('button');
    按钮.className = '建议';
    按钮.type = 'button';

    const 强调 = document.createElement('strong');
    强调.textContent = s.标题;

    按钮.append(强调, document.createTextNode(s.文本));
    按钮.addEventListener('click', () => {
      // 先确保有会话。注意 建会话 会重渲染 消息流（连带换掉这个按钮），
      // 所以必须重新查一次 输入，不能依赖渲染前的 元素.输入 引用。
      if (!当前会话()) {
        建会话();
      }

      const 输入 = document.getElementById('输入');
      if (!输入) return;

      输入.value = s.文本;
      输入.style.height = 'auto';
      输入.style.height = Math.min(输入.scrollHeight, 200) + 'px';

      const 发送钮节点 = document.getElementById('发送钮');
      if (发送钮节点) 发送钮节点.disabled = s.文本.trim().length === 0;

      输入.focus();
    });

    网格.appendChild(按钮);
  }

  包裹.append(h1, p, 网格);
  元素.消息流.appendChild(包裹);
}

/**
 * 插入一条消息节点，返回 { 根, 正文 } 方便流式更新。
 */
function 追加消息(消息, 选项 = {}) {
  const { 动画 = true } = 选项;

  // 有消息时先清掉欢迎页
  const welcome = 元素.消息流.querySelector('.欢迎');
  if (welcome) welcome.remove();

  if (消息.role === 'user') {
    const 根 = document.createElement('div');
    根.className = '消息 用户';

    const 气泡 = document.createElement('div');
    气泡.className = '气泡';
    气泡.textContent = 消息.content;

    根.appendChild(气泡);
    元素.消息流.appendChild(根);

    return { 根, 正文: 气泡 };
  }

  // assistant
  const 根 = document.createElement('div');
  根.className = '消息 AI';

  const 头像 = document.createElement('div');
  头像.className = '头像';
  头像.textContent = 'AI';

  const 正文 = document.createElement('div');
  正文.className = '正文';

  if (消息.content) {
    渲染Markdown(正文, 消息.content);
  }

  根.append(头像, 正文);
  元素.消息流.appendChild(根);

  if (动画) 滚到底();

  return { 根, 正文 };
}

/** 给 AI 消息挂上「复制 / 重新生成」按钮 */
function 挂工具(节点, 消息) {
  if (节点.根.querySelector('.消息工具')) return;

  const 工具栏 = document.createElement('div');
  工具栏.className = '消息工具';

  const 复制钮 = document.createElement('button');
  复制钮.type = 'button';
  复制钮.textContent = '复制';
  复制钮.addEventListener('click', async () => {
    await 复制文本(消息.content);
    复制钮.textContent = '已复制';
    setTimeout(() => (复制钮.textContent = '复制'), 1400);
  });

  const 重生成钮 = document.createElement('button');
  重生成钮.type = 'button';
  重生成钮.textContent = '重新生成';
  重生成钮.addEventListener('click', () => 重新生成(消息));

  工具栏.append(复制钮, 重生成钮);
  节点.正文.appendChild(工具栏);
}

// ==================================================================
// Markdown 渲染（不引库，够用就行）
// ==================================================================
function 渲染Markdown(容器, 文本) {
  容器.innerHTML = '';

  // 先把代码块挖出来，避免里面的内容被其他规则误伤
  const 代码块组 = [];
  const 带占位 = 文本.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, 语言, 代码) => {
    代码块组.push({ 语言: 语言 || 'text', 代码: 代码.replace(/\n$/, '') });
    return `\u0000CODE${代码块组.length - 1}\u0000`;
  });

  const 行数组 = 带占位.split('\n');
  let i = 0;

  while (i < 行数组.length) {
    const 行 = 行数组[i];

    // 代码块占位符
    const codeMatch = 行.match(/^\u0000CODE(\d+)\u0000$/);
    if (codeMatch) {
      const 块 = 代码块组[Number(codeMatch[1])];
      容器.appendChild(建代码块(块.语言, 块.代码));
      i += 1;
      continue;
    }

    // 空行
    if (行.trim() === '') {
      i += 1;
      continue;
    }

    // 标题
    const 标题匹配 = 行.match(/^(#{1,3})\s+(.*)$/);
    if (标题匹配) {
      const 级别 = 标题匹配[1].length;
      const h = document.createElement('h' + 级别);
      追加行内(h, 标题匹配[2]);
      容器.appendChild(h);
      i += 1;
      continue;
    }

    // 分隔线
    if (/^(-{3,}|\*{3,})$/.test(行.trim())) {
      容器.appendChild(document.createElement('hr'));
      i += 1;
      continue;
    }

    // 引用
    if (行.startsWith('> ')) {
      const 引用 = document.createElement('blockquote');
      const 缓冲 = [];
      while (i < 行数组.length && 行数组[i].startsWith('> ')) {
        缓冲.push(行数组[i].slice(2));
        i += 1;
      }
      追加行内(引用, 缓冲.join('\n'));
      容器.appendChild(引用);
      continue;
    }

    // 表格
    if (行.includes('|') && 行数组[i + 1]?.match(/^\s*\|?[\s:|-]+\|[\s:|-]*$/)) {
      const 表格 = 建表格(行数组, i);
      if (表格) {
        容器.appendChild(表格.节点);
        i = 表格.下一个;
        continue;
      }
    }

    // 有序 / 无序列表
    if (/^\s*([-*+]|\d+\.)\s+/.test(行)) {
      const 有序 = /^\s*\d+\./.test(行);
      const 列表 = document.createElement(有序 ? 'ol' : 'ul');

      while (i < 行数组.length && /^\s*([-*+]|\d+\.)\s+/.test(行数组[i])) {
        const 条目 = document.createElement('li');
        const 内容 = 行数组[i].replace(/^\s*([-*+]|\d+\.)\s+/, '');
        追加行内(条目, 内容);
        列表.appendChild(条目);
        i += 1;
      }

      容器.appendChild(列表);
      continue;
    }

    // 段落
    const 段落 = [];
    while (
      i < 行数组.length &&
      行数组[i].trim() !== '' &&
      !行数组[i].startsWith('> ') &&
      !/^(#{1,3})\s+/.test(行数组[i]) &&
      !/^\s*([-*+]|\d+\.)\s+/.test(行数组[i]) &&
      !行数组[i].match(/^\u0000CODE\d+\u0000$/)
    ) {
      段落.push(行数组[i]);
      i += 1;
    }

    const p = document.createElement('p');
    追加行内(p, 段落.join('\n'));
    容器.appendChild(p);
  }
}

/** 处理行内格式：**粗体**、`代码`、[链接](url) */
function 追加行内(parent, 文本) {
  const 模式 = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let 上次 = 0;
  let 命中;

  while ((命中 = 模式.exec(文本)) !== null) {
    if (命中.下标 > 上次) {
      parent.appendChild(document.createTextNode(文本.slice(上次, 命中.下标)));
    }

    const 记号 = 命中[0];

    if (记号.startsWith('**')) {
      const 强调 = document.createElement('strong');
      强调.textContent = 记号.slice(2, -2);
      parent.appendChild(强调);
    } else if (记号.startsWith('`')) {
      const 代码 = document.createElement('code');
      代码.textContent = 记号.slice(1, -1);
      parent.appendChild(代码);
    } else {
      const 链接命中 = 记号.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (链接命中) {
        const a = document.createElement('a');
        a.textContent = 链接命中[1];
        a.href = 链接命中[2];
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        parent.appendChild(a);
      }
    }

    上次 = 模式.lastIndex;
  }

  if (上次 < 文本.length) {
    parent.appendChild(document.createTextNode(文本.slice(上次)));
  }
}

function 建代码块(语言, 代码) {
  const 包裹 = document.createElement('div');
  包裹.className = '代码块';

  const 头部 = document.createElement('div');
  头部.className = '代码头';

  const 语言标签 = document.createElement('span');
  语言标签.className = '代码语言';
  语言标签.textContent = 语言;

  const 复制钮 = document.createElement('button');
  复制钮.type = 'button';
  复制钮.className = '代码复制';
  复制钮.textContent = '复制';
  复制钮.addEventListener('click', async () => {
    await 复制文本(代码);
    复制钮.textContent = '已复制';
    setTimeout(() => (复制钮.textContent = '复制'), 1400);
  });

  头部.append(语言标签, 复制钮);

  const 预排 = document.createElement('pre');
  const 代码元素 = document.createElement('code');
  代码元素.textContent = 代码;
  预排.appendChild(代码元素);

  包裹.append(头部, 预排);
  return 包裹;
}

function 建表格(行数组, 起点) {
  const headerLine = 行数组[起点];
  const splitRow = (row) =>
    row
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());

  const 表头 = splitRow(headerLine);
  let i = 起点 + 2;

  const 表格 = document.createElement('table');
  const 表头组 = document.createElement('thead');
  const 表头行 = document.createElement('tr');

  for (const h of 表头) {
    const 表头格 = document.createElement('th');
    追加行内(表头格, h);
    表头行.appendChild(表头格);
  }

  表头组.appendChild(表头行);
  表格.appendChild(表头组);

  const 表体 = document.createElement('tbody');

  while (i < 行数组.length && 行数组[i].includes('|') && 行数组[i].trim() !== '') {
    const 单元格 = splitRow(行数组[i]);
    const tr = document.createElement('tr');

    for (const c of 单元格) {
      const 单元格 = document.createElement('td');
      追加行内(单元格, c);
      tr.appendChild(单元格);
    }

    表体.appendChild(tr);
    i += 1;
  }

  表格.appendChild(表体);
  return { 节点: 表格, 下一个: i };
}

// ==================================================================
// 发送与流式接收
// ==================================================================
async function 发送消息(文本) {
  const 内容 = 文本.trim();
  if (!内容 || 状态.生成中) return;

  let 会话 = 当前会话();
  if (!会话) 会话 = 建会话();

  // 输入上限检查
  const 总字数 = 会话.messages.reduce((sum, m) => sum + m.content.length, 0);
  if (总字数 + 内容.length > 限制.总字数上限) {
    显示提示('对话太长了', '这轮对话已经接近上限，建议开一个新对话继续。');
    return;
  }

  if (内容.length > 限制.单条最大字数) {
    显示提示('消息太长了', `单条消息最多 ${限制.单条最大字数} 字。`);
    return;
  }

  清除提示();

  // 加用户消息
  会话.messages.push({ role: 'user', content: 内容 });
  自动标题(会话);
  会话.updatedAt = Date.now();
  存会话();
  渲染会话列表();

  追加消息({ role: 'user', content: 内容 }, { 动画: true });

  // 清空输入框
  元素.输入.value = '';
  自动增高();
  更新发送钮();

  // 占位 AI 消息
  const AI消息 = { role: 'assistant', content: '' };
  const 节点 = 追加消息(AI消息, { 动画: true });

  const 思考 = document.createElement('div');
  思考.className = '思考';
  思考.innerHTML = '<span></span><span></span><span></span>';
  节点.正文.appendChild(思考);

  设生成中(true);

  try {
    await 流式回复(会话, 节点, AI消息);
  } catch (错误) {
    if (错误.name !== 'AbortError') {
      显示提示('出错了', 描述错误(错误));
      if (!AI消息.content) {
        节点.正文.innerHTML = '<p style="color:var(--text-muted)">（没有收到回复）</p>';
      }
    }
  } finally {
    思考.remove();
    设生成中(false);

    if (AI消息.content) {
      // 必须写回历史，否则刷新后 AI 回复会消失
      会话.messages.push(AI消息);

      节点.正文.innerHTML = '';
      渲染Markdown(节点.正文, AI消息.content);
      挂工具(节点, AI消息);
    } else {
      // 一个字都没收到，别留个空壳
      节点.根.remove();
    }

    会话.updatedAt = Date.now();
    存会话();
    滚到底();
  }
}

function 最后问题(会话) {
  for (let i = 会话.messages.length - 1; i >= 0; i--) {
    if (会话.messages[i].role === 'user') return 会话.messages[i].content;
  }
  return '';
}

async function 流式回复(会话, 节点, AI消息) {
  状态.控制器 = new AbortController();

  // 只带最近 N 条，避免超限
  const 历史 = 会话.messages.slice(-限制.最大消息数);

  const 响应 = await fetch('/api/对话', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: 最后问题(会话), model: 状态.模型 }),
    signal: 状态.控制器.signal,
  });

  if (!响应.ok) {
    const 文本 = await 响应.text().catch(() => '');
    let 消息 = `请求失败（${响应.status}）`;
    try {
      const parsed = JSON.parse(文本);
      if (parsed?.error?.message) 消息 = parsed.error.message;
    } catch {
      /* 保持默认 */
    }
    throw new Error(消息);
  }

  const 读取器 = 响应.body.getReader();
  const 解码器 = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await 读取器.read();
    if (done) break;

    buffer += 解码器.decode(value, { stream: true });

    let 边界 = buffer.indexOf('\n\n');
    while (边界 >= 0) {
      const 块 = buffer.slice(0, 边界);
      buffer = buffer.slice(边界 + 2);

      处理帧(块, 节点, AI消息);
      边界 = buffer.indexOf('\n\n');
    }
  }
}

function 处理帧(块, 节点, AI消息) {
  let 事件名 = 'message';
  const 数据行 = [];

  for (const 行 of 块.split('\n')) {
    if (行.startsWith('event:')) {
      事件名 = 行.slice(6).trim();
    } else if (行.startsWith('data:')) {
      数据行.push(行.slice(5).replace(/^ /, ''));
    }
  }

  if (数据行.length === 0) return;

  const 原始 = 数据行.join('\n');

  // 兼容两种格式：
  //   1. JSON  {"text":"片段"}   —— 英文版后端
  //   2. 裸文本 "片段"           —— 奇语版后端（逐字符推送）
  let 文本 = '';
  try {
    const 载荷 = JSON.parse(原始);
    文本 = 载荷?.text ?? '';
  } catch {
    文本 = 原始;
  }

  if (事件名 === 'delta' && 文本) {

    // 首个字符到达：去掉三点动画，开始渲染
    const 思考 = 节点.正文.querySelector('.思考');
    if (思考) 思考.remove();

    AI消息.content += 文本;

    // 流式期间用纯文本 + 光标，结束再整体渲染 Markdown
    // 原因：每帧重排整段 Markdown 会闪，且中文光标位置会跳
    const 光标 = 节点.正文.querySelector('.光标');
    if (光标) 光标.remove();

    const 已有 = 节点.正文.querySelector('.流式文本');
    if (已有) {
      已有.textContent = AI消息.content;
    } else {
      const 预排 = document.createElement('div');
      预排.className = '流式文本';
      预排.style.whiteSpace = 'pre-wrap';
      预排.textContent = AI消息.content;
      节点.正文.appendChild(预排);
    }

    const 新光标 = document.createElement('span');
    新光标.className = '光标';
    节点.正文.appendChild(新光标);

    自动滚动();
  } else if (事件名 === 'error') {
    throw new Error(原始);
  }
}

function 描述错误(错误) {
  const 消息项 = String(错误?.消息 ?? 错误);

  if (消息项.includes('Failed to fetch') || 消息项.includes('NetworkError')) {
    return '连不上服务器，检查一下后端是否还在运行。';
  }

  return 消息项;
}

// ==================================================================
// 停止 / 重新生成
// ==================================================================
function 设生成中(开启) {
  状态.生成中 = 开启;

  if (开启) {
    元素.发送钮.classList.add('停止钮');
    元素.发送钮.innerHTML = '<span class="square"></span>';
    元素.发送钮.标题 = '停止生成';
    元素.发送钮.disabled = false;
    元素.输入.disabled = false;
  } else {
    元素.发送钮.classList.remove('停止钮');
    元素.发送钮.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M8 13V3M8 3L3.5 7.5M8 3l4.5 4.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    元素.发送钮.标题 = '发送';
    状态.控制器 = null;
    更新发送钮();
  }
}

function 停止生成() {
  if (状态.控制器) {
    状态.控制器.abort();
    状态.控制器 = null;
  }
  设生成中(false);
}

function 重新生成(消息) {
  const 会话 = 当前会话();
  if (!会话 || 状态.生成中) return;

  // 找到这条 AI 消息在历史里的位置，把它和它后面的都去掉
  const 下标 = 会话.messages.indexOf(消息);
  if (下标 < 0) return;

  会话.messages = 会话.messages.slice(0, 下标);
  存会话();
  渲染消息流();

  // 用最后一条用户消息重新发
  const lastUser = [...会话.messages].reverse().find((m) => m.role === 'user');
  if (!lastUser) return;

  会话.messages = 会话.messages.filter((m) => m !== lastUser);
  发送消息(lastUser.content);
}

// ==================================================================
// UI 辅助
// ==================================================================
function 自动增高() {
  元素.输入.style.height = 'auto';
  元素.输入.style.height = Math.min(元素.输入.scrollHeight, 200) + 'px';
}

function 更新发送钮() {
  if (状态.生成中) {
    元素.发送钮.disabled = false;
    return;
  }
  元素.发送钮.disabled = 元素.输入.value.trim().length === 0;
}

function 滚到底() {
  元素.滚动区.scrollTop = 元素.滚动区.scrollHeight;
}

/** 用户往上翻看历史时不要强制拽回底部 */
function 自动滚动() {
  const 间距 = 元素.滚动区.scrollHeight - 元素.滚动区.scrollTop - 元素.滚动区.clientHeight;
  if (间距 < 120) 滚到底();
}

function 显示提示(标题, 细节) {
  元素.提示槽.innerHTML = '';

  const 盒子 = document.createElement('div');
  盒子.className = '警告 错误';

  const 强调 = document.createElement('strong');
  强调.textContent = 标题;

  盒子.append(强调, document.createTextNode(细节));
  元素.提示槽.appendChild(盒子);
}

function 清除提示() {
  元素.提示槽.innerHTML = '';
}

async function 复制文本(文本) {
  try {
    await navigator.clipboard.writeText(文本);
  } catch {
    // 非 https / 老浏览器兜底
    const 文本区 = document.createElement('textarea');
    文本区.value = 文本;
    文本区.style.position = 'fixed';
    文本区.style.opacity = '0';
    document.正文.appendChild(文本区);
    文本区.select();
    document.execCommand('copy');
    文本区.remove();
  }
}

// ---------- 侧栏 ----------
function 切侧栏() {
  if (window.innerWidth <= 768) {
    const 展开 = 元素.侧栏.classList.toggle('移动展开');
    元素.遮罩.classList.toggle('显示', 展开);
    return;
  }

  const 收起 = 元素.侧栏.classList.toggle('收起');
  元素.展开钮.style.display = 收起 ? 'grid' : 'none';
  localStorage.setItem(存储侧栏, 收起 ? 'collapsed' : 'open');
}

function 关移动侧栏() {
  if (window.innerWidth > 768) return;
  元素.侧栏.classList.remove('移动展开');
  元素.遮罩.classList.remove('显示');
}

// ---------- 主题 ----------
function 应用主题(主题) {
  if (主题 === 'light' || 主题 === 'dark') {
    document.documentElement.setAttribute('data-theme', 主题);
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  localStorage.setItem(存储主题, 主题);
}

function 切主题() {
  const 当前 = localStorage.getItem(存储主题) || 'auto';
  const 下一个 = 当前 === 'auto' ? 'light' : 当前 === 'light' ? 'dark' : 'auto';
  应用主题(下一个);
}

// ---------- 健康检查 ----------
async function 检查健康() {
  try {
    const res = await fetch('/api/健康');
    const json = await res.json();
    const data = json?.data ?? {};

    状态.离线 = Boolean(data.离线);

    if (状态.离线) {
      元素.模式点.classList.add('离线');
      元素.模式文字.textContent = '离线演示 · 未配置 API Key';
      元素.模式文字.标题 = '回答由本地生成，不是真模型。填 .env 里的 DEEPSEEK_API_KEY 后重启即可切换。';
    } else {
      元素.模式点.classList.remove('离线');
      元素.模式文字.textContent = `真实调用 · ${data.模型 ?? 'deepseek-flash'}`;
      元素.模式文字.标题 = '正在调用真实的 DeepSeek API';
    }

    if (data.模型) {
      状态.模型 = data.模型;
      元素.模型选.value = data.模型;
    }
  } catch {
    元素.模式点.classList.add('离线');
    元素.模式文字.textContent = '连不上后端';
  }
}

// ==================================================================
// 事件绑定
// ==================================================================
function 绑定事件() {
  元素.输入框.addEventListener('submit', (e) => {
    e.preventDefault();

    if (状态.生成中) {
      停止生成();
      return;
    }

    发送消息(元素.输入.value);
  });

  元素.输入.addEventListener('input', () => {
    自动增高();
    更新发送钮();
  });

  元素.输入.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();

      if (状态.生成中) return;
      发送消息(元素.输入.value);
    }
  });

  元素.新建钮.addEventListener('click', () => {
    建会话();
    关移动侧栏();
  });

  元素.收起钮.addEventListener('click', 切侧栏);
  元素.展开钮.addEventListener('click', 切侧栏);
  元素.遮罩.addEventListener('click', 关移动侧栏);
  元素.主题钮.addEventListener('click', 切主题);

  元素.模型选.addEventListener('change', () => {
    状态.模型 = 元素.模型选.value;
  });

  元素.滚动区.addEventListener('scroll', () => {
    元素.顶栏.classList.toggle('滚动', 元素.滚动区.scrollTop > 4);
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
      元素.侧栏.classList.remove('移动展开');
      元素.遮罩.classList.remove('显示');
    }
  });
}

// ==================================================================
// 启动
// ==================================================================
function 启动() {
  // 主题
  应用主题(localStorage.getItem(存储主题) || 'auto');

  // 侧栏状态
  if (localStorage.getItem(存储侧栏) === 'collapsed' && window.innerWidth > 768) {
    元素.侧栏.classList.add('收起');
    元素.展开钮.style.display = 'grid';
  }

  // 会话
  状态.会话列表 = 读会话();
  状态.当前编号 = 状态.会话列表[0]?.编号 ?? null;

  渲染会话列表();
  渲染消息流();
  绑定事件();
  更新发送钮();
  自动增高();
  检查健康();

  元素.输入.focus();
}

启动();
