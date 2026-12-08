// -------------------------------------------------------------
// 🔗 ITINERARY MULTI-CHANNEL SHARE ENGINE & CLOUD SERVER LINK
// -------------------------------------------------------------

function openShareModal() {
    showModal('shareModal');
}

function closeShareModal() {
    hideModal('shareModal');
}

// ⚡ 短網址縮短服務 (第三方 TinyURL)
// 傳出完整網址之前必須先取得使用者同意 (js/privacy.js)；不同意就直接回傳原網址，不會連線 TinyURL。
// 回傳 { url, shortened }：shortened=false 代表使用的是完整長網址 (使用者拒絕或服務失敗)。
async function getShortUrl(longUrl) {
    const agreed = await requestConsent('shortlink');
    if (!agreed) return { url: longUrl, shortened: false, declined: true };
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(longUrl)}`, {
            signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (res.ok) {
            const shortUrl = await res.text();
            if (shortUrl && shortUrl.startsWith('http')) return { url: shortUrl.trim(), shortened: true };
        }
    } catch(e) {
        console.warn("Short URL service failed, using standard URL:", e);
    }
    return { url: longUrl, shortened: false };
}

// 複製網址到剪貼簿；複製失敗時改用 prompt 讓使用者手動複製。
// 因為舊的 showCustomAlert 未定義，這裡用自己的提示對話框回報結果。
async function copyShareUrl(result, kindLabel, promptText) {
    let copied = false;
    try {
        await navigator.clipboard.writeText(result.url);
        copied = true;
    } catch (e) {
        prompt(promptText, result.url);
    }
    const lines = [];
    if (copied) lines.push(`已把${kindLabel}複製到剪貼簿。`);
    if (result.shortened) lines.push('這是透過第三方 TinyURL 產生的短網址。');
    else if (result.declined) lines.push('你沒有同意使用 TinyURL，所以複製的是完整長網址（不會經過第三方）。');
    else lines.push('短網址服務暫時無法使用，所以複製的是完整長網址。');
    if (copied) await showNotice('已複製', lines, '📋');
}

// 1. Google 雲端硬碟 (Google Sheet) 伺服器一鍵連線短網址
async function copyGoogleDriveCloudLink() {
    try {
        const sheetId = (typeof extractSheetId === 'function') ? extractSheetId(googleSheetId) : googleSheetId;
        const baseUrl = `${window.location.origin}${window.location.pathname}`;
        const cloudUrl = `${baseUrl}?sheet=${sheetId}`;
        
        const result = await getShortUrl(cloudUrl);
        await copyShareUrl(result, '雲端連線網址（朋友點開後會連線到你的 Google 試算表）', '請複製下方 Google 雲端連線網址傳給朋友：');
    } catch(e) {
        console.error("Cloud URL error:", e);
    }
}

// 2. 獨立生成與複製完整資料快照短網址 (URL Hash Share)
async function copyShareableLink() {
    try {
        const payload = {
            places: window.placesDatabase,
            itinerary: window.itinerary,
            v: 1
        };
        const jsonStr = JSON.stringify(payload);
        const encodedStr = encodeURIComponent(btoa(unescape(encodeURIComponent(jsonStr))));
        const shareUrl = `${window.location.origin}${window.location.pathname}#share=${encodedStr}`;

        const result = await getShortUrl(shareUrl);
        await copyShareUrl(result, '行程快照網址（內含你目前的景點與行程內容）', '請複製下方網址分享給朋友：');
    } catch(e) {
        console.error("Failed to generate share URL:", e);
        showNotice('無法產生快照網址', ['行程資料較龐大，建議改用「複製 Google 雲端連線網址」或「複製文字版行程」分享。'], '💡');
    }
}

