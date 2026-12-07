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
