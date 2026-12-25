# 紫微斗數命盤
- `engine.js`：曆法、安星、四化、運限，只算不畫。`app.js`：畫面、記錄、解盤。`style.css`、`index.html`。
- 測試：`node tests/run-tests.js`（免套件）；`REF=<裝了 iztro、fortel-ziweidoushu 的資料夾> node tests/compare-iztro.js 1200 0 4`、`node tests/compare-fortel.js`；`node tests/calendar-icu.js`。
- 盤例一律用虛構生辰。
- 在 Claude 以外開啟時，記錄只存在該瀏覽器的 localStorage，解盤請用「複製盤面與提示詞」貼到 Claude 對話。
