# -*- coding: utf-8 -*-
"""
產生用於發布私人預覽連結的單檔版本。

跟 build-single.py 的差別：
  ・剝掉 <!doctype>/<html>/<head>/<body> 外殼（發布平台會自己包）
  ・移除 canonical / og / 結構化資料（都還指向 example.com，留著會誤導）
  ・加上「設計稿預覽」浮動標記，避免看的人誤以為內容已定案
  ・加上進場動畫的保險機制，確保任何情況下文字都讀得到

用法：
    python tools/build-artifact.py

輸出：
    artifact-preview.html
"""
import base64
import io
import mimetypes
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'index.html')
OUT = os.path.join(ROOT, 'artifact-preview.html')

# 浮動標記：低調但看得見，提醒內容尚未定案
NOTICE = u'''
<style>
  .draft-flag {
    position: fixed; left: 18px; bottom: 18px; z-index: 95;
    display: flex; align-items: center; gap: 10px;
    max-width: calc(100vw - 96px);
    padding: 9px 14px; border-radius: 999px;
    background: rgba(36, 30, 32, .92);
    -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
    color: rgba(255,255,255,.92); font-size: 12.5px; line-height: 1.5;
    box-shadow: 0 10px 30px rgba(36,30,32,.28);
  }
  .draft-flag__dot {
    width: 7px; height: 7px; flex: none; border-radius: 50%;
    background: #E0453F; box-shadow: 0 0 0 3px rgba(224,69,63,.28);
  }
  .draft-flag__close {
    flex: none; width: 20px; height: 20px; border: 0; border-radius: 50%;
    background: rgba(255,255,255,.14); color: #fff;
    font-size: 13px; line-height: 1; display: grid; place-items: center;
  }
  .draft-flag__close:hover { background: rgba(255,255,255,.26); }
  @media (max-width: 560px) { .draft-flag { font-size: 11.5px; padding: 8px 12px; } }
</style>
<div class="draft-flag" id="draftFlag">
  <span class="draft-flag__dot" aria-hidden="true"></span>
  <span>設計稿預覽・日期、講者與數據均為示意內容</span>
  <button type="button" class="draft-flag__close" id="draftFlagClose" aria-label="關閉提示">&times;</button>
</div>
<script>
  document.getElementById('draftFlagClose').addEventListener('click', function () {
    document.getElementById('draftFlag').remove();
  });
  // 保險：只補救「已經在視窗內卻還沒淡入」的元素，
  // 畫面外的留給捲動觀察器，才不會把進場動畫整個取消掉。
  setTimeout(function () {
    document.querySelectorAll('.reveal:not(.is-in)').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in');
    });
  }, 1500);

  // 預覽環境不支援下載，說清楚而不是讓按鈕沒反應
  (function () {
    var status = document.getElementById('icsStatus');
    function notice(text) {
      if (!status) return;
      status.style.color = '#9E1B2A';
      status.textContent = text;
      setTimeout(function () { status.textContent = ''; }, 4000);
    }
    var ics = document.getElementById('icsBtnPreview');
    if (ics) ics.addEventListener('click', function () {
      notice('預覽版無法下載檔案，正式網站可正常加入行事曆。');
    });
    document.querySelectorAll('[data-preview-blocked]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        notice(el.dataset.previewBlocked + '尚未提供，正式網站發布後開放下載。');
        if (status) status.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    });
  })();
</script>
'''


def read(path):
    with io.open(path, encoding='utf-8') as f:
        return f.read()


def data_uri(rel_path):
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

    # 拆出 head 與 body
    head = re.search(r'<head>(.*?)</head>', html, re.S).group(1)
    body = re.search(r'<body>(.*?)</body>', html, re.S).group(1)

    # head：只留 title、字型與樣式，其餘（charset/viewport/og/canonical/ld+json）交給平台或直接拿掉
    head = re.sub(r'<meta charset[^>]*>', '', head)
    head = re.sub(r'<meta name="viewport"[^>]*>', '', head)
    head = re.sub(r'<meta name="theme-color"[^>]*>', '', head)
    head = re.sub(r'<meta (?:property="og:|name="twitter:)[^>]*>', '', head)
    head = re.sub(r'<link rel="canonical"[^>]*>', '', head)
    head = re.sub(r'<script type="application/ld\+json">.*?</script>', '', head, flags=re.S)
    head = re.sub(r'<!--.*?-->', '', head, flags=re.S)

    merged = head.strip() + '\n' + body.strip()

    # 內嵌 CSS
    def inline_css(m):
        path = os.path.join(ROOT, m.group(1).replace('/', os.sep))
        return '<style>\n%s\n</style>' % read(path) if os.path.isfile(path) else m.group(0)

    merged = re.sub(r'<link rel="stylesheet" href="([^"]+\.css)">', inline_css, merged)

    # 內嵌 JS
    def inline_js(m):
        path = os.path.join(ROOT, m.group(1).replace('/', os.sep))
        return '<script>\n%s\n</script>' % read(path) if os.path.isfile(path) else m.group(0)

    merged = re.sub(r'<script src="([^"]+\.js)"></script>', inline_js, merged)

    # 圖片轉 data URI
    embedded, missing = [], []
    for rel in sorted(set(re.findall(r'src="(assets/[^"]+)"', merged))):
        uri = data_uri(rel)
        if uri:
            merged = merged.replace('src="%s"' % rel, 'src="%s"' % uri)
            embedded.append(rel)
        else:
            missing.append(rel)

    # 單檔版沒有 privacy.html
    merged = merged.replace('href="privacy.html"', 'href="#" title="隱私權說明在完整版網站上"')

    # 發布平台不允許頁面觸發下載，改 id 讓 main.js 不綁定，改由下方的提示接手，
    # 免得看的人點了沒反應以為功能壞掉。
    merged = merged.replace('id="icsBtn"', 'id="icsBtnPreview"')
    merged = merged.replace('href="assets/whitepaper.pdf" download',
                            'href="#" data-preview-blocked="白皮書 PDF"')

    # 標題改成活動名稱（原本那串太長，當作頁面名稱不好認）
    merged = re.sub(r'<title>.*?</title>',
                    u'<title>2026 氣候變遷與健康調適白皮書發布會</title>',
                    merged, count=1, flags=re.S)

    merged = merged.rstrip() + '\n' + NOTICE.strip() + '\n'

    with io.open(OUT, 'w', encoding='utf-8', newline='') as f:
        f.write(merged)

    print('已產生 artifact-preview.html (%.2f MB)' % (os.path.getsize(OUT) / 1024.0 / 1024.0))
    print('embedded: %s' % (', '.join(embedded) if embedded else 'none'))
    if missing:
        print('missing (will show Coming soon): %s' % ', '.join(missing))


if __name__ == '__main__':
    main()
