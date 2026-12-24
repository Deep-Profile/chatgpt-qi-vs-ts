#!/usr/bin/env python3
"""生成中英并排对照图：同一个功能，两版代码左右摆。"""

import html
import os
import re
import sys

sys.path.insert(0, '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照')
from 高亮 import highlight

BASE = '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照'
OUT = '/tmp/qi_shots'

# 简易 JS/TS 高亮（够用即可）
JS_KEYWORDS = {
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while',
    'await', 'async', 'new', 'try', 'catch', 'finally', 'throw', 'import',
    'from', 'export', 'class', 'this', 'typeof', 'in', 'of', 'null',
    'undefined', 'true', 'false',
}

JS_RE = re.compile(
    r'''
    (?P<comment>//[^\n]*)
  | (?P<string>'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)
  | (?P<number>\b\d+(?:\.\d+)?\b)
  | (?P<ident>[A-Za-z_$][\w$]*)
  | (?P<op>[-+*/%=<>!&|.,;:(){}\[\]])
  | (?P<space>\s+)
  | (?P<other>.)
    ''',
    re.VERBOSE,
)


def highlight_js(src: str) -> str:
    out = []
    for m in JS_RE.finditer(src):
        kind = m.lastgroup
        text = m.group()
        if kind == 'comment':
            out.append(f'<span class="cm">{html.escape(text)}</span>')
        elif kind == 'string':
            out.append(f'<span class="st">{html.escape(text)}</span>')
        elif kind == 'number':
            out.append(f'<span class="nu">{html.escape(text)}</span>')
        elif kind == 'ident':
            if text in JS_KEYWORDS:
                out.append(f'<span class="kw">{html.escape(text)}</span>')
            else:
                out.append(f'<span class="id">{html.escape(text)}</span>')
        elif kind == 'op':
            out.append(f'<span class="op">{html.escape(text)}</span>')
        elif kind == 'space':
            out.append(text)
        else:
            out.append(html.escape(text))
    return ''.join(out)


CSS = """
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: #0d1117;
  font-family: -apple-system, "PingFang SC", sans-serif;
  padding: 24px;
}
.title {
  color: #e6edf3;
  font-size: 17px;
  font-weight: 600;
  margin-bottom: 16px;
  text-align: center;
}
.title small {
  display: block;
  color: #8b949e;
  font-size: 12.5px;
  font-weight: 400;
  margin-top: 5px;
}
.cols { display: flex; gap: 18px; align-items: flex-start; }
.col { flex: 1; min-width: 0; }
.card {
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 11px;
  overflow: hidden;
  box-shadow: 0 8px 28px rgba(0,0,0,.45);
}
.card-head {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 15px;
  background: #1c2128;
  border-bottom: 1px solid #30363d;
}
.dots { display: flex; gap: 5px; }
.dots i { width: 10px; height: 10px; border-radius: 50%; display: block; }
.dots i:nth-child(1) { background: #ff5f56; }
.dots i:nth-child(2) { background: #ffbd2e; }
.dots i:nth-child(3) { background: #27c93f; }
.filename { color: #c9d1d9; font-size: 12.5px; font-weight: 600; }
.tag {
  margin-left: auto;
  font-size: 11px;
  padding: 2px 9px;
  border-radius: 20px;
  border: 1px solid #30363d;
  color: #8b949e;
}
.tag.zh { color: #ffa657; border-color: #7d4e1f; background: #2b1d0e; }
.tag.en { color: #79c0ff; border-color: #1f4a7d; background: #0e1d2b; }
pre {
  padding: 16px 18px;
  overflow-x: auto;
  font-family: "SF Mono", ui-monospace, Menlo, monospace;
  font-size: 12.5px;
  line-height: 1.7;
  tab-size: 2;
}
code { font-family: inherit; }

.kw { color: #ff7b72; font-weight: 600; }
.ty { color: #79c0ff; }
.mo { color: #ffa657; }
.fn { color: #d2a8ff; font-weight: 600; }
.bi { color: #7ee787; }
.st { color: #a5d6ff; }
.nu { color: #79c0ff; }
.cm { color: #6e7681; font-style: italic; }
.op { color: #ff7b72; opacity: .85; }
.id { color: #e6edf3; }

.stats {
  display: flex;
  gap: 14px;
  margin-top: 16px;
  justify-content: center;
}
.stat {
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 9px;
  padding: 10px 18px;
  text-align: center;
}
.stat .n { color: #e6edf3; font-size: 19px; font-weight: 700; }
.stat .l { color: #8b949e; font-size: 11.5px; margin-top: 2px; }
"""

