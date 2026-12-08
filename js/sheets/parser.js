// -------------------------------------------------------------
// 📋 試算表資料解析：欄位辨識、景點整合、CSV 解析
// -------------------------------------------------------------

// 智慧與寬鬆防呆表格解析機器 (1. 堅持使用真實地點名稱; 2. 徹底隔離/安全化 Sheet 代碼避免影響系統執行)
function normalizePlaceNameForComparison(str) {
    if (!str) return '';
    return String(str)
        .replace(/[\u1F600-\u1F64F\u1F300-\u1F5FF\u1F680-\u1F6FF\u1F1E0-\u1F1FF\u2600-\u26FF\u2700-\u27BF\uFE0F]/g, '')
        .replace(/[^\w\u4e00-\u9fa5]/g, '')
        .toLowerCase();
}

function isSamePlace(nameA, nameB) {
    const cleanA = normalizePlaceNameForComparison(nameA);
    const cleanB = normalizePlaceNameForComparison(nameB);
    if (!cleanA || !cleanB) return false;
    if (cleanA === cleanB) return true;
    if (cleanA.length > 4 && cleanB.length > 4) {
        if (cleanA.includes(cleanB) || cleanB.includes(cleanA)) return true;
    }
    return false;
}

function formatDirectImageUrl(url) {
    if (!url) return '';
    const str = String(url).trim();
    if (!str.startsWith('http://') && !str.startsWith('https://')) return '';

    const driveMatch = str.match(/\/d\/([a-zA-Z0-9-_]+)/) || str.match(/[?&]id=([a-zA-Z0-9-_]+)/);
    if (driveMatch && (str.includes('drive.google.com') || str.includes('googleusercontent.com'))) {
        return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
    }

    return str;
}

function mapSheetCategoryStrictly(rawCategoryStr) {
    if (!rawCategoryStr) return 'view';
    const s = String(rawCategoryStr).trim().toLowerCase();

    if (/神|社|宮|鳥居|洗錢|拜|厄除|稻荷|shrine/i.test(s)) return 'shrine';
    if (/茶|抹茶|百匯|刨冰|大福|拿鐵|甜點|matcha/i.test(s)) return 'matcha';
    if (/燒肉|和牛|牛舌|文字燒|漢堡排|拉麵|味噌|肉|餐|食|饌|蓋飯|鰻魚|屋形船|牛肉|居酒屋|美食|food/i.test(s)) return 'food';
    if (/樂園|迪士尼|水族館|影城|沉浸|溫泉|萬葉|球場|賽車|vr|park|體驗|service/i.test(s)) return 'park';
    if (/購|買|扭蛋|商店|太陽城|animate|寶可夢|旗艦店|商圈|採買|百貨|shopping/i.test(s)) return 'shopping';
    if (/景|view|📷|展|館|朝聖|觀光|anime|聖地/i.test(s)) return 'view';

    return 'view';
}

// 依表頭文字找出各欄位位置 (找不到的欄位為 -1)
function detectSheetColumns(headerCells) {
    const find = pattern => headerCells.findIndex(h => pattern.test(h));

    const codeIdx = find(/^代碼$|^編號$|^id$|^code$/i);
    const catIdx = find(/類別|分類|屬性|標籤|cat|category|type|tag/i);
    let nameIdx = find(/(?:景點|店名|地點|名稱|標題|title|項目|主線|^name$)/i);

    // 若 nameIdx 誤對應到 code 欄位，強制重置 nameIdx
    if (nameIdx !== -1 && nameIdx === codeIdx) nameIdx = -1;

    return {
        codeIdx,
        catIdx,
        nameIdx,
        subIdx: find(/時間|地址|sub|地點|位置|時段/i),
        descIdx: find(/描述|desc|特色|備註|說明|內容/i),
        dayIdx: find(/天|day|日|日程|天數/i),
        imgIdx: find(/圖|img|image|照片/i)
    };
}

