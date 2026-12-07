# 東京冒險攻略手冊 (Tokyo RPG Quest Strategy Guide)

東京 6 日自由行的互動式行程手冊：像素 RPG 風格、Leaflet 動態路線地圖、Google 試算表同步、記帳與匯率試算、行程分享、8-bit 背景音樂。

- 純靜態網站：**HTML + CSS + 原生 JavaScript**，沒有 bundler、沒有 build 步驟。
- 樣式使用 Tailwind CSS (CDN)，地圖使用 Leaflet，圖示使用 Font Awesome，皆由 CDN 載入並**固定版本**。
- 由 GitHub Pages 直接從 `main` 分支提供服務，推上 `main` 就是上線，所以請用分支與 Pull Request 修改。

## 本機預覽

在專案根目錄啟動任何靜態伺服器即可，例如：

```bash
python3 -m http.server 8000
# 然後開啟 http://localhost:8000/
```

> 不要直接用 `file://` 開啟：瀏覽器對本機檔案的限制會讓部分功能 (例如試算表同步) 無法運作。

## 檔案結構

```
index.html                        頁面骨架 (所有按鈕、視窗的 HTML)，並依序載入下方腳本
tokyo_rpg_quest_strategy_guide.html  舊網址的轉址頁 (保留舊分享連結，會導向 index.html)
css/
  styles.css                      主要樣式：像素風外框/按鈕、字型、地圖彈窗、手機版調整
  budget.css                      記帳與速算盤的樣式
js/
  config.js                       設定值：Google 試算表 ID、Drive 資料夾、類別圖示、localStorage key
  data/
    trip.js                       ★ 行程資料：景點、每日標題、支線任務、機票住宿、採購清單、預設記帳
    tokyo-spots.js                地區關鍵字 ➔ 座標對照表 (試算表沒填座標時使用)
  state.js                        執行時狀態 (window.itinerary 等) 與「官方預設值」工廠函式
  utils.js                        共用小工具 (跳脫字元、Google Maps 網址、開關視窗...)
  audio.js                        Web Audio：8-bit 背景音樂與按鈕音效
  storage.js                      localStorage 存取、版本檢查、還原預設、匯出 JSON
  sheets/
    sync.js                       Google 試算表抓取 (JSONP 優先、CORS 代理備援)
    parser.js                     試算表/CSV 解析、欄位辨識、與現有景點整合
    settings.js                   「試算表設定」視窗、Drive 資料夾連結、手動貼上 CSV
  map.js                          Leaflet 地圖、路線連線、景點標記、定位
  ui/
    common.js                     景點名稱過濾、每日標題、捲動
    places.js                     素材庫 (景點清單、類別篩選、搜尋)
    itinerary.js                  日期分頁、主線行程、拖曳排序、加入/移除景點
    add-place.js                  「發現新景點」視窗、貼網址自動帶入 (Google Maps / Instagram)
    sidequests.js                 支線任務清單與採購/代購清單
    startup.js                    首次開啟時的「載入預設行程 / 自訂行程」視窗
    flight-hotel.js               機票與住宿橫幅與編輯視窗
    help.js                       操作說明視窗
  budget.js                       記帳資料、匯率、統計與記帳視窗
  budget-export.js                記帳匯出 CSV、複製文字清單
  calculator.js                   鍊金術士速算盤 (日幣試算)
  share.js                        分享：短網址、資料快照連結、文字版行程、載入分享連結
  main.js                         啟動流程 (initApp)
```

### 腳本載入順序

所有腳本都是一般 (非 module) 的 `<script defer>`，彼此透過全域函式與變數溝通，所以**順序有依賴關係**：

1. 設定與資料：`config.js` ➔ `data/*` ➔ `state.js` ➔ `utils.js`
2. 核心功能：`audio.js`、`storage.js`、`sheets/*`、`map.js`
3. 畫面：`ui/*`
4. 記帳、分享與啟動：`budget*.js`、`calculator.js`、`share.js`、`main.js`

新增腳本時，記得同時在 `index.html` 的 `<script>` 清單加上，並放在它所依賴的檔案之後。

## 行程資料要改哪裡？

**所有行程內容都在 [`js/data/trip.js`](js/data/trip.js)**，程式邏輯檔案不需要動：

| 想修改 | 編輯這個變數 |
| --- | --- |
| 景點 (名稱、說明、圖片、經緯度、地圖搜尋字) | `DEFAULT_PLACES` |
| 每天排進主線行程的景點與順序 | `DEFAULT_ITINERARY_IDS` (填 `DEFAULT_PLACES` 的 `id`) |
| 每天的標題 | `DAY_TITLES` |
| 支線任務 (待預約/待購清單) | `DEFAULT_WISHLIST` |
| 機票與住宿資訊 | `DEFAULT_FLIGHT_HOTEL_INFO` |
| 出發日期、總天數 | `DEFAULT_TRIP_CONFIG` |
| 採購/代購清單 | `DEFAULT_SHOPPING_LIST` |
| 預設記帳明細 | `DEFAULT_BUDGET_EXPENSES` |

其他設定在 [`js/config.js`](js/config.js)：Google 試算表 ID (`googleSheetId`)、Drive 資料夾網址、景點類別圖示 (`CATEGORY_ICONS`)、備用圖片等。

### ⚠️ 修改預設資料後要更新版本號

使用者的行程會存在瀏覽器的 localStorage。為了讓已經開過網站的人也能拿到新的預設行程，
`js/storage.js` 裡有一個 `CURRENT_DATA_VERSION`：

- 瀏覽器儲存的版本與它**不同**時，會捨棄舊的本機資料，重新載入 `js/data/trip.js` 的預設值。
- 所以修改 `trip.js` 之後，請同時改一下 `CURRENT_DATA_VERSION` (例如改成新的日期字串)，否則舊使用者不會看到新內容。
- 反過來，沒有改版本號就不會洗掉使用者自己新增或調整的行程。

