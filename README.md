# 2026 氣候變遷與健康調適白皮書發布會 活動網站

**測試網址**：https://yasminecheng-advantech.github.io/climate-health-2026/

純靜態網站，沒有後端、沒有建置工具、沒有 npm 相依套件。
主辦：保誠公益基金｜協辦：瀚亞投資、保誠人壽｜指導：國立臺灣師範大學

> ⚠️ 目前頁面內容為設計稿示意，日期、講者、統計數字**皆未定案**。
> `index.html` 已加上 `<meta name="robots" content="noindex, nofollow">` 擋搜尋引擎收錄，
> 正式上線前記得移除。

---

## 檔案結構

```
btnet_web/
├── index.html          活動主頁（單頁式）
├── privacy.html        隱私權與 Cookie 說明
├── 404.html            找不到頁面（樣式內嵌，不依賴外部 CSS）
├── .nojekyll           告訴 GitHub Pages 不要跑 Jekyll 處理
├── css/
│   ├── style.css       全站樣式，設計 token 集中在 :root
│   └── hero.css        主視覺的向量插畫與動畫
├── js/
│   ├── main.js         導覽、卡片展開、數字動畫、加入行事曆
│   └── animations.js   圖層視差、隨機加號、動畫暫停控制
├── assets/
│   ├── org-*.png       三個單位的 logo（從原始 KV 裁切）
│   ├── kv.jpg          原始主視覺（保留備份，網頁已不引用）
│   ├── speaker-1~4.jpg 講者照片（尚未提供，載入失敗會顯示 Coming soon）
│   └── whitepaper.pdf  白皮書全文（尚未提供）
├── 底圖.jpg            原始主視覺（保留備份，網頁實際引用 assets/kv.jpg）
├── README.md           本文件
└── ARCHITECTURE.md     技術架構規劃
```

---

## 本機預覽

直接用瀏覽器開 `index.html` 就能看。但因為有 `fetch`／Blob 相關行為，建議起一個本機伺服器比較貼近實際情況：

```bash
# Python（大多數電腦都有）
python -m http.server 8000

# 或 Node
npx serve .
```

然後開 http://localhost:8000

---

## 給別人看（還沒上線前）

### 方法一：打包成單一 HTML 檔

```bash
python tools/build-single.py
```

會產生 `preview.html`（約 380KB），CSS、JS、主視覺全部內嵌在裡面。用 Email、Teams、LINE 傳給對方，**雙擊就能開，不需要伺服器也不需要解壓縮**。

適合企業環境——很多公司的防火牆會擋外部託管服務，但收附件沒問題。

改完內容記得重跑一次指令，`preview.html` 不會自己更新。這個檔案已加進 `.gitignore`，不進版控。

### 方法二：VS Code Port Forwarding

在 VS Code 起 Live Server 之後，開「連接埠」面板 → 轉送連接埠 → 把可見性改成 Public，會拿到一個外部網址。

好處是對方看到的永遠是你當下的最新版；缺點是**你的電腦和 VS Code 要開著**，關掉連結就失效。適合開會時臨時分享。

### 方法三：直接推 GitHub Pages

如果反正之後就要用，不如現在就推上去，拿到一個穩定網址。步驟見下一節。repo 設成 Private 的話 Pages 需要付費方案，測試階段設 Public 比較單純——但要注意內容會被搜尋引擎收錄，測試期間建議在 `index.html` 的 `<head>` 加上：

```html
<meta name="robots" content="noindex">
```

正式上線前再移除。

---

## 部署到 GitHub Pages

### 第一次設定

```bash
git init
git add .
git commit -m "初版活動網站"
git branch -M main
git remote add origin https://github.com/<你的帳號>/<repo 名稱>.git
git push -u origin main
```

接著到 GitHub repo → **Settings → Pages**：

- Source 選 **Deploy from a branch**
- Branch 選 **main**，資料夾選 **/ (root)**
- 存檔後等 1–2 分鐘

網址會是 `https://<你的帳號>.github.io/<repo 名稱>/`

### 之後更新

```bash
git add .
git commit -m "更新議程"
git push
```

推上去約 30 秒後自動生效。

### 幾個要注意的地方