PAGE = '''<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><title>{title}</title><style>{css}</style></head>
<body>
<div class="title">{title}<small>{sub}</small></div>
<div class="cols">
  <div class="col">
    <div class="card">
      <div class="card-head">
        <div class="dots"><i></i><i></i><i></i></div>
        <span class="filename">{en_file}</span>
        <span class="tag en">TypeScript</span>
      </div>
      <pre><code>{en_code}</code></pre>
    </div>
  </div>
  <div class="col">
    <div class="card">
      <div class="card-head">
        <div class="dots"><i></i><i></i><i></i></div>
        <span class="filename">{zh_file}</span>
        <span class="tag zh">奇语 Qi</span>
      </div>
      <pre><code>{zh_code}</code></pre>
    </div>
  </div>
</div>
{stats}
</body>
</html>'''


def slice_lines(path, start, end=0):
    lines = open(path, encoding='utf-8').read().split('\n')
    return '\n'.join(lines[start - 1:end] if end else lines[start - 1:])


def make(name, title, sub, en_file, en_code, zh_file, zh_code, stats=''):
    page = PAGE.format(
        title=title, sub=sub, css=CSS,
        en_file=html.escape(en_file), en_code=highlight_js(en_code),
        zh_file=html.escape(zh_file), zh_code=highlight(zh_code),
        stats=stats,
    )
    path = os.path.join(OUT, f'{name}.html')
    open(path, 'w', encoding='utf-8').write(page)
    print(f'{name}.html')


def main():
    os.makedirs(OUT, exist_ok=True)

    # ---- 对照 1：配置读取 ----
    en1 = '''import { config } from './config.js';

export const config = {
  port: Number(process.env.PORT ?? 8788),
  apiKey: (process.env.DEEPSEEK_API_KEY ?? '').trim(),
  model: (process.env.DEEPSEEK_MODEL ?? 'deepseek-flash').trim(),
  baseUrl: 'https://api.deepseek.com',
  get mock(): boolean {
    return process.env.MOCK === '1' || this.apiKey.length === 0;
  },
};'''

    zh1 = slice_lines(os.path.join(BASE, '中文版/主程序.qi'), 17, 46)

    make('C1_配置', '同一个配置读取，两种写法',
         '左边 TypeScript，右边奇语 Qi。注意两边的字符串字面量都是英文。',
         'config.ts', en1, '主程序.qi', zh1)

    # ---- 对照 2：SSE 流式响应核心 ----
    en2 = '''router.post('/chat', async (req, res) => {
  const { messages, model } = req.body;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.flushHeaders();

  try {
    await streamDeepSeek(messages, model, {
      onDelta(text) {
        writeEvent(res, 'delta', { text });
      },
      onUsage(usage) {
        writeEvent(res, 'usage', usage);
      },
    }, controller.signal);

    writeEvent(res, 'done', { finish_reason: 'stop' });
  } catch (err) {
    writeEvent(res, 'error', { code: 'INTERNAL_ERROR' });
  } finally {
    res.end();
  }
});'''

    zh2 = slice_lines(os.path.join(BASE, '中文版/主程序.qi'), 131, 151)

    make('C2_SSE路由', '同一个 SSE 流式接口，两种写法',
         '中文版用 SSE开始 / SSE发送 / SSE结束 三个内置函数，英文版要手动设响应头。',
         'routes.ts', en2, '主程序.qi', zh2)

    # ---- 对照 3：流式调用 LLM ----
    en3 = '''async function streamDeepSeek(messages, model, handlers, signal) {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      stream_options: { include_usage: true },
      thinking: { type: 'disabled' },
    }),
    signal,
  });

  for await (const event of parseSSEStream(response.body)) {
    const chunk = parseChunk(event.data);
    const content = chunk?.choices?.[0]?.delta?.content;
    if (content) handlers.onDelta(content);
  }
}'''

    zh3 = slice_lines(os.path.join(BASE, '中文版/主程序.qi'), 106, 128)

    make('C3_调用模型', '同一个 DeepSeek 流式调用，两种写法',
         '英文版要手写 SSE 分帧解析；中文版交给 Harness 的「流式问」，只需传一个回调。',
         'deepseek.ts', en3, '主程序.qi', zh3)

    print(f'\n共 3 张对照图，输出到 {OUT}')


if __name__ == '__main__':
    main()
