# 八字命盤

純前端排盤工具，開 `index.html` 就能用，不需安裝或建置。

| 檔案 | 內容 |
|---|---|
| `index.html`、`style.css`、`app.js` | 畫面、記錄、解盤指令 |
| `engine.js` | 全部排盤計算 |
| `data.js` | 1899–2201 年十二節時刻、農曆 1900–2100 年月份表 |
| `tests/compare.js` | 和 lunar-javascript、tyme4ts、cantian-tymext 三個獨立套件比對 |
| `tests/browser.mjs` | 瀏覽器自動測試（假的帳號與 Claude 介面） |

規則取捨、資料來源與限制寫在頁面的「說明」。測試只用虛構或亂數生日。

## 記錄與解盤

在 Claude 以外開啟時，記錄只存在該瀏覽器的 localStorage，解盤請用「複製解盤指令」貼到 Claude 對話。

## 來源

節氣時刻以 Swiss Ephemeris 計算後存成資料表，本頁不含其程式。農曆月份與香港天文台公曆農曆對照表一致。