// 把試算表解析出的景點併入素材庫 / 主線行程，並重繪畫面
function mergeSheetPlacesIntoState(fetchedPlaces, sheetItinerary) {
    if (!Array.isArray(window.placesDatabase)) window.placesDatabase = [];

    fetchedPlaces.forEach(newSpot => {
        const existingIdx = window.placesDatabase.findIndex(p => isSamePlace(p.name, newSpot.name));
        if (existingIdx !== -1) {
            window.placesDatabase[existingIdx] = {
                ...window.placesDatabase[existingIdx],
                code: newSpot.code || window.placesDatabase[existingIdx].code,
                sub: newSpot.sub || window.placesDatabase[existingIdx].sub,
                desc: newSpot.desc || window.placesDatabase[existingIdx].desc,
                lat: newSpot.lat || window.placesDatabase[existingIdx].lat,
                lng: newSpot.lng || window.placesDatabase[existingIdx].lng
            };
        } else {
            window.placesDatabase.unshift(newSpot);
        }
    });

    // 🛡️ 自動防呆去重：確保素材庫中絕不包含重複名稱之景點
    const uniquePlaces = [];
    window.placesDatabase.forEach(p => {
        const exists = uniquePlaces.some(u => isSamePlace(u.name, p.name));
        if (!exists) uniquePlaces.push(p);
    });
    window.placesDatabase = uniquePlaces;

    // 🔄 僅在 Google 試算表項目與既有主線行程名稱相符時更新備註 (若目前完全空白則自動帶入)
    const currentItCount = Object.values(window.itinerary || {}).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
    const totalDays = getTotalDays();
    
    if (currentItCount === 0) {
        for (let d = 1; d <= totalDays; d++) {
            if (sheetItinerary[d] && sheetItinerary[d].length > 0) {
                window.itinerary[d] = sheetItinerary[d];
            }
        }
    } else {
        for (let d = 1; d <= totalDays; d++) {
            if (window.itinerary[d]) {
                window.itinerary[d] = window.itinerary[d].map(itItem => {
                    const matchedSheetSpot = fetchedPlaces.find(sp => isSamePlace(sp.name, itItem.name));
                    if (matchedSheetSpot) {
                        return {
                            ...itItem,
                            sub: matchedSheetSpot.sub || itItem.sub,
                            desc: matchedSheetSpot.desc || itItem.desc,
                            lat: matchedSheetSpot.lat || itItem.lat,
                            lng: matchedSheetSpot.lng || itItem.lng
                        };
                    }
                    return itItem;
                });
            }
        }
    }

    if (typeof currentCategory !== 'undefined') currentCategory = 'all';
    if (typeof filterCategory === 'function') filterCategory('all');
    if (typeof saveData === 'function') saveData();
    if (typeof renderPlaces === 'function') renderPlaces();
    if (typeof renderItinerary === 'function') renderItinerary();
    if (typeof renderMapMarkers === 'function') renderMapMarkers();

    const container = document.getElementById('placesContainer');
    if (container) container.scrollTop = 0;
}

