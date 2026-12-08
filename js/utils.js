// -------------------------------------------------------------
// 🧰 共用小工具 (SHARED HELPERS)
// -------------------------------------------------------------

// -------------------------------------------------------------
// 🛡️ 跳脫與網址白名單 (XSS 防護)
// 所有來自使用者、分享連結、試算表 / CSV 的文字，只要要放進 innerHTML 或 HTML 屬性，
// 一律先經過下列函式；純文字請優先用 textContent。
// -------------------------------------------------------------

// 把文字轉成可安全放進 HTML 內容或屬性 (雙引號 / 單引號皆可) 的字串
function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"'`]/g, ch => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[ch]
    ));
}

// 放進 HTML 屬性 value="..." / aria-label="..." 前使用 (與 escapeHtml 相同，保留舊名稱)
function escapeAttr(str) {
    return escapeHtml(str);
}

// 產生可安全放進 onclick="fn('...')" 單引號字串的 id：
// 先做 JavaScript 字串跳脫，再做 HTML 跳脫 (瀏覽器會先解開 HTML 實體才執行 JavaScript，順序不能反)
function escapeForInlineHandler(id) {
    const js = String(id == null ? '' : id)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '\\"')
        .replace(/\r/g, '\\r')
        .replace(/\n/g, '\\n')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029')
        .replace(/</g, '\\x3c');
    return escapeHtml(js);
}

// 只允許 http / https 網址 (圖片、地圖連結用)；其他協定 (javascript:、data:、vbscript: 等) 一律回傳 fallback
function safeHttpUrl(value, fallback = '') {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 2048) return fallback;
    try {
        const u = new URL(trimmed);
        return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : fallback;
    } catch (e) {
        return fallback;
    }
}

// 經緯度驗證：回傳有限數字，否則 null (沒有座標的景點不會出現在地圖上)
function parseCoord(value, min, max) {
    if (value === null || value === undefined || value === '') return null;
    const n = typeof value === 'number' ? value : parseFloat(value);
    return (Number.isFinite(n) && n >= min && n <= max) ? n : null;
}

// 把外來的景點物件 (分享連結、試算表、CSV、localStorage) 整理成安全格式：
// 文字欄位轉成字串並限制長度，圖片只允許 http(s)，座標必須是合理範圍內的數字。
// 顯示時仍會再跳脫一次 (雙重保險)，這裡主要確保資料型別正確、不夾帶危險網址。
function sanitizePlace(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (typeof raw.name !== 'string' || (typeof raw.id !== 'string' && typeof raw.id !== 'number')) return null;
    const str = (v, max) => (v == null ? '' : String(v)).slice(0, max);
    const place = {
        id: str(raw.id, 120),
        code: str(raw.code, 120),
        name: str(raw.name, 200),
        category: (typeof raw.category === 'string' && CATEGORY_ICONS[raw.category]) ? raw.category : 'view',
        sub: str(raw.sub, 300),
        desc: str(raw.desc, 2000),
        img: safeHttpUrl(raw.img, ''),
        lat: parseCoord(raw.lat, -90, 90),
        lng: parseCoord(raw.lng, -180, 180)
    };
    if (place.lat === null || place.lng === null) { place.lat = null; place.lng = null; }
    if (!place.code) delete place.code;
    if (raw.mapQuery) place.mapQuery = str(raw.mapQuery, 300);
    if (!place.id || !place.name) return null;
    return place;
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

// -------------------------------------------------------------
// 彈出視窗 (modal) 管理：以 id 操作，找不到元素就什麼都不做
// 無障礙：開啟時把焦點移進視窗、Tab 鍵只在視窗內循環、Esc 可關閉、關閉後焦點回到原本的按鈕。
// 所有 modal 外層元素都需有 role="dialog"、aria-modal="true" 與 aria-labelledby。
// -------------------------------------------------------------
const _modalOpeners = {};
// 需要自訂「Esc / 取消」行為的視窗可在這裡註冊 (例如確認對話框要回傳 false)
const MODAL_ESC_HANDLERS = {};

const _FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function _getFocusable(container) {
    return Array.from(container.querySelectorAll(_FOCUSABLE_SELECTOR))
        .filter(el => !el.closest('.hidden') && el.getClientRects().length > 0);
}

function _getOpenDialogs() {
    return Array.from(document.querySelectorAll('[role="dialog"]'))
        .filter(m => !m.classList.contains('hidden'));
}

function showModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    const wasHidden = modal.classList.contains('hidden');
    modal.classList.remove('hidden');
    if (!wasHidden) return;
    _modalOpeners[id] = document.activeElement;
    setTimeout(() => {
        const target = modal.querySelector('[data-autofocus]') || _getFocusable(modal)[0] || modal;
        if (target === modal && !modal.hasAttribute('tabindex')) modal.setAttribute('tabindex', '-1');
        try { target.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }, 0);
}

function hideModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    const wasVisible = !modal.classList.contains('hidden');
    modal.classList.add('hidden');
    if (!wasVisible) return;
    const opener = _modalOpeners[id];
    delete _modalOpeners[id];
    if (!_getOpenDialogs().length) {
        // 焦點回到打開視窗的按鈕；沒有 (例如自動跳出的啟動視窗) 就回到主要內容區，
        // 這樣下一次按 Tab 會從頁面開頭附近繼續，而不是跳出整個網頁。
        const backTo = (opener && opener !== document.body && document.contains(opener) && typeof opener.focus === 'function')
            ? opener : document.getElementById('mainContent');
        if (backTo) { try { backTo.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    }
}

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' && e.key !== 'Tab') return;
    const open = _getOpenDialogs();
    if (!open.length) return;
    // 取最上層的視窗：z-index 較大者優先，相同則取 DOM 較後面者
    const top = open
        .map((el, idx) => ({ el, z: parseInt(getComputedStyle(el).zIndex, 10) || 0, idx }))
        .sort((a, b) => (b.z - a.z) || (b.idx - a.idx))[0].el;

    if (e.key === 'Escape') {
        e.preventDefault();
        if (typeof MODAL_ESC_HANDLERS[top.id] === 'function') MODAL_ESC_HANDLERS[top.id]();
        else hideModal(top.id);
        return;
    }

    // Tab：把焦點關在視窗內
    const focusable = _getFocusable(top);
    if (!focusable.length) { e.preventDefault(); return; }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!top.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
    }
});

// 使用者若在作業系統設定「減少動態效果」，程式裡的捲動 / 地圖動畫就改成瞬間完成
function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function getScrollBehavior() {
    return prefersReducedMotion() ? 'auto' : 'smooth';
}
