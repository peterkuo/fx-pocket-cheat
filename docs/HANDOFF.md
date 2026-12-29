# fx-pocket-cheat 交接紀錄

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境

- 產品：**出國血拚匯率速查卡 FX Pocket Cheat**（9 人陪審團公投榜 #087｜財務投資與消費理財，對標 XE Currency / 極簡匯率）。
- 解決痛點：出國血拚離線難用、廣告過多、結帳要一直按計算機且容易忽略海外刷卡手續費與現金回饋差額。
- 80/20 核心：鎖定手動匯率自動生成常用價位雙向速查表（結帳速查＋預算反推），並即時對照刷卡手續費與回饋淨差額；附簡易加減算式快速換算（無 `eval`）、`-8% / -10%` 退稅切換、常用價位釘選、多張旅途卡與 JSON 備份還原。

## 施工前查核與適用條件

- 查核日期：`2026-12-26`
- 規範依據：完整閱讀 `../webapp-kit/AGENTS.md`、`START.md`、`publishing.md`、`languages.md`、`legal.md`、`docs/TASTE.md`（以及 `C:\projects\webApp\AGENTS.md`）。
- 產品歸類：**`(C) 可泛化工具`**（不標記 `data-region`），開箱依瀏覽器語言智慧選取旅途幣別預設。
- 裝置策略：全裝置 RWD（桌機 `1280×800` 雙欄並排、手機 `390×844` 分段單欄切換）。
- 硬體／相容性：純前端靜態網頁，無 40MB+ AI 模型、無 FFmpeg.wasm、無需 COOP/COEP、零外部執行期 CDN，嚴防 iOS Safari 記憶體與自動縮放問題（輸入框字級 ≥ `16px` / `0.95–1.2rem`）。
- 分享動機二分（R053）：本工具具備非個資參數化卡片分享（`?from=&to=&rate=&fee=&cb=&name=`），主卡與「？」說明頁皆提供「分享」複製連結，離線 `file://` 自動退回複製純文字摘要。
- 「？」說明頁底部保留低調統一意見與許願箱連結（`https://peterkuo.github.io/webApps/feedback/?app=fx-pocket-cheat&v=v001&lang=...`），並納入 `offline.html` 精確前綴白名單。

## 預覽編號與 Beta 標記

- `version.js`：`const RELEASE = 'v001';`
- 畫面顯示：`v001 · Beta`（同行附不可點擊純文字 `by TaiOne`）
- 轉正（移除 `Beta`）前必備關卡：通過 5 角色黑盒假人驗貨（Persona QA）。

## 檔案分工、資料保存、版本與快取機制

- `index.html`：語意化 HTML、內聯線條 SVG 圖示、Top-Layer `#toast popover="manual"`（R098）、`<!-- web:head -->` 與 `<!-- web:install -->` 區塊。
- `style.css`：日系極簡紙卡美學（米紙底 `#f5f3ec`、暖白卡 `#fffef9`、森林綠 `#345747`、低彩度陶紅 `#8c4128`）、`tabular-nums` 等寬數字、安全區 `--top-gap`、RTL 完整支援、零 `@import` 與 `url()`。
- `app.js`：多旅途卡 CRUD（兩段式防誤觸刪除）、雙向手動匯率鎖定、手續費與回饋淨差額試算、安全加減算式解析（無 `eval`）、`-8%/-10%` 退稅、價格釘選、分享連結解析、JSON 匯出匯入（schema 驗證防原型污染）。
- `locales.js`：完整 18 語系 UI 翻譯（含 `en`、`zh-TW` 精雕與其餘 16 語系）。
- `site.js`：Service Worker 註冊、手動更新保護（`window.__fxBusy`）、正式站固定路徑 GoatCounter 計數。
- `versions.js` / `download.js` / `sw.js` / `manifest.webmanifest` / `icons/`（由 `tools/icons.mjs` 自製幾何 PNG）。
- `localStorage` 鍵名：`fx-pocket-cheat.language`、`fx-pocket-cheat.state.v1`（損毀 JSON 自動容錯還原預設卡）。

## 單檔離線版、授權與素材來源

- 單檔離線版：`offline.html`（由 `node tools/prepare-preview.mjs` 建置，保留完整 `LICENSE` 與回饋連結白名單，移除 SW / GoatCounter / 歷史版本網路請求，通過 `tools/history.mjs` 隔離檢查）。
- 授權與素材：MIT License（`LICENSE`、`© 2026 TaiOne`），所有圖示與 SVG 均為本專案原創幾何繪製，詳見 `docs/RIGHTS.md`。

