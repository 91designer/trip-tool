# 東京冒險攻略手冊 (Tokyo RPG Quest Strategy Guide)

東京 6 日自由行的互動式行程手冊：像素 RPG 風格、Leaflet 動態路線地圖 (圖釘過近會自動群集)、Google 試算表同步、記帳與匯率試算、行程分享、8-bit 背景音樂。

- 純靜態網站：**HTML + CSS + 原生 JavaScript**，沒有 bundler。唯一的 build 步驟是把 Tailwind CSS 編譯成 `css/tailwind.css` (見下方「Tailwind CSS 編譯」)，編譯結果會一起提交，所以部署時不需要任何 build。
- 地圖使用 Leaflet + Leaflet.markercluster (圖釘群集) + MapLibre GL (OpenFreeMap 深色底圖)，三者與其授權檔都放在 `vendor/` 由本站自己提供 (版本固定，見「地圖函式庫」)；圖示 Font Awesome 由 cdnjs 載入並固定版本。
- 由 GitHub Pages 直接從 `main` 分支提供服務，推上 `main` 就是上線，所以請用分支與 Pull Request 修改。

## 本機預覽

在專案根目錄啟動任何靜態伺服器即可，例如：

```bash
python3 -m http.server 8000
# 然後開啟 http://localhost:8000/
```

> 不要直接用 `file://` 開啟：瀏覽器對本機檔案的限制會讓部分功能 (例如試算表同步) 無法運作。

## Tailwind CSS 編譯

樣式的 Tailwind 部分不再使用 `cdn.tailwindcss.com` (Play CDN)，改成預先編譯 (Tailwind **3.4.17**，與先前 CDN 版本相同、沒有自訂主題，畫面一致)：

```bash
npm ci               # 只需要第一次
npm run build:css    # 掃描 index.html 與 js/**/*.js 的 class，輸出 css/tailwind.css
```

- **新增或修改 HTML / JS 裡的 Tailwind class 之後，請重新執行 `npm run build:css` 並提交 `css/tailwind.css`**，否則新 class 不會有樣式。
- `css/tailwind.css` 必須在 `index.html` 裡放在 `styles.css`、`budget.css` **之後**，這樣覆蓋順序才和原本的 CDN 版相同。
- `node_modules/` 不提交 (見 `.gitignore`)。

## 檔案結構

```
index.html                        頁面骨架 (所有按鈕、視窗的 HTML)，並依序載入下方腳本
tokyo_rpg_quest_strategy_guide.html  舊網址的轉址頁 (保留舊分享連結，會導向 index.html)
src/
  tailwind.css                    Tailwind 的輸入檔 (只有三行 @tailwind 指令)
css/
  tailwind.css                    ★ 編譯產物 (由 npm run build:css 產生，請勿手改)
  styles.css                      主要樣式：像素風外框/按鈕、字型、地圖彈窗、手機版調整、無障礙 (焦點框、對比、減少動態)
  budget.css                      記帳與速算盤的樣式
vendor/                           ★ 地圖函式庫 (Leaflet、markercluster、MapLibre GL、maplibre-gl-leaflet) 與授權檔；由 npm run vendor 產生，請勿手改
scripts/
  vendor.mjs                      把 node_modules 裡鎖定版本的函式庫複製到 vendor/
js/
  config.js                       設定值：Google 試算表 ID、Drive 資料夾、類別圖示、localStorage key
  data/
    trip.js                       ★ 行程資料：景點、每日標題、支線任務、機票住宿、採購清單、預設記帳
    tokyo-spots.js                地區關鍵字 ➔ 座標對照表 (試算表沒填座標時使用；對不到就留空，不會上地圖)
  state.js                        執行時狀態 (window.itinerary 等) 與「內建範本預設值」工廠函式
  utils.js                        共用小工具 (XSS 跳脫 escapeHtml / safeHttpUrl / sanitizePlace、Google Maps 網址、視窗開關與焦點管理、減少動態判斷)
  dialogs.js                      通用確認 / 提示對話框 askDialog()、showNotice() (多個對話框會排隊)；舊的 showCustomAlert() / closeCustomAlert() 是它的薄包裝
  privacy.js                      隱私與使用說明、第三方服務同意 (TinyURL / 試算表代理)、清除本機全部資料
  audio.js                        Web Audio：8-bit 背景音樂與按鈕音效
  storage.js                      localStorage 存取、版本檢查、還原預設、匯出 JSON
  sheets/
    sync.js                       Google 試算表抓取 (JSONP 優先；CORS 代理備援需使用者同意)
    parser.js                     試算表/CSV 解析、欄位辨識、與現有景點整合
    settings.js                   「試算表設定」視窗、Drive 資料夾連結、手動貼上 CSV
  map.js                          Leaflet 地圖 + OpenFreeMap 底圖 (MapLibre GL)、圖釘群集、路線連線、定位
  ui/
    common.js                     景點名稱過濾、每日標題、捲動
    places.js                     素材庫 (景點清單、類別篩選、搜尋)
    itinerary.js                  日期分頁、主線行程、拖曳排序、加入/移除景點
    add-place.js                  「發現新景點」視窗、貼網址帶入 (只讀取網址文字，不會連到 Google Maps / Instagram)
    sidequests.js                 支線任務清單與採購/代購清單
    startup.js                    首次開啟時的「載入預設行程 / 自訂行程」視窗
    flight-hotel.js               機票與住宿橫幅與編輯視窗
    help.js                       操作說明視窗
  budget.js                       記帳資料、匯率、統計與記帳視窗
  budget-export.js                記帳匯出 CSV、複製文字清單
  calculator.js                   鍊金術士速算盤 (日幣試算)
  share.js                        分享：短網址 (TinyURL，需使用者同意)、資料快照連結、文字版行程、載入分享連結
  main.js                         啟動流程 (initApp)
```

