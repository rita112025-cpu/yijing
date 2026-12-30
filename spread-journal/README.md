# 牌陣紀錄

一頁純前端的牌陣日誌。記下 Thoth 塔羅或雷諾曼的牌陣、解讀與行動建議，事後回來填驗證狀態和結果。屬象徵性詮釋與文化參考，非事實或預測。本頁不抽牌，只做紀錄。

全部寫在 `index.html`，沒有外部資源。

## 牌陣

- Thoth 塔羅（不使用逆位）：單張、三張、五張十字（順序為中央、左、右、上、下）
- 雷諾曼：三張線性、五張線性、3x3 九宮格

牌名建議是選用的，也可以自己寫。

## 紀錄

存在瀏覽器本機的 `spread-journal`，不會上傳；還沒儲存的表單存在 `spread-journal.draft`。匯出的 JSON 是同一個格式，另加 `exportedAt`。欄位說明在 `index.html` 開頭的註解。

- `version` 目前是 1。日後改格式要一併提高，舊版頁面看到較新的版本會拒絕寫入。
- `status`：`pending` 待驗證、`missed` 未應驗、`partial` 部分應驗、`confirmed` 已應驗。
- 內容損壞時不覆寫，由頁面自己處理：先讓人下載或複製原文，再另存到 `spread-journal.damaged.時間`。因為紀錄外層帶有版本編號，所以沒有使用 `data/record-guard.js`。

## 測試

在主站資料夾執行 `node spread-journal/tests/run-tests.js`，免安裝套件。
