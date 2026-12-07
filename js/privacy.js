// -------------------------------------------------------------
// 🔒 隱私與使用說明、第三方服務同意、清除本機全部資料
//
// 本站沒有伺服器與帳號，所有資料只存在使用者瀏覽器的 localStorage。
// 唯一會把使用者內容送到第三方的兩個功能 (TinyURL 短網址、試算表 CORS 備援代理)
// 都必須先經過這裡的同意流程；同意記錄存在 localStorage，並可隨時撤回。
//
// 聯絡信箱：xu.6001@gmail.com（顯示於 index.html 的 #privacyContactSlot 與頁尾）。
//   如需更改，請同步更新 index.html、本檔與 README。
// -------------------------------------------------------------

const CONSENT_KINDS = {
    shortlink: {
        checkboxId: 'consentShortlinkChk',
        title: '使用短網址服務前，請先確認',
        icon: '🔗',
        lines: [
            '「短網址」是由第三方服務 TinyURL（tinyurl.com）幫你把長網址縮短。',
            '按下同意後，你要分享的完整網址會被傳送給 TinyURL。網址裡可能包含：你目前的景點與行程內容（快照連結），或你的 Google 試算表編號（雲端連線連結）。',
            '傳出去的資料由 TinyURL 依它自己的規定處理，我們無法替你刪除。',
            '不同意的話，會改為複製「完整長網址」（比較長，但不會經過任何第三方）。',
            '你的選擇會記在這個瀏覽器裡，之後可在「隱私與使用說明」隨時撤回。'
        ],
        okLabel: '同意並使用短網址',
        cancelLabel: '不同意，改用完整網址'
    },
    sheetProxy: {
        checkboxId: 'consentSheetProxyChk',
        title: '使用備援代理服務前，請先確認',
        icon: '🛰️',
        lines: [
            '直接連線 Google 試算表失敗了。你可以改用第三方「代理服務」（api.allorigins.win、corsproxy.io）幫你轉傳。',
            '按下同意後，你的試算表編號與整份試算表的內容，都會經過這些第三方伺服器才傳回來。',
            '代理服務依它們自己的規定處理資料，我們無法控制。請不要用這個功能讀取含有敏感資料的試算表。',
            '不同意的話，這次不會使用代理，同步可能會失敗；你仍可在「設定」裡貼上 CSV 內容手動匯入。',
            '你的選擇會記在這個瀏覽器裡，之後可在「隱私與使用說明」隨時撤回。'
        ],
        okLabel: '同意並使用代理',
        cancelLabel: '不同意，不使用代理'
    }
};

function _readConsentStore() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.consent);
        const parsed = raw ? JSON.parse(raw) : {};
        return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) {
        return {};
    }
}

function hasConsent(kind) {
    return !!_readConsentStore()[kind];
}

function setConsent(kind, on) {
    const store = _readConsentStore();
    if (on) store[kind] = new Date().toISOString();
    else delete store[kind];
    try {
        if (Object.keys(store).length) localStorage.setItem(STORAGE_KEYS.consent, JSON.stringify(store));
        else localStorage.removeItem(STORAGE_KEYS.consent);
    } catch (e) {
        console.warn('無法儲存同意設定：', e);
    }
    syncPrivacyPanel();
}

// 尚未同意就跳出說明，回傳 Promise<boolean>。回傳 false 時呼叫端「絕對不可」連線第三方。
async function requestConsent(kind) {
    if (hasConsent(kind)) return true;
    const info = CONSENT_KINDS[kind];
    if (!info) return false;
    const agreed = await askDialog({
        title: info.title, icon: info.icon, lines: info.lines,
        okLabel: info.okLabel, cancelLabel: info.cancelLabel, showPrivacyLink: true
    });
    if (agreed) setConsent(kind, true);
    return agreed;
}

function syncPrivacyPanel() {
    Object.keys(CONSENT_KINDS).forEach(kind => {
        const chk = document.getElementById(CONSENT_KINDS[kind].checkboxId);
        if (chk) chk.checked = hasConsent(kind);
    });
}

function openPrivacyModal() {
    // 若是從同意對話框裡點「隱私與使用說明」進來，先關掉對話框 (視為「尚未決定」)
    if (_dialogResolve) _settleDialog(false);
    syncPrivacyPanel();
    showModal('privacyModal');
    if (typeof playSfx === 'function') playSfx('click');
}

function closePrivacyModal() {
    hideModal('privacyModal');
}

// 「重置為內建範本行程」：覆蓋目前資料前一定要先確認
async function confirmRestoreDefaultData() {
    const ok = await askDialog({
        title: '重置為內建範本行程？',
        icon: '⚠️',
        lines: [
            '這會用「內建的東京 6 日範本行程」覆蓋你目前的景點、行程、機票住宿、支線任務與採購清單。',
            '你自己新增或修改的內容會消失，無法復原。記帳紀錄不受影響。',
            '若想保留目前內容，請先到「分享」使用「存檔」下載備份。'
        ],
        okLabel: '確定重置',
        cancelLabel: '取消',
        danger: true
    });
    if (!ok) return;
    if (typeof restoreDefaultData === 'function') restoreDefaultData();
    showNotice('已重置', ['已恢復為內建的東京 6 日範本行程。'], '✅');
}

// 「清除本機全部資料」：刪除本站存在這個瀏覽器的所有資料
async function clearAllLocalData() {
    const ok = await askDialog({
        title: '清除本機全部資料？',
        icon: '🗑️',
        lines: [
            '這會刪除本網站存在這個瀏覽器裡的所有資料：景點與行程的修改、備註、機票住宿、支線任務、採購清單、記帳紀錄、試算表設定、音量，以及你對第三方服務的同意選擇。',
            '刪除後無法復原。若想保留行程，請先到「分享」使用「存檔」下載備份（備份檔只含景點、行程與支線任務，不含記帳與採購清單）。',
            '清除後頁面會重新載入，回到第一次開啟的狀態。'
        ],
        okLabel: '確定清除全部資料',
        cancelLabel: '取消',
        danger: true
    });
    if (!ok) return;
    try {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('tokyo_quest_')) keys.push(k);
        }
        keys.forEach(k => localStorage.removeItem(k));
        try { sessionStorage.clear(); } catch (e) { /* ignore */ }
    } catch (e) {
        showNotice('清除失敗', ['瀏覽器不允許清除資料，請到瀏覽器設定中手動清除本網站的資料。'], '❌');
        return;
    }
    // 重新載入並移除網址上的 ?sheet= / #share= 參數，避免立刻又把資料載回來
    window.location.replace(window.location.pathname);
}
