"""
從設計給的原稿裁出數位專區要用的圖：

  assets/kv-title-1.png   主標第一行「攜手保心共行動」（透明底）
  assets/kv-title-2.png   主標第二行「誠就健康新未來」（透明底）
  assets/logo-prulife.png 保誠人壽 logo（透明底）

用法：
  python tools/cut-kv-assets.py --kv <含標題的 KV 原稿.png> --logo <黑底 logo.png>

兩個參數都可以只給一個，只重做那一部分。

作法：
  原稿是「平面合成」的圖，沒有透明圖層，所以要把字從背景裡解出來。
  字只有兩種墨色（灰、紅），背景是很淡的漸層，每個像素都可以看成
  「墨色 × a ＋ 背景 × (1 − a)」，反推出 a 就是透明度。
  背景用二次曲面擬合，不是單一顏色，漸層才不會在字邊留下色暈。
  logo 的背景是純黑，同一套算法、背景代入 0 即可。

  標題兩行之間的心電圖線不裁進來 —— 頁面上那條是 SVG，會跑動畫。
  心電圖的尖峰會碰到上下兩行的邊緣，所以紅色只保留「保」「誠」兩個字的範圍。
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"

# ---- KV 原稿（8000×4500）上的座標；其他解析度會等比換算 ----
KV_W = 8000
TITLE_X = (3790, 7140)                 # 兩行共用同一段 x，排在頁面上才會跟原稿一樣對齊
LINES = [
    # (輸出檔名, y 範圍, 紅字的 x 範圍)
    ("kv-title-1.png", (1685, 2107), (4760, 5215)),   # 攜手「保」心共行動
    ("kv-title-2.png", (2382, 2806), (3810, 4265)),   # 「誠」就健康新未來
]
TITLE_GRAY = (101, 114, 122)
TITLE_RED = (229, 0, 31)
TITLE_OUT_W = 1340                     # 頁面上最寬約 560px，留 2.4 倍給高解析度螢幕

LOGO_GRAY = (113, 120, 124)
LOGO_RED = (230, 0, 31)

PAD = 24                               # 原稿像素，裁切時四周多留一點，避免切到字的反鋸齒


def fit_background(rgb, mask):
    """用二次曲面擬合背景漸層。mask 為 True 的像素視為背景。"""
    h, w, _ = rgb.shape
    ys, xs = np.nonzero(mask)
    step = max(1, len(ys) // 40000)
    ys, xs = ys[::step], xs[::step]
    u, v = xs / w, ys / h
    A = np.stack([np.ones_like(u), u, v, u * u, u * v, v * v], axis=1)
    gy, gx = np.mgrid[0:h, 0:w]
    gu, gv = gx / w, gy / h
    G = np.stack([np.ones_like(gu), gu, gv, gu * gu, gu * gv, gv * gv], axis=-1)
    bg = np.empty_like(rgb)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, rgb[ys, xs, c], rcond=None)
        bg[..., c] = G @ coef
    return bg


def unmix(rgb, bg, inks):
    """每個像素選最吻合的墨色，回傳 (墨色索引, 透明度)。"""
    best_a = np.zeros(rgb.shape[:2])
    best_k = np.zeros(rgb.shape[:2], dtype=int)
    best_err = np.full(rgb.shape[:2], np.inf)
    d = rgb - bg
    for k, ink in enumerate(inks):
        e = np.asarray(ink, dtype=np.float64) - bg
        a = np.clip((d * e).sum(-1) / np.maximum((e * e).sum(-1), 1e-6), 0, 1)
        err = np.linalg.norm(d - a[..., None] * e, axis=-1)
        better = err < best_err
        best_a[better], best_k[better], best_err[better] = a[better], k, err[better]
    best_a[best_a < 0.02] = 0
    return best_k, best_a


def compose(k, a, inks):
    rgb = np.asarray(inks, dtype=np.float64)[k]
    return rgb, a


def resize_premultiplied(rgb, a, size):
    """先預乘再縮圖，透明邊緣才不會混進別的顏色。"""
    out = []
    for c in range(3):
        ch = Image.fromarray((rgb[..., c] * a).astype(np.float32), mode="F")
        out.append(np.asarray(ch.resize(size, Image.LANCZOS)))
    al = np.clip(np.asarray(Image.fromarray(a.astype(np.float32), mode="F").resize(size, Image.LANCZOS)), 0, 1)
    pm = np.stack(out, axis=-1)
    col = np.where(al[..., None] > 1e-4, pm / np.maximum(al[..., None], 1e-4), 0)
    return np.clip(col, 0, 255), al


def save_rgba(path, rgb, a):
    arr = np.dstack([np.clip(rgb, 0, 255), np.clip(a * 255, 0, 255)]).round().astype(np.uint8)
    Image.fromarray(arr, "RGBA").save(path, optimize=True)
    print(f"{path.relative_to(ROOT)}  {arr.shape[1]}×{arr.shape[0]}  {path.stat().st_size // 1024} KB")


def cut_title(kv_path):
    im = Image.open(kv_path).convert("RGB")
    s = im.width / KV_W
    full = np.asarray(im, dtype=np.float64)
    x0, x1 = (round(v * s) for v in TITLE_X)
    pad = round(PAD * s)
    inks = [TITLE_GRAY, TITLE_RED]
    for name, (y0, y1), (rx0, rx1) in LINES:
        y0, y1 = round(y0 * s) - pad, round(y1 * s) + pad
        crop = full[y0:y1, x0:x1]
        lum = crop.mean(-1)
        bg = fit_background(crop, lum > 238)
        k, a = unmix(crop, bg, inks)
        # 紅色只留在「保」「誠」那個字，其餘是心電圖的尖峰
        xs = np.arange(crop.shape[1]) + x0
        outside = (xs < rx0 * s) | (xs > rx1 * s)
        a[(k == 1) & outside[None, :]] = 0
        rgb, a = compose(k, a, inks)
        h_out = round(crop.shape[0] * TITLE_OUT_W / crop.shape[1])
        rgb, a = resize_premultiplied(rgb, a, (TITLE_OUT_W, h_out))
        save_rgba(ASSETS / name, rgb, a)


def cut_logo(logo_path):
    rgb = np.asarray(Image.open(logo_path).convert("RGB"), dtype=np.float64)
    inks = [LOGO_GRAY, LOGO_RED]
    k, a = unmix(rgb, np.zeros_like(rgb), inks)
    ys, xs = np.nonzero(a > 0.02)
    p = 6
    y0, y1 = max(ys.min() - p, 0), min(ys.max() + p + 1, rgb.shape[0])
    x0, x1 = max(xs.min() - p, 0), min(xs.max() + p + 1, rgb.shape[1])
    col, a = compose(k[y0:y1, x0:x1], a[y0:y1, x0:x1], inks)
    save_rgba(ASSETS / "logo-prulife.png", col, a)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--kv", type=Path, help="含標題的 KV 原稿（8000×4500 或等比例）")
    ap.add_argument("--logo", type=Path, help="黑底的保誠人壽 logo")
    args = ap.parse_args()
    if not (args.kv or args.logo):
        ap.error("至少要給 --kv 或 --logo 其中一個")
    if args.kv:
        cut_title(args.kv)
    if args.logo:
        cut_logo(args.logo)
