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
        // restoreDefaultData() 已經會顯示「已恢復為內建範本」的提示，這裡不再重複
    } else if (type === 'custom') {
        const startDateEl = document.getElementById('customStartDateInput');
        const totalDaysEl = document.getElementById('customTotalDaysInput');
        const input = document.getElementById('customSheetIdInput');

        const startDate = startDateEl ? startDateEl.value : '2026-09-04';
        const totalDays = totalDaysEl ? (parseInt(totalDaysEl.value, 10) || 6) : 6;
        const customRaw = input ? input.value.trim() : '';
        const customId = extractSheetId(customRaw);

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
            if (typeof syncFromGoogleSheet === 'function') {
                await syncFromGoogleSheet();
            }
        } else if (customRaw) {
            showCustomAlert('試算表編號或網址格式不正確，已先建立空白行程。可稍後到「⚙️ 設定」重新貼上。', '⚠️');
        } else {
            showCustomAlert(`已建立 ${startDate} 出發，共 ${totalDays} 天的專屬行程！`, '📅');
        }
    }
}
