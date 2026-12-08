// -------------------------------------------------------------
// ⚙️ 試算表設定視窗：連結設定、Drive 資料夾、手動貼上 CSV
// -------------------------------------------------------------

function updateDriveFolderLinks() {
    // 連結一律過 http(s) 白名單，避免 javascript: 之類的網址被點擊
    const folderUrl = safeHttpUrl(googleDriveFolderUrl, DEFAULT_DRIVE_FOLDER_URL);
    const headerBtn = document.getElementById('googleDriveFolderBtn');
    const modalBtn = document.getElementById('modalDriveFolderLink');
    const codexBtn = document.getElementById('codexSheetBtn');
    const directLink = document.getElementById('sheetDirectLink');
    const sheetEditUrl = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(extractSheetId(googleSheetId) || DEFAULT_SHEET_ID)}/edit`;

    if (headerBtn) headerBtn.href = folderUrl;
    if (modalBtn) modalBtn.href = folderUrl;
    if (codexBtn) codexBtn.href = sheetEditUrl;
    if (directLink) directLink.href = sheetEditUrl;
}

// SHEET SETTINGS MODAL FUNCTIONS
function openSheetSettingsModal() {
    const modal = document.getElementById('sheetSettingsModal');
    const input = document.getElementById('sheetUrlInput');
    const driveUrlInput = document.getElementById('driveFolderUrlInput');

    if (input) input.value = googleSheetId;
    if (driveUrlInput) driveUrlInput.value = safeHttpUrl(googleDriveFolderUrl, DEFAULT_DRIVE_FOLDER_URL);

    updateDriveFolderLinks();
    if (modal) showModal('sheetSettingsModal');
}

function closeSheetSettingsModal() {
    hideModal('sheetSettingsModal');
}

function testAndSaveSheetUrl() {
    const val = document.getElementById('sheetUrlInput')?.value.trim();
    const driveVal = document.getElementById('driveFolderUrlInput')?.value.trim();
    
    if (val && !extractSheetId(val)) {
        showCustomAlert('試算表編號或網址格式不正確！請貼上完整的 Google 試算表網址，或只貼編號。', '⚠️');
        return;
    }
    if (driveVal && !safeHttpUrl(driveVal)) {
        showCustomAlert('Drive 資料夾網址必須以 http:// 或 https:// 開頭！', '⚠️');
        return;
    }
    if (val) googleSheetId = extractSheetId(val);
    if (driveVal) googleDriveFolderUrl = safeHttpUrl(driveVal);

    updateDriveFolderLinks();
    if (typeof saveData === 'function') saveData();
    closeSheetSettingsModal();
    if (val) syncFromGoogleSheet(false);
}

function importManualCsv() {
    const text = document.getElementById('manualCsvInput').value.trim();
    if (!text) {
        showCustomAlert('請先在輸入框中貼上內容！', '⚠️');
        return;
    }

    const rows = parseCSV(text);
    if (rows.length < 1) {
        showCustomAlert('無法解析貼上的內容！', '❌');
        return;
    }

    const headers = rows[0].map(h => h.trim().toLowerCase());
    const dataRows = rows.length > 1 ? rows.slice(1) : rows;
    const parsedData = processParsedSheetData(headers, dataRows);

    if (parsedData.count > 0) {
        if (typeof playSfx === 'function') playSfx('fanfare');
        closeSheetSettingsModal();
        const sampleText = formatSheetSampleNames(parsedData.names, parsedData.unlocated);
        showCustomAlert(`成功解析並整合 ${parsedData.count} 筆景點：\n${sampleText}`, '🎉');
    } else {
        showCustomAlert('貼上之內容找不到有效景點名稱！', '⚠️');
    }
}
