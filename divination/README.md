# 易經占卜

純前端工具，用瀏覽器開啟 `index.html` 就能用，不需安裝或建置。金錢卦、梅花易數、時間取卦三套分開計算。

| 檔案 | 內容 |
|---|---|
| `index.html`、`style.css`、`app.js` | 畫面、紀錄、給 AI 的內容 |
| `engine.js` | 全部計算與規則整理 |
| `data/yijing-data.js` | 六十四卦與卦爻辭、1980–2081 年十二節時刻、農曆月大小 |
| `data/t2s.js` | 繁轉簡單字對照（由 OpenCC 產生） |
| `tests/run-tests.js` | `node tests/run-tests.js`，不需安裝套件 |

## 來源

- 卦辭、爻辭：[Kanripo《周易》KR1a0001](https://github.com/kanripo/KR1a0001)。文字是公有領域古籍，標點依該電子本。
- 節氣、朔日：以 Swiss Ephemeris 計算後存成資料表，本頁不含其程式。
- 核對用資料（在 `tests/fixtures/`）：npm `liuyao`、PyPI `najia` 的資料表，npm `lunar-javascript` 的曆法結果。三者都是 MIT 授權。

## 紀錄存在哪裡

在 Claude 頁面內開啟時存進使用者自己的帳號；放在其他網站或直接開檔案時，只存在該瀏覽器的 localStorage。按下儲存才會留下紀錄。姓名、生辰、住處不會存。

## 限制

- 曆法涵蓋 1980 到 2080 年，一律用台灣時間。
- 加減分是本程式的整理方式，不是古籍原有的分數，也不是機率。
- 占卜屬象徵性詮釋，無法用科學方法驗證，不能取代醫療、投資、法律的專業意見。
