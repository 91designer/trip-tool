// -------------------------------------------------------------
// ⚙️ 設定 (SETTINGS ONLY) — 只放設定值，行程內容請看 js/data/trip.js
// -------------------------------------------------------------

// Google 試算表 / Drive 連結 (使用者在畫面上修改後會存進 localStorage)
const DEFAULT_DRIVE_FOLDER_URL = 'https://drive.google.com/drive/folders/1MZkiA956v0goxCa7Zu4HzP1EfZZ1yKeW?usp=drive_link';

const DEFAULT_SHEET_ID = '1FDs9cPR0WjZv_HitON78zJS_dKNHzN46jrRtpV13ldQ';
let googleSheetId = DEFAULT_SHEET_ID;
let googleAppsScriptUrl = '';
let googleDriveFolderUrl = DEFAULT_DRIVE_FOLDER_URL;

// 景點類別對應的圖示
const CATEGORY_ICONS = {
    shrine: '⛩️',
    matcha: '🍵',
    food: '🥩',
    view: '📷',
    park: '🎡',
    shopping: '🛍️'
};

// 景點沒有圖片 (或圖片載入失敗) 時使用的備用圖
const FALLBACK_PLACE_IMG = 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=400&q=80';

// localStorage 使用的 key
const STORAGE_KEYS = {
    places: 'tokyo_quest_places',
    itinerary: 'tokyo_quest_itinerary',
    wishlist: 'tokyo_quest_wishlist',
    flightHotel: 'tokyo_quest_flight_hotel',
    tripConfig: 'tokyo_quest_trip_config',
    shoppingList: 'tokyo_quest_shopping_list',
    sheetId: 'tokyo_quest_sheet_id',
    appsScriptUrl: 'tokyo_quest_apps_script_url',
    driveFolderUrl: 'tokyo_quest_drive_folder_url',
    version: 'tokyo_quest_version',
    budget: 'tokyo_quest_budget',
    startupChosen: 'tokyo_quest_startup_chosen',
    // 使用者對第三方服務 (TinyURL / 試算表 CORS 代理) 的同意記錄，見 js/privacy.js
    consent: 'tokyo_quest_consent'
};
