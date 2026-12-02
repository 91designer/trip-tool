// -------------------------------------------------------------
// 🛡️ 首次開啟的行程選擇視窗 (載入預設行程 / 自訂行程)
// -------------------------------------------------------------

function openStartupChoiceModal() {
    if (document.getElementById('startupChoiceModal')) {
        showModal('startupChoiceModal');
        if (typeof playSfx === 'function') playSfx('click');
    }
}

function closeStartupChoiceModal() {
    hideModal('startupChoiceModal');
}

async function selectStartupOption(type) {
    try {
        localStorage.setItem(STORAGE_KEYS.startupChosen, 'true');
    } catch(e){}
    
    if (type === 'default') {
        restoreDefaultData();
        renderDayTabs();
        selectDay(1);
        closeStartupChoiceModal();
        if (typeof showCustomAlert === 'function') showCustomAlert('已成功載入預設 6 日冒險行程！', '🛡️');
    } else if (type === 'custom') {
        const startDateEl = document.getElementById('customStartDateInput');
        const totalDaysEl = document.getElementById('customTotalDaysInput');
        const input = document.getElementById('customSheetIdInput');

        const startDate = startDateEl ? startDateEl.value : '2026-09-04';
        const totalDays = totalDaysEl ? (parseInt(totalDaysEl.value, 10) || 6) : 6;
        const customId = input ? input.value.trim() : '';

        window.tripConfig = {
            startDate: startDate,
            totalDays: totalDays,
            customDayTitles: {}
        };

        if (!window.itinerary) window.itinerary = {};
        for (let d = 1; d <= totalDays; d++) {
            if (!window.itinerary[d]) window.itinerary[d] = [];
        }

        if (customId) {
            googleSheetId = customId;
        }

        saveData();
        renderDayTabs();
        selectDay(1);
        renderPlaces();
        closeStartupChoiceModal();
        
        if (customId) {
            if (typeof showCustomAlert === 'function') showCustomAlert('正在從試算表載入您的自訂行程...', '🔄');
            if (typeof syncFromGoogleSheet === 'function') {
                await syncFromGoogleSheet();
            }
        } else {
            if (typeof showCustomAlert === 'function') showCustomAlert(`已建立 ${startDate} 出發，共 ${totalDays} 天的專屬行程！`, '📅');
        }
    }
}