- **一定要保留 `.nojekyll`**。沒有它，GitHub 會用 Jekyll 處理，底線開頭的檔案或資料夾會被忽略。
- **所有路徑都用相對路徑**（`css/style.css`，不要寫 `/css/style.css`）。專案站部署在 `/<repo>/` 子路徑下，絕對路徑會 404。目前程式碼已全部使用相對路徑。
- **中文檔名避免直接引用**。`底圖.jpg` 已複製為 `assets/kv.jpg`，網頁引用的是後者。中文檔名在不同系統與 CDN 上的 URL 編碼行為不一致，容易出事。
- **`index.html` 裡的 `og:image` 和 `canonical` 現在指向 example.com**，測試時不影響顯示，但社群分享縮圖會抓不到。正式網域確定後記得改。
- GitHub Pages 有 100GB/月 頻寬與 1GB 儲存的軟性限制，測試階段綽綽有餘。正式對外若要跑滿 1 萬人流量，建議搬到 Cloudflare Pages（同樣免費，且沒有「不建議商業使用」的條款）——細節見 [ARCHITECTURE.md](ARCHITECTURE.md)。

---

## 現有的互動功能

| 功能 | 位置 | 說明 |
|---|---|---|
| 手機漢堡選單 | 導覽列 | 點選項目後自動收合 |
| 捲動高亮 | 導覽列 | IntersectionObserver 標示目前所在區塊 |
| 區塊進場動畫 | 全站 | 元素進入視窗時淡入上移，依序錯開 |
| 數字遞增動畫 | 關於發布會 | 3 / 12 / 5000 三個數字 |
| 卡片展開 | 白皮書四大重點 | 點「研究重點」展開細節，用 grid-template-rows 做高度動畫 |
| FAQ 手風琴 | 常見問題 | 原生 `<details>`，無 JS 也能用 |
| 加入行事曆 | 活動資訊 | 前端產生 .ics 檔下載，不需後端 |
| 圖層視差 | 主視覺 | 五個圖層依深度用不同幅度回應滑鼠與捲動 |
| 心跳 | 心臟整組 | lub-dub 雙拍縮放，不是均勻呼吸 |
| 血管擺動 | 心臟上方 | 四根各自不同相位 |
| 雷雨 | 心形左上 | 閃電不規則閃兩下，8 顆雨滴錯開落下 |
| 漩渦 | 心形右上 | 三圈弧線一起旋轉 |
| 心形內水波 | 心形下半 | 三層不同速度左右晃 |
| 雲 | 心形左上 | 緩慢左右漂移 |
| 盾牌 | 心形中央 | 在心跳之外再輕輕浮動 |
| 緞帶光流 | 兩條緞帶 | 漸層描邊 + 白色光帶沿路徑流動 + 整體擺動 |
| 山丘 | 背景 | 三層不同速度水平推移，遠慢近快 |
| 心電圖 | 兩行標題之間 | 發亮的波形沿線跑 |
| 隨機加號 | 整個舞台 | 位置、大小、顏色、間隔全隨機生成後消失 |
| 進場 | logo／標題 | 依序淡入上移 |

全部都尊重 `prefers-reduced-motion`，使用者若在系統關閉動態效果，動畫會自動停用。

---

## 主視覺是怎麼組起來的

不是一張 KV 圖片疊動畫，而是每個元素各自成層的向量插畫。由後到前：

```
天空漸層 → 三層山丘 → 緞帶後段 → 心臟 → 緞帶前段 → 隨機加號 → 文字與 logo
```

所有 SVG 圖層共用 `viewBox="0 0 1200 680"` 並用 `position:absolute; inset:0` 疊在
`.hero__stage` 上，所以座標直接對得起來，要調某個元素改它的 `path` 就好。

心臟那一層內部再拆成血管、心形、氣候場景（雲／閃電／雨／漩渦／水波）、盾牌，
各自是獨立的 `<g>`，可以分別做動畫，也可以之後被捲動時拉開、對應白皮書的四大主軸。

**唯一還是點陣圖的是三個單位的 logo**（`assets/org-*.png`，從原始 KV 裁切）。
商標不該重繪，所以維持圖片，用白色膠囊承載它們的白底。

原始的 `assets/kv.jpg` 留著備份，但網頁已經不引用它了。

## 之後要加動畫的話

寫在 [js/animations.js](js/animations.js)，檔案裡已經留好掛點與三種方案的範例程式碼：

- **CSS 捲動驅動動畫**（`animation-timeline: view()`）— 不需函式庫，效能最好，適合單純的進場效果
- **GSAP + ScrollTrigger** — 複雜時間軸、釘住區塊、分鏡式敘事
- **Lottie** — 設計師從 After Effects 輸出的向量動畫
- **D3 / ECharts** — 白皮書的風險地圖與統計圖表，資料放 `assets/data/*.json` 即可

效能守則也寫在該檔案開頭：只動 transform 和 opacity、捲動計算走 requestAnimationFrame、記得尊重 reduced-motion。

---

## 待替換的內容

目前頁面文案是設計稿用的示意內容，正式上線前請逐項確認。完整清單見 [ARCHITECTURE.md](ARCHITECTURE.md) 第 6 節。
