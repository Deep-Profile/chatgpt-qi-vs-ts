'use strict';

/* ==================================================================
 * 英文标识符版 · 前端
 * 与「中文版」逐行对照：同一套结构，标识符换成中文。
 * ================================================================== */

// ---------- 常量 ----------
const STORAGE_SESSIONS = 'chatgpt-en:sessions';
const STORAGE_THEME = 'chatgpt-en:theme';
const STORAGE_SIDEBAR = 'chatgpt-en:sidebar';

const LIMITS = {
  maxMessages: 40,
  maxMessageChars: 8000,
  maxTotalChars: 32000,
};

const SUGGESTIONS = [
  { title: '解释一个概念', text: '用通俗的话解释一下 SSE 是什么，它和 WebSocket 有什么区别？' },
  { title: '写段代码', text: '用 TypeScript 写一个带重试的 fetch 封装，要求支持超时和取消。' },
  { title: '帮我改改', text: '这段话读起来很啰嗦，帮我改简洁一点：由于目前的情况……' },
  { title: '做个对比', text: '对比一下 Node.js 和 Go 在写 HTTP 服务时的差别，列个表。' },
];

// ---------- 状态 ----------
const state = {
  sessions: [],
  currentId: null,
  model: 'deepseek-flash',
  streaming: false,
  controller: null,
  mock: true,
};

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);

const el = {
  sidebar: $('sidebar'),
  sessionList: $('sessionList'),
  scrim: $('scrim'),
  topbar: $('topbar'),
  thread: $('thread'),
  scrollArea: $('scrollArea'),
  composer: $('composer'),
  input: $('input'),
  btnSend: $('btnSend'),
  btnNew: $('btnNew'),
  btnCollapse: $('btnCollapse'),
  btnOpenSidebar: $('btnOpenSidebar'),
  btnTheme: $('btnTheme'),
  modelSelect: $('modelSelect'),
  alertSlot: $('alertSlot'),
  modeDot: $('modeDot'),
  modeText: $('modeText'),
};

// ==================================================================
// 存储
// ==================================================================
function loadSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_SESSIONS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSessions() {
  try {
    localStorage.setItem(STORAGE_SESSIONS, JSON.stringify(state.sessions));
  } catch (err) {
    console.warn('保存会话失败', err);
  }
}

function currentSession() {
  return state.sessions.find((s) => s.id === state.currentId) ?? null;
}

// ==================================================================
// 会话
// ==================================================================
function createSession() {
  const session = {
    id: 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    title: '新对话',
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  state.sessions.unshift(session);
  state.currentId = session.id;

  saveSessions();
  renderSessionList();
  renderThread();
  el.input.focus();

  return session;
}

function selectSession(id) {
  if (state.streaming) stopStreaming();

  state.currentId = id;
  renderSessionList();
  renderThread();
  closeMobileSidebar();
}

function deleteSession(id) {
  const index = state.sessions.findIndex((s) => s.id === id);
  if (index < 0) return;

  state.sessions.splice(index, 1);

  if (state.currentId === id) {
    state.currentId = state.sessions[0]?.id ?? null;
  }

  saveSessions();
  renderSessionList();
  renderThread();
}

function renameSession(id) {
  const session = state.sessions.find((s) => s.id === id);
  if (!session) return;

  const next = prompt('重命名会话', session.title);
  if (next === null) return;

  const title = next.trim();
  if (!title) return;

  session.title = title;
  saveSessions();
  renderSessionList();
}

/** 用第一条用户消息自动起标题 */
function autoTitle(session) {
  if (session.title !== '新对话') return;

  const first = session.messages.find((m) => m.role === 'user');
  if (!first) return;

  const text = first.content.replace(/\s+/g, ' ').trim();
  session.title = text.length > 24 ? text.slice(0, 24) + '…' : text || '新对话';
}

// ==================================================================
// 渲染：会话列表
// ==================================================================
function renderSessionList() {
  el.sessionList.innerHTML = '';

  if (state.sessions.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'session-group-label';
    empty.textContent = '还没有对话';
    el.sessionList.appendChild(empty);
    return;
  }

  const label = document.createElement('div');
  label.className = 'session-group-label';
  label.textContent = '最近';
  el.sessionList.appendChild(label);

  for (const session of state.sessions) {
    const item = document.createElement('div');
    item.className = 'session-item' + (session.id === state.currentId ? ' active' : '');

    const title = document.createElement('span');
    title.className = 'session-title';
    title.textContent = session.title;

    const actions = document.createElement('div');
    actions.className = 'session-actions';

    const renameBtn = document.createElement('button');
    renameBtn.title = '重命名';
    renameBtn.textContent = '✎';
    renameBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      renameSession(session.id);
    });

    const delBtn = document.createElement('button');
    delBtn.title = '删除';
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteSession(session.id);
    });

    actions.append(renameBtn, delBtn);
    item.append(title, actions);
    item.addEventListener('click', () => selectSession(session.id));

    el.sessionList.appendChild(item);
  }
}

