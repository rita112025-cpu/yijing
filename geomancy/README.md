# 西洋地占

純前端工具，用瀏覽器開啟 `index.html` 就能用，不需安裝或建置。

| 檔案 | 內容 |
|---|---|
| `index.html`、`style.css`、`app.js` | 畫面、點沙、紀錄 |
| `engine.js` | 起盤、推算、規則判讀、給 AI 的文字 |
| `figures.js` | 十六圖形：點法、傳統歸屬、自撰白話 |
| `tests/run-tests.js` | `node tests/run-tests.js`，不需安裝套件 |
| `tests/dom.mjs` | 整頁操作，需要 jsdom |

## 依據

- 排法：Princeton「Geomancy Step-by-Step」、Digital Ambler 2020-05-08〈How to Construct the Shield Chart〉。調和＝裁判＋母一。
- 點法：serenapowers.com 的圖形表、維基百科 Geomantic figures。
- 行星與元素：Agrippa《Of Geomancy》1655 年 Turner 英譯；元素採書中所記的通行分法。Greer 等現代作者把 Rubeus、Laetitia 的元素對調，沒有混用。
- 進入／離開／兩可：Princeton 圖形表。該表的男孩、女孩名稱與多數來源對調，這裡以 Puer＝1121（火星）、Puella＝1211（金星）為準。
- 四組背景：John Michael Greer 的讀法，經 Digital Ambler 2015-03-21 轉述，沒有看到原書。
- 關鍵詞、解讀、「助力較多／看怎麼用／需要多留意」分類都是本站自撰。

## 限制

- 沒有做占星十二宮排法。
- 紀錄只在瀏覽器的 localStorage，預設不存問題。
- 象徵性詮釋，目前無法用科學方法驗證。
