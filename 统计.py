#!/usr/bin/env python3
"""统计两版代码的对比指标。数字全部脚本算，不手填。"""
import json
import os
import re
import sys

CJK = re.compile(r'[\u4e00-\u9fff]')

def measure(path):
    with open(path, encoding='utf-8') as f:
        text = f.read()

    lines = [l for l in text.split('\n') if l.strip()]
    chars = len(text)
    cjk_chars = len(CJK.findall(text))
    non_space = len(re.sub(r'\s', '', text))

    # 视觉宽度：CJK 算 2 列
    width = sum(2 if CJK.match(c) else 1 for c in text if c != '\n')

    # 超 80 列行数
    over80 = 0
    for line in text.split('\n'):
        w = sum(2 if CJK.match(c) else 1 for c in line)
        if w > 80:
            over80 += 1

    return {
        'file': os.path.basename(path),
        'lines': len(lines),
        'chars': chars,
        'bytes': len(text.encode('utf-8')),
        'cjk': cjk_chars,
        'cjk_ratio': round(cjk_chars / non_space, 3) if non_space else 0,
        'visual_width': width,
        'over80': over80,
    }

def collect(root, exts):
    results = []
    for dirpath, dirnames, filenames in os.walk(root):
        # 排除依赖和产物
        dirnames[:] = [d for d in dirnames if d not in
                       ('node_modules', 'qi_packages', 'dist', '.git')]
        for fn in filenames:
            if fn.endswith(exts):
                results.append(measure(os.path.join(dirpath, fn)))
    return results

def total(items, key):
    return sum(i[key] for i in items)

def report(name, items):
    print(f"\n{'='*60}")
    print(f"  {name}")
    print('='*60)
    print(f"  文件数        {len(items)}")
    print(f"  有效行数      {total(items,'lines')}")
    print(f"  字符数        {total(items,'chars')}")
    print(f"  UTF-8 字节    {total(items,'bytes'):,}")
    print(f"  中文字符      {total(items,'cjk'):,}")
    print(f"  视觉宽度      {total(items,'visual_width'):,}")
    print(f"  超 80 列行数  {total(items,'over80')}")

    non_space = total(items, 'chars')
    if non_space:
        ratio = total(items, 'cjk') / non_space
        print(f"  中文占比      {ratio:.1%}")

    print(f"\n  分文件：")
    for i in sorted(items, key=lambda x: -x['lines']):
        print(f"    {i['file']:<28} {i['lines']:>5} 行  "
              f"中文 {i['cjk_ratio']:>6.1%}")

if __name__ == '__main__':
    base = os.path.dirname(os.path.abspath(__file__))

    en = collect(os.path.join(base, '英文版'), ('.ts', '.js', '.css', '.html'))
    zh = collect(os.path.join(base, '中文版'), ('.qi', '.css', '.html'))
    zh_js = collect(os.path.join(base, '中文版/public'), ('.js',))

    # 排除最小服务.qi（验证用的临时文件）
    zh = [z for z in zh if z['file'] != '最小服务.qi']
    zh = zh + zh_js

    report('英文标识符版（TypeScript / JS / CSS / HTML）', en)
    report('中文版（奇语 Qi）', zh)

    print(f"\n{'='*60}")
    print("  对比")
    print('='*60)
    en_lines = total(en, 'lines')
    zh_lines = total(zh, 'lines')
    print(f"  行数          {en_lines} vs {zh_lines}  "
          f"（中文版是英文版的 {zh_lines/en_lines:.0%}）")
    print(f"  字节          {total(en,'bytes'):,} vs {total(zh,'bytes'):,}")
    print(f"  中文占比      {total(en,'cjk')/total(en,'chars'):.1%} vs "
          f"{total(zh,'cjk')/total(zh,'chars'):.1%}")