// ==================================================================
// 渲染：消息区
// ==================================================================
function renderThread() {
  const session = currentSession();
  el.thread.innerHTML = '';

  if (!session || session.messages.length === 0) {
    renderWelcome();
    return;
  }

  for (const message of session.messages) {
    appendMessageNode(message, { animate: false });
  }

  scrollToBottom();
}

function renderWelcome() {
  const wrap = document.createElement('div');
  wrap.className = 'welcome';

  const h1 = document.createElement('h1');
  h1.textContent = '今天想聊点什么？';

  const p = document.createElement('p');
  p.textContent = '问问题、写代码、改文案，都可以。';

  const grid = document.createElement('div');
  grid.className = 'suggestions';

  for (const s of SUGGESTIONS) {
    const btn = document.createElement('button');
    btn.className = 'suggestion';
    btn.type = 'button';

    const strong = document.createElement('strong');
    strong.textContent = s.title;

    btn.append(strong, document.createTextNode(s.text));
    btn.addEventListener('click', () => {
      // 先确保有会话。注意 createSession 会重渲染 thread（连带换掉这个按钮），
      // 所以必须重新查一次 input，不能依赖渲染前的 el.input 引用。
      if (!currentSession()) {
        createSession();
      }

      const input = document.getElementById('input');
      if (!input) return;

      input.value = s.text;
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 200) + 'px';

      const sendBtn = document.getElementById('btnSend');
      if (sendBtn) sendBtn.disabled = s.text.trim().length === 0;

      input.focus();
    });

    grid.appendChild(btn);
  }

  wrap.append(h1, p, grid);
  el.thread.appendChild(wrap);
}

/**
 * 插入一条消息节点，返回 { root, body } 方便流式更新。
 */
function appendMessageNode(message, options = {}) {
  const { animate = true } = options;

  // 有消息时先清掉欢迎页
  const welcome = el.thread.querySelector('.welcome');
  if (welcome) welcome.remove();

  if (message.role === 'user') {
    const root = document.createElement('div');
    root.className = 'msg msg-user';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = message.content;

    root.appendChild(bubble);
    el.thread.appendChild(root);

    return { root, body: bubble };
  }

  // assistant
  const root = document.createElement('div');
  root.className = 'msg msg-ai';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = 'AI';

  const body = document.createElement('div');
  body.className = 'body';

  if (message.content) {
    renderMarkdown(body, message.content);
  }

  root.append(avatar, body);
  el.thread.appendChild(root);

  if (animate) scrollToBottom();

  return { root, body };
}

/** 给 AI 消息挂上「复制 / 重新生成」按钮 */
function attachTools(node, message) {
  if (node.root.querySelector('.msg-tools')) return;

  const tools = document.createElement('div');
  tools.className = 'msg-tools';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.textContent = '复制';
  copyBtn.addEventListener('click', async () => {
    await copyText(message.content);
    copyBtn.textContent = '已复制';
    setTimeout(() => (copyBtn.textContent = '复制'), 1400);
  });

  const regenBtn = document.createElement('button');
  regenBtn.type = 'button';
  regenBtn.textContent = '重新生成';
  regenBtn.addEventListener('click', () => regenerate(message));

  tools.append(copyBtn, regenBtn);
  node.body.appendChild(tools);
}

