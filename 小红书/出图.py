#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""小红书贴图：中文编程实测，7 张纯文字卡。

设计原则：
- 1080x1440（3:4），小红书竖屏标准
- 每张只讲一件事，手机上 3 秒能读完
- 大字为主，数字放大
- 配色沿用账号：米白底 + 蓝橙绿
"""

import os
import sys

sys.path.insert(0, '/Users/chenfeng/Desktop/AI公众号/参考')
from htmlfig import render

OUT = '/Users/chenfeng/Desktop/AI公众号/项目/ChatGPT两种写法对照/小红书'

# 配色
BG = '#FBF9F4'        # 米白
INK = '#1F2328'       # 主文字
MUTED = '#8A8F98'     # 次要
BLUE = '#2F6BFF'
ORANGE = '#E8763A'
GREEN = '#1FA97A'
LINE = '#E5E1D8'

BASE_CSS = f"""
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1080px;
  background: {BG};
  font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  color: {INK};
  -webkit-font-smoothing: antialiased;
}}
.card {{
  width: 1080px;
  padding: 88px 76px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 1440px;
  position: relative;
}}
.tag {{
  display: inline-block;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 2px;
  color: {ORANGE};
  border: 2px solid {ORANGE};
  border-radius: 8px;
  padding: 6px 16px;
  align-self: flex-start;
}}
.body {{ flex: 1; display: flex; flex-direction: column; justify-content: center; }}
.foot {{
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 24px;
  color: {MUTED};
}}
.page {{ font-variant-numeric: tabular-nums; }}
"""


def page(inner: str, tag: str, idx: int, total: int) -> str:
    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>{BASE_CSS}</style></head>
<body><div class="card">
  <div class="tag">{tag}</div>
  <div class="body">{inner}</div>
  <div class="foot">
    <span>全中文写代码实测</span>
    <span class="page">{idx} / {total}</span>
  </div>
</div></body></html>"""


# ---------------- 各页内容 ----------------

def p1():
    return page(f"""
<div style="font-size:96px;font-weight:800;line-height:1.24;letter-spacing:-2px;">
  我花了<br>
  <span style="color:{ORANGE};font-size:132px;">7170万</span><br>
  Token
</div>
<div style="margin-top:56px;font-size:44px;line-height:1.7;color:{MUTED};font-weight:500;">
  只为验证一件事
</div>
<div style="margin-top:20px;font-size:60px;font-weight:700;line-height:1.4;">
  全中文能不能<br>写出一个能用的产品
</div>
""", '实测', 1, 7)


def p2():
    return page(f"""
<div style="font-size:52px;line-height:1.65;font-weight:500;">
  先泼个冷水
</div>
<div style="margin-top:44px;font-size:44px;line-height:1.85;color:{INK};">
  7170万是<b>发送量</b>，不是账单。
</div>
<div style="margin-top:32px;font-size:40px;line-height:1.85;color:{MUTED};">
  545次调用，每次都要把整段对话<br>
  重新发一遍，重复的量加起来<br>
  就是这个数。
</div>
<div style="margin-top:56px;padding:36px 40px;background:#fff;border-left:8px solid {GREEN};border-radius:10px;">
  <div style="font-size:36px;color:{MUTED};line-height:1.6;">真正花的钱</div>
  <div style="font-size:96px;font-weight:800;color:{GREEN};margin-top:12px;letter-spacing:-2px;">
    约 5 块
  </div>
</div>
""", '先泼冷水', 2, 7)


def p3():
    return page(f"""
<div style="font-size:52px;line-height:1.6;font-weight:700;">
  为什么选奇语
</div>
<div style="margin-top:40px;font-size:38px;line-height:1.8;color:{MUTED};">
  四门中文编程语言，只有它能写 Web 服务
</div>
<div style="margin-top:48px;display:flex;flex-direction:column;gap:26px;">
  <div style="display:flex;align-items:center;gap:24px;">
    <span style="font-size:40px;font-weight:600;width:200px;">文言</span>
    <span style="font-size:36px;color:{MUTED};">停在2020年，没有HTTP</span>
  </div>
  <div style="display:flex;align-items:center;gap:24px;">
    <span style="font-size:40px;font-weight:600;width:200px;">青语言</span>
    <span style="font-size:36px;color:{MUTED};">要自己封C#动态库</span>
  </div>
  <div style="display:flex;align-items:center;gap:24px;">
    <span style="font-size:40px;font-weight:600;width:200px;">易语言</span>
    <span style="font-size:36px;color:{MUTED};">锁死Windows 32位</span>
  </div>
  <div style="display:flex;align-items:center;gap:24px;padding:24px 28px;background:#fff;border-radius:10px;border:2px solid {GREEN};">
    <span style="font-size:40px;font-weight:700;width:200px;color:{GREEN};">奇语 Qi</span>
    <span style="font-size:36px;color:{INK};">HTTP、SSE、LLM 全都有</span>
  </div>
</div>
""", '选型', 3, 7)


