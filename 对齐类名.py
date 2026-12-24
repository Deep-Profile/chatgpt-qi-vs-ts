#!/usr/bin/env python3
"""把 应用.js 里的类名引用、元素键名、DOM id 查询全部对齐中文版 HTML/CSS。"""

import re
import sys

sys.path.insert(0, '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照')
from 换类名 import NAMES  # 复用同一张映射表

JS = '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照/中文版/public/应用.js'

with open(JS, encoding='utf-8') as f:
    src = f.read()

# 1. classList 操作：classList.add('mock') → classList.add('离线')
def repl_classlist(m):
    method, quote, name = m.group(1), m.group(2), m.group(3)
    return f'classList.{method}({quote}{NAMES.get(name, name)}{quote}'

src = re.sub(r"classList\.(add|remove|toggle|contains)\((['\"])([a-zA-Z][\w-]*)\2", repl_classlist, src)

# 2. className 赋值：className = 'session-item' + ...
def repl_classname(m):
    quote, name = m.group(1), m.group(2)
    return f'className = {quote}{NAMES.get(name, name)}{quote}'

src = re.sub(r"className = (['\"])([a-zA-Z][\w-]*)\1", repl_classname, src)

# 3. className 里带空格的多类：className = 'msg msg-user'
def repl_classname_multi(m):
    quote, names = m.group(1), m.group(2)
    converted = ' '.join(NAMES.get(n, n) for n in names.split())
    return f'className = {quote}{converted}{quote}'

src = re.sub(r"className = (['\"])([a-zA-Z][\w-]*(?:\s+[a-zA-Z][\w-]*)+)\1", repl_classname_multi, src)

# 4. querySelector('.welcome') / ('.thinking') / ('.caret')
def repl_queryselector(m):
    quote, name = m.group(1), m.group(2)
    return f"querySelector('{('.' + NAMES.get(name, name))}')"

src = re.sub(r"querySelector\((['\"])\.([a-zA-Z][\w-]*)\1\)", repl_queryselector, src)

# 5. getElementById('xxx') → getElementById('中文')
def repl_getbyid(m):
    quote, name = m.group(1), m.group(2)
    return f"getElementById('{NAMES.get(name, name)}')"

src = re.sub(r"getElementById\((['\"])([\w-]+)\1\)", repl_getbyid, src)

# 6. 元素对象里的键：侧栏: $('sidebar') 已经处理，但键名还是英文
#    键名要和引用处一致，所以把 { sidebar: ... } 改成 { 侧栏: ... }
ELEMENT_KEYS = {
    'sidebar': '侧栏',
    'sessionList': '会话列表',
    'scrim': '遮罩',
    'topbar': '顶栏',
    'thread': '消息流',
    'scrollArea': '滚动区',
    'composer': '输入框',
    'input': '输入',
    'btnSend': '发送钮',
    'btnNew': '新建钮',
    'btnCollapse': '收起钮',
    'btnOpenSidebar': '展开钮',
    'btnTheme': '主题钮',
    'modelSelect': '模型选',
    'alertSlot': '提示槽',
    'modeDot': '模式点',
    'modeText': '模式文字',
}

for en, zh in ELEMENT_KEYS.items():
    # 只替换 元素.xxx 和 对象字面量里的键
    src = re.sub(r'\b元素\.' + re.escape(en) + r'\b', '元素.' + zh, src)
    src = re.sub(r'^(\s*)' + re.escape(en) + r':', r'\1' + zh + ':', src, flags=re.M)

# 7. 文案替换
src = src.replace('chatgpt-en:', 'chatgpt-zh:')
src = src.replace("fetch('/api/chat'", "fetch('/api/对话'")
src = src.replace("fetch('/api/health'", "fetch('/api/健康'")
src = src.replace('用 TypeScript 写一个带重试的 fetch 封装，要求支持超时和取消。',
                  '用奇语写一个带超时的 HTTP 请求封装。')
src = src.replace('对比一下 Node.js 和 Go 在写 HTTP 服务时的差别，列个表。',
                  '对比一下奇语和 TypeScript 写 Web 服务的差别，列个表。')

# 8. 请求体适配：中文版后端收 {q, model}
src = src.replace(
    "body: JSON.stringify({ messages: 历史, model: 状态.模型 })",
    "body: JSON.stringify({ q: AI消息.问题, model: 状态.模型 })"
)

with open(JS, 'w', encoding='utf-8') as f:
    f.write(src)

print('已更新 应用.js')
