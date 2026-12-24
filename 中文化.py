#!/usr/bin/env python3
"""把英文版 app.js 的标识符换成中文，产出中文版 应用.js。
映射表固定，一个英文词只对应一个中文词。"""
import re

SRC = '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照/英文版/public/app.js'
DST = '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照/中文版/public/应用.js'

# 标识符映射：按长度倒序替换，避免前缀冲突
MAP = {
    # 常量
    'STORAGE_SESSIONS': '存储会话',
    'STORAGE_THEME': '存储主题',
    'STORAGE_SIDEBAR': '存储侧栏',
    'LIMITS': '限制',
    'maxMessages': '最大消息数',
    'maxMessageChars': '单条最大字数',
    'maxTotalChars': '总字数上限',
    'SUGGESTIONS': '建议列表',

    # 状态
    'state': '状态',
    'sessions': '会话列表',
    'currentId': '当前编号',
    'model': '模型',
    'streaming': '生成中',
    'controller': '控制器',
    'mock': '离线',

    # DOM
    'el': '元素',
    'sidebar': '侧栏',
    'sessionList': '会话列表节点',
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

    # 存储
    'loadSessions': '读会话',
    'saveSessions': '存会话',
    'currentSession': '当前会话',

    # 会话
    'createSession': '建会话',
    'selectSession': '选会话',
    'deleteSession': '删会话',
    'renameSession': '重命名会话',
    'autoTitle': '自动标题',

    # 渲染
    'renderSessionList': '渲染会话列表',
    'renderThread': '渲染消息流',
    'renderWelcome': '渲染欢迎',
    'appendMessageNode': '追加消息',
    'attachTools': '挂工具',
    'renderMarkdown': '渲染Markdown',
    'appendInline': '追加行内',
    'buildCodeBlock': '建代码块',
    'buildTable': '建表格',

    # 发送
    'sendMessage': '发送消息',
    'streamReply': '流式回复',
    'handleEventBlock': '处理帧',
    'describeError': '描述错误',

    # 停止
    'setStreaming': '设生成中',
    'stopStreaming': '停止生成',
    'regenerate': '重新生成',

    # UI
    'autoResize': '自动增高',
    'updateSendButton': '更新发送钮',
    'scrollToBottom': '滚到底',
    'maybeAutoScroll': '自动滚动',
    'showAlert': '显示提示',
    'clearAlert': '清除提示',
    'copyText': '复制文本',
    'toggleSidebar': '切侧栏',
    'closeMobileSidebar': '关移动侧栏',
    'applyTheme': '应用主题',
    'cycleTheme': '切主题',
    'checkHealth': '检查健康',
    'bindEvents': '绑定事件',
    'init': '启动',

    # 参数名（只保留不易误伤的多字符标识符）
    'options': '选项',
    'animate': '动画',
    'message': '消息',
    'session': '会话',
    'node': '节点',
    'text': '文本',
    'title': '标题',
    'detail': '细节',
    'block': '块',
    'eventName': '事件名',
    'dataLines': '数据行',
    'payload': '载荷',
    'active': '开启',
    'theme': '主题',
    'container': '容器',
    'lines': '行数组',
    'start': '起点',
    'lang': '语言',
    'code': '代码',
    'ordered': '有序',
    'list': '列表',
    'item': '条目',
    'content': '内容',
    'para': '段落',
    'line': '行',
    'headers': '表头',
    'table': '表格',
    'cells': '单元格',
    'buf': '缓冲',
    'pattern': '模式',
    'last': '上次',
    'match': '命中',
    'token': '记号',
    'linkMatch': '链接命中',
    'blocks': '代码块组',
    'withPlaceholders': '带占位',
    'heading': '标题匹配',
    'level': '级别',
    'quote': '引用',
    'id': '编号',
    'index': '下标',
    'next': '下一个',
    'err': '错误',
    'msg': '消息项',
    'totalChars': '总字数',
    'history': '历史',
    'response': '响应',
    'reader': '读取器',
    'decoder': '解码器',
    'boundary': '边界',
    'blockText': '块文本',
    'raw': '原始',
    'existing': '已有',
    'pre': '预排',
    'caret': '光标',
    'newCaret': '新光标',
    'thinking': '思考',
    'gap': '间距',
    'box': '盒子',
    'strong': '强调',
    'ta': '文本区',
    'open': '展开',
    'collapsed': '收起',
    'current': '当前',
    'sendBtn': '发送钮节点',
    'inputEl': '输入节点',
    'first': '第一条',
    'aiMessage': 'AI消息',
    'body': '正文',
    'root': '根',
    'bubble': '气泡',
    'avatar': '头像',
    'tools': '工具栏',
    'copyBtn': '复制钮',
    'regenBtn': '重生成钮',
    'langLabel': '语言标签',
    'codeEl': '代码元素',
    'wrap': '包裹',
    'head': '头部',
    'thead': '表头组',
    'headRow': '表头行',
    'tbody': '表体',
    'th': '表头格',
    'td': '单元格',
    'empty': '空态',
    'label': '标签',
    'actions': '操作区',
    'renameBtn': '重命名钮',
    'delBtn': '删除钮',
    'itemEl': '项元素',
    'titleEl': '标题节点',
    'grid': '网格',
    'btn': '按钮',
    'wrapEl': '包裹元素',
    'pEl': '副标题',
    'scope': '作用域',
}

def replace_identifiers(src: str) -> str:
    # 先保护字符串字面量，避免误替换中文 UI 文案
    # 用占位符保护 '...' 和 "..." 和 `...`
    strings = []
    def stash(m):
        strings.append(m.group(0))
        return f'\x00STR{len(strings)-1}\x00'

    # 只保护字符串内容，不动模板字面量里的 ${}
    protected = re.sub(r"'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\"", stash, src)

    # 按长度倒序替换，避免 SHORT 先吃掉 LONG 的前缀
    for en in sorted(MAP, key=len, reverse=True):
        zh = MAP[en]
        # 用单词边界，避免 state 匹配到 statement
        protected = re.sub(r'\b' + re.escape(en) + r'\b', zh, protected)

    # 还原字符串
    def unstash(m):
        return strings[int(m.group(1))]

    return re.sub(r'\x00STR(\d+)\x00', unstash, protected)


def main():
    with open(SRC, encoding='utf-8') as f:
        src = f.read()

    out = replace_identifiers(src)

    # 中文版专属适配
    # 1. API 路径
    out = out.replace("fetch('/api/chat'", "fetch('/api/对话'")
    out = out.replace("fetch('/api/health'", "fetch('/api/健康'")
    # 2. localStorage 前缀
    out = out.replace('chatgpt-en:', 'chatgpt-zh:')
    # 3. 请求体：中文版后端收 {q, model}
    out = out.replace(
        "body: JSON.stringify({ messages: history, model: state.model })",
        "body: JSON.stringify({ q: aiMessage.content || lastQuestion, model: state.model })"
    )

    with open(DST, 'w', encoding='utf-8') as f:
        f.write(out)

    print(f'已生成 {DST}')
    print(f'源 {len(src.splitlines())} 行 → 目标 {len(out.splitlines())} 行')


if __name__ == '__main__':
    main()
