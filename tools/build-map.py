#!/usr/bin/env python3
"""
產生 digital.html 裡六都互動地圖的台灣縣市輪廓。

資料來源：g0v twgeojson（內政部縣市界，2010 年版 TopoJSON）
  https://github.com/g0v/twgeojson

2010 年版還是升格前的界線，這支會把台北縣併成新北市、台中／台南／高雄縣市合併，
桃園縣改名桃園市（界線沒變）。只保留台灣本島，澎湖、金門、馬祖、綠島、蘭嶼不畫——
地圖只是用來標六都的位置，離島會把版面拉得很空。

用法：
  python3 tools/build-map.py            # 下載資料並寫回 digital.html
  python3 tools/build-map.py tw.json    # 用本機已下載的 TopoJSON

輸出會取代 digital.html 中 <!-- MAP:START --> 與 <!-- MAP:END --> 之間的內容。
"""
import collections
import json
import math
import pathlib
import re
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = ROOT / 'digital.html'
URL = 'https://raw.githubusercontent.com/g0v/twgeojson/master/json/twCounty2010.topo.json'

MERGE = {'台北縣': '新北市', '桃園縣': '桃園市', '台中縣': '台中市', '台南縣': '台南市', '高雄縣': '高雄市'}

# 六都：對應 digital.js 的城市代號與三種型態
SIX = {
    '台北市': ('taipei', 'traffic'),
    '新北市': ('newtaipei', 'traffic'),
    '桃園市': ('taoyuan', 'mixed'),
    '台中市': ('taichung', 'transport'),
    '台南市': ('tainan', 'transport'),
    '高雄市': ('kaohsiung', 'transport'),
}

# 投影範圍（本島）與輸出寬度。viewBox 高度依此推算為 720。
LON0, LON1, LAT_MIN, LAT_MAX = 119.95, 122.05, 21.87, 25.33
WIDTH = 400
SIMPLIFY = 0.5   # Douglas-Peucker 容許誤差（viewBox 單位）


def load(src):
    if src:
        return json.loads(pathlib.Path(src).read_text(encoding='utf-8'))
    with urllib.request.urlopen(URL, timeout=30) as r:
        return json.loads(r.read().decode('utf-8'))


def decode_arcs(topo):
    sx, sy = topo['transform']['scale']
    tx, ty = topo['transform']['translate']
    arcs = []
    for a in topo['arcs']:
        x = y = 0
        pts = []
        for dx, dy in a:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        arcs.append(pts)
    return arcs


def stitch(rings, arcs):
    """同一組多邊形之間共用的 arc 是內部界線，去掉之後把剩下的接成外框。"""
    def arc(i):
        return arcs[i] if i >= 0 else arcs[~i][::-1]

    def key(i):
        return i if i >= 0 else ~i

    count = collections.Counter(key(i) for r in rings for i in r)
    segs = [arc(i) for r in rings for i in r if count[key(i)] == 1]
    out = []
    while segs:
        cur = list(segs.pop(0))
        grown = True
        while grown and cur[0] != cur[-1]:
            grown = False
            for j, s in enumerate(segs):
                if s[0] == cur[-1]:
                    cur += s[1:]
                elif s[-1] == cur[-1]:
                    cur += s[::-1][1:]
                else:
                    continue
                segs.pop(j)
                grown = True
                break
        out.append(cur)
    return out


def simplify(pts, eps):
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dy)
    if length == 0:   # 閉合環：先從最遠點切成兩段
        far = max(range(len(pts)), key=lambda i: math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]))
        if far == 0:
            return [a]
        return simplify(pts[:far + 1], eps)[:-1] + simplify(pts[far:], eps)
    imax, dmax = 0, 0.0
    for i in range(1, len(pts) - 1):
        d = abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / length
        if d > dmax:
            imax, dmax = i, d
    if dmax > eps:
        return simplify(pts[:imax + 1], eps)[:-1] + simplify(pts[imax:], eps)
    return [a, b]


def area(r):
    return abs(sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))) / 2


def build(topo):
    arcs = decode_arcs(topo)
    groups = collections.defaultdict(list)
    for g in topo['objects']['layer1']['geometries']:
        if g['type'] != 'Polygon':
            continue
        name = g['properties']['COUNTYNAME']
        groups[MERGE.get(name, name)].extend(g['arcs'])   # 含內環，合併時才抵銷得掉

    cos0 = math.cos(math.radians(23.7))
    k = WIDTH / ((LON1 - LON0) * cos0)

    def proj(p):
        return ((p[0] - LON0) * cos0 * k, (LAT_MAX - p[1]) * k)

    paths = {}
    for name, rings in groups.items():
        keep = []
        for r in stitch(rings, arcs):
            cx = sum(p[0] for p in r) / len(r)
            cy = sum(p[1] for p in r) / len(r)
            if not (LON0 < cx < LON1 and LAT_MIN < cy < LAT_MAX):
                continue
            if cx < 120.05:                 # 澎湖
                continue
            if cx > 121.4 and cy < 22.75:   # 綠島、蘭嶼
                continue
            rp = simplify([proj(p) for p in r], SIMPLIFY)
            if len(rp) < 4 or area(rp) < 4:
                continue
            keep.append(rp)
        if keep:
            paths[name] = ''.join(
                'M' + 'L'.join('%.1f,%.1f' % p for p in r[:-1]) + 'Z' for r in keep)
    return paths


def render(paths):
    # 台北市畫在新北市之上，其他縣市畫在六都之下
    order = sorted(paths, key=lambda n: (n in SIX, n == '台北市'))
    lines = []
    for name in order:
        if name in SIX:
            code, kind = SIX[name]
            lines.append('<path class="dz-county dz-county--%s" data-city="%s" fill-rule="evenodd" d="%s"><title>%s</title></path>'
                         % (kind, code, paths[name], name))
        else:
            lines.append('<path class="dz-county" fill-rule="evenodd" d="%s"/>' % paths[name])
    return '\n'.join(lines)


def main():
    topo = load(sys.argv[1] if len(sys.argv) > 1 else None)
    svg = render(build(topo))
    html = PAGE.read_text(encoding='utf-8')
    pattern = re.compile(r'(<!-- MAP:START -->\n).*?(<!-- MAP:END -->)', re.S)
    if not pattern.search(html):
        sys.exit('digital.html 裡找不到 MAP:START / MAP:END 標記')
    html = pattern.sub(lambda m: m.group(1) + svg + '\n' + m.group(2), html, count=1)
    PAGE.write_text(html, encoding='utf-8')
    print('已寫入 %s（地圖路徑 %.1f KB）' % (PAGE.name, len(svg.encode('utf-8')) / 1024))


if __name__ == '__main__':
    main()