// 3. 複製 LINE / Messenger 友善文字版行程
function copyTextItinerary() {
    try {
        let text = `⛩️【東京 6 日冒險攻略 RPG Guide - 我的冒險行程】\n`;
        text += `------------------------------------\n`;

        for (let d = 1; d <= 6; d++) {
            const title = (DAY_TITLES && DAY_TITLES[d]) ? DAY_TITLES[d] : `Day ${d}`;
            text += `\n${title}\n`;
            const places = window.itinerary[d] || [];
            if (places.length === 0) {
                text += `  (尚無排定行程)\n`;
            } else {
                places.forEach((p, idx) => {
                    const catIcon = (CATEGORY_ICONS && CATEGORY_ICONS[p.category]) ? CATEGORY_ICONS[p.category] : '📍';
                    text += `  ${idx + 1}. ${catIcon} ${p.name}\n`;
                    if (p.sub) text += `     └ ${p.sub}\n`;
                });
            }
        }
        text += `\n------------------------------------\n`;
        text += `✨ 祝冒險順利！整理自 東京冒險攻略手冊 RPG Guide`;

        navigator.clipboard.writeText(text).then(() => {
            showNotice('已複製', ['已把文字版行程複製到剪貼簿，可以直接貼到 LINE、微信或 Messenger。'], '📋');
        }).catch(() => {
            prompt('請複製下方文字行程：', text);
        });
    } catch (e) {
        console.error("Text export error:", e);
    }
}

// 4. 自動偵測與解析 URL Query (?sheet=...) 或 Hash (#share=...)
function checkAndLoadSharedUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    const querySheetId = urlParams.get('sheet') || urlParams.get('id');

    if (querySheetId) {
        // 分享連結帶來的試算表編號只接受合法格式，其他一律忽略
        const safeSheetId = extractSheetId(querySheetId);
        if (safeSheetId) {
            googleSheetId = safeSheetId;
            if (typeof saveData === 'function') saveData();
            if (typeof syncFromGoogleSheet === 'function') {
                syncFromGoogleSheet(false);
            }
        } else {
            showNotice('分享連結無法使用', ['連結裡的試算表編號格式不正確，已忽略。'], '⚠️');
        }
        return;
    }

    if (window.location.hash && window.location.hash.includes('#share=')) {
        try {
            const hashVal = window.location.hash.split('#share=')[1];
            if (!hashVal) return;

            const decodedStr = decodeURIComponent(escape(atob(decodeURIComponent(hashVal))));
            const payload = JSON.parse(decodedStr);

            if (payload && Array.isArray(payload.places) && payload.itinerary && typeof payload.itinerary === 'object') {
                // 分享連結是「別人給的資料」：逐筆整理成安全格式 (文字轉字串、圖片只允許 http(s)、座標驗證)，
                // 顯示時還會再跳脫一次，所以即使連結裡夾帶 HTML 也不會被執行。
                const cleanPlaces = payload.places.slice(0, 1000).map(sanitizePlace).filter(Boolean);
                const cleanItinerary = {};
                Object.keys(payload.itinerary).forEach(day => {
                    if (!/^\d{1,2}$/.test(day) || !Array.isArray(payload.itinerary[day])) return;
                    cleanItinerary[day] = payload.itinerary[day].slice(0, 200).map(sanitizePlace).filter(Boolean);
                });
                if (cleanPlaces.length === 0) {
                    showNotice('分享連結無法使用', ['連結裡沒有可用的景點資料。'], '⚠️');
                    return;
                }
                window.placesDatabase = cleanPlaces;
                window.itinerary = cleanItinerary;

                if (typeof saveData === 'function') saveData();
                if (typeof renderPlaces === 'function') renderPlaces();
                if (typeof renderItinerary === 'function') renderItinerary();
                if (typeof renderMapMarkers === 'function') renderMapMarkers();

                showCustomAlert('🎉 已成功從分享連結載入夥伴的東京 6 日冒險行程與地圖路線！', '🗺️');
            }
        } catch(e) {
            console.warn("Invalid shared URL hash:", e);
        }
    }
}

// 開啟頁面時自動偵測
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(checkAndLoadSharedUrl, 300);
});