### 腳本載入順序

所有腳本都是一般 (非 module) 的 `<script defer>`，彼此透過全域函式與變數溝通，所以**順序有依賴關係**：

1. 設定與資料：`config.js` ➔ `data/*` ➔ `state.js` ➔ `utils.js` ➔ `dialogs.js` ➔ `privacy.js`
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
- 例外：移除舊版預設採購清單 (含真實人名) 時**刻意沒有**改版本號 (改了會洗掉所有人的行程與備註)，而是用 `LEGACY_DEFAULT_SHOPPING_IDS` 與 `scrubLegacyDefaultExpenseTitles()` 在載入時只清掉舊預設項目。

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
2. **CORS 代理備援**：改抓 `.../export?format=csv`，依序嘗試 `api.allorigins.win`、`corsproxy.io`。這會把試算表編號與內容交給第三方，所以**必須先經過使用者同意** (`js/privacy.js`)；背景自動同步不會跳出詢問，也就不會使用代理。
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
- **座標**：優先取該列中 30 ~ 40 的數字當緯度、130 ~ 145 的數字當經度；沒有的話用 `js/data/tokyo-spots.js` 的地區關鍵字推算；再沒有就**留空 (null)**：景點仍在素材庫與行程裡 (清單上會標示「尚無座標」)，只是不會出現在地圖上，同步 / 匯入的成功訊息也會告訴你有幾筆沒座標。
- **圖片**：Google Drive 連結會自動轉成可直接顯示的網址；沒有圖片就用備用圖。

### 同步後如何與現有資料整合

- 名稱相同 (忽略符號、大小寫與 emoji；較長名稱可互相包含) 的景點視為同一個：**只更新** 副標、說明、座標，其餘保留；新的景點加到素材庫最前面，並自動去除重複。
- 主線行程目前**完全是空的**時，才會把試算表的天數安排帶進行程；否則只用試算表更新行程中同名景點的副標、說明與座標，**不會改變你已排好的順序**。
- 整合完成後會存進 localStorage 並重繪素材庫、行程與地圖。

### 手動貼上 CSV

⚙️ 設定視窗可直接貼上試算表內容 (CSV 或從試算表複製的表格)，解析與整合規則和線上同步完全相同。

## 資料儲存 (localStorage)

所有 key 定義在 `js/config.js` 的 `STORAGE_KEYS`，包含景點、行程、支線任務、機票住宿、旅程設定、採購清單、試算表 ID/網址、記帳資料，以及是否已看過首次開啟視窗。
「重置範本」按鈕 (需確認) 會還原成 `js/data/trip.js` 內建的東京 6 日範本行程；「存檔」按鈕會匯出景點、行程與支線任務的 JSON 備份 (目前沒有匯入功能，也不含記帳與採購清單)。
「清除本機全部資料」(頁尾與隱私視窗，需確認) 會刪除所有 `tokyo_quest_` 開頭的 key 並重新載入。
使用者對第三方服務的同意記錄存在 `tokyo_quest_consent`，可在「隱私與使用說明」撤回。

## 外部服務與版本

