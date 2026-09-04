# -*- coding: utf-8 -*-
"""
把整站打包成單一 HTML 檔，方便寄給別人看。

CSS、JS 直接內嵌，圖片轉成 data URI，產生的 preview.html 不依賴任何外部檔案，
對方雙擊就能開（唯一需要連外的是 Google Fonts，沒網路時會退回系統中文字型）。

用法：
    python tools/build-single.py

輸出：
    preview.html
"""
import base64
import io
import mimetypes
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'index.html')
OUT = os.path.join(ROOT, 'preview.html')


def read(path):
    with io.open(path, encoding='utf-8') as f:
        return f.read()


def data_uri(rel_path):
    """把檔案轉成 data URI；檔案不存在就回傳 None。"""
    full = os.path.join(ROOT, rel_path.replace('/', os.sep))
    if not os.path.isfile(full):
        return None
    mime = mimetypes.guess_type(full)[0] or 'application/octet-stream'
    with open(full, 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode('ascii'))


def main():
    if not os.path.isfile(SRC):
        sys.exit('找不到 index.html')

    html = read(SRC)

    # 1. 內嵌 CSS
    def inline_css(m):
        href = m.group(1)
        path = os.path.join(ROOT, href.replace('/', os.sep))
        if not os.path.isfile(path):
            return m.group(0)
        return '<style>\n%s\n</style>' % read(path)

    html = re.sub(r'<link rel="stylesheet" href="([^"]+\.css)">', inline_css, html)

    # 2. 內嵌 JS
    def inline_js(m):
        src = m.group(1)
        path = os.path.join(ROOT, src.replace('/', os.sep))
        if not os.path.isfile(path):
            return m.group(0)
        return '<script>\n%s\n</script>' % read(path)

    html = re.sub(r'<script src="([^"]+\.js)"></script>', inline_js, html)

    # 3. 圖片轉 data URI（找不到的檔案原樣保留，頁面上的 onerror 會處理）
    embedded, missing = [], []
    for rel in sorted(set(re.findall(r'src="(assets/[^"]+)"', html))):
        uri = data_uri(rel)
        if uri:
            html = html.replace('src="%s"' % rel, 'src="%s"' % uri)
            embedded.append(rel)
        else:
            missing.append(rel)

    # 4. 單檔版沒有 privacy.html，連結收掉避免點了跳錯誤頁
    html = html.replace('href="privacy.html"', 'href="#" title="隱私權說明在完整版網站上"')

    # 5. 標題加註記，避免對方誤以為是正式版
    html = html.replace('<title>', '<title>[預覽版] ', 1)

    with io.open(OUT, 'w', encoding='utf-8', newline='') as f:
        f.write(html)

    size_mb = os.path.getsize(OUT) / 1024.0 / 1024.0
    print('已產生 preview.html（%.2f MB）' % size_mb)
    print('已內嵌圖片：%s' % (', '.join(embedded) if embedded else '無'))
    if missing:
        print('尚未提供的圖片（頁面會顯示 Coming soon）：%s' % ', '.join(missing))


if __name__ == '__main__':
    main()