// ==================================================================
// Markdown 渲染（不引库，够用就行）
// ==================================================================
function renderMarkdown(container, text) {
  container.innerHTML = '';

  // 先把代码块挖出来，避免里面的内容被其他规则误伤
  const blocks = [];
  const withPlaceholders = text.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    blocks.push({ lang: lang || 'text', code: code.replace(/\n$/, '') });
    return `\u0000CODE${blocks.length - 1}\u0000`;
  });

  const lines = withPlaceholders.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 代码块占位符
    const codeMatch = line.match(/^\u0000CODE(\d+)\u0000$/);
    if (codeMatch) {
      const block = blocks[Number(codeMatch[1])];
      container.appendChild(buildCodeBlock(block.lang, block.code));
      i += 1;
      continue;
    }

    // 空行
    if (line.trim() === '') {
      i += 1;
      continue;
    }

    // 标题
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const h = document.createElement('h' + level);
      appendInline(h, heading[2]);
      container.appendChild(h);
      i += 1;
      continue;
    }

    // 分隔线
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      container.appendChild(document.createElement('hr'));
      i += 1;
      continue;
    }

    // 引用
    if (line.startsWith('> ')) {
      const quote = document.createElement('blockquote');
      const buf = [];
      while (i < lines.length && lines[i].startsWith('> ')) {
        buf.push(lines[i].slice(2));
        i += 1;
      }
      appendInline(quote, buf.join('\n'));
      container.appendChild(quote);
      continue;
    }

    // 表格
    if (line.includes('|') && lines[i + 1]?.match(/^\s*\|?[\s:|-]+\|[\s:|-]*$/)) {
      const table = buildTable(lines, i);
      if (table) {
        container.appendChild(table.node);
        i = table.next;
        continue;
      }
    }

    // 有序 / 无序列表
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const list = document.createElement(ordered ? 'ol' : 'ul');

      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
        const item = document.createElement('li');
        const content = lines[i].replace(/^\s*([-*+]|\d+\.)\s+/, '');
        appendInline(item, content);
        list.appendChild(item);
        i += 1;
      }

      container.appendChild(list);
      continue;
    }

    // 段落
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].startsWith('> ') &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !/^\s*([-*+]|\d+\.)\s+/.test(lines[i]) &&
      !lines[i].match(/^\u0000CODE\d+\u0000$/)
    ) {
      para.push(lines[i]);
      i += 1;
    }

    const p = document.createElement('p');
    appendInline(p, para.join('\n'));
    container.appendChild(p);
  }
}

/** 处理行内格式：**粗体**、`代码`、[链接](url) */
function appendInline(parent, text) {
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) {
      parent.appendChild(document.createTextNode(text.slice(last, match.index)));
    }

    const token = match[0];

    if (token.startsWith('**')) {
      const strong = document.createElement('strong');
      strong.textContent = token.slice(2, -2);
      parent.appendChild(strong);
    } else if (token.startsWith('`')) {
      const code = document.createElement('code');
      code.textContent = token.slice(1, -1);
      parent.appendChild(code);
    } else {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const a = document.createElement('a');
        a.textContent = linkMatch[1];
        a.href = linkMatch[2];
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        parent.appendChild(a);
      }
    }

    last = pattern.lastIndex;
  }

  if (last < text.length) {
    parent.appendChild(document.createTextNode(text.slice(last)));
  }
}

