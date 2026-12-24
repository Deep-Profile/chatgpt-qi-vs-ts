#!/usr/bin/env python3
"""奇语 Qi 语法高亮 —— 把 .qi 源码渲染成带配色的 HTML。

奇语没有现成高亮方案（VS Code 插件有，但我们要出图），所以手写一个词法分析器。
规则按奇语实际语法：中文关键字 + 中文标识符 + :: 模块分隔 + 字符串 + 注释。
"""

import html
import os
import re

# ---------- 词法规则（顺序即优先级）----------
KEYWORDS = {
    '包', '导入', '作为', '函数', '变量', '常量', '如果', '否则', '当', '返回',
    '闭包', '新建', '类型', '公开', '对于', '在', '结构体', '枚举', '匹配',
    '情况', '默认', '启动', '选择', '延迟', '真', '假', '空',
}

TYPES = {
    '字符串', '整数', '小数', '布尔', '字节', '数组', '列表', '字典',
    '响应', '上下文', '模型配置', '代理', '应用', 'HTML块', '函数',
}

# 标准库 / 框架模块名（首字母大写或已知包名）
MODULES = {
    'Web', 'Harness', '标准库', 'JSON', 'HTTP', '字符串', '时间', '操作系统',
    '字节切片', '输入输出', '列表', '数据',
}

BUILTINS = {
    'SSE开始', 'SSE发送', 'SSE结束', 'SSE完成响应', '发送文件', '文本', 'HTML',
    '创建应用', '查询参数', '百分号解码', 'JSON字符串字段', '整数转字符串',
    '字符串转整数', '大模型', '配置系统提示', '开启会话', '创建代理', '流式问',
    '关闭代理', '闭包',
}

TOKEN_RE = re.compile(
    r'''
    (?P<comment>//[^\n]*)
  | (?P<string>"(?:[^"\\]|\\.)*")
  | (?P<number>\b\d+(?:\.\d+)?\b)
  | (?P<module>[A-Za-z_][A-Za-z0-9_]*(?=::))
  | (?P<sep>::)
  | (?P<ident>[\u4e00-\u9fffA-Za-z_][\u4e00-\u9fff\w]*)
  | (?P<op>[-+*/%=<>!&|.,;:(){}\[\]])
  | (?P<space>\s+)
  | (?P<other>.)
    ''',
    re.VERBOSE,
)


def classify(word: str, prev_word: str) -> str:
    """判断一个标识符该上什么色。"""
    if word in KEYWORDS:
        return 'kw'
    if word in TYPES:
        return 'ty'
    if word in MODULES:
        return 'mo'
    if word in BUILTINS:
        return 'bi'
    # 函数名：前面是「函数」关键字，或后面跟 (
    if prev_word == '函数':
        return 'fn'
    return 'id'


def highlight(source: str) -> str:
    """把源码转成带 <span> 的 HTML。"""
    out = []
    prev_word = ''

    for m in TOKEN_RE.finditer(source):
        kind = m.lastgroup
        text = m.group()

        if kind == 'comment':
            out.append(f'<span class="cm">{html.escape(text)}</span>')
        elif kind == 'string':
            out.append(f'<span class="st">{html.escape(text)}</span>')
        elif kind == 'number':
            out.append(f'<span class="nu">{html.escape(text)}</span>')
        elif kind == 'module':
            out.append(f'<span class="mo">{html.escape(text)}</span>')
        elif kind == 'sep':
            out.append(f'<span class="op">{html.escape(text)}</span>')
        elif kind == 'ident':
            cls = classify(text, prev_word)
            out.append(f'<span class="{cls}">{html.escape(text)}</span>')
            prev_word = text
        elif kind == 'op':
            out.append(f'<span class="op">{html.escape(text)}</span>')
        elif kind == 'space':
            out.append(text)
        else:
            out.append(html.escape(text))

    return ''.join(out)


