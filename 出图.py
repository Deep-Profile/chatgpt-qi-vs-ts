#!/usr/bin/env python3
"""生成 6 张独立的奇语代码高亮卡片，每张一个 HTML 文件，方便逐张截图。"""

import html
import os
import re
import sys

sys.path.insert(0, '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照')
from 高亮 import highlight, CSS

BASE = '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照/中文版'
OUT = '/tmp/qi_shots'

# 6 个片段：(编号, 标题, 徽章, 起始行, 结束行)
SLICES = [
    ('01_完整源码', '主程序.qi', '完整源码 · 185 行 · 全中文关键字', 1, 0),
    ('02_配置', '主程序.qi', '配置 · 环境变量读取', 17, 46),
    ('03_SSE路由', '主程序.qi', '核心 · SSE 流式对话路由', 131, 151),
    ('04_Harness', '主程序.qi', '核心 · Harness 流式调用', 106, 128),
    ('05_UTF8', '主程序.qi', 'UTF-8 按字符边界推进 · 中文不乱码', 61, 72),
    ('06_路由注册', '主程序.qi', '路由注册与启动', 160, 185),
]

LEGEND = '''
<div class="legend">
  <span><b style="color:#ff7b72">关键字</b>包 导入 函数 变量 如果 当 返回</span>
  <span><b style="color:#79c0ff">类型</b>字符串 整数 响应 上下文</span>
  <span><b style="color:#ffa657">模块</b>Web Harness 标准库</span>
  <span><b style="color:#d2a8ff">函数</b>取密钥 对话处理</span>
  <span><b style="color:#7ee787">内置</b>SSE发送 发送文件</span>
  <span><b style="color:#a5d6ff">字符串</b></span>
  <span><b style="color:#6e7681">注释</b></span>
</div>'''

PAGE = '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>{title}</title>
<style>{css}
body {{ padding: 20px; }}
</style>
</head>
<body>
{legend}
<div class="card">
  <div class="card-head">
    <div class="dots"><i></i><i></i><i></i></div>
    <span class="filename">{filename}</span>
    <span class="badge">{badge}</span>
  </div>
  <pre><code>{code}</code></pre>
</div>
</body>
</html>'''


def main():
    os.makedirs(OUT, exist_ok=True)
    src = open(os.path.join(BASE, '主程序.qi'), encoding='utf-8').read()
    lines = src.split('\n')

    for name, filename, badge, start, end in SLICES:
        snippet_lines = lines[start - 1:end] if end else lines[start - 1:]
        snippet = '\n'.join(snippet_lines)

        page = PAGE.format(
            title=badge,
            css=CSS,
            legend=LEGEND,
            filename=html.escape(filename),
            badge=html.escape(badge),
            code=highlight(snippet),
        )

        path = os.path.join(OUT, f'{name}.html')
        with open(path, 'w', encoding='utf-8') as f:
            f.write(page)
        print(f'{name}.html  {len(snippet_lines)} 行')


if __name__ == '__main__':
    main()