function buildCodeBlock(lang, code) {
  const wrap = document.createElement('div');
  wrap.className = 'code-block';

  const head = document.createElement('div');
  head.className = 'code-head';

  const langLabel = document.createElement('span');
  langLabel.className = 'code-lang';
  langLabel.textContent = lang;

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'code-copy';
  copyBtn.textContent = '复制';
  copyBtn.addEventListener('click', async () => {
    await copyText(code);
    copyBtn.textContent = '已复制';
    setTimeout(() => (copyBtn.textContent = '复制'), 1400);
  });

  head.append(langLabel, copyBtn);

  const pre = document.createElement('pre');
  const codeEl = document.createElement('code');
  codeEl.textContent = code;
  pre.appendChild(codeEl);

  wrap.append(head, pre);
  return wrap;
}

function buildTable(lines, start) {
  const headerLine = lines[start];
  const splitRow = (row) =>
    row
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());

  const headers = splitRow(headerLine);
  let i = start + 2;

  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');

  for (const h of headers) {
    const th = document.createElement('th');
    appendInline(th, h);
    headRow.appendChild(th);
  }

  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');

  while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
    const cells = splitRow(lines[i]);
    const tr = document.createElement('tr');

    for (const c of cells) {
      const td = document.createElement('td');
      appendInline(td, c);
      tr.appendChild(td);
    }

    tbody.appendChild(tr);
    i += 1;
  }

  table.appendChild(tbody);
  return { node: table, next: i };
}

// ==================================================================
// 发送与流式接收
// ==================================================================
async function sendMessage(text) {
  const content = text.trim();
  if (!content || state.streaming) return;

  let session = currentSession();
  if (!session) session = createSession();

  // 输入上限检查
  const totalChars = session.messages.reduce((sum, m) => sum + m.content.length, 0);
  if (totalChars + content.length > LIMITS.maxTotalChars) {
    showAlert('对话太长了', '这轮对话已经接近上限，建议开一个新对话继续。');
    return;
  }

  if (content.length > LIMITS.maxMessageChars) {
    showAlert('消息太长了', `单条消息最多 ${LIMITS.maxMessageChars} 字。`);
    return;
  }

  clearAlert();

  // 加用户消息
  session.messages.push({ role: 'user', content });
  autoTitle(session);
  session.updatedAt = Date.now();
  saveSessions();
  renderSessionList();

  appendMessageNode({ role: 'user', content }, { animate: true });

  // 清空输入框
  el.input.value = '';
  autoResize();
  updateSendButton();

  // 占位 AI 消息
  const aiMessage = { role: 'assistant', content: '' };
  const node = appendMessageNode(aiMessage, { animate: true });

  const thinking = document.createElement('div');
  thinking.className = 'thinking';
  thinking.innerHTML = '<span></span><span></span><span></span>';
  node.body.appendChild(thinking);

  setStreaming(true);

  try {
    await streamReply(session, node, aiMessage);
  } catch (err) {
    if (err.name !== 'AbortError') {
      showAlert('出错了', describeError(err));
      if (!aiMessage.content) {
        node.body.innerHTML = '<p style="color:var(--text-muted)">（没有收到回复）</p>';
      }
    }
  } finally {
    thinking.remove();
    setStreaming(false);

    if (aiMessage.content) {
      // 必须写回历史，否则刷新后 AI 回复会消失
      session.messages.push(aiMessage);

      node.body.innerHTML = '';
      renderMarkdown(node.body, aiMessage.content);
      attachTools(node, aiMessage);
    } else {
      // 一个字都没收到，别留个空壳
      node.root.remove();
    }

    session.updatedAt = Date.now();
    saveSessions();
    scrollToBottom();
  }
}

async function streamReply(session, node, aiMessage) {
  state.controller = new AbortController();

  // 只带最近 N 条，避免超限
  const history = session.messages.slice(-LIMITS.maxMessages);

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: history, model: state.model }),
    signal: state.controller.signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    let message = `请求失败（${response.status}）`;
    try {
      const parsed = JSON.parse(text);
      if (parsed?.error?.message) message = parsed.error.message;
    } catch {
      /* 保持默认 */
    }
    throw new Error(message);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf('\n\n');
    while (boundary >= 0) {
      const block = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      handleEventBlock(block, node, aiMessage);
      boundary = buffer.indexOf('\n\n');
    }
  }
}