def p4():
    return page(f"""
<div style="font-size:52px;line-height:1.6;font-weight:700;">
  它长这样
</div>
<div style="margin-top:48px;background:#1F2328;border-radius:14px;padding:44px 40px;">
  <div style="font-family:'SF Mono',Menlo,monospace;font-size:33px;line-height:2;color:#E6EDF3;">
    <span style="color:#FF7B72;">函数</span> 对话处理(上下文值: <span style="color:#79C0FF;">上下文</span>) {{
    <br>&nbsp;&nbsp;<span style="color:#7EE787;">SSE开始</span>(上下文值)
    <br>&nbsp;&nbsp;<span style="color:#FF7B72;">如果</span> (是否离线() == 1) {{
    <br>&nbsp;&nbsp;&nbsp;&nbsp;离线流式(上下文值, 问题)
    <br>&nbsp;&nbsp;}} <span style="color:#FF7B72;">否则</span> {{
    <br>&nbsp;&nbsp;&nbsp;&nbsp;真流式(上下文值, 问题, 取密钥())
    <br>&nbsp;&nbsp;}}
    <br>&nbsp;&nbsp;<span style="color:#FF7B72;">返回</span> <span style="color:#7EE787;">SSE完成响应</span>()
    <br>}}
  </div>
</div>
<div style="margin-top:44px;font-size:38px;line-height:1.8;color:{MUTED};">
  没有 function，没有 const，没有 if。<br>
  连内置函数都是中文。
</div>
""", '代码', 4, 7)


def p5():
    return page(f"""
<div style="font-size:52px;line-height:1.6;font-weight:700;">
  中文只占 11.9%
</div>
<div style="margin-top:56px;display:flex;gap:40px;">
  <div style="flex:1;background:#fff;border-radius:14px;padding:44px 36px;text-align:center;">
    <div style="font-size:34px;color:{MUTED};line-height:1.5;">TypeScript 版</div>
    <div style="font-size:88px;font-weight:800;color:{BLUE};margin-top:16px;letter-spacing:-2px;">2.7%</div>
    <div style="font-size:30px;color:{MUTED};margin-top:12px;">2137 行</div>
  </div>
  <div style="flex:1;background:#fff;border-radius:14px;padding:44px 36px;text-align:center;border:3px solid {ORANGE};">
    <div style="font-size:34px;color:{MUTED};line-height:1.5;">奇语版</div>
    <div style="font-size:88px;font-weight:800;color:{ORANGE};margin-top:16px;letter-spacing:-2px;">11.9%</div>
    <div style="font-size:30px;color:{MUTED};margin-top:12px;">1773 行</div>
  </div>
</div>
<div style="margin-top:56px;font-size:40px;line-height:1.8;">
  一门 100% 中文关键字的语言，<br>
  写完整应用后，<b>中文不到 12%</b>。
</div>
<div style="margin-top:32px;font-size:36px;line-height:1.8;color:{MUTED};">
  剩下的是 CSS 属性、JS 原生 API、<br>
  HTML 标签、协议名、模型 id。
</div>
""", '数据', 5, 7)


def p6():
    return page(f"""
<div style="font-size:52px;line-height:1.6;font-weight:700;">
  一个反直觉的发现
</div>
<div style="margin-top:52px;font-size:42px;line-height:1.8;">
  用框架现成的 UI 时，<br>
  中文占比 <b style="color:{GREEN};font-size:56px;">25.5%</b>
</div>
<div style="margin-top:28px;font-size:42px;line-height:1.8;">
  自己重写 UI 之后，<br>
  掉到 <b style="color:{ORANGE};font-size:56px;">11.9%</b>
</div>
<div style="margin-top:64px;padding:40px;background:#fff;border-radius:12px;">
  <div style="font-size:40px;line-height:1.8;font-weight:600;">
    代码写得越多，<br>中文占比越低。
  </div>
  <div style="margin-top:24px;font-size:34px;line-height:1.8;color:{MUTED};">
    因为自己写界面，就必须塞大量<br>
    CSS 和 JS 原生调用，那些全是英文。
  </div>
</div>
""", '反直觉', 6, 7)


def p7():
    return page(f"""
<div style="font-size:52px;line-height:1.6;font-weight:700;">
  所以它赢在哪
</div>
<div style="margin-top:48px;font-size:44px;line-height:1.75;color:{MUTED};">
  不是中文关键字
</div>
<div style="margin-top:16px;font-size:64px;font-weight:800;line-height:1.4;color:{GREEN};">
  是编译
</div>
<div style="margin-top:48px;background:#1F2328;border-radius:14px;padding:40px;">
  <div style="font-family:'SF Mono',Menlo,monospace;font-size:32px;line-height:2;color:#7EE787;">
    $ file 中文版聊天<br>
    <span style="color:#E6EDF3;">Mach-O 64-bit executable arm64</span><br><br>
    $ ls -lh 中文版聊天<br>
    <span style="color:#E6EDF3;">6.5M</span>
  </div>
</div>
<div style="margin-top:44px;font-size:38px;line-height:1.85;">
  零运行时依赖，拷到任何 Mac 上<br>
  双击就跑。这是 TypeScript 做不到的。
</div>
<div style="margin-top:56px;padding-top:40px;border-top:2px solid {LINE};font-size:36px;line-height:1.8;color:{MUTED};">
  中文能写代码。<br>
  但中文不是它赢的理由。
</div>
""", '结论', 7, 7)


PAGES = [
    ('01_封面', p1),
    ('02_先泼冷水', p2),
    ('03_选型', p3),
    ('04_代码', p4),
    ('05_数据', p5),
    ('06_反直觉', p6),
    ('07_结论', p7),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, fn in PAGES:
        html = fn()
        out = os.path.join(OUT, f'{name}.png')
        render(html, out, width=1080, scale=1, height=1440)
        print(f'✅ {name}.png')


if __name__ == '__main__':
    main()
