# fx-pocket-cheat 專案規則

此為獨立的 GitHub Pages Web App（**出國血拚匯率速查卡 FX Pocket Cheat**，9 人陪審團公投榜 #087）。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案具體例外優先。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes fx-pocket-cheat`，核對收件匣與適用範圍。再按固定順序讀本專案 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（**必先讀完第一、二層，絕不擅改真人原話與憲法**）、`docs/RIGHTS.md` 與 Git 工作區。
- 只有本產品負責窗口可依授權改本產品。使用者說「`收尾`」時依共用庫標準收尾 SOP 完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。
- App 交付內容修改後，第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並重建離線單檔，再跑 `node --test tools/verify.mjs` 與無頭瀏覽器驗證。用 `node tools/preview.mjs` 預覽。
- **新 App 首發 GH 單線解耦**：首版建倉、推送 GitHub、啟用 Pages 與投遞 `directory-queue` 統一由常駐窗口「GH 發布員」單線執行；個別開發對話不執行 `gh repo create` 或修改公開 `webApps` 目錄。

## 專案屬性與分類

- **類別歸屬**：**(C) 可泛化工具**（概念通用，無單一國家法規／格式硬綁定），公開清單**不標記** `data-region`。首次無儲存狀態時，依瀏覽器語言智慧預設對應旅途幣別（繁中／簡中預設 `JPY → TWD`、日文預設 `USD → JPY`、韓文預設 `JPY → KRW`、其他預設 `EUR → USD`）。
- **版號與試作期標記**：`version.js` 維持三位數標準格式 `const RELEASE = 'v001';`，頁首與「？」說明頁目前版本顯示低調純文字 `v001 · Beta`（同行附不可點擊純文字 `by TaiOne`）。轉正（移除 `Beta`）前須先通過 5 角色黑盒假人驗貨（Persona QA）。
- **語系**：完整支援 18 語系 UI 與 `tools/directory-names.json` 18 語系公開目錄名稱。
- **隱私與統計**：零後端、零登入、零廣告、零外部執行期 CDN。僅在正式站 `https://peterkuo.github.io/fx-pocket-cheat/` 頂層連線開啟時向 `https://taione.goatcounter.com/count` 送出一次固定路徑 `/fx-pocket-cheat/` 計數，排除任何網址參數（如分享卡片參數 `?from=...`）、輸入內容、本機預覽與離線單檔。
- **資料保存**：所有旅途卡與語言偏好僅存於本機 `localStorage`（鍵名 `fx-pocket-cheat.state.v1`、`fx-pocket-cheat.language`），並於「？」提供一鍵 JSON 備份／匯入。