## 正式站瀏覽統計

- 端點：`https://taione.goatcounter.com/count`
- 固定路徑：`/fx-pocket-cheat/`（固定標題 `fx-pocket-cheat`）
- 隔離驗證：已通過 `tools/verify.mjs` 模擬測試，排除 `?lang=` / `?from=` 分享參數、片段、本機預覽、離線單檔與非頂層框架。後台收件待 GH 發布後獨立確認。

## 共用測試清單與 GitHub 發布狀態（GH 單線解耦）

- **本機狀態**：已建立獨立 Git 儲存庫（分支 `main`）、完成驗收與首次乾淨提交（待下方命令收尾完成後對齊最新 HEAD），並已登記 Local `catalog.mjs`。
- **GitHub 公開發布**：**待 GH 發布員單線執行**（本對話嚴守解耦規範，未執行 `gh repo create`、未推送遠端、未修改公開 `webApps` 目錄）。
- 預期目的地規格：
  - Repository：`peterkuo/fx-pocket-cheat`（public，branch `main`，Pages source: `main` root `/`）
  - Live URL：`https://peterkuo.github.io/fx-pocket-cheat/`
  - About (EN)：`Offline travel exchange rate cheat sheet with locked manual rates and foreign card fee comparison. Works on mobile, tablet, and desktop.`
  - `data-region`：不加（(C) 可泛化工具）
  - `tools/directory-names.json`：18 語系皆已填妥並通過 `validateDirectoryNames`。
  - 公開清單顯示名稱建議：`FX Pocket Cheat` / `出國血拚匯率速查卡`

## 本機預覽與驗證指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## 已測項目與結果、待實機項目

- **已通過（2026-12-26）**：
  - `node --check` 全部 6 支 JS 檔零語法錯。
  - `node --test tools/verify.mjs`：**19/19 PASS**（含 18 語系欄位完整性、18 語系目錄名稱、離線單檔零外部依賴與回饋連結白名單、SW 快取隔離、GoatCounter 隱私隔離、歷史版本封存器安全檢查、互動控件零孤兒檢查）。
  - `webapp-kit/tools/stability-lint.mjs fx-pocket-cheat`：**0 error(s), 0 warn(s)**。
  - 無頭 Edge（CDP）實測 **10/10 PASS**（0 `console.error` / `pageerror` / HTTP ≥ 400）：
    - 桌機 `1280×800` 與手機 `390×844`：無水平溢位、48 個可見控件全通過 `elementFromPoint` Hit-Test 與觸控尺寸檢查、首屏肉眼視覺截圖驗收完成。
    - 核心流程：雙欄/分段切換、簡易加減算式（`1200 + 500` → `366 TWD`）、`-10%` 退稅（`329 TWD`）、釘選價位、解鎖/修改/重鎖匯率、手續費與回饋淨差額切換（`is-good` + 顯示 `扣回饋後` 欄）、對調幣別、兩段式防誤觸刪除、`localStorage` 重整保存、URL 分享參數解析、損毀 `localStorage` 容錯復原。
    - 極端語系：`de`（德文長字）無溢位、`ar`（阿拉伯文）`dir="rtl"` 無溢位。
    - 離線單檔 `file://offline.html` 實開正常運作、`v001 · Beta` 正確、無 SW / 更新鈕。
- **待實機項目**：
  - iPhone / iPad Safari 與 Android Chrome 實機加入主畫面圖示名稱、頂端安全區清晰度、螢幕鍵盤彈起捲動與手動更新。
  - GH 發布員完成首次建倉、Pages 部署、GoatCounter 線上請求與 `webApps` 公開目錄同步。

## 已知限制與下一步

- 本版為純離線手動匯率版（不自動抓取即時匯率 API），出國前需自行填入預期／換匯匯率。
- 下一步：由常駐窗口「**GH 發布員**」單線排隊執行 `gh repo create peterkuo/fx-pocket-cheat --public`、推送 `main`、啟用 Pages、線上驗收與投遞 `directory-queue`。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T15:15:14.764Z
- **GitHub 儲存庫**：https://github.com/peterkuo/fx-pocket-cheat（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/fx-pocket-cheat/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs fx-pocket-cheat --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 回歸檢查

保留精簡外觀，檢查中心與四向邊緣是否命中同一按鈕。網頁與離線版都須可操作。

## v003 回歸檢查

修正小螢幕放大字體後說明鍵與幣別欄位超出畫面的問題。保留匯率、換算邏輯與常用幣別橫向捲動。