function processParsedSheetData(headers, rows) {
    if (!rows || rows.length === 0) return { count: 0, names: [] };

    try {
        let { codeIdx, catIdx, nameIdx, subIdx, descIdx, dayIdx, imgIdx } = detectSheetColumns(headers);

        // 如果第一列內容包含關鍵字，識別為表頭
        if (nameIdx === -1 && rows.length > 0) {
            const firstRowStr = (rows[0] || []).join(' ').toLowerCase();
            if (/名稱|景點|店名|地點|項目|地址|時間|天數|類別|分類|category/.test(firstRowStr)) {
                const newHeaders = rows[0].map(c => String(c).trim().toLowerCase());
                ({ codeIdx, catIdx, nameIdx, subIdx, descIdx, dayIdx, imgIdx } = detectSheetColumns(newHeaders));
                rows = rows.slice(1);
            }
        }

        const headerIsData = (nameIdx === -1 && catIdx === -1 && dayIdx === -1 && subIdx === -1);
        const allRows = headerIsData ? [headers, ...rows] : rows;

        const fetchedPlaces = [];
        let unlocatedCount = 0;
        const sheetItinerary = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

        for (let i = 0; i < allRows.length; i++) {
            const row = allRows[i];
            if (!row || row.length === 0) continue;

            let name = '';
            let category = 'view';
            let sub = '';
            let desc = '';
            let dayNum = 0;
            let lat = null;
            let lng = null;
            let img = '';
            let rawCode = (codeIdx !== -1 && row[codeIdx]) ? String(row[codeIdx]).trim() : '';

            // 1. 確保名稱優先取用真實地點/景點名稱 (若 nameIdx 為 codeIdx 或是空白則過濾)
            if (nameIdx !== -1 && nameIdx !== codeIdx && row[nameIdx]) {
                const candName = String(row[nameIdx]).trim();
                const isCodePattern = /^(?:place|custom|day\d|wish|spot|item|code|id|[a-z0-9_-]{3,20}$)/i.test(candName) && !/[\u4e00-\u9fa5]/.test(candName);
                if (!isCodePattern) {
                    name = candName;
                }
            }

            // 若 name 仍空白或對應到代碼，自動搜尋真正地點名稱（跳過代碼欄位與代碼特徵）
            if (!name) {
                for (let c = 0; c < row.length; c++) {
                    if (c === codeIdx) continue; // 徹底隔離 Sheet 代碼欄位
                    const text = String(row[c]).trim();

                    const isCodePattern = /^(?:place|custom|day\d|wish|spot|item|code|id|[a-z0-9_-]{3,20}$)/i.test(text) && !/[\u4e00-\u9fa5]/.test(text);
                    const isDayPattern = /^(?:d|day|第)?\s*[1-6]$/i.test(text);
                    const isNum = !isNaN(parseFloat(text));

                    if (text && !isCodePattern && !isDayPattern && !isNum) {
                        name = text;
                        break;
                    }
                }
            }

            if (!name || name.length < 2) continue; // 找不到有效地點名稱則安全跳過

            // 2. 100% 依據試算表【類別】欄位內容分類，完全不依據店名猜測！
            if (catIdx !== -1 && row[catIdx] && String(row[catIdx]).trim()) {
                category = mapSheetCategoryStrictly(row[catIdx]);
            } else {
                category = 'view';
            }

            if (subIdx !== -1 && row[subIdx] && subIdx !== codeIdx) sub = String(row[subIdx]).trim();
            else {
                const otherCells = row.filter((c, idx) => idx !== nameIdx && idx !== catIdx && idx !== dayIdx && idx !== codeIdx && String(c).trim() !== name);
                if (otherCells[0]) sub = String(otherCells[0]).trim();
                if (otherCells[1]) desc = String(otherCells[1]).trim();
            }

            if (descIdx !== -1 && row[descIdx] && descIdx !== codeIdx) desc = String(row[descIdx]).trim();

            row.forEach((cell, cellIdx) => {
                if (cellIdx === codeIdx) return;
                const str = String(cell).trim();
                if (!str) return;

                const dayMatch = str.match(/(?:d|day|第|d-?)\s*([1-6])/i) || (cellIdx === dayIdx ? str.match(/([1-6])/) : null);
                if (dayMatch && !dayNum) {
                    dayNum = parseInt(dayMatch[1]);
                }

                const num = parseFloat(str);
                if (!isNaN(num)) {
                    if (num > 30 && num < 40 && !lat) lat = num;
                    if (num > 130 && num < 145 && !lng) lng = num;
                }

                if (!img && (cellIdx === imgIdx || /^https?:\/\//i.test(str))) {
                    if (/drive\.google\.com|googleusercontent\.com|\.(jpeg|jpg|png|webp|gif)|images\.unsplash|imgur|photo/i.test(str)) {
                        img = formatDirectImageUrl(str);
                    }
                }
            });

            if (!lat || !lng) {
                const fullText = (name + ' ' + sub + ' ' + desc).toLowerCase();
                const matchedSpot = TOKYO_SPOTS.find(spot => spot.keywords.some(kw => fullText.includes(kw.toLowerCase())));
                if (matchedSpot) {
                    lat = matchedSpot.lat;
                    lng = matchedSpot.lng;
                } else {
                    // 找不到座標就誠實留空：這個景點仍在素材庫與行程中，只是不會出現在地圖上
                    // (以前會隨機丟在東京車站附近，造成圖釘互相重疊又誤導位置)
                    lat = null;
                    lng = null;
                    unlocatedCount++;
                }
            }

            // 系統自動生成/維護防呆代碼，確保執行流暢
            const safeCode = rawCode || ('SPOT_' + Math.floor(100000 + Math.random() * 900000));

            const placeItem = {
                id: 'sheet-place-' + i + '-' + Date.now(),
                code: safeCode,
                category: category,
                name: name,
                sub: sub,
                desc: desc,
                mapQuery: name,
                img: safeHttpUrl(img, FALLBACK_PLACE_IMG),
                lat: lat,
                lng: lng
            };

            fetchedPlaces.push(placeItem);

            // 🛍️ 採購與購物商品不自動放入主線行程 (放置於素材庫供使用者選擇)
            if (dayNum >= 1 && dayNum <= 6 && category !== 'shopping') {
                sheetItinerary[dayNum].push(placeItem);
            }
        }

        if (fetchedPlaces.length > 0) {
            mergeSheetPlacesIntoState(fetchedPlaces, sheetItinerary);

            const namesList = fetchedPlaces.map(p => p.name);
            return { count: fetchedPlaces.length, names: namesList, unlocated: unlocatedCount };
        }
        return { count: 0, names: [] };
    } catch (e) {
        console.error("Error in processParsedSheetData:", e);
        return { count: 0, names: [] };
    }
}

function parseCSV(text) {
    const lines = [];
    let row = [];
    let inQuotes = false;
    let current = '';

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const nextChar = text[i + 1];

        if (char === '"') {
            if (inQuotes && nextChar === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if ((char === ',' || char === '\t') && !inQuotes) {
            row.push(current.trim());
            current = '';
        } else if ((char === '\r' || char === '\n') && !inQuotes) {
            if (char === '\r' && nextChar === '\n') i++;
            row.push(current.trim());
            if (row.some(cell => cell.length > 0)) lines.push(row);
            row = [];
            current = '';
        } else {
            current += char;
        }
    }
    if (current || row.length > 0) {
        row.push(current.trim());
        if (row.some(cell => cell.length > 0)) lines.push(row);
    }
    return lines;
}
