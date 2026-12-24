#!/usr/bin/env python3
"""把英文版 index.html 与 style.css 的类名/id 换成中文。
产出中文版 index.html 和 样式.css。
CSS 类名、HTML id、JS 里的选择器三处必须同步，所以统一在这里映射。"""

import re
import os

BASE = '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照'

# 类名/id 映射：一个英文只对应一个中文
NAMES = {
    # 布局
    'app': '应用',
    'sidebar': '侧栏',
    'main': '主区',
    'scrim': '遮罩',

    # 侧栏
    'sidebar-head': '侧栏头',
    'btn-new': '新建钮',
    'btn-icon': '图标钮',
    'session-list': '会话列表',
    'session-group-label': '分组标签',
    'session-item': '会话项',
    'session-title': '会话名',
    'session-actions': '会话操作',
    'sidebar-foot': '侧栏脚',
    'mode-badge': '模式徽',
    'mode-dot': '模式点',
    'mock': '离线',

    # 顶栏
    'topbar': '顶栏',
    'scrolled': '滚动',
    'model-select': '模型选',
    'topbar-spacer': '顶栏空',

    # 消息区
    'scroll-area': '滚动区',
    'thread': '消息流',
    'welcome': '欢迎',
    'suggestions': '建议组',
    'suggestion': '建议',
    'msg': '消息',
    'msg-user': '用户',
    'msg-ai': 'AI',
    'bubble': '气泡',
    'avatar': '头像',
    'body': '正文',
    'caret': '光标',
    'thinking': '思考',
    'msg-tools': '消息工具',
    'code-block': '代码块',
    'code-head': '代码头',
    'code-lang': '代码语言',
    'code-copy': '代码复制',
    'stream-text': '流式文本',

    # 输入区
    'composer-wrap': '输入区',
    'composer': '输入框',
    'btn-send': '发送钮',
    'btn-stop': '停止钮',
    'square': '方块',
    'hint': '提示',
    'alert': '警告',
    'error': '错误',

    # 状态
    'collapsed': '收起',
    'mobile-open': '移动展开',
    'show': '显示',
    'active': '选中',
    'scrolled': '滚动',

    # id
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


def convert_html(src: str) -> str:
    out = src

    # class="a b c" → class="甲 乙 丙"
    def repl_class(m):
        names = m.group(1).split()
        converted = [NAMES.get(n, n) for n in names]
        return 'class="' + ' '.join(converted) + '"'

    out = re.sub(r'class="([^"]*)"', repl_class, out)

    # id="xxx" → id="中文"
    def repl_id(m):
        return 'id="' + NAMES.get(m.group(1), m.group(1)) + '"'

    out = re.sub(r'id="([^"]*)"', repl_id, out)

    # 资源路径
    out = out.replace('/style.css', '/样式.css')
    out = out.replace('/app.js', '/应用.js')

    # 标题
    out = out.replace('AI 对话 · 英文标识符版', 'AI 对话 · 中文版')

    return out


def convert_css(src: str) -> str:
    out = src

    # .class → .中文
    def repl_selector(m):
        return '.' + NAMES.get(m.group(1), m.group(1))

    out = re.sub(r'\.([a-zA-Z][a-zA-Z0-9-]*)', repl_selector, out)

    # #id → #中文
    def repl_id(m):
        return '#' + NAMES.get(m.group(1), m.group(1))

    out = re.sub(r'#([a-zA-Z][a-zA-Z0-9-]*)', repl_id, out)

    # 变量名保留英文（--bg 之类），但要换成中文更好看
    # 这里保守：保留原样，避免破坏 var() 引用

    return out


def main():
    # HTML
    with open(os.path.join(BASE, '英文版/public/index.html'), encoding='utf-8') as f:
        html = f.read()
    zh_html = convert_html(html)
    with open(os.path.join(BASE, '中文版/public/index.html'), 'w', encoding='utf-8') as f:
        f.write(zh_html)

    # CSS
    with open(os.path.join(BASE, '英文版/public/style.css'), encoding='utf-8') as f:
        css = f.read()
    zh_css = convert_css(css)
    with open(os.path.join(BASE, '中文版/public/样式.css'), 'w', encoding='utf-8') as f:
        f.write(zh_css)

    print('已生成 中文版/public/index.html')
    print('已生成 中文版/public/样式.css')


if __name__ == '__main__':
    main()