function handleEventBlock(block, node, aiMessage) {
  let eventName = 'message';
  const dataLines = [];

  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).replace(/^ /, ''));
    }
  }

  if (dataLines.length === 0) return;

  const raw = dataLines.join('\n');
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return;
  }

  if (eventName === 'delta') {
    const text = payload.text ?? '';

    // 首个字符到达：去掉三点动画，开始渲染
    const thinking = node.body.querySelector('.thinking');
    if (thinking) thinking.remove();

    aiMessage.content += text;

    // 流式期间用纯文本 + 光标，结束再整体渲染 Markdown
    // 原因：每帧重排整段 Markdown 会闪，且中文光标位置会跳
    const caret = node.body.querySelector('.caret');
    if (caret) caret.remove();

    const existing = node.body.querySelector('.stream-text');
    if (existing) {
      existing.textContent = aiMessage.content;
    } else {
      const pre = document.createElement('div');
      pre.className = 'stream-text';
      pre.style.whiteSpace = 'pre-wrap';
      pre.textContent = aiMessage.content;
      node.body.appendChild(pre);
    }

    const newCaret = document.createElement('span');
    newCaret.className = 'caret';
    node.body.appendChild(newCaret);

    maybeAutoScroll();
  } else if (eventName === 'error') {
    throw new Error(payload.message ?? '服务端返回错误');
  }
}

function describeError(err) {
  const msg = String(err?.message ?? err);

  if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
    return '连不上服务器，检查一下后端是否还在运行。';
  }

  return msg;
}

// ==================================================================
// 停止 / 重新生成
// ==================================================================
function setStreaming(active) {
  state.streaming = active;

  if (active) {
    el.btnSend.classList.add('btn-stop');
    el.btnSend.innerHTML = '<span class="square"></span>';
    el.btnSend.title = '停止生成';
    el.btnSend.disabled = false;
    el.input.disabled = false;
  } else {
    el.btnSend.classList.remove('btn-stop');
    el.btnSend.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M8 13V3M8 3L3.5 7.5M8 3l4.5 4.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    el.btnSend.title = '发送';
    state.controller = null;
    updateSendButton();
  }
}

function stopStreaming() {
  if (state.controller) {
    state.controller.abort();
    state.controller = null;
  }
  setStreaming(false);
}

function regenerate(message) {
  const session = currentSession();
  if (!session || state.streaming) return;

  // 找到这条 AI 消息在历史里的位置，把它和它后面的都去掉
  const index = session.messages.indexOf(message);
  if (index < 0) return;

  session.messages = session.messages.slice(0, index);
  saveSessions();
  renderThread();

  // 用最后一条用户消息重新发
  const lastUser = [...session.messages].reverse().find((m) => m.role === 'user');
  if (!lastUser) return;

  session.messages = session.messages.filter((m) => m !== lastUser);
  sendMessage(lastUser.content);
}

// ==================================================================
// UI 辅助
// ==================================================================
function autoResize() {
  el.input.style.height = 'auto';
  el.input.style.height = Math.min(el.input.scrollHeight, 200) + 'px';
}

function updateSendButton() {
  if (state.streaming) {
    el.btnSend.disabled = false;
    return;
  }
  el.btnSend.disabled = el.input.value.trim().length === 0;
}

function scrollToBottom() {
  el.scrollArea.scrollTop = el.scrollArea.scrollHeight;
}

/** 用户往上翻看历史时不要强制拽回底部 */
function maybeAutoScroll() {
  const gap = el.scrollArea.scrollHeight - el.scrollArea.scrollTop - el.scrollArea.clientHeight;
  if (gap < 120) scrollToBottom();
}

function showAlert(title, detail) {
  el.alertSlot.innerHTML = '';

  const box = document.createElement('div');
  box.className = 'alert error';

  const strong = document.createElement('strong');
  strong.textContent = title;

  box.append(strong, document.createTextNode(detail));
  el.alertSlot.appendChild(box);
}

