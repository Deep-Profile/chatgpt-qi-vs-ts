#!/usr/bin/env python3
"""一键出图：生成高亮 HTML → 起临时服务 → 提示截图 → 关闭服务。

用法：
    python3 截图/出图流程.py

只生成 HTML 并起服务，截图仍需浏览器工具（或用 --no-serve 只生成 HTML）。
"""

import argparse
import http.server
import os
import socketserver
import subprocess
import sys
import threading

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = '/tmp/qi_shots'
PORT = 8899


def gen_html():
    """跑两个生成脚本。"""
    for script in ('出图.py', '对照图.py'):
        path = os.path.join(BASE, script)
        print(f'→ {script}')
        subprocess.run([sys.executable, path], cwd=BASE, check=True)


def serve(port=PORT):
    """在当前进程起静态服务（阻塞）。"""
    os.chdir('/tmp')

    class 处理器(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass  # 安静点

    with socketserver.TCPServer(('127.0.0.1', port), 处理器) as httpd:
        print(f'\n服务已启动：http://127.0.0.1:{port}/qi_shots/')
        print('按 Ctrl+C 停止\n')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\n已停止')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--no-serve', action='store_true', help='只生成 HTML')
    parser.add_argument('--port', type=int, default=PORT)
    args = parser.parse_args()

    gen_html()

    if args.no_serve:
        print(f'\nHTML 已生成到 {OUT}，未启动服务')
        return

    serve(args.port)


if __name__ == '__main__':
    main()