## Google 試算表同步怎麼運作

試算表是「景點素材庫」的雲端來源，可以在線上直接編輯，網頁再把內容拉回來。

### 什麼時候會同步

- 開啟頁面約 0.3 秒後，**自動在背景同步一次** (靜默，不彈訊息)。
- 按「試算表同步」按鈕 (手動，成功/失敗都會提示)。
- 在 ⚙️ 設定視窗填入新的試算表網址並儲存。
- 開啟帶有 `?sheet=試算表ID` 的分享連結。
- 首次開啟時選「自訂行程」並填入試算表 ID。

### 抓取流程 (`js/sheets/sync.js`)

1. **JSONP (Google Visualization API)**：動態插入
   `https://docs.google.com/spreadsheets/d/<ID>/gviz/tq?tqx=responseHandler:<callback>`，5 秒內沒回應就視為失敗。
2. **CORS 代理備援**：改抓 `.../export?format=csv`，依序嘗試 `api.allorigins.win`、`corsproxy.io`。
3. 兩種都失敗時，保留現有資料不動；手動同步時會提示並開啟設定視窗，可改用「手動貼上 CSV」。

> 試算表的共用權限必須是「**知道連結的任何人皆可檢視**」，否則抓不到。

### 試算表格式 (`js/sheets/parser.js`)

第一列是表頭，欄位用**關鍵字**辨識 (中英文皆可，順序不拘)：

| 用途 | 辨識的表頭關鍵字 | 範例 |
| --- | --- | --- |
| 代碼 | 代碼、編號、`id`、`code` | `kissa-el` |
| 類別 | 類別、分類、屬性、標籤、`category`、`type`、`tag` | `Anime` |
| 名稱 | 景點、店名、地點、名稱、標題、`title`、項目、`name` | `喫茶エル` |
| 副標 | 時間、地址、`sub`、位置、時段 | `神保町 • 蕾潔打工咖啡廳` |
| 說明 | 描述、`desc`、特色、備註、說明、內容 | |
| 天數 | 天、`day`、日、日程、天數 | `Day 3` / `D3` / `第3天` |
| 圖片 | 圖、`img`、`image`、照片 | 圖片網址或 Drive 連結 |

規則重點：

- **名稱是唯一必要欄位**，找不到有效名稱的列會被跳過；看起來像代碼 (如 `SPOT_123`) 的內容不會被當成名稱。
- **類別** 只看類別欄的文字分類 (`shrine` 神社 / `matcha` 抹茶 / `food` 美食 / `park` 體驗樂園 / `shopping` 購物 / `view` 景點)，不會由店名猜測；沒填就是 `view`。
- **天數** 1 ~ 6：有填天數的景點會放進該天主線行程；類別為購物的景點只放素材庫，不自動排進行程。
- **座標**：優先取該列中 30 ~ 40 的數字當緯度、130 ~ 145 的數字當經度；沒有的話用 `js/data/tokyo-spots.js` 的地區關鍵字推算；再沒有就落在東京車站附近的隨機位置。
- **圖片**：Google Drive 連結會自動轉成可直接顯示的網址；沒有圖片就用備用圖。

### 同步後如何與現有資料整合

- 名稱相同 (忽略符號、大小寫與 emoji；較長名稱可互相包含) 的景點視為同一個：**只更新** 副標、說明、座標，其餘保留；新的景點加到素材庫最前面，並自動去除重複。
- 主線行程目前**完全是空的**時，才會把試算表的天數安排帶進行程；否則只用試算表更新行程中同名景點的副標、說明與座標，**不會改變你已排好的順序**。
- 整合完成後會存進 localStorage 並重繪素材庫、行程與地圖。

### 手動貼上 CSV

⚙️ 設定視窗可直接貼上試算表內容 (CSV 或從試算表複製的表格)，解析與整合規則和線上同步完全相同。

## 資料儲存 (localStorage)

所有 key 定義在 `js/config.js` 的 `STORAGE_KEYS`，包含景點、行程、支線任務、機票住宿、旅程設定、採購清單、試算表 ID/網址、記帳資料，以及是否已看過首次開啟視窗。
「重置預設」按鈕會還原成 `js/data/trip.js` 的預設行程；「存檔」按鈕會匯出 JSON 備份。

## 外部服務與版本

| 項目 | 來源 / 版本 |
| --- | --- |
| Tailwind CSS (Play CDN) | `cdn.tailwindcss.com/3.4.17` |
| Leaflet | cdnjs `1.9.4` |
| Font Awesome | cdnjs `6.4.0` |
| 字型 | Google Fonts：**DotGothic16**（標題、分頁標籤、按鈕、數字）與 **Noto Sans TC** 400/700（內文、行程/景點說明、備註）。地圖圖釘編號用 Noto Sans TC Bold，因像素字在橙色圓底上太細。 |
| 地圖圖磚 | CARTO dark basemap |
| 即時匯率 | `api.exchangerate-api.com` |
| 短網址 | `tinyurl.com` (失敗時退回完整網址) |

升級函式庫時，請把 `index.html` 裡的固定版本號改成新版本，並在手機與電腦上實際檢查畫面。

## 已知問題

- `showCustomAlert()` / `closeCustomAlert()` 在程式中被呼叫，頁面上也有對應的 `#customAlertModal`，但**這兩個函式從未被定義**。
  因此「成功/失敗」提示視窗目前不會出現；部分沒有 `typeof` 檢查的呼叫 (例如把景點加入行程) 會在主控台出現 `ReferenceError`，但功能本身仍會完成。
  本次重構刻意保持這個行為不變，修正方式可另開 PR。