function clearAlert() {
  el.alertSlot.innerHTML = '';
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // 非 https / 老浏览器兜底
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

// ---------- 侧栏 ----------
function toggleSidebar() {
  if (window.innerWidth <= 768) {
    const open = el.sidebar.classList.toggle('mobile-open');
    el.scrim.classList.toggle('show', open);
    return;
  }

  const collapsed = el.sidebar.classList.toggle('collapsed');
  el.btnOpenSidebar.style.display = collapsed ? 'grid' : 'none';
  localStorage.setItem(STORAGE_SIDEBAR, collapsed ? 'collapsed' : 'open');
}

function closeMobileSidebar() {
  if (window.innerWidth > 768) return;
  el.sidebar.classList.remove('mobile-open');
  el.scrim.classList.remove('show');
}

// ---------- 主题 ----------
function applyTheme(theme) {
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.setAttribute('data-theme', theme);
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  localStorage.setItem(STORAGE_THEME, theme);
}

function cycleTheme() {
  const current = localStorage.getItem(STORAGE_THEME) || 'auto';
  const next = current === 'auto' ? 'light' : current === 'light' ? 'dark' : 'auto';
  applyTheme(next);
}

// ---------- 健康检查 ----------
async function checkHealth() {
  try {
    const res = await fetch('/api/health');
    const json = await res.json();
    const data = json?.data ?? {};

    state.mock = Boolean(data.mock);

    if (state.mock) {
      el.modeDot.classList.add('mock');
      el.modeText.textContent = '离线演示 · 未配置 API Key';
      el.modeText.title = '回答由本地生成，不是真模型。填 .env 里的 DEEPSEEK_API_KEY 后重启即可切换。';
    } else {
      el.modeDot.classList.remove('mock');
      el.modeText.textContent = `真实调用 · ${data.model ?? 'deepseek-flash'}`;
      el.modeText.title = '正在调用真实的 DeepSeek API';
    }

    if (data.model) {
      state.model = data.model;
      el.modelSelect.value = data.model;
    }
  } catch {
    el.modeDot.classList.add('mock');
    el.modeText.textContent = '连不上后端';
  }
}

// ==================================================================
// 事件绑定
// ==================================================================
function bindEvents() {
  el.composer.addEventListener('submit', (e) => {
    e.preventDefault();

    if (state.streaming) {
      stopStreaming();
      return;
    }

    sendMessage(el.input.value);
  });

  el.input.addEventListener('input', () => {
    autoResize();
    updateSendButton();
  });

  el.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();

      if (state.streaming) return;
      sendMessage(el.input.value);
    }
  });

  el.btnNew.addEventListener('click', () => {
    createSession();
    closeMobileSidebar();
  });

  el.btnCollapse.addEventListener('click', toggleSidebar);
  el.btnOpenSidebar.addEventListener('click', toggleSidebar);
  el.scrim.addEventListener('click', closeMobileSidebar);
  el.btnTheme.addEventListener('click', cycleTheme);

  el.modelSelect.addEventListener('change', () => {
    state.model = el.modelSelect.value;
  });

  el.scrollArea.addEventListener('scroll', () => {
    el.topbar.classList.toggle('scrolled', el.scrollArea.scrollTop > 4);
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
      el.sidebar.classList.remove('mobile-open');
      el.scrim.classList.remove('show');
    }
  });
}

// ==================================================================
// 启动
// ==================================================================
function init() {
  // 主题
  applyTheme(localStorage.getItem(STORAGE_THEME) || 'auto');

  // 侧栏状态
  if (localStorage.getItem(STORAGE_SIDEBAR) === 'collapsed' && window.innerWidth > 768) {
    el.sidebar.classList.add('collapsed');
    el.btnOpenSidebar.style.display = 'grid';
  }

  // 会话
  state.sessions = loadSessions();
  state.currentId = state.sessions[0]?.id ?? null;

  renderSessionList();
  renderThread();
  bindEvents();
  updateSendButton();
  autoResize();
  checkHealth();

  el.input.focus();
}

init();
