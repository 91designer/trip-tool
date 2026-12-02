// -------------------------------------------------------------
// 🧰 共用小工具 (SHARED HELPERS)
// -------------------------------------------------------------

// 產生可安全放進 onclick="fn('...')" 單引號字串的 id
function escapeForInlineHandler(id) {
    return String(id).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// 放進 HTML 屬性 value="..." 前，跳脫雙引號
function escapeAttr(str) {
    return String(str).replace(/"/g, '&quot;');
}

// 目前行程總天數 (預設 6 天)
function getTotalDays() {
    return (window.tripConfig && window.tripConfig.totalDays) ? window.tripConfig.totalDays : 6;
}

// 景點類別對應的圖示 (找不到類別時顯示 📍)
function getCategoryIcon(category) {
    return (CATEGORY_ICONS && CATEGORY_ICONS[category]) ? CATEGORY_ICONS[category] : '📍';
}

// 景點的 Google Maps 導航網址
function getGoogleMapsUrl(place) {
    if (!place) return 'https://www.google.com/maps';
    const query = place.mapQuery || `${place.name} ${place.sub || ''}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

// 彈出視窗 (modal) 顯示 / 隱藏：以 id 操作，找不到元素就什麼都不做
function showModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('hidden');
}

function hideModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('hidden');
}
