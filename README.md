# 2026 氣候變遷與健康調適白皮書發布會 活動網站

**測試網址**：https://yasminecheng-advantech.github.io/climate-health-2026/

純靜態網站，沒有後端、沒有建置工具、沒有 npm 相依套件。
主辦：保誠公益基金｜協辦：瀚亞投資、保誠人壽｜媒體協辦：今周刊｜指導：國立臺灣師範大學

> ⚠️ 目前頁面內容為設計稿示意，日期、講者、統計數字**皆未定案**。
> `index.html` 已加上 `<meta name="robots" content="noindex, nofollow">` 擋搜尋引擎收錄，
> 正式上線前記得移除。

---

## 檔案結構

```
btnet_web/
├── index.html          活動主頁（單頁式）
├── digital.html        白皮書數位專區（主張、三大關鍵密碼、Ch1 路徑、Ch2 冬天高峰＋六都地圖、Ch3 知道≠做到）
├── privacy.html        隱私權與 Cookie 說明
├── 404.html            找不到頁面（樣式內嵌，不依賴外部 CSS）
├── .nojekyll           告訴 GitHub Pages 不要跑 Jekyll 處理
├── css/
│   ├── style.css       全站樣式，設計 token 集中在 :root
│   ├── hero.css        主視覺的圖層、遮罩與動畫（兩頁共用）
│   └── digital.css     數位專區專用樣式，class 一律 dz- 開頭
├── js/
│   ├── main.js         導覽、卡片展開、數字動畫、加入行事曆
│   ├── animations.js   圖層視差、隨機加號、動畫暫停控制（兩頁共用）
│   └── digital.js      數位專區的導覽、翻字卡、各章互動；六都文案在檔案開頭的 CITIES
├── assets/
│   ├── org-*.png       四個單位的 logo（設計提供的透明 PNG）
│   ├── fx-*.png        雲＋閃電、漩渦的去背素材
│   ├── kv.jpg          主視覺插畫（去背與裁切由 CSS 遮罩處理）
│   ├── kv-title-*.png  數位專區主標的兩行字圖（從 KV 原稿解出的透明底，tools/cut-kv-assets.py 產生）
│   ├── logo-prulife.png 數位專區導覽列的保誠人壽 logo（透明底，同一支工具產生）
│   ├── speaker-1~4.jpg 講者照片（尚未提供，載入失敗會顯示 Coming soon）
│   └── whitepaper.pdf  白皮書全文（尚未提供）
├── tools/
│   ├── build-single.py   打包成可直接雙擊開啟的 preview.html
│   ├── build-artifact.py 打包成發布私人預覽連結用的 artifact-preview.html
│   ├── build-map.py      重新產生 digital.html 裡的台灣縣市輪廓（g0v twgeojson）
│   └── cut-kv-assets.py  從設計原稿裁出主標字圖與 logo（用法見下方）
├── 底圖.jpg            原始主視覺（保留備份，網頁實際引用 assets/kv.jpg）
├── README.md           本文件
└── ARCHITECTURE.md     技術架構規劃
```

`preview.html` 與 `artifact-preview.html` 都是打包產生的，已列在 `.gitignore`，不進版控。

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

會產生 `preview.html`（約 490KB），CSS、JS、主視覺全部內嵌在裡面。用 Email、Teams、LINE 傳給對方，**雙擊就能開，不需要伺服器也不需要解壓縮**。

適合企業環境——很多公司的防火牆會擋外部託管服務，但收附件沒問題。

改完內容記得重跑一次指令，`preview.html` 不會自己更新。這個檔案已加進 `.gitignore`，不進版控。

另外有一支 `python tools/build-artifact.py`，產生的 `artifact-preview.html` 是給「發私人預覽連結」用的：
剝掉 `<html>`／`<head>` 外殼、拿掉還指向 example.com 的 canonical 與 og 標籤，並在畫面上加一個
「設計稿預覽」浮水印，避免對方誤以為內容已定案。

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
| 圖層視差 | 主視覺 | 四個圖層依深度用不同幅度回應滑鼠與捲動 |
| 心跳 | 插畫整層 | lub-dub 雙拍縮放，不是均勻呼吸 |
| 雨 | 心形左上 | 8 條斜線，長短、速度、時間各不相同 |
| 閃電 | 心形左上 | 設計提供的雲＋閃電素材，不規則閃兩下 |
| 漩渦 | 心形右上 | 設計提供的漩渦素材半透明疊上旋轉，圓形遮罩收邊 |
| 緞帶延伸 | 右上 | 向量接續 + 白色光帶流過 |
| 山丘 | 背景 | 三層不同速度水平推移，遠慢近快 |
| 心電圖 | 兩行標題之間 | 發亮的波形沿線跑 |
| 隨機加號 | 整個舞台 | 位置、大小、顏色、間隔全隨機生成後消失 |
| 進場 | logo／標題 | 四個單位與兩行標題依序淡入上移 |

