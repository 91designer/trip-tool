// -------------------------------------------------------------
// 🎮 UI 共用：捲動、景點名稱過濾、每日標題
// -------------------------------------------------------------

function scrollToSection(id) {
    if (typeof playSfx === 'function') playSfx('click');
    const el = document.getElementById(id);
    if (el) {
        el.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
    }
}

// 🛡️ 名稱安全過濾器 (確保素材庫與行程 100% 使用自然中文/日文景點名稱，絕不顯示代碼)
function getCleanPlaceName(place) {
    if (!place) return '未命名景點';
    const nameStr = (place.name || '').trim();
    
    // 判斷是否為系統代碼 (例如: SPOT_XXXX, day1-checkin, code123)
    const isCode = /^(?:SPOT_[A-Z0-9]+|day\d+[-_]?\w*|place\d*|code\d*|item\d*)$/i.test(nameStr) && !/[\u4e00-\u9fa5]/.test(nameStr);
    
    if (isCode || !nameStr) {
        if (place.sub && /[\u4e00-\u9fa5]/.test(place.sub)) {
            return place.sub;
        }
        if (typeof OFFICIAL_DEFAULT_PLACES !== 'undefined') {
            const masterItem = OFFICIAL_DEFAULT_PLACES.find(p => String(p.id) === String(place.id));
            if (masterItem && masterItem.name) return masterItem.name;
        }
        return '東京熱門景點';
    }
    return nameStr;
}

function getDayTitle(dayNum) {
    if (window.tripConfig && window.tripConfig.customDayTitles && window.tripConfig.customDayTitles[dayNum]) {
        return window.tripConfig.customDayTitles[dayNum];
    }
    if (typeof DAY_TITLES !== 'undefined' && DAY_TITLES[dayNum]) {
        return DAY_TITLES[dayNum];
    }
    
    const startDateStr = (window.tripConfig && window.tripConfig.startDate) ? window.tripConfig.startDate : '2026-09-04';
    try {
        const parts = startDateStr.split('-');
        if (parts.length === 3) {
            const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
            date.setDate(date.getDate() + (dayNum - 1));
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
            const weekDay = weekDays[date.getDay()];
            return `🗓️ ${month}/${day} (${weekDay}) Day ${dayNum} 冒險行程`;
        }
    } catch(e){}
    return `🗓️ Day ${dayNum} 冒險行程`;
}
