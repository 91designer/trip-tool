// -------------------------------------------------------------
// ➕ 新增景點視窗：智慧網址解析 (Google Maps / Instagram) 與儲存
// -------------------------------------------------------------

function openAddPlaceModal() {
    showModal('addPlaceModal');
}

function closeAddPlaceModal() {
    hideModal('addPlaceModal');
}

// ✨ 網址解析帶入 (GOOGLE MAPS & INSTAGRAM)
// 注意：這只是「在瀏覽器裡讀你貼上的那段文字」：不會連到 Google 或 Instagram 抓任何資料。
// 名稱與座標只有在網址本身含有時才帶得到；類別只是依名稱關鍵字猜測，使用者必須自行檢查。
function parseSmartLink(inputStr) {
    if (!inputStr) return;
    const str = inputStr.trim();
    if (!str) return;

    const noticeEl = document.getElementById('smartParseNotice');
    const noticeTextEl = document.getElementById('smartParseNoticeText');

    let extractedName = '';
    let extractedQuery = '';
    let extractedLat = '';
    let extractedLng = '';
    let extractedDesc = '';
    let extractedCategory = '';

    // 1. Google Maps 網址解析
    if (str.includes('google.com/maps') || str.includes('maps.app.goo.gl') || str.includes('goo.gl/maps')) {
        const coordMatch = str.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (coordMatch) {
            extractedLat = coordMatch[1];
            extractedLng = coordMatch[2];
        }

        const placeMatch = str.match(/\/place\/([^/@\?]+)/);
        if (placeMatch) {
            try {
                extractedName = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
            } catch(e) {
                extractedName = placeMatch[1].replace(/\+/g, ' ');
            }
        } else {
            const qMatch = str.match(/[\?&](?:query|q)=([^&]+)/);
            if (qMatch) {
                try {
                    extractedName = decodeURIComponent(qMatch[1].replace(/\+/g, ' '));
                } catch(e) {
                    extractedName = qMatch[1].replace(/\+/g, ' ');
                }
            }
        }

        const textBeforeLink = str.split(/https?:\/\//)[0].trim();
        if (textBeforeLink && textBeforeLink.length > 1) {
            extractedName = textBeforeLink;
        }

        if (!extractedName) {
            extractedName = "新景點（網址中沒有名稱，請自行填寫）";
        }
        extractedQuery = extractedName;
        extractedDesc = `📍 Google Maps 連結：${str}`;

        const lower = extractedName.toLowerCase();
        if (lower.includes('寺') || lower.includes('神社') || lower.includes('宮') || lower.includes('shrine')) {
            extractedCategory = 'shrine';
        } else if (lower.includes('抹茶') || lower.includes('茶') || lower.includes('matcha')) {
            extractedCategory = 'matcha';
        } else if (lower.includes('肉') || lower.includes('飯') || lower.includes('拉麵') || lower.includes('和牛') || lower.includes('咖哩') || lower.includes('鴨') || lower.includes('restaurant') || lower.includes('café') || lower.includes('cafe')) {
            extractedCategory = 'food';
        } else if (lower.includes('館') || lower.includes('影城') || lower.includes('園') || lower.includes('vr') || lower.includes('水族館')) {
            extractedCategory = 'park';
        } else if (lower.includes('店') || lower.includes('商圈') || lower.includes('six') || lower.includes('city') || lower.includes('outlet')) {
            extractedCategory = 'shopping';
        } else {
            extractedCategory = 'view';
        }
    } 
    // 2. Instagram 貼文 / Reels 影片網址解析
    else if (str.includes('instagram.com')) {
        const textBeforeLink = str.split(/https?:\/\//)[0].trim();
        const isReel = str.includes('/reel/') || str.includes('/reels/');
        const mediaTypeStr = isReel ? '🎬 IG Reels 短影音' : '📸 IG 景點貼文';

        if (textBeforeLink && textBeforeLink.length > 1) {
            extractedName = textBeforeLink;
        } else {
            extractedName = isReel ? 'Instagram 影片連結（請自行填寫景點名稱）' : 'Instagram 貼文連結（請自行填寫景點名稱）';
        }

        extractedQuery = extractedName.replace(/^📱|🎬|📸/g, '').trim();
        extractedDesc = `📱 ${mediaTypeStr} 連結：${str}`;
        extractedCategory = 'view';
    } else {
        extractedName = str.split(/https?:\/\//)[0].trim() || str;
        extractedQuery = extractedName;
        extractedDesc = `🔗 參考連結：${str}`;
        extractedCategory = 'view';
    }

    const nameEl = document.getElementById('newName');
    const descEl = document.getElementById('newDesc');
    const mapQueryEl = document.getElementById('newMapQuery');
    const latEl = document.getElementById('newLat');
    const lngEl = document.getElementById('newLng');
    const catEl = document.getElementById('newCategory');

    if (nameEl && extractedName) nameEl.value = extractedName;
    if (descEl && extractedDesc) descEl.value = extractedDesc;
    if (mapQueryEl && extractedQuery) mapQueryEl.value = extractedQuery;
    if (latEl && extractedLat) latEl.value = extractedLat;
    if (lngEl && extractedLng) lngEl.value = extractedLng;
    if (catEl && extractedCategory) catEl.value = extractedCategory;

    if (noticeEl && noticeTextEl) {
        const coordNote = (extractedLat && extractedLng)
            ? '已從網址取得座標。'
            : '網址裡沒有座標：若不填經緯度，這個景點仍會存進清單，但不會顯示在地圖上，之後可再補上。';
        noticeTextEl.textContent = `已從你貼上的文字帶入「${extractedName}」。這只是讀取網址文字，不會連到 Google 或 Instagram；類別是依名稱關鍵字猜的，請自行確認與修改。${coordNote}`;
        noticeEl.classList.remove('hidden');
    }

    if (typeof playSfx === 'function') playSfx('complete');
}

function parseSmartLinkBtn() {
    const input = document.getElementById('smartLinkInput');
    if (input) parseSmartLink(input.value);
}

async function saveNewPlace() {
    const nameInput = document.getElementById('newName');
    const catInput = document.getElementById('newCategory');
    const subInput = document.getElementById('newSub');
    const descInput = document.getElementById('newDesc');
    const dayInput = document.getElementById('newDay') || document.getElementById('newDayTarget');
    const queryInput = document.getElementById('newMapQuery');
    const latInput = document.getElementById('newLat');
    const lngInput = document.getElementById('newLng');
    const imgInput = document.getElementById('newImg');

    const name = nameInput ? nameInput.value.trim() : '';
    if (!name) {
        showCustomAlert('請輸入景點名稱！', '⚠️');
        return;
    }

    // 經緯度：兩個都空白 = 沒有座標 (不會顯示在地圖上)；只填一個或超出範圍就請使用者修正
    const latRaw = latInput ? latInput.value.trim() : '';
    const lngRaw = lngInput ? lngInput.value.trim() : '';
    const latVal = parseCoord(latRaw, -90, 90);
    const lngVal = parseCoord(lngRaw, -180, 180);
    if ((latRaw && latVal === null) || (lngRaw && lngVal === null) || (!!latRaw !== !!lngRaw)) {
        showCustomAlert('經緯度格式不正確：請兩欄都填 (緯度 -90~90、經度 -180~180)，或兩欄都留空。', '⚠️');
        return;
    }

    const autoCode = 'SPOT_' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const newPlace = {
        id: autoCode,
        category: catInput ? catInput.value : 'view',
        name: name,
        sub: subInput ? subInput.value.trim() : '',
        desc: descInput ? descInput.value.trim() : '',
        mapQuery: (queryInput && queryInput.value.trim()) ? queryInput.value.trim() : name,
        lat: latVal,
        lng: lngVal,
        img: safeHttpUrl(imgInput ? imgInput.value : '', FALLBACK_PLACE_IMG)
    };

    window.placesDatabase.unshift(newPlace);

    const selectedDay = dayInput ? parseInt(dayInput.value) : 0;
    if (selectedDay >= 1 && selectedDay <= 6) {
        if (!window.itinerary[selectedDay]) window.itinerary[selectedDay] = [];
        window.itinerary[selectedDay].push(newPlace);
    }

    saveData();
    renderPlaces();
    renderItinerary();
    renderMapMarkers();
    closeAddPlaceModal();

    if (nameInput) nameInput.value = '';
    if (subInput) subInput.value = '';
    if (descInput) descInput.value = '';
    if (queryInput) queryInput.value = '';
    if (latInput) latInput.value = '';
    if (lngInput) lngInput.value = '';
    if (imgInput) imgInput.value = '';

    const smartLinkInput = document.getElementById('smartLinkInput');
    const noticeEl = document.getElementById('smartParseNotice');
    if (smartLinkInput) smartLinkInput.value = '';
    if (noticeEl) noticeEl.classList.add('hidden');

    if (typeof playSfx === 'function') playSfx('equip');
    showCustomAlert(`已將「${name}」新增至素材庫與行程。` + (newPlace.lat === null ? '\n沒有填座標，所以不會顯示在地圖上，之後可再補上。' : ''), '✨');
}
