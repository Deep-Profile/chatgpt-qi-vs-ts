#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""贴图：我两天花了 7170 万 Token，全中文写了个 ChatGPT。

严格按 小红书/贴图文案.md 生成，六张。不自己发挥。

视觉沿用 make_cards_电饭煲.py：暖白纸、墨黑字、橙编号、红批注、手写下划线。
每张只有标题和正文，没有小标题、没有批注、没有注释。

  python3 小红书/make_cards_qi.py
"""
import argparse
import base64
import io
import os
import sys

sys.path.insert(0, '/Users/chenfeng/Desktop/AI公众号/参考')

from doodlefig import (canvas, close_canvas, text, line, box,  # noqa: E402
                       scribble, tw, render_doodle)

ROOT = '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照'
OUT = '/Users/chenfeng/Desktop/AI公众号/稿件/贴图/中文编程/贴图'

C_MAIN = "#141414"
C_ORANGE = "#E8892B"
C_RED = "#DE3B2B"
C_MUTED = "#6B6B6B"
C_CODE_BG = "#1F2328"

BRAND = "小小AI可笑可笑"
BG = "#FBF7EE"

W = 900
MARGIN = 72
TEXT_W = W - MARGIN * 2
BRAND_BOTTOM = 78

import doodlefig  # noqa: E402
doodlefig.PAPER = BG


def _canvas(w, h):
    """开画布，补上 xlink 命名空间（内联图片要用）。"""
    head = canvas(w, h, bg=BG)
    return head.replace(
        '<svg xmlns="http://www.w3.org/2000/svg"',
        '<svg xmlns="http://www.w3.org/2000/svg" '
        'xmlns:xlink="http://www.w3.org/1999/xlink"',
        1,
    )


def wrap(s, size, width=None):
    width = width or TEXT_W
    lines, cur = [], ""
    for ch in s:
        if ch == "\n":
            lines.append(cur)
            cur = ""
            continue
        if tw(cur + ch, size) > width:
            cut = cur.rfind(" ")
            if ch in "，。、；：？！）」』":
                lines.append(cur + ch)
                cur = ""
            elif cut >= 6:
                lines.append(cur[:cut])
                cur = cur[cut + 1:] + ch
            else:
                lines.append(cur)
                cur = ch
        else:
            cur += ch
    if cur:
        lines.append(cur)
    return lines


def para(x, y, s, size=30, fill=C_MAIN, lead=None):
    """一段话，自动折行。返回 (svg, 最后一行 y)。"""
    lead = lead or size * 1.78
    lines = wrap(s, size)
    out = [text(x, y + i * lead, ln, size, fill, hand=False)
           for i, ln in enumerate(lines)]
    return "".join(out), y + (len(lines) - 1) * lead


def head(x, y, s, size=46):
    return text(x, y, s, size, C_MAIN)


def num(x, y, s, size=28):
    return text(x, y, s, size, C_ORANGE)


def kicker(x, y, s, size=26):
    return text(x, y, s, size, C_MUTED, hand=False)


def redline(x, y, s, size=32):
    return (text(x, y, s, size, C_RED) +
            scribble(x, y + size * 0.34, tw(s, size), 2, C_RED, 2.2))


def rule(x1, y, x2=None):
    return line(x1, y, x2 or (W - MARGIN), y, C_MUTED, 1.6, dash="1 7")


def image_block(x, y, path, w=None):
    """贴代码截图，等比缩到正文宽度。"""
    from PIL import Image
    w = w or TEXT_W

    im = Image.open(path).convert("RGB")
    src_w, src_h = im.size
    draw_h = src_h * w / src_w

    im = im.resize((int(w), int(draw_h)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode()

    svg = (f'<image x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" '
           f'height="{draw_h:.1f}" xlink:href="data:image/png;base64,{b64}" />')
    return svg, y + draw_h


def finish(w, parts, y_end, min_h=None):
    h = int(y_end + 170)
    if min_h:
        h = max(h, min_h)
    out = [_canvas(w, h)] + parts
    out.append(text(MARGIN, h - BRAND_BOTTOM, BRAND, 24, C_ORANGE))
    out.append(close_canvas())
    return "".join(out), w, h


# ------------------------------------------------------------------ 六张卡
def card_01():
    """封面。只有标题，字放大一倍，整体下移填满画面。"""
    parts = []
    parts.append(text(MARGIN, 420, "我两天花了", 112))
    parts.append(text(MARGIN, 576, "7170 万 Token", 124, C_ORANGE))
    parts.append(scribble(MARGIN, 604, tw("7170 万 Token", 124), 3, C_RED, 4.0))
    parts.append(text(MARGIN, 736, "全中文写了个", 112))
    parts.append(text(MARGIN, 892, "ChatGPT", 124))
    return finish(W, parts, 970, min_h=1200)


def card_02():
    """起因 + 两个项目 + 四门语言 + 代码截图。"""
    parts = []
    parts.append(num(MARGIN, 170, "01", 28))
    parts.append(head(MARGIN, 246, "先查了一圈，只有它能用"))

    y = 330
    body, y = para(MARGIN, y,
                   "这件事我想了很久。中文到底能不能写代码，网上吵了十几年，"
                   "但真正拿它写一个完整产品的人不多。所以我决定自己试一次。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "同一套功能，写了两个项目。一个是 TypeScript，一个是奇语 Qi，"
                   "一门 100% 中文关键字的编译型语言。都接 DeepSeek，都是 ChatGPT "
                   "那样的界面，都能流式对话、渲染 Markdown、管会话、切主题、"
                   "支持移动端。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "两个都能跑起来。但跑完之后，统计出来的数字让我有点意外："
                   "明明是全中文，为什么中文还是只占 11.9%。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "动手之前我先把四门中文编程语言查了一遍。文言 wenyan-lang 停在 "
                   "2020 年，没有 HTTP、没有流式、没有并发。青语言跑在 .NET 上，"
                   "没有原生 HTTP，要自己封 C# 动态库。易语言有 Web 实践，"
                   "但锁死 Windows 32 位，我这台是 Mac。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "只有奇语 Qi 能做完这件事。HTTP、SSE、LLM 调用全都有，"
                   "连包管理器的命令都是中文。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y, "它写出来长这样。")
    parts.append(body)

    # 代码截图
    y += 60
    img_path = os.path.join(ROOT, '截图', '01_配置.png')
    if os.path.exists(img_path):
        svg, y = image_block(MARGIN, y, img_path)
        parts.append(svg)
    else:
        parts.append(kicker(MARGIN, y, "（缺图：截图/01_配置.png）"))

    # 高亮声明（图下方小字）
    y += 56
    body, y = para(MARGIN, y,
                   "图里的语法高亮是我自己加的。奇语没有现成的编辑器配色方案，"
                   "我写了个词法分析器，按关键字、类型、模块、内置函数分色，"
                   "用浏览器渲染再截图。看着像 VS Code，其实是 HTML 画的。",
                   size=26, fill=C_MUTED)
    parts.append(body)

    return finish(W, parts, y)


def card_03():
    """中文化踩了四次坑。"""
    parts = []
    parts.append(num(MARGIN, 170, "02", 28))
    parts.append(head(MARGIN, 246, "中文化踩了四次坑"))

    y = 330
    body, y = para(MARGIN, y,
                   "写完之后，我想把界面也全中文化。类名、id、选择器，全都换成中文。"
                   "侧栏、发送钮、消息气泡，看起来更像那么回事。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "批量替换完，页面白屏了。报错是「行.命中 is not a function」。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "原因是我把 match 换成了「命中」。但 match 是 JavaScript 的"
                   "原生方法，不是我自己起的名字。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "同样的坑踩了四次。match 改成「命中」报错，headers 改成「表头」"
                   "报错，body 改成「正文」报错，payload.text 改成「载荷.文本」也报错。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "自己起的名字可以中文化，原生 API 不行。浏览器不认识 "
                   "document.创建元素()，不管你多希望它认识。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "更要命的是，这四次报错，语法检查和编译全部通过，"
                   "全是浏览器执行时才暴露。TypeScript 不会这样，tsc 会一次把"
                   "所有类型错误、导入错误、拼写错误都列出来。"
                   "奇语的 qi check 只查语法，不查函数是否存在。")
    parts.append(body)

    return finish(W, parts, y)


def card_04():
    """编译 6.5 MB，但中文只占 11.9%。"""
    parts = []
    parts.append(num(MARGIN, 170, "03", 28))
    parts.append(head(MARGIN, 246, "编译出来 6.5 MB"))
    parts.append(head(MARGIN, 306, "但中文只占 11.9%"))

    y = 390
    body, y = para(MARGIN, y,
                   "奇语最让我意外的是编译。一条命令，出来一个 6.5 MB 的原生二进制，"
                   "零运行时依赖，拷到任何 Mac 上双击就跑。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "TypeScript 做不到这一点。那边需要 Node、npm、41 MB 的 "
                   "node_modules。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "但代码统计出来的数字很冷。两个项目功能完全一样，"
                   "TypeScript 版 2137 行，中文占 2.7%。奇语版 1773 行，"
                   "中文占 11.9%。")
    parts.append(body)

    y += 110
    parts.append(redline(MARGIN, y, "一门 100% 中文关键字的语言，中文不到 12%", 31))

    y += 96
    body, y = para(MARGIN, y,
                   "剩下的是 CSS 属性、JS 原生 API、HTML 标签、协议名、模型 id。"
                   "这些没法中文化。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "还有个反直觉的发现。我一开始用框架现成的 UI，中文占比 25.5%。"
                   "后来自己重写了一遍界面，掉到 11.9%。代码写得越多，"
                   "中文占比越低。因为自己写界面，就必须塞大量 CSS 和 JS 原生调用，"
                   "那些全是英文。")
    parts.append(body)

    return finish(W, parts, y)


def card_05():
    """说句公道话。"""
    parts = []
    parts.append(num(MARGIN, 170, "04", 28))
    parts.append(head(MARGIN, 246, "说句公道话"))
    parts.append(head(MARGIN, 306, "没有「英文编程」这回事"))

    y = 390
    body, y = para(MARGIN, y,
                   "严格说，没有「英文编程」这回事。代码本身不是英语，它是一套符号。"
                   "用英文单词，只是因为历史习惯和生态先发。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "中国人用英文编程，和用阿拉伯数字、用 Windows 一样，"
                   "只是工具选择，并非身份选择。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "所以把 if 改成「如果」，把 for 改成「循环」，这种做法只能算翻译，"
                   "不能算中文编程。它改的是表皮，不是骨架。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "那中文编程真正有价值的地方在哪。是降低门槛。让不学英语的人"
                   "也能表达逻辑，让业务人员能自动化，让孩子的编程教育更容易起步。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "它并不替代英文编程。英文生态是今天的底座，中文可以是明天的入口。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "AI 时代这件事更清楚了。你可以用中文提需求，让 AI 写代码，"
                   "但最终要有人懂编译器、懂系统、懂模型。")
    parts.append(body)

    return finish(W, parts, y)


def card_06():
    """什么才算赢。"""
    parts = []
    parts.append(num(MARGIN, 170, "05", 28))
    parts.append(head(MARGIN, 246, "什么才算赢"))

    y = 330
    body, y = para(MARGIN, y,
                   "所以真正的问题不是「中文能不能写代码」，而是我们有没有能力"
                   "做出自己的编程语言、编译器、框架和标准。")
    parts.append(body)

    y += 96
    body, y = para(MARGIN, y,
                   "我这次验证的奇语，把标准库做出来了。16 个仓库，Web 框架、"
                   "LLM 框架、包管理器、语言服务器，一样不缺。12 月发了 6 个版本，"
                   "包已经进了 winget 官方源。")
    parts.append(body)

    y += 110
    parts.append(redline(MARGIN, y, "但它只有 2 个 star", 34))

    y += 100
    body, y = para(MARGIN, y,
                   "文言的 20824 星和奇语的 2 星放在一起看，结论很冷。"
                   "中文编程缺的从来不是技术，是愿意用它写生产代码的人。")
    parts.append(body)

    y += 120
    parts.append(rule(MARGIN, y))
    y += 76

    parts.append(text(MARGIN, y, "把 if 改成「如果」，并不能算赢。", 33))
    y += 66
    parts.append(text(MARGIN, y, "把东西做到别人不得不使用，才叫赢。", 33))
    parts.append(scribble(MARGIN, y + 14,
                          tw("把东西做到别人不得不使用，才叫赢。", 33),
                          2, C_RED, 2.4))

    return finish(W, parts, y + 40)


CARDS = [
    ("01-封面", card_01),
    ("02-先查了一圈", card_02),
    ("03-中文化踩了四次坑", card_03),
    ("04-编译与数据", card_04),
    ("05-说句公道话", card_05),
    ("06-什么才算赢", card_06),
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=OUT)
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)

    for name, fn in CARDS:
        svg, w, h = fn()
        out = os.path.join(args.out, f"{name}.png")
        render_doodle(svg, out, w=w, h=h, scale=2, trim=False)
        print(f"✅ {name}.png  {w}x{h}")


if __name__ == "__main__":
    main()
