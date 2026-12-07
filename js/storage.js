// -------------------------------------------------------------
// 💾 DATA STORAGE (localStorage) & RESTORE HELPERS
// -------------------------------------------------------------

// ⚠️ 修改 js/data/trip.js 的預設行程後，請一併更新這個版本號，
// 讓使用者的瀏覽器重新載入最新的預設資料。
const CURRENT_DATA_VERSION = '2026-09-08-v39-add-in-app-strategy-guide-manual';

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEYS.places, JSON.stringify(window.placesDatabase));
        localStorage.setItem(STORAGE_KEYS.itinerary, JSON.stringify(window.itinerary));
        localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(window.wishlist));
        localStorage.setItem(STORAGE_KEYS.flightHotel, JSON.stringify(window.flightHotelInfo));
        localStorage.setItem(STORAGE_KEYS.tripConfig, JSON.stringify(window.tripConfig));
        localStorage.setItem(STORAGE_KEYS.shoppingList, JSON.stringify(window.shoppingList));
        localStorage.setItem(STORAGE_KEYS.sheetId, googleSheetId);
        localStorage.setItem(STORAGE_KEYS.appsScriptUrl, googleAppsScriptUrl);
        localStorage.setItem(STORAGE_KEYS.driveFolderUrl, googleDriveFolderUrl);
        localStorage.setItem(STORAGE_KEYS.version, CURRENT_DATA_VERSION);
    } catch(e){}
}

// 讀取已儲存的 JSON；沒有儲存或解析失敗時，改用 getFallback() 的預設值
function parseSavedJson(raw, getFallback) {
    if (!raw) return getFallback();
    try {
        return JSON.parse(raw);
    } catch(e) {
        return getFallback();
    }
}

function loadSavedState() {
    try {
        const savedVersion = localStorage.getItem(STORAGE_KEYS.version);
        if (savedVersion !== CURRENT_DATA_VERSION) {
            resetStateToOfficialDefaults();
            saveData();
            return;
        }

        const savedPlaces = localStorage.getItem(STORAGE_KEYS.places);
        const savedItinerary = localStorage.getItem(STORAGE_KEYS.itinerary);
        const savedWishlist = localStorage.getItem(STORAGE_KEYS.wishlist);
        const savedFlightHotel = localStorage.getItem(STORAGE_KEYS.flightHotel);
        const savedTripConfig = localStorage.getItem(STORAGE_KEYS.tripConfig);
        const savedShoppingList = localStorage.getItem(STORAGE_KEYS.shoppingList);
        const savedSheetId = localStorage.getItem(STORAGE_KEYS.sheetId);
        const savedScriptUrl = localStorage.getItem(STORAGE_KEYS.appsScriptUrl);
        const savedDriveUrl = localStorage.getItem(STORAGE_KEYS.driveFolderUrl);

        // 景點：必須是非空陣列且第一筆有 name，否則回到預設
        const parsedPlaces = parseSavedJson(savedPlaces, () => null);
        window.placesDatabase = (Array.isArray(parsedPlaces) && parsedPlaces.length > 0 && parsedPlaces[0] && parsedPlaces[0].name)
            ? parsedPlaces
            : getOfficialDefaultPlaces();

        // 主線行程：至少要有一個景點，否則回到預設
        const parsedItinerary = parseSavedJson(savedItinerary, () => null);
        const itineraryCount = (parsedItinerary && typeof parsedItinerary === 'object')
            ? Object.values(parsedItinerary).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0)
            : 0;
        window.itinerary = itineraryCount > 0 ? parsedItinerary : getOfficialDefaultItinerary();

        // 支線任務：解析失敗會丟出錯誤，由最外層 catch 還原成全部預設值
        if (savedWishlist) {
            const parsedWish = JSON.parse(savedWishlist);
            window.wishlist = (Array.isArray(parsedWish) && parsedWish.length > 0) ? parsedWish : getOfficialDefaultWishlist();
        } else {
            window.wishlist = getOfficialDefaultWishlist();
        }

        window.flightHotelInfo = parseSavedJson(savedFlightHotel, getOfficialDefaultFlightHotelInfo);
        window.tripConfig = parseSavedJson(savedTripConfig, getOfficialDefaultTripConfig);
        window.shoppingList = parseSavedJson(savedShoppingList, getOfficialDefaultShoppingList);
        // 舊版預設採購清單含有真實人名：把還留在使用者瀏覽器裡的「舊預設項目」移除 (使用者自己新增的項目不動)
        if (Array.isArray(window.shoppingList)) {
            const before = window.shoppingList.length;
            window.shoppingList = window.shoppingList.filter(item => !(item && LEGACY_DEFAULT_SHOPPING_IDS.includes(item.id)));
            if (window.shoppingList.length !== before) saveData();
        } else {
            window.shoppingList = getOfficialDefaultShoppingList();
        }

        if (savedSheetId) googleSheetId = savedSheetId;
        if (savedScriptUrl) googleAppsScriptUrl = savedScriptUrl;
        if (savedDriveUrl) googleDriveFolderUrl = savedDriveUrl;
    } catch(e) {
        console.warn("Error restoring state, loading official defaults:", e);
        resetStateToOfficialDefaults();
    }
}

function restoreDefaultData() {
    resetStateToOfficialDefaults();
    saveData();
    if (typeof filterCategory === 'function') filterCategory('all');
    if (typeof renderPlaces === 'function') renderPlaces();
    if (typeof renderItinerary === 'function') renderItinerary();
    if (typeof renderWishlist === 'function') renderWishlist();
    if (typeof renderMapMarkers === 'function') renderMapMarkers();
    if (typeof closeSheetSettingsModal === 'function') closeSheetSettingsModal();
    if (typeof playSfx === 'function') playSfx('fanfare');
    if (typeof showCustomAlert === 'function') {
        showCustomAlert('已恢復為內建的東京 6 日範本行程與景點。', '↺');
    }
}

function exportDataJSON() {
    const data = { places: window.placesDatabase, itinerary: window.itinerary, wishlist: window.wishlist };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tokyo_quest_backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    playSfx('fanfare');
    showCustomAlert('手冊進度 JSON 備份檔已成功匯出！', '💾');
}