# ---------- 页面模板 ----------
CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #0d1117;
  font-family: "SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.card {
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 8px 28px rgba(0,0,0,.45);
}
.card-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 18px;
  background: #1c2128;
  border-bottom: 1px solid #30363d;
}
.dots { display: flex; gap: 6px; }
.dots i { width: 11px; height: 11px; border-radius: 50%; display: block; }
.dots i:nth-child(1) { background: #ff5f56; }
.dots i:nth-child(2) { background: #ffbd2e; }
.dots i:nth-child(3) { background: #27c93f; }
.filename {
  color: #c9d1d9;
  font-size: 13px;
  font-weight: 600;
  margin-left: 4px;
}
.badge {
  margin-left: auto;
  font-size: 11px;
  color: #8b949e;
  border: 1px solid #30363d;
  border-radius: 20px;
  padding: 2px 10px;
  font-family: -apple-system, "PingFang SC", sans-serif;
}
pre {
  padding: 20px 22px;
  overflow-x: auto;
  font-size: 13.5px;
  line-height: 1.75;
  tab-size: 4;
}
code { font-family: inherit; }

/* 配色：GitHub Dark 风格，针对中文关键字微调 */
.kw { color: #ff7b72; font-weight: 600; }   /* 关键字 */
.ty { color: #79c0ff; }                     /* 类型 */
.mo { color: #ffa657; }                     /* 模块 */
.fn { color: #d2a8ff; font-weight: 600; }   /* 函数名 */
.bi { color: #7ee787; }                     /* 内置函数 */
.st { color: #a5d6ff; }                     /* 字符串 */
.nu { color: #79c0ff; }                     /* 数字 */
.cm { color: #6e7681; font-style: italic; } /* 注释 */
.op { color: #ff7b72; opacity: .85; }       /* 运算符 */
.id { color: #e6edf3; }                     /* 普通标识符 */

/* 图例 */
.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  padding: 14px 20px;
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 10px;
  font-family: -apple-system, "PingFang SC", sans-serif;
  font-size: 12.5px;
  color: #8b949e;
}
.legend b { font-weight: 600; margin-right: 5px; }
"""


def card(filename: str, code: str, badge: str, start: int = 1, end: int = 0) -> str:
    """生成一张代码卡片。"""
    lines = code.split('\n')
    if end:
        lines = lines[start - 1:end]
    else:
        lines = lines[start - 1:]
    snippet = '\n'.join(lines)
    return f'''
<div class="card">
  <div class="card-head">
    <div class="dots"><i></i><i></i><i></i></div>
    <span class="filename">{html.escape(filename)}</span>
    <span class="badge">{html.escape(badge)}</span>
  </div>
  <pre><code>{highlight(snippet)}</code></pre>
</div>'''


def main():
    base = '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照/中文版'
    src = open(os.path.join(base, '主程序.qi'), encoding='utf-8').read()

    parts = []

    # 图例
    parts.append(f'''
<div class="legend">
  <span><b style="color:#ff7b72">关键字</b>包 导入 函数 变量 如果 当 返回</span>
  <span><b style="color:#79c0ff">类型</b>字符串 整数 响应 上下文</span>
  <span><b style="color:#ffa657">模块</b>Web Harness 标准库</span>
  <span><b style="color:#d2a8ff">函数</b>取密钥 对话处理</span>
  <span><b style="color:#7ee787">内置</b>SSE发送 发送文件</span>
  <span><b style="color:#a5d6ff">字符串</b></span>
  <span><b style="color:#6e7681">注释</b></span>
</div>''')

    # 1. 完整文件
    parts.append(card('主程序.qi', src, '完整源码 · 185 行'))

    # 2. 配置区
    parts.append(card('主程序.qi', src, '配置：环境变量读取', 17, 46))

    # 3. SSE 对话路由
    parts.append(card('主程序.qi', src, '核心：SSE 流式对话路由', 131, 151))

    # 4. 真流式调用
    parts.append(card('主程序.qi', src, '核心：Harness 流式调用', 106, 128))

    # 5. 离线降级
    parts.append(card('主程序.qi', src, '离线降级：UTF-8 按字符边界推送', 61, 104))

    # 6. 路由注册
    parts.append(card('主程序.qi', src, '路由注册与启动', 160, 185))

    page = f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>奇语 Qi 代码高亮</title>
<style>{CSS}</style>
</head>
<body>
{''.join(parts)}
</body>
</html>'''

    out = '/tmp/qi_highlight.html'
    with open(out, 'w', encoding='utf-8') as f:
        f.write(page)
    print(f'已生成 {out}')
    print(f'总长度 {len(page)} 字符')


if __name__ == '__main__':
    main()