| 項目 | 來源 / 版本 |
| --- | --- |
| Tailwind CSS | 本機編譯 `css/tailwind.css` (3.4.17，見上方「Tailwind CSS 編譯」) |
| Leaflet | 自家主機 `vendor/leaflet/` (`1.9.4`，BSD-2-Clause) |
| Leaflet.markercluster | 自家主機 `vendor/markercluster/` (`1.5.3`，MIT)：距離太近的圖釘合併成帶數字的圓圈 |
| MapLibre GL JS | 自家主機 `vendor/maplibre-gl/` (`5.24.1`，BSD-3-Clause)：繪製向量底圖，需要瀏覽器支援 WebGL |
| @maplibre/maplibre-gl-leaflet | 自家主機 `vendor/maplibre-gl-leaflet/` (`0.1.4`，ISC)：把 MapLibre 圖層放進 Leaflet |
| Font Awesome | cdnjs `6.4.0` |
| 字型 | Google Fonts：**DotGothic16**（標題、分頁標籤、按鈕、數字）與 **Noto Sans TC** 400/700（內文、行程/景點說明、備註）。地圖圖釘編號用 Noto Sans TC Bold，因像素字在橙色圓底上太細。 |
| 地圖底圖 | [OpenFreeMap](https://openfreemap.org) 深色樣式 `https://tiles.openfreemap.org/styles/dark` (免費、不需帳號或金鑰；資料 © OpenMapTiles、OpenStreetMap 貢獻者；由捐款維運，沒有服務等級保證) |
| 即時匯率 | `api.exchangerate-api.com` |
| 短網址 | `tinyurl.com`：**需使用者同意**；不同意或失敗時使用完整網址 |
| 試算表備援代理 | `api.allorigins.win`、`corsproxy.io`：**需使用者同意** |

### 地圖函式庫 (vendor/)

地圖相關程式放在 `vendor/` 一起提交，不經過第三方 CDN；版本鎖定在 `package.json` / `package-lock.json`，每個函式庫的授權檔都在各自資料夾裡。
升級時：修改 `package.json` 版本 ➔ `npm install` ➔ `npm run vendor` (把檔案複製到 `vendor/`，順便移除 sourceMappingURL 註解) ➔ 在手機與電腦上實際檢查地圖 (群集、展開、彈出視窗、鍵盤操作)，並更新 `index.html` 的「隱私與使用說明」授權清單。
載入順序固定：Leaflet ➔ Leaflet.markercluster ➔ MapLibre GL ➔ maplibre-gl-leaflet。`js/map.js` 的 `revealMarker()` 用到 markercluster 的內部方法 `_zoomOrSpiderfy`，升級 markercluster 時請一併確認。

## 已知問題

- **OpenFreeMap 沒有服務等級保證**：它是捐款維運的免費服務。若哪天無法使用，地圖底圖會是空白的深色背景，圖釘、路線與群集仍可使用；屆時需要換底圖樣式網址 (`js/map.js` 的 `BASEMAP_STYLE_URL`)。瀏覽器不支援 WebGL 時同樣只顯示圖釘，並在地圖上說明。
- **舊版隨機座標**：過去版本把沒有座標的景點隨機放在東京車站附近，這些座標已存在使用者瀏覽器裡，程式無法分辨哪些是隨機的；需要的話請用「重置範本」或重新同步試算表 (試算表裡有座標的列會更新)。
- 還沒有加內容安全政策 (CSP)：頁面仍使用 `onclick=` 等行內事件，所以 CSP 需要另外重構。目前的防護是「所有外來文字都先跳脫」(`js/utils.js` 的 `escapeHtml` / `escapeForInlineHandler` / `safeHttpUrl` / `sanitizePlace`)。
- 提示視窗是會擋住畫面的對話框：每次「加入行程」、「儲存」等成功訊息都會跳出，需要按「知道了」；若覺得太吵，之後可改成不擋畫面的小提示 (toast)。

## 隱私、第三方服務與營運者資訊

- 本站沒有後端與帳號，使用者資料只存在瀏覽器 localStorage；沒有分析 / 追蹤程式，本站自己不設定 Cookie。
- 載入網頁會連到 Google Fonts、cdnjs (只有 Font Awesome)、OpenFreeMap (地圖底圖)、Unsplash 等；詳細清單與授權出處寫在頁面上的「隱私與使用說明」 (`index.html` 的 `#privacyModal`)。**新增任何對外連線時，請同步更新那一段說明；若會傳出使用者的內容，還要像 TinyURL 一樣先取得同意。**
- 聯絡信箱：**xu.6001@gmail.com**（頁尾與「隱私與使用說明」都有 mailto 連結）。資料刪除、隱私或其他問題都可寫信到這個信箱。如需更改，請同步更新 `index.html` 的 `#privacyContactSlot`、頁尾、`js/privacy.js` 與本段。

## 無障礙

- 每個視窗都有 `role="dialog"`、`aria-modal`、標題名稱；開啟時焦點移入、Tab 鍵關在視窗內、Esc 可關閉、關閉後焦點回到原按鈕 (`js/utils.js` 的 `showModal` / `hideModal`)。新增視窗請沿用。
- 有「跳到主要內容」連結、一致的鍵盤焦點框、對比 4.5:1 以上的文字色、至少 24×24px 的點擊目標、`prefers-reduced-motion` 支援。
- 純圖示按鈕需加 `aria-label`；表單欄位需有 `<label for>` 或 `aria-label`。