全部都尊重 `prefers-reduced-motion`，使用者若在系統關閉動態效果，動畫會自動停用。

### 數位專區（digital.html）

| 功能 | 位置 | 說明 |
|---|---|---|
| 白皮書專區下拉選單 | 導覽列 | 桌機滑鼠移上去展開 CH1～CH3，手機在漢堡選單裡點一下展開；點了章節自動收起。序言不在選單裡（區塊保留），捲到序言時亮「首頁」，捲到六都地圖時亮 CH2 |
| 翻字卡 | 三大關鍵密碼 | 滑鼠移上去或手機點一下翻面，背面有「看第 N 章」按鈕跳到對應章節 |
| 騎機車出門 | Ch1 暴露跟著你的路徑走 | 機車沿通勤路線騎到辦公室，經過測站時燈號亮起，播完可「再騎一次」 |
| 猜月份 | Ch2 冬天才是高峰 | 先點一個月份猜，長條圖依序長出來揭曉高峰；不點、直接往下捲也會揭曉 |
| 六都地圖 | Ch2 六都互動地圖 | 進場依序上色，點城市切換說明卡與溫度 |
| 捲動三拍 | Ch3 知道≠做到 | 畫面停住，往下捲依序切換「知道／做到／沒空」，下方圓點可直接跳 |

關閉動態效果時，Ch3 改成三張卡片直接排出來（螢幕高度不到 560px 時也是），騎機車改成三站全亮的靜態圖；猜月份照樣可以猜，只是長條直接出現、不播動畫。

### 重做主標字圖與 logo

設計更新 KV 或 logo 時，重跑：

```bash
python tools/cut-kv-assets.py --kv <含標題的 KV 原稿.png> --logo <黑底 logo.png>
```

兩個參數可以只給一個。需要 `numpy` 和 `Pillow`。原稿的版面如果變了（字的位置、顏色），要先改檔案開頭的座標與色彩常數。

---

## 主視覺是怎麼組起來的

圖層由後到前：

```
向量天空 + 三層山丘 → 原始插畫 → 局部動態 → 隨機加號 → 文字與 logo
```

**插畫沿用原設計師的稿子。** 那個海浪漩渦的層層捲曲、緞帶的摺疊明暗、動脈末端的
斜切橢圓，用手寫 SVG path 重畫還原不了，硬畫的結果會比原稿差很多。

所以作法是把原圖**從背景中分離出來**，而不是拿它當底圖：

- `mix-blend-mode: multiply` 讓原圖的淺色背景變透明，露出底下的向量天空
- 兩道 `mask` 取交集：往右在 40%→51% 淡出（裁掉原圖的標題與 logo，那邊改用 HTML
  文字），往下在 82%→97% 淡出（讓原圖底部的波浪交棒給向量山丘）
- 主動脈弓在遮罩邊界會斷掉，用一段向量 path 接著畫出去，起點用透明漸層淡入

分層之後插畫可以自己心跳、自己視差，山丘在後面各自流動，雨、閃電、漩渦由上面的
動態層補上。SVG 圖層共用 `viewBox="0 0 1200 680"`，座標直接對得起來。

**要真正逐元素拆開（雲自己飄、漩渦自己捲、緞帶自己飄），需要原設計的 AI 或 PSD
分層檔。** 結構已經搭好，拿到素材後把 `.hero__art` 換成分層的 `<g>` 就行。

四個單位的 logo（`assets/org-*.png`）用的是設計提供的透明 PNG——商標不該重繪。
排版是標籤在左、logo 在右的水平膠囊，今周刊那顆比例較高，另外用 `.org--tall` 調整。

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

數位專區另外有幾處明確標示「待確認」，等 PM 提供數字後要回頭改：

- **Ch2 長條圖**：12 個月的長條高度是暫放的示意值（不是真實資料），圖下標有「長條高度為示意，正式數據待確認」。數值在 `digital.html` 每根 `.dz-bar` 的 `--v`（0～1）。
- **Ch3 第二拍**：長時間戶外通勤者「減少外出」23.2% 標「待核對」；其他受訪者的同一項顯示「數字待補」。
- **Ch2 註腳**：「去年的白皮書以每月門診資料分析……」那句先用 `hidden` 藏起來，客戶同意後拿掉 `hidden`。
- **Ch3 斷橋三塊橋板**：「今天就做的三件事」區塊還沒做，橋板目前沒有連結。
